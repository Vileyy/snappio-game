import { describe, expect, test } from 'bun:test';

import {
  DAILY_LEVEL_ID_BASE,
  DAILY_MAX_DISTRACTORS,
  DAILY_TOLERANCE,
  DAILY_TIME_LIMIT_MS,
  createDefaultDailyProgress,
  dailyDifficultyFor,
  dailyDistractorCount,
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
import { generateLevelLayout, levelDistractors } from '@/game/levels/layout';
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

  test('meets the documented per-day difficulty, item count and tolerance contract', () => {
    for (let day = 0; day < 60; day++) {
      const date = shiftDateKey('2026-12-17', day);
      const expected = dailyDifficultyFor(date);
      const level = generateDailyLevel(date);
      expect(expected.itemCount === 7 || expected.itemCount === 8).toBe(true);
      expect(level.items.length).toBe(expected.itemCount);
      expect(level.tolerance).toBe(expected.tolerance);
      expect(level.timeLimitMs).toBe(expected.timeLimitMs);
      const spares = levelDistractors(level);
      expect(spares.length).toBe(expected.distractorCount);
      expect(level.items.length + spares.length).toBeLessThanOrEqual(10);
      const models = new Set(level.items.map((i) => i.model));
      const labels = new Set(level.items.map((i) => i.label));
      for (const spare of spares) {
        expect(models.has(spare.model)).toBe(false);
        expect(labels.has(spare.label)).toBe(false);
        models.add(spare.model);
        labels.add(spare.label);
      }
      if (expected.distractorCount === 0) {
        expect(level.distractors).toBeUndefined();
      } else {
        expect(level.distractors).toEqual(spares);
      }
      if (expected.tier >= 3) {
        expect(level.twist).toEqual({ kind: 'limited', capacity: 2 });
      } else {
        expect(level.twist).toBeUndefined();
      }
      expect(THEMES[level.theme]).toBeDefined();
      expect(new Set(level.items.map((i) => i.model)).size).toBe(
        level.items.length,
      );
      expect(new Set(level.items.map((i) => i.label)).size).toBe(
        level.items.length,
      );
    }
  });

  test('daily spares follow the documented tier curve and stay deterministic', () => {
    expect(DAILY_MAX_DISTRACTORS).toBe(2);
    expect([0, 1, 2, 3, 4].map(dailyDistractorCount)).toEqual([0, 0, 1, 2, 2]);
    expect(dailyDistractorCount(9)).toBe(2);
    expect(dailyDistractorCount(-1)).toBe(0);
    expect(dailyDistractorCount(Number.NaN)).toBe(0);

    // Thu/Fri calm (tiers 0–1) stay 1:1; weekend tier 2 adds 1; harder adds 2.
    expect(levelDistractors(generateDailyLevel('2026-12-17'))).toHaveLength(0);
    expect(levelDistractors(generateDailyLevel('2026-12-18'))).toHaveLength(0);
    expect(levelDistractors(generateDailyLevel('2026-12-19'))).toHaveLength(1);
    const hardWeekday = generateDailyLevel('2026-12-17', {
      streak: 6,
      hard: true,
    });
    expect(hardWeekday.distractors).toHaveLength(2);
    expect(generateDailyLevel('2026-12-17', { streak: 6, hard: true })).toEqual(
      hardWeekday,
    );
    const weekendHard = generateDailyLevel('2026-12-19', {
      streak: 99,
      hard: true,
    });
    expect(weekendHard.distractors).toHaveLength(2);
    expect(weekendHard.items.length + weekendHard.distractors!.length).toBe(10);
  });

  test('weekday, streak and hard toggle escalate difficulty deterministically', () => {
    // 2026-12-17 Thu, 12-18 Fri, 12-19 Sat, 12-20 Sun, 12-21 Mon.
    expect(dailyDifficultyFor('2026-12-17')).toEqual({
      tier: 0,
      itemCount: 7,
      distractorCount: 0,
      tolerance: DAILY_TOLERANCE,
      timeLimitMs: DAILY_TIME_LIMIT_MS,
    });
    const friday = dailyDifficultyFor('2026-12-18');
    expect(friday.tier).toBe(1);
    expect(friday.tolerance).toBe(0.5);
    expect(friday.timeLimitMs).toBe(72_000);
    const saturday = dailyDifficultyFor('2026-12-19');
    expect(saturday.tier).toBe(2);
    expect(saturday.itemCount).toBe(8);
    expect(saturday.tolerance).toBe(0.48);
    expect(saturday.timeLimitMs).toBe(69_000);
    expect(dailyDifficultyFor('2026-12-20').tier).toBe(2);
    expect(dailyDifficultyFor('2026-12-21').tier).toBe(0);

    // Streak adds one tier per 3 days (max 2); hard adds one; capped at tier 4.
    expect(dailyDifficultyFor('2026-12-17', { streak: 2 }).tier).toBe(0);
    expect(dailyDifficultyFor('2026-12-17', { streak: 3 }).tier).toBe(1);
    expect(dailyDifficultyFor('2026-12-17', { streak: 6 }).tier).toBe(2);
    expect(dailyDifficultyFor('2026-12-17', { streak: 99 }).tier).toBe(2);
    expect(dailyDifficultyFor('2026-12-17', { hard: true }).tier).toBe(1);
    expect(
      dailyDifficultyFor('2026-12-17', { streak: 99, hard: true }),
    ).toEqual({
      tier: 3,
      itemCount: 8,
      distractorCount: 2,
      tolerance: 0.46,
      timeLimitMs: 66_000,
    });
    // Weekend + max streak + hard caps at tier 4.
    expect(
      dailyDifficultyFor('2026-12-19', { streak: 99, hard: true }),
    ).toEqual({
      tier: 4,
      itemCount: 8,
      distractorCount: 2,
      tolerance: 0.44,
      timeLimitMs: 63_000,
    });
    expect(dailyDifficultyFor('2026-12-17', { streak: -5 }).tier).toBe(0);

    const hardLevel = generateDailyLevel('2026-12-17', { hard: true });
    expect(hardLevel.tolerance).toBe(0.5);
    expect(hardLevel.timeLimitMs).toBe(72_000);
    expect(generateDailyLevel('2026-12-17', { hard: true })).toEqual(hardLevel);
    expect(generateDailyLevel('2026-12-17', { hard: true }).items.length).toBe(
      7,
    );
  });

  test('generated daily boards keep scatter clear and inside table bounds under harder rules', () => {
    for (let day = 0; day < 60; day++) {
      const level = generateDailyLevel(shiftDateKey('2026-12-17', day), {
        streak: 30,
        hard: day % 2 === 0,
      });
      const layout = generateLevelLayout(level);
      expect(layout.targets.length).toBe(level.items.length);
      expect(layout.scatter.length).toBe(
        level.items.length + levelDistractors(level).length,
      );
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
