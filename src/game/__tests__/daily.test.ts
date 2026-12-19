import { describe, expect, test } from 'bun:test';

import {
  DAILY_ITEM_COUNT,
  DAILY_LEVEL_ID_BASE,
  DAILY_TOLERANCE,
  createDefaultDailyProgress,
  dayNumberForDateKey,
  displayStreak,
  generateDailyLevel,
  isDailyCompleted,
  isValidDateKey,
  localDateKey,
  parseDailyProgress,
  recordDailyCompletion,
  serializeDailyProgress,
  shiftDateKey,
} from '../daily';
import { generateLevelLayout } from '@/game/levels/layout';
import { THEMES } from '@/game/levels/themes';

const DATES = [
  '2026-12-17',
  '2026-12-18',
  '2026-12-31',
  '2027-01-01',
  '2028-02-29',
];

describe('daily date keys', () => {
  test('localDateKey uses the local calendar date', () => {
    expect(localDateKey(new Date(2026, 11, 17, 23, 59))).toBe('2026-12-17');
    expect(localDateKey(new Date(2027, 0, 1, 0, 1))).toBe('2027-01-01');
  });

  test('shiftDateKey handles month, year and leap-day boundaries', () => {
    expect(shiftDateKey('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftDateKey('2028-02-28', 1)).toBe('2028-02-29');
    expect(shiftDateKey('2028-03-01', -1)).toBe('2028-02-29');
    expect(shiftDateKey('2026-12-01', -1)).toBe('2026-11-30');
  });

  test('rejects impossible date keys', () => {
    for (const bad of ['', '2026-13-01', '2026-02-30', '2026-1-1', 'abc']) {
      expect(isValidDateKey(bad)).toBe(false);
    }
    expect(() => generateDailyLevel('2026-02-30')).toThrow();
  });
});

describe('daily level generation', () => {
  test('is deterministic per date and uses a unique reserved id per day', () => {
    const ids = new Set<number>();
    for (const date of DATES) {
      const a = generateDailyLevel(date);
      const b = generateDailyLevel(date);
      expect(a).toEqual(b);
      expect(a.id).toBe(DAILY_LEVEL_ID_BASE + dayNumberForDateKey(date));
      expect(a.id).toBeGreaterThan(60);
      expect(ids.has(a.id)).toBe(false);
      ids.add(a.id);
    }
    expect(new Set(ids).size).toBe(DATES.length);
  });

  test('meets the documented item count, tolerance, theme and localized item contract', () => {
    for (let day = 0; day < 60; day++) {
      const level = generateDailyLevel(shiftDateKey('2026-12-17', day));
      expect(level.items.length).toBe(DAILY_ITEM_COUNT);
      expect(level.tolerance).toBe(DAILY_TOLERANCE);
      expect(level.twist).toBeUndefined();
      expect(THEMES[level.theme]).toBeDefined();
      expect(new Set(level.items.map((i) => i.model)).size).toBe(
        DAILY_ITEM_COUNT,
      );
      expect(new Set(level.items.map((i) => i.label)).size).toBe(
        DAILY_ITEM_COUNT,
      );
    }
  });

  test('generated daily boards keep scatter clear and inside table bounds', () => {
    for (let day = 0; day < 60; day++) {
      const level = generateDailyLevel(shiftDateKey('2026-12-17', day));
      const layout = generateLevelLayout(level);
      expect(layout.targets.length).toBe(DAILY_ITEM_COUNT);
      expect(layout.scatter.length).toBe(DAILY_ITEM_COUNT);
      for (let i = 0; i < layout.scatter.length; i++) {
        for (let j = i + 1; j < layout.scatter.length; j++) {
          const a = layout.scatter[i];
          const b = layout.scatter[j];
          const gap = Math.max(
            Math.abs(a.x - b.x) - 0.78,
            Math.abs(a.z - b.z) - 0.75,
          );
          expect(gap).toBeGreaterThan(0.08);
        }
      }
      const minTargetZ = Math.max(...layout.targets.map((t) => t.z));
      const minScatterZ = Math.min(...layout.scatter.map((s) => s.z));
      expect(minScatterZ - minTargetZ).toBeGreaterThan(0.4);
    }
  });
});

describe('daily streak and persistence', () => {
  test('same-day completion is idempotent and revisiting marks completed', () => {
    const once = recordDailyCompletion(
      createDefaultDailyProgress(),
      '2026-12-17',
    );
    expect(once.streak).toBe(1);
    expect(once.totalCompleted).toBe(1);
    expect(isDailyCompleted(once, '2026-12-17')).toBe(true);
    const twice = recordDailyCompletion(once, '2026-12-17');
    expect(twice).toEqual(once);
  });

  test('consecutive days extend the streak, gaps reset it and bestStreak persists', () => {
    let state = createDefaultDailyProgress();
    state = recordDailyCompletion(state, '2026-12-17');
    state = recordDailyCompletion(state, '2026-12-18');
    state = recordDailyCompletion(state, '2026-12-19');
    expect(state.streak).toBe(3);
    expect(state.bestStreak).toBe(3);
    expect(displayStreak(state, '2026-12-19')).toBe(3);
    expect(displayStreak(state, '2026-12-20')).toBe(3);
    expect(displayStreak(state, '2026-12-21')).toBe(0);

    state = recordDailyCompletion(state, '2026-12-21');
    expect(state.streak).toBe(1);
    expect(state.bestStreak).toBe(3);
    expect(state.totalCompleted).toBe(4);
    expect(isDailyCompleted(state, '2026-12-20')).toBe(false);
  });

  test('codec round-trips state and falls back safely on corrupt data', () => {
    let state = createDefaultDailyProgress();
    state = recordDailyCompletion(state, '2026-12-17');
    expect(parseDailyProgress(serializeDailyProgress(state))).toEqual(state);

    for (const raw of [
      null,
      undefined,
      '',
      '{bad',
      '[]',
      JSON.stringify({ version: 99 }),
    ]) {
      expect(parseDailyProgress(raw)).toEqual(createDefaultDailyProgress());
    }

    const sanitized = parseDailyProgress(
      JSON.stringify({
        version: 1,
        lastCompletedDate: '2026-13-99',
        streak: 5,
        bestStreak: -2,
        totalCompleted: Number.NaN,
      }),
    );
    expect(sanitized.lastCompletedDate).toBeNull();
    expect(sanitized.streak).toBe(0);
    expect(sanitized.bestStreak).toBe(0);
    expect(sanitized.totalCompleted).toBe(0);

    const clamped = parseDailyProgress(
      JSON.stringify({
        version: 1,
        lastCompletedDate: '2026-12-17',
        streak: 0,
        bestStreak: 0,
        totalCompleted: 0,
      }),
    );
    expect(clamped.streak).toBe(1);
    expect(clamped.bestStreak).toBe(1);
    expect(clamped.totalCompleted).toBe(1);
  });
});
