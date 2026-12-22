import { describe, expect, test } from 'bun:test';

import { levelForMode } from '@/game/challenge';
import {
  applyDrop,
  createSession,
  evaluateDrop,
  objectIdForIndex,
} from '@/game/engine/session';
import { dragProximity } from '@/game/feedback';
import { DEFAULT_TOLERANCE, generateLevelLayout } from '@/game/levels/layout';
import { getLevelById } from '@/game/levels/levels';
import type { LevelDef } from '@/types/game';
import {
  GENTLE_SNAP_CAP,
  GENTLE_SNAP_FACTOR,
  allowsGentleSnap,
  effectiveTolerance,
  toleranceForRun,
  withToleranceForRun,
} from '@/game/tolerance';

describe('gentle snap tolerance helper', () => {
  test('assist off is unchanged; on widens ×1.25 rounded and capped', () => {
    expect(GENTLE_SNAP_FACTOR).toBe(1.25);
    expect(GENTLE_SNAP_CAP).toBe(0.78);
    expect(effectiveTolerance(0.32, false)).toBe(0.32);
    expect(effectiveTolerance(0.62, false)).toBe(0.62);
    expect(effectiveTolerance(0.32, true)).toBe(0.4);
    expect(effectiveTolerance(0.56, true)).toBe(0.7);
    expect(effectiveTolerance(0.62, true)).toBe(0.78);
    expect(effectiveTolerance(0.78, true)).toBe(0.78);
    expect(effectiveTolerance(0.9, true)).toBe(GENTLE_SNAP_CAP);
    expect(effectiveTolerance(5, true)).toBe(GENTLE_SNAP_CAP);
  });

  test('sanitizes invalid base tolerances', () => {
    for (const invalid of [0, -0.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(effectiveTolerance(invalid, false)).toBe(DEFAULT_TOLERANCE);
      const assisted = effectiveTolerance(invalid, true);
      expect(assisted).toBeLessThanOrEqual(GENTLE_SNAP_CAP);
      expect(assisted).toBeGreaterThan(0);
    }
  });

  test('applies only to story mode and never Challenge/Daily/Weekly/Endless', () => {
    expect(allowsGentleSnap('story')).toBe(true);
    expect(toleranceForRun(0.32, 'story', true)).toBe(0.4);
    expect(toleranceForRun(0.32, 'story', false)).toBe(0.32);
    for (const mode of ['challenge', 'daily', 'weekly', 'endless'] as const) {
      expect(allowsGentleSnap(mode)).toBe(false);
      expect(toleranceForRun(0.32, mode, true)).toBe(0.32);
    }
  });

  test('resolves effective level tolerance per mode without mutating the source', () => {
    const late = getLevelById(60) as LevelDef;
    expect(late.tolerance).toBe(0.32);
    expect(withToleranceForRun(late, 'story', false)).toBe(late);
    const assisted = withToleranceForRun(late, 'story', true);
    expect(assisted.tolerance).toBe(0.4);
    expect(late.tolerance).toBe(0.32);
    for (const mode of ['challenge', 'daily', 'weekly', 'endless'] as const) {
      expect(withToleranceForRun(late, mode, true)).toBe(late);
    }
    const challenged = levelForMode(late, true);
    expect(withToleranceForRun(challenged, 'challenge', true)).toBe(challenged);
    expect(challenged.tolerance).toBeLessThan(late.tolerance as number);
  });
});

describe('gentle snap drop parity', () => {
  const late = getLevelById(60) as LevelDef;
  const layout = generateLevelLayout(late);
  const target = layout.targets[0];
  const normal = withToleranceForRun(late, 'story', false);
  const assisted = withToleranceForRun(late, 'story', true);
  const inputAt = (distance: number) => ({
    objectId: objectIdForIndex(0),
    x: target.x + distance,
    z: target.z,
  });

  test('boundary drop rejects without assist and snaps with assist', () => {
    const input = inputAt(0.36);
    const without = evaluateDrop(
      normal,
      layout,
      createSession(normal, 0),
      input,
    );
    expect(without.result).toBe('reject');
    if (without.result === 'reject') expect(without.mistake).toBe(true);

    const withAssist = evaluateDrop(
      assisted,
      layout,
      createSession(assisted, 0),
      input,
    );
    expect(withAssist.result).toBe('snap');
    if (withAssist.result === 'snap') {
      expect(withAssist.accuracy).toBeCloseTo(1 - 0.36 / 0.4, 5);
    } else {
      throw new Error('expected snap');
    }
  });

  test('applyDrop uses the effective tolerance for snap state and accuracy', () => {
    const input = inputAt(0.36);
    const without = applyDrop(normal, layout, createSession(normal, 0), input);
    expect(without.outcome.result).toBe('reject');
    expect(without.state.snappedCount).toBe(0);
    expect(without.state.mistakes).toBe(1);

    const withAssist = applyDrop(
      assisted,
      layout,
      createSession(assisted, 0),
      input,
    );
    expect(withAssist.outcome.result).toBe('snap');
    expect(withAssist.state.snappedCount).toBe(1);
    expect(withAssist.state.mistakes).toBe(0);
    expect(withAssist.state.accuracySum).toBeCloseTo(1 - 0.36 / 0.4, 5);
  });

  test('assisted snap still rejects past its effective tolerance', () => {
    const result = evaluateDrop(
      assisted,
      layout,
      createSession(assisted, 0),
      inputAt(0.45),
    );
    expect(result.result).not.toBe('snap');
    if (result.result === 'reject') expect(result.mistake).toBe(true);
  });

  test('FlatBoard dragProximity matches engine zones and accuracy', () => {
    for (const distance of [0.3, 0.36, 0.39, 0.41, 0.45]) {
      const input = inputAt(distance);
      for (const level of [normal, assisted]) {
        const tolerance = level.tolerance ?? DEFAULT_TOLERANCE;
        const proximity = dragProximity(
          target,
          layout.targets,
          0,
          input.x,
          input.z,
          tolerance,
        );
        const engine = evaluateDrop(
          level,
          layout,
          createSession(level, 0),
          input,
        );
        expect(proximity.zone === 'own').toBe(engine.result === 'snap');
        if (engine.result === 'snap') {
          expect(proximity.accuracy).toBeCloseTo(engine.accuracy, 5);
        }
      }
    }
  });
});
