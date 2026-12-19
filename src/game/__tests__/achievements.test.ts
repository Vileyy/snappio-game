import { describe, expect, test } from 'bun:test';

import {
  ACHIEVEMENT_IDS,
  computePlayStats,
  evaluateAchievements,
  newlyUnlockedIds,
  recordAchievementUnlocks,
  unlockedAchievementIds,
} from '@/game/achievements';
import { PROGRESS_VERSION } from '@/game/constants';
import {
  createDefaultProgress,
  recordLevelResult,
} from '@/game/engine/progression';
import { parseProgress, serializeProgress } from '@/services/persistence/codec';
import type { LevelProgress, LevelResult, ProgressData } from '@/types/game';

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

function withLevels(
  entries: Record<number, Partial<LevelProgress>>,
): ProgressData {
  const levels: Record<string, LevelProgress> = {};
  for (const [id, entry] of Object.entries(entries)) {
    levels[id] = {
      completed: true,
      stars: 3,
      bestScore: 550,
      bestMoves: 5,
      bestTimeMs: 20_000,
      timesPlayed: 1,
      ...entry,
    };
  }
  return { version: PROGRESS_VERSION, levels, tutorialSeen: true };
}

function completeAll(levelCount: number, stars = 3): ProgressData {
  const entries: Record<number, Partial<LevelProgress>> = {};
  for (let id = 1; id <= levelCount; id++) entries[id] = { stars };
  return withLevels(entries);
}

describe('achievement catalog', () => {
  test('defines 8-12 unique achievements and none unlock on empty progress', () => {
    expect(ACHIEVEMENT_IDS.length).toBeGreaterThanOrEqual(8);
    expect(ACHIEVEMENT_IDS.length).toBeLessThanOrEqual(12);
    expect(new Set(ACHIEVEMENT_IDS).size).toBe(ACHIEVEMENT_IDS.length);
    expect(unlockedAchievementIds(createDefaultProgress())).toEqual([]);
    const statuses = evaluateAchievements(createDefaultProgress());
    expect(statuses).toHaveLength(ACHIEVEMENT_IDS.length);
    expect(statuses.every((s) => !s.unlocked && s.unlockedAt === null)).toBe(
      true,
    );
  });

  test('first level and 3-star achievements unlock from one clean run', () => {
    const progress = recordLevelResult(createDefaultProgress(), result(1));
    const ids = unlockedAchievementIds(progress);
    expect(ids).toContain('firstLevel');
    expect(ids).toContain('perfectRun');
    expect(ids).not.toContain('levels10');
    expect(ids).not.toContain('timeBeat');
  });

  test('completion milestones unlock at 10, 30 and 60 levels', () => {
    expect(unlockedAchievementIds(completeAll(9))).not.toContain('levels10');
    expect(unlockedAchievementIds(completeAll(10))).toContain('levels10');
    expect(unlockedAchievementIds(completeAll(29))).not.toContain('levels30');
    expect(unlockedAchievementIds(completeAll(30))).toContain('levels30');
    expect(unlockedAchievementIds(completeAll(59))).not.toContain('levels60');
    expect(unlockedAchievementIds(completeAll(60))).toContain('levels60');
  });

  test('perfect room needs all three levels at 3 stars', () => {
    const twoPerfect = withLevels({
      1: { stars: 3 },
      2: { stars: 3 },
      3: { stars: 2 },
    });
    expect(computePlayStats(twoPerfect).perfectRooms).toBe(0);
    expect(unlockedAchievementIds(twoPerfect)).not.toContain('perfectRoom');
    const perfectRoom = withLevels({
      1: { stars: 3 },
      2: { stars: 3 },
      3: { stars: 3 },
    });
    expect(computePlayStats(perfectRoom).perfectRooms).toBe(1);
    expect(unlockedAchievementIds(perfectRoom)).toContain('perfectRoom');
  });

  test('no-hint room requires every level in a room cleared without hints', () => {
    const hinted = withLevels({
      1: { noHintClear: true },
      2: { noHintClear: true },
      3: { noHintClear: false },
    });
    expect(unlockedAchievementIds(hinted)).not.toContain('noHintRoom');
    const clean = withLevels({
      1: { noHintClear: true },
      2: { noHintClear: true },
      3: { noHintClear: true },
    });
    expect(unlockedAchievementIds(clean)).toContain('noHintRoom');
  });

  test('all stamps requires every room stamped at 3 stars', () => {
    expect(unlockedAchievementIds(completeAll(69, 1))).toContain('allStamps');
    const partial = completeAll(68, 3);
    expect(unlockedAchievementIds(partial)).not.toContain('allStamps');
  });

  test('snap counter scales with replays and unlocks at 100 items', () => {
    // Level 1 has 5 items; 19 plays = 95 snaps, 20 plays = 100.
    const nineteen = withLevels({ 1: { timesPlayed: 19 } });
    const twenty = withLevels({ 1: { timesPlayed: 20 } });
    expect(computePlayStats(nineteen).snaps).toBe(95);
    expect(unlockedAchievementIds(nineteen)).not.toContain('snaps100');
    expect(computePlayStats(twenty).snaps).toBe(100);
    expect(unlockedAchievementIds(twenty)).toContain('snaps100');
  });

  test('time beat counter records beating a previous best time', () => {
    let progress = createDefaultProgress();
    progress = recordLevelResult(progress, result(1, { timeMs: 40_000 }));
    expect(computePlayStats(progress).timeBeats).toBe(0);
    expect(unlockedAchievementIds(progress)).not.toContain('timeBeat');
    // Slower or equal time is not a beat.
    progress = recordLevelResult(progress, result(1, { timeMs: 45_000 }));
    expect(computePlayStats(progress).timeBeats).toBe(0);
    progress = recordLevelResult(progress, result(1, { timeMs: 30_000 }));
    expect(computePlayStats(progress).timeBeats).toBe(1);
    expect(unlockedAchievementIds(progress)).toContain('timeBeat');
  });

  test('recorded stats accumulate hints, mistakes and perfect runs', () => {
    let progress = createDefaultProgress();
    progress = recordLevelResult(
      progress,
      result(1, { stars: 2, hintsUsed: 1, mistakes: 2 }),
    );
    progress = recordLevelResult(
      progress,
      result(2, { stars: 3, hintsUsed: 0, mistakes: 0 }),
    );
    const stats = computePlayStats(progress);
    expect(stats.hints).toBe(1);
    expect(stats.mistakes).toBe(2);
    expect(stats.perfectRuns).toBe(1);
    expect(stats.plays).toBe(2);
    expect(stats.completedLevels).toBe(2);
    expect(stats.totalStars).toBe(5);
  });

  test('noHintClear is sticky across hinted replays', () => {
    let progress = createDefaultProgress();
    progress = recordLevelResult(progress, result(1, { hintsUsed: 0 }));
    expect(progress.levels['1'].noHintClear).toBe(true);
    progress = recordLevelResult(progress, result(1, { hintsUsed: 2 }));
    expect(progress.levels['1'].noHintClear).toBe(true);
  });
});

describe('achievement unlock dates and notifications', () => {
  test('stamps first unlock timestamp once and reports newly unlocked ids', () => {
    const empty = createDefaultProgress();
    const next = recordAchievementUnlocks(
      recordLevelResult(empty, result(1)),
      1_700_000_000_000,
    );
    const ids = newlyUnlockedIds(empty, next);
    expect(ids).toContain('firstLevel');
    expect(ids).toContain('perfectRun');
    expect(next.achievementDates?.firstLevel).toBe(1_700_000_000_000);
    const status = evaluateAchievements(next).find(
      (a) => a.id === 'firstLevel',
    );
    expect(status?.unlocked).toBe(true);
    expect(status?.unlockedAt).toBe(1_700_000_000_000);

    // Stamping again is a no-op and keeps the original date.
    const again = recordAchievementUnlocks(next, 1_800_000_000_000);
    expect(again).toBe(next);
    expect(again.achievementDates?.firstLevel).toBe(1_700_000_000_000);
    expect(newlyUnlockedIds(next, again)).toEqual([]);
  });

  test('dates survive the codec and corrupt date entries are dropped', () => {
    const next = recordAchievementUnlocks(
      recordLevelResult(createDefaultProgress(), result(1)),
      1_700_000_000_000,
    );
    const parsed = parseProgress(serializeProgress(next));
    expect(parsed.achievementDates?.firstLevel).toBe(1_700_000_000_000);
    const raw = JSON.parse(serializeProgress(next));
    raw.achievementDates = { firstLevel: -5, notAnId: 123, timeBeat: 'x' };
    const sanitized = parseProgress(JSON.stringify(raw));
    expect(sanitized.achievementDates).toBeUndefined();
  });

  test('legacy saves load unchanged and old saves show no invented dates', () => {
    const legacy = parseProgress(
      JSON.stringify({
        version: PROGRESS_VERSION,
        levels: {
          1: {
            completed: true,
            stars: 3,
            bestScore: 550,
            bestMoves: 5,
            bestTimeMs: 9000,
            timesPlayed: 1,
          },
        },
        tutorialSeen: true,
      }),
    );
    expect(legacy.stats).toBeUndefined();
    expect(legacy.achievementDates).toBeUndefined();
    expect(legacy.levels['1'].noHintClear).toBeUndefined();
    const statuses = evaluateAchievements(legacy);
    expect(statuses.find((s) => s.id === 'firstLevel')?.unlocked).toBe(true);
    expect(statuses.find((s) => s.id === 'firstLevel')?.unlockedAt).toBeNull();
  });

  test('stats, noHintClear and dates round-trip through the codec defensively', () => {
    const progress = recordAchievementUnlocks(
      recordLevelResult(
        createDefaultProgress(),
        result(1, { hintsUsed: 1, mistakes: 2 }),
      ),
      1_700_000_000_000,
    );
    const parsed = parseProgress(serializeProgress(progress));
    expect(parsed.stats).toEqual({
      hints: 1,
      mistakes: 2,
      timeBeats: 0,
      perfectRuns: 1,
    });
    expect(parsed.levels['1'].noHintClear).toBeUndefined();
    const raw = JSON.parse(serializeProgress(progress));
    raw.stats = {
      hints: -3,
      mistakes: Number.NaN,
      timeBeats: 'x',
      perfectRuns: 2.6,
    };
    const sanitized = parseProgress(JSON.stringify(raw));
    expect(sanitized.stats).toEqual({
      hints: 0,
      mistakes: 0,
      timeBeats: 0,
      perfectRuns: 3,
    });
    expect(createDefaultProgress().stats).toBeUndefined();
    expect(createDefaultProgress().achievementDates).toBeUndefined();
  });
});
