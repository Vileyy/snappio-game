import { describe, expect, test } from 'bun:test';

import { PROGRESS_VERSION } from '@/game/constants';
import {
  DAILY_GOAL_POOL,
  dailyGoalsForDate,
  ensureDailyGoals,
  evaluateDailyGoals,
  parseDailyGoalState,
  recordDailyGoalLevel,
  recordDailyTidyGoal,
} from '@/game/daily-goals';
import {
  createDefaultProgress,
  recordLevelResult,
} from '@/game/engine/progression';
import { parseProgress, serializeProgress } from '@/services/persistence/codec';
import type { LevelResult, ProgressData } from '@/types/game';

function result(
  levelId: number,
  overrides: Partial<LevelResult> = {},
): LevelResult {
  return {
    levelId,
    score: 550,
    stars: 3,
    moves: 5,
    mistakes: 0,
    hintsUsed: 0,
    timeMs: 20_000,
    perfect: true,
    ...overrides,
  };
}

function applyLevel(
  progress: ProgressData,
  res: LevelResult,
  dateKey: string,
): ProgressData {
  const recorded = recordLevelResult(progress, res);
  return recordDailyGoalLevel(progress, recorded, res, dateKey);
}

describe('daily goals generator', () => {
  test('picks 3 deterministic distinct goals per date from the documented pool', () => {
    const a = dailyGoalsForDate('2026-12-19');
    expect(a).toEqual(dailyGoalsForDate('2026-12-19'));
    expect(a).toHaveLength(3);
    expect(new Set(a.map((g) => g.id)).size).toBe(3);
    for (const goal of a) {
      expect(DAILY_GOAL_POOL).toContainEqual(goal);
      expect(goal.target).toBeGreaterThan(0);
    }
    expect(() => dailyGoalsForDate('bad')).toThrow();
    // Selection rotates across dates.
    const variants = new Set(
      [
        '2026-12-14',
        '2026-12-15',
        '2026-12-16',
        '2026-12-17',
        '2026-12-18',
      ].map((d) =>
        dailyGoalsForDate(d)
          .map((g) => g.id)
          .join(','),
      ),
    );
    expect(variants.size).toBeGreaterThan(1);
  });

  test('empty progress starts every goal at zero and not done', () => {
    const statuses = evaluateDailyGoals(createDefaultProgress(), '2026-12-19');
    expect(statuses).toHaveLength(3);
    expect(statuses.every((s) => s.current === 0 && !s.done)).toBe(true);
    expect(statuses.map((s) => s.id)).toEqual(
      dailyGoalsForDate('2026-12-19').map((g) => g.id),
    );
  });

  test('counters drive completion for every pool goal', () => {
    const progress: ProgressData = {
      ...createDefaultProgress(),
      dailyGoals: {
        dateKey: '2026-12-19',
        counters: { daily: 1, stars: 3, levels: 2, snaps: 20, stamps: 1 },
      },
    };
    const statuses = evaluateDailyGoals(progress, '2026-12-19');
    expect(statuses.every((s) => s.done)).toBe(true);
    const partial: ProgressData = {
      ...progress,
      dailyGoals: {
        dateKey: '2026-12-19',
        counters: { daily: 0, stars: 2, levels: 1, snaps: 19, stamps: 0 },
      },
    };
    for (const s of evaluateDailyGoals(partial, '2026-12-19')) {
      expect(s.done).toBe(false);
    }
  });
});

describe('daily goal updates and rollover', () => {
  const date = '2026-12-19';

  test('level completions accumulate stars, levels, snapped items and new stamps', () => {
    let progress = createDefaultProgress();
    progress = applyLevel(progress, result(1), date);
    expect(progress.dailyGoals).toEqual({
      dateKey: date,
      counters: { daily: 0, stars: 3, levels: 1, snaps: 5, stamps: 0 },
    });
    // Completing levels 2 and 3 completes the first room -> 1 new stamp.
    progress = applyLevel(progress, result(2, { stars: 1 }), date);
    progress = applyLevel(progress, result(3, { stars: 2 }), date);
    expect(progress.dailyGoals?.counters).toEqual({
      daily: 0,
      stars: 6,
      levels: 3,
      snaps: 5 + 6 + 8,
      stamps: 1,
    });
    // Replay adds snaps/stars but not a duplicate stamp.
    const before = progress;
    progress = applyLevel(progress, result(1, { stars: 0 }), date);
    expect(progress.dailyGoals?.counters.snaps).toBe(
      before.dailyGoals!.counters.snaps + 5,
    );
    expect(progress.dailyGoals?.counters.stamps).toBe(1);
  });

  test('Daily Tidy completion marks the daily counter idempotently', () => {
    const start = createDefaultProgress();
    const once = recordDailyTidyGoal(start, date);
    expect(once.dailyGoals?.counters.daily).toBe(1);
    expect(recordDailyTidyGoal(once, date)).toBe(once);
    expect(recordDailyTidyGoal(start, 'bad')).toBe(start);
  });

  test('a new date resets counters and keeps evaluation stable within the day', () => {
    let progress = createDefaultProgress();
    progress = applyLevel(progress, result(1), date);
    expect(evaluateDailyGoals(progress, date)).toEqual(
      evaluateDailyGoals(progress, date),
    );
    const nextDay = '2026-12-20';
    expect(
      evaluateDailyGoals(progress, nextDay).every(
        (s) => s.current === 0 && !s.done,
      ),
    ).toBe(true);
    const reset = ensureDailyGoals(progress, nextDay, { dailyDone: false });
    expect(reset.dailyGoals).toEqual({
      dateKey: nextDay,
      counters: { daily: 0, stars: 0, levels: 0, snaps: 0, stamps: 0 },
    });
    expect(ensureDailyGoals(reset, nextDay, { dailyDone: false })).toBe(reset);
    const dailyDone = ensureDailyGoals(reset, nextDay, { dailyDone: true });
    expect(dailyDone.dailyGoals?.counters.daily).toBe(1);
    // Old-day events never leak into the new day.
    const late = applyLevel(dailyDone, result(1), nextDay);
    expect(late.dailyGoals?.dateKey).toBe(nextDay);
    expect(late.dailyGoals?.counters.levels).toBe(1);
  });

  test('invalid date keys are ignored by mutators', () => {
    const p = createDefaultProgress();
    expect(ensureDailyGoals(p, 'bad')).toBe(p);
    expect(recordDailyGoalLevel(p, p, result(1), 'bad')).toBe(p);
    expect(recordDailyTidyGoal(p, 'bad')).toBe(p);
  });
});

describe('daily goal persistence', () => {
  test('round-trips additive dailyGoals and legacy saves stay unchanged', () => {
    let progress = recordDailyTidyGoal(createDefaultProgress(), '2026-12-19');
    progress = applyLevel(progress, result(1), '2026-12-19');
    const parsed = parseProgress(serializeProgress(progress));
    expect(parsed.dailyGoals).toEqual(progress.dailyGoals);

    const legacy = parseProgress(
      JSON.stringify({
        version: PROGRESS_VERSION,
        levels: { '1': { completed: true, stars: 3 } },
        tutorialSeen: true,
      }),
    );
    expect(legacy.dailyGoals).toBeUndefined();
    expect(createDefaultProgress().dailyGoals).toBeUndefined();
  });

  test('sanitizes corrupt daily goal payloads defensively', () => {
    expect(parseDailyGoalState(null)).toBeNull();
    expect(parseDailyGoalState({ dateKey: 'bad' })).toBeNull();
    expect(
      parseDailyGoalState({
        dateKey: '2026-12-19',
        counters: {
          daily: 9,
          stars: -3,
          levels: 2.7,
          snaps: 'x',
          stamps: Number.POSITIVE_INFINITY,
        },
      }),
    ).toEqual({
      dateKey: '2026-12-19',
      counters: { daily: 1, stars: 0, levels: 3, snaps: 0, stamps: 0 },
    });
    const corrupt = parseProgress(
      JSON.stringify({
        version: PROGRESS_VERSION,
        levels: {},
        dailyGoals: { dateKey: 'nope' },
      }),
    );
    expect(corrupt.dailyGoals).toBeUndefined();
  });
});
