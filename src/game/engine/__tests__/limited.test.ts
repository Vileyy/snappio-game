import { describe, expect, test } from 'bun:test';

import { levelForMode } from '@/game/challenge';
import { generateDailyLevel } from '@/game/daily';
import { generateEndlessTray } from '@/game/endless';
import { generateLevelLayout, levelDistractors } from '@/game/levels/layout';
import { LEVELS } from '@/game/levels/levels';
import type { LevelDef } from '@/types/game';

import {
  activeLimitedSlots,
  applyDrop,
  computeResult,
  createSession,
  evaluateDrop,
  isLimitedTwist,
  limitedCapacity,
  objectIdForIndex,
  requestHint,
} from '../session';

const T0 = 1_700_000_000_000;

function limitedLevel(count = 5, capacity = 2): LevelDef {
  return {
    id: 900,
    name: 'Limited Test',
    theme: 'study',
    difficulty: 2,
    twist: { kind: 'limited', capacity },
    items: Array.from({ length: count }, (_, i) => ({
      model: 'pencil',
      label: `Pencil ${i + 1}`,
    })) as LevelDef['items'],
  };
}

describe('limited-tray twist', () => {
  const level = limitedLevel();
  const layout = generateLevelLayout(level);

  test('sanity: capacity sanitized, twist predicate and open batch window', () => {
    expect(isLimitedTwist(level)).toBe(true);
    expect(limitedCapacity(level)).toBe(2);
    expect(limitedCapacity({ twist: { kind: 'limited', capacity: 0 } })).toBe(
      1,
    );
    expect(
      limitedCapacity({ twist: { kind: 'limited', capacity: Number.NaN } }),
    ).toBe(2);
    expect(limitedCapacity({ twist: { kind: 'order' } })).toBeNull();
    const state = createSession(level, T0);
    expect(activeLimitedSlots(level, state.placed)).toEqual([0, 1]);
    expect(
      activeLimitedSlots(level, {
        [objectIdForIndex(0)]: true,
        [objectIdForIndex(1)]: true,
      }),
    ).toEqual([2, 3]);
    const all = Object.fromEntries(
      Array.from({ length: 5 }, (_, i) => [objectIdForIndex(i), true as const]),
    );
    expect(activeLimitedSlots(level, all)).toEqual([]);
  });

  test('accepts any order inside the open batch and opens the next batch', () => {
    let state = createSession(level, T0);
    // Slot 1 is open even before slot 0.
    const first = applyDrop(level, layout, state, {
      objectId: objectIdForIndex(1),
      x: layout.targets[1].x,
      z: layout.targets[1].z,
    });
    expect(first.outcome.result).toBe('snap');
    state = first.state;
    expect(activeLimitedSlots(level, state.placed)).toEqual([0, 1]);
    state = applyDrop(level, layout, state, {
      objectId: objectIdForIndex(0),
      x: layout.targets[0].x,
      z: layout.targets[0].z,
    }).state;
    expect(activeLimitedSlots(level, state.placed)).toEqual([2, 3]);
  });

  test('rejects a locked slot as a mistake and leaves state unchanged', () => {
    const state = createSession(level, T0);
    const locked = evaluateDrop(level, layout, state, {
      objectId: objectIdForIndex(2),
      x: layout.targets[2].x,
      z: layout.targets[2].z,
    });
    expect(locked.result).toBe('reject');
    if (locked.result === 'reject') {
      expect(locked.mistake).toBe(true);
      expect(locked.wrongTargetId).toBe('slot-2');
    }
    const applied = applyDrop(level, layout, state, {
      objectId: objectIdForIndex(2),
      x: layout.targets[2].x,
      z: layout.targets[2].z,
    });
    expect(applied.outcome.result).toBe('reject');
    expect(applied.state.snappedCount).toBe(0);
    expect(applied.state.mistakes).toBe(1);
  });

  test('capacity 1 behaves like strict slot order', () => {
    const cap1 = limitedLevel(4, 1);
    const l1 = generateLevelLayout(cap1);
    let state = createSession(cap1, T0);
    expect(
      evaluateDrop(cap1, l1, state, {
        objectId: objectIdForIndex(1),
        x: l1.targets[1].x,
        z: l1.targets[1].z,
      }).result,
    ).toBe('reject');
    for (let i = 0; i < 4; i++) {
      const res = applyDrop(cap1, l1, state, {
        objectId: objectIdForIndex(i),
        x: l1.targets[i].x,
        z: l1.targets[i].z,
      });
      expect(res.outcome.result).toBe('snap');
      state = res.state;
    }
    expect(state.status).toBe('completed');
  });

  test('hints only point at open-batch items and ignore a locked selection', () => {
    const state = createSession(level, T0);
    const lockedPreferred = requestHint(
      state,
      objectIdForIndex(4),
      false,
      false,
      level,
    );
    expect(lockedPreferred.hint?.objectId).toBe(objectIdForIndex(0));
    const openPreferred = requestHint(
      state,
      objectIdForIndex(1),
      false,
      false,
      level,
    );
    expect(openPreferred.hint?.objectId).toBe(objectIdForIndex(1));
    expect(openPreferred.hint?.targetId).toBe('slot-1');
  });

  test('scoring and stars match normal play after clearing all batches', () => {
    let state = createSession(level, T0);
    for (let i = 0; i < 5; i++) {
      state = applyDrop(level, layout, state, {
        objectId: objectIdForIndex(i),
        x: layout.targets[i].x,
        z: layout.targets[i].z,
      }).state;
    }
    expect(state.status).toBe('completed');
    const result = computeResult(state, level, T0 + 10_000);
    expect(result.stars).toBe(3);
    expect(result.score).toBe(5 * 100 + 60);
  });

  test('non-limited levels keep unlimited slots', () => {
    const plain = { ...level, twist: undefined };
    expect(activeLimitedSlots(plain, {})).toEqual([]);
    expect(
      evaluateDrop(plain, layout, createSession(plain, T0), {
        objectId: objectIdForIndex(4),
        x: layout.targets[4].x,
        z: layout.targets[4].z,
      }).result,
    ).toBe('snap');
  });
});

describe('limited-tray layout clearance', () => {
  test('challenge, daily and endless limited trays keep layouts valid', () => {
    const generated: LevelDef[] = [];
    for (const level of LEVELS) {
      const modeLevel = levelForMode(level, true);
      if (isLimitedTwist(modeLevel)) generated.push(modeLevel);
    }
    generated.push(
      generateDailyLevel('2026-12-19', { streak: 99, hard: true }),
    );
    for (let tray = 6; tray < 16; tray++) {
      const endless = generateEndlessTray(123, tray);
      expect(isLimitedTwist(endless)).toBe(true);
      generated.push(endless);
    }
    expect(generated.length).toBeGreaterThan(10);
    for (const level of generated) {
      expect(level.items.length).toBeGreaterThanOrEqual(5);
      const layout = generateLevelLayout(level);
      expect(layout.targets).toHaveLength(level.items.length);
      expect(layout.scatter).toHaveLength(
        level.items.length + levelDistractors(level).length,
      );
      for (let i = 0; i < layout.targets.length; i++) {
        for (let j = i + 1; j < layout.targets.length; j++) {
          const distance = Math.hypot(
            layout.targets[i].x - layout.targets[j].x,
            layout.targets[i].z - layout.targets[j].z,
          );
          expect(distance).toBeGreaterThan((level.tolerance ?? 0.62) * 1.2);
        }
      }
      const maxTargetZ = Math.max(...layout.targets.map((t) => t.z));
      const minScatterZ = Math.min(...layout.scatter.map((s) => s.z));
      expect(minScatterZ - maxTargetZ).toBeGreaterThan(0.4);
    }
  });
});
