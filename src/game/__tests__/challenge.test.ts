import { describe, expect, test } from 'bun:test';

import {
  CHALLENGE_HINT_CAP,
  CHALLENGE_TIME_FLOOR_MS,
  CHALLENGE_TOLERANCE_FLOOR,
  canRequestHint,
  challengeLimitedCapacity,
  challengeTimeLimitMs,
  challengeTolerance,
  hintsRemaining,
  levelForMode,
} from '@/game/challenge';
import {
  applyDrop,
  computeResult,
  createSession,
  evaluateDrop,
  objectIdForIndex,
  requestHint,
  timeLimitMs,
} from '@/game/engine/session';
import { generateLevelLayout } from '@/game/levels/layout';
import { LEVELS, getLevelById } from '@/game/levels/levels';
import type { LevelDef } from '@/types/game';

const T0 = 1_700_000_000_000;

describe('challenge modifiers', () => {
  test('tolerance scales by 0.7 with a floor and is stable per level', () => {
    expect(challengeTolerance(0.62)).toBe(0.43);
    expect(challengeTolerance(0.52)).toBe(0.36);
    expect(challengeTolerance(0.32)).toBe(0.22);
    expect(challengeTolerance(0.2)).toBe(CHALLENGE_TOLERANCE_FLOOR);
    expect(challengeTolerance(0.1)).toBe(CHALLENGE_TOLERANCE_FLOOR);
    expect(challengeTolerance(Number.NaN)).toBe(0.43);
  });

  test('timer scales by 0.75 rounded to seconds with a 30 s floor', () => {
    expect(challengeTimeLimitMs(timeLimitMs(1))).toBe(68_000);
    expect(challengeTimeLimitMs(timeLimitMs(31))).toBe(45_000);
    expect(challengeTimeLimitMs(75_000)).toBe(56_000);
    expect(challengeTimeLimitMs(timeLimitMs(56))).toBe(CHALLENGE_TIME_FLOOR_MS);
    expect(challengeTimeLimitMs(timeLimitMs(69))).toBe(30_000);
    expect(challengeTimeLimitMs(0)).toBe(0);
    expect(challengeTimeLimitMs(Number.NaN)).toBe(0);
  });

  test('levelForMode returns the same level in Normal and only tightens tolerance in Challenge', () => {
    for (const level of LEVELS) {
      expect(levelForMode(level, false)).toBe(level);
      const challenged = levelForMode(level, true);
      expect(challenged.id).toBe(level.id);
      expect(challenged.items).toBe(level.items);
      const capacity = challengeLimitedCapacity(level);
      expect(challenged.twist).toEqual(
        capacity === null ? level.twist : { kind: 'limited', capacity },
      );
      expect(challenged.tolerance).toBe(
        challengeTolerance(level.tolerance ?? 0.62),
      );
      expect(challenged.tolerance!).toBeGreaterThanOrEqual(
        CHALLENGE_TOLERANCE_FLOOR,
      );
    }
  });

  test('Challenge adds limited-tray only to every 4th late level without a twist', () => {
    const late = getLevelById(54) as LevelDef;
    expect(late.twist).toBeUndefined();
    expect(challengeLimitedCapacity(late)).toBe(3);
    expect(levelForMode(late, true).twist).toEqual({
      kind: 'limited',
      capacity: 3,
    });
    expect(challengeLimitedCapacity(getLevelById(58) as LevelDef)).toBe(2);
    expect(challengeLimitedCapacity(getLevelById(34) as LevelDef)).toBeNull();
    expect(challengeLimitedCapacity(getLevelById(30) as LevelDef)).toBeNull();
    let limitedCount = 0;
    for (const level of LEVELS) {
      if (levelForMode(level, true).twist?.kind === 'limited')
        limitedCount += 1;
    }
    expect(limitedCount).toBeGreaterThan(0);
    expect(limitedCount).toBeLessThan(10);
  });

  test('hint cap allows two hints in Challenge and unlimited in Normal', () => {
    expect(CHALLENGE_HINT_CAP).toBe(2);
    expect(canRequestHint(0, true)).toBe(true);
    expect(canRequestHint(1, true)).toBe(true);
    expect(canRequestHint(2, true)).toBe(false);
    expect(canRequestHint(3, true)).toBe(false);
    expect(canRequestHint(99, false)).toBe(true);
    expect(hintsRemaining(0, true)).toBe(2);
    expect(hintsRemaining(2, true)).toBe(0);
    expect(hintsRemaining(99, false)).toBe(Number.POSITIVE_INFINITY);
  });
});

describe('challenge gameplay equivalence', () => {
  const level = getLevelById(1) as LevelDef;
  const layout = generateLevelLayout(level);

  test('Normal tolerance accepts a drop that Challenge rejects as a mistake', () => {
    const state = createSession(level, T0);
    const target = layout.targets[0];
    // 0.50 away: inside Normal 0.62, outside Challenge 0.43.
    const offset = 0.5;
    const normal = evaluateDrop(level, layout, state, {
      objectId: objectIdForIndex(0),
      x: target.x + offset,
      z: target.z,
    });
    expect(normal.result).toBe('snap');

    const challenged = levelForMode(level, true);
    const hard = applyDrop(challenged, layout, state, {
      objectId: objectIdForIndex(0),
      x: target.x + offset,
      z: target.z,
    });
    expect(hard.outcome.result).toBe('reject');
    if (hard.outcome.result === 'reject')
      expect(hard.outcome.mistake).toBe(true);
    expect(hard.state.snappedCount).toBe(0);
    expect(hard.state.mistakes).toBe(1);
  });

  test('Challenge keeps star table and scoring math identical on a clean run', () => {
    const challenged = levelForMode(level, true);
    let state = createSession(challenged, T0);
    for (let i = 0; i < challenged.items.length; i++) {
      const target = layout.targets[i];
      state = applyDrop(
        challenged,
        layout,
        state,
        {
          objectId: objectIdForIndex(i),
          x: target.x,
          z: target.z,
        },
        T0 + 10_000,
      ).state;
    }
    const result = computeResult(state, challenged, T0 + 10_000);
    expect(result.stars).toBe(3);
    expect(result.score).toBe(challenged.items.length * 100 + 60);
    expect(result.timeMs).toBe(10_000);
  });

  test('hint cap rejects the third hint without counting it', () => {
    const state = createSession(level, T0);
    let hints = 0;
    let current = state;
    for (let i = 0; i < 2; i++) {
      if (canRequestHint(current.hintsUsed, true)) {
        const res = requestHint(current, objectIdForIndex(i));
        current = res.state;
        expectingHint(res.hint);
        hints += 1;
      }
    }
    expect(hints).toBe(2);
    expect(current.hintsUsed).toBe(2);
    // Third attempt is blocked by the pure guard: state is untouched.
    expect(canRequestHint(current.hintsUsed, true)).toBe(false);
    expect(current.hintsUsed).toBe(2);
    expect(hintsRemaining(current.hintsUsed, true)).toBe(0);
  });
});

function expectingHint(hint: { objectId: string } | null): void {
  expect(hint).not.toBeNull();
}
