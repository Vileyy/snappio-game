import { describe, expect, test } from 'bun:test';

import {
  createDefaultProgress,
  getCompletedCount,
  getContinueLevelId,
  getNextLevelId,
  getTotalStars,
  isLevelUnlocked,
  recordLevelResult,
} from '@/game/engine/progression';
import type { LevelResult } from '@/types/game';

function result(
  levelId: number,
  overrides: Partial<LevelResult> = {},
): LevelResult {
  return {
    levelId,
    score: 500,
    stars: 2,
    moves: 6,
    mistakes: 1,
    hintsUsed: 1,
    timeMs: 30_000,
    perfect: false,
    ...overrides,
  };
}

describe('unlocking and totals', () => {
  test('level 1 starts unlocked and levels unlock sequentially', () => {
    let progress = createDefaultProgress();
    expect(progress.endlessBest).toBeUndefined();
    expect(isLevelUnlocked(progress, 1)).toBe(true);
    expect(isLevelUnlocked(progress, 2)).toBe(false);
    progress = recordLevelResult(progress, result(1));
    expect(isLevelUnlocked(progress, 2)).toBe(true);
    expect(isLevelUnlocked(progress, 3)).toBe(false);
    expect(getContinueLevelId(progress, 30)).toBe(2);
    expect(getNextLevelId(progress, 1, 30)).toBe(2);
    expect(getNextLevelId(progress, 2, 30)).toBeNull();
  });

  test('totals reflect saved levels', () => {
    let progress = createDefaultProgress();
    progress = recordLevelResult(progress, result(1, { stars: 3 }));
    progress = recordLevelResult(progress, result(2, { stars: 1 }));
    expect(getTotalStars(progress)).toBe(4);
    expect(getCompletedCount(progress)).toBe(2);
  });

  test('when every level is complete the continue id is the last level', () => {
    let progress = createDefaultProgress();
    for (let id = 1; id <= 30; id++)
      progress = recordLevelResult(progress, result(id));
    expect(getContinueLevelId(progress, 30)).toBe(30);
    expect(getNextLevelId(progress, 30, 30)).toBeNull();
  });
});

describe('recordLevelResult', () => {
  test('keeps the best stars, score, moves and time', () => {
    let progress = createDefaultProgress();
    progress = recordLevelResult(
      progress,
      result(1, { stars: 3, score: 700, moves: 5, timeMs: 20_000 }),
    );
    progress = recordLevelResult(
      progress,
      result(1, { stars: 1, score: 300, moves: 9, timeMs: 60_000 }),
    );
    const saved = progress.levels['1'];
    expect(saved.stars).toBe(3);
    expect(saved.bestScore).toBe(700);
    expect(saved.bestMoves).toBe(5);
    expect(saved.bestTimeMs).toBe(20_000);
    expect(saved.timesPlayed).toBe(2);
    expect(saved.completed).toBe(true);
  });

  test('improves bests on later runs', () => {
    let progress = createDefaultProgress();
    progress = recordLevelResult(
      progress,
      result(1, { stars: 1, score: 300, moves: 9, timeMs: 60_000 }),
    );
    progress = recordLevelResult(
      progress,
      result(1, { stars: 3, score: 800, moves: 5, timeMs: 18_000 }),
    );
    const saved = progress.levels['1'];
    expect(saved.stars).toBe(3);
    expect(saved.bestScore).toBe(800);
    expect(saved.bestMoves).toBe(5);
    expect(saved.bestTimeMs).toBe(18_000);
  });
});
