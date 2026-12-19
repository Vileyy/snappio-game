import { describe, expect, test } from 'bun:test';

import { PROGRESS_VERSION } from '@/game/constants';
import {
  createDefaultProgress,
  isLevelUnlocked,
} from '@/game/engine/progression';
import { LEVELS } from '@/game/levels/levels';
import { THEMES } from '@/game/levels/themes';
import type { LevelProgress, ProgressData } from '@/types/game';

import { buildLevelChapters } from '../chapters';

function completed(stars: number): LevelProgress {
  return {
    completed: true,
    stars,
    bestScore: 900,
    bestMoves: 5,
    bestTimeMs: 20_000,
    timesPlayed: 1,
  };
}

function withLevels(entries: Record<number, LevelProgress>): ProgressData {
  const levels: Record<string, LevelProgress> = {};
  for (const [id, progress] of Object.entries(entries)) levels[id] = progress;
  return { version: PROGRESS_VERSION, levels };
}

describe('level chapters', () => {
  test('builds 23 themed chapters in theme order with all 69 levels', () => {
    const chapters = buildLevelChapters(createDefaultProgress());
    const themeIds = Object.keys(THEMES);
    expect(chapters.length).toBe(23);
    expect(chapters.map((c) => c.themeId)).toEqual(
      themeIds as (keyof typeof THEMES)[],
    );
    expect(chapters.map((c) => c.name)).toEqual(
      themeIds.map((id) => THEMES[id as keyof typeof THEMES].name),
    );

    const ids = chapters.flatMap((c) => c.levels.map((l) => l.id));
    expect(ids).toEqual(Array.from({ length: 69 }, (_, i) => i + 1));
    for (const chapter of chapters) {
      expect(chapter.levels.length).toBe(3);
      expect(chapter.levels.every((l) => l.theme === chapter.themeId)).toBe(
        true,
      );
      expect(chapter.maxStars).toBe(9);
    }
  });

  test('empty progress unlocks only Study Desk and has zero totals', () => {
    const chapters = buildLevelChapters(createDefaultProgress());
    expect(chapters[0].unlocked).toBe(true);
    expect(chapters.slice(1).every((c) => !c.unlocked)).toBe(true);
    for (const chapter of chapters) {
      expect(chapter.completedCount).toBe(0);
      expect(chapter.stars).toBe(0);
      expect(chapter.complete).toBe(false);
    }
  });

  test('sums completion and stars per room and ignores uncounted entries', () => {
    const progress = withLevels({
      1: completed(3),
      2: completed(2),
      3: completed(1),
      4: completed(2),
      6: completed(3),
    });
    const chapters = buildLevelChapters(progress);
    const study = chapters[0];
    expect(study.completedCount).toBe(3);
    expect(study.stars).toBe(6);
    expect(study.complete).toBe(true);
    const bedroom = chapters[1];
    expect(bedroom.completedCount).toBe(2);
    expect(bedroom.stars).toBe(5);
    expect(bedroom.complete).toBe(false);
    expect(bedroom.unlocked).toBe(isLevelUnlocked(progress, 4));
  });

  test('clamps out-of-range stars when summing', () => {
    const progress = withLevels({
      1: { ...completed(9), stars: 9 },
      2: { ...completed(-2), stars: -2 },
    });
    const study = buildLevelChapters(progress)[0];
    expect(study.stars).toBe(3);
    expect(study.completedCount).toBe(2);
  });

  test('chapter unlock follows the sequential level boundary', () => {
    const afterTwo = withLevels({ 1: completed(3), 2: completed(3) });
    const chaptersAfterTwo = buildLevelChapters(afterTwo);
    expect(chaptersAfterTwo[0].unlocked).toBe(true);
    expect(chaptersAfterTwo[1].unlocked).toBe(false);
    expect(isLevelUnlocked(afterTwo, 4)).toBe(false);

    const afterThree = withLevels({
      1: completed(3),
      2: completed(3),
      3: completed(2),
    });
    const chaptersAfterThree = buildLevelChapters(afterThree);
    expect(chaptersAfterThree[0].complete).toBe(true);
    expect(chaptersAfterThree[1].unlocked).toBe(true);
    expect(isLevelUnlocked(afterThree, 4)).toBe(true);
    expect(chaptersAfterThree[2].unlocked).toBe(false);
  });

  test('accepts a custom level list without inventing empty chapters', () => {
    const sample = LEVELS.filter(
      (l) => l.theme === 'study' || l.theme === 'cafe',
    );
    const chapters = buildLevelChapters(
      withLevels({ 1: completed(3) }),
      sample,
    );
    expect(chapters.map((c) => c.themeId)).toEqual(['study', 'cafe']);
    expect(chapters[1].levels.map((l) => l.id)).toEqual([37, 38, 39]);
  });
});
