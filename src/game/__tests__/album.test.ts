import { describe, expect, test } from 'bun:test';

import { PROGRESS_VERSION } from '@/game/constants';
import { createDefaultProgress } from '@/game/engine/progression';
import { parseProgress } from '@/services/persistence/codec';
import type { LevelProgress, ProgressData } from '@/types/game';

import { buildAlbum, summarizeAlbum } from '../album';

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

describe('tidy album', () => {
  test('shows all 23 rooms locked and unstamped on empty progress', () => {
    const entries = buildAlbum(createDefaultProgress());
    expect(entries.length).toBe(23);
    expect(entries.every((e) => !e.stampEarned)).toBe(true);
    expect(entries[0].unlocked).toBe(true);
    expect(entries[1].unlocked).toBe(false);
    expect(entries.every((e) => e.blurb.length > 0 && e.maxStars === 9)).toBe(
      true,
    );
    expect(summarizeAlbum(entries)).toEqual({
      stamps: 0,
      total: 23,
      nextThemeId: 'study',
    });
  });

  test('partial room progress tracks count and stars without a stamp', () => {
    const entries = buildAlbum(
      withLevels({ 1: completed(3), 2: completed(2) }),
    );
    const study = entries[0];
    expect(study.completedCount).toBe(2);
    expect(study.stars).toBe(5);
    expect(study.stampEarned).toBe(false);
    expect(summarizeAlbum(entries)).toEqual({
      stamps: 0,
      total: 23,
      nextThemeId: 'study',
    });
  });

  test('awarding a stamp requires all 3 levels completed with at least 1 star', () => {
    const zeroStar = buildAlbum(
      withLevels({ 1: completed(3), 2: completed(3), 3: completed(0) }),
    );
    expect(zeroStar[0].completedCount).toBe(3);
    expect(zeroStar[0].stampEarned).toBe(false);

    const earned = buildAlbum(
      withLevels({ 1: completed(3), 2: completed(3), 3: completed(1) }),
    );
    expect(earned[0].stampEarned).toBe(true);
    expect(summarizeAlbum(earned)).toEqual({
      stamps: 1,
      total: 23,
      nextThemeId: 'bedroom',
    });
  });

  test('full 69-level progress earns every stamp and clears the next-goal hint', () => {
    const all: Record<number, LevelProgress> = {};
    for (let id = 1; id <= 69; id++) all[id] = completed(3);
    const entries = buildAlbum(withLevels(all));
    expect(
      entries.every(
        (e) =>
          e.stampEarned &&
          e.unlocked &&
          e.completedCount === 3 &&
          e.stars === 9,
      ),
    ).toBe(true);
    expect(summarizeAlbum(entries)).toEqual({
      stamps: 23,
      total: 23,
      nextThemeId: null,
    });
  });

  test('corrupt saved progress falls back to an empty album via parseProgress', () => {
    const progress = parseProgress('{corrupt');
    const entries = buildAlbum(progress);
    expect(entries.length).toBe(23);
    expect(summarizeAlbum(entries).stamps).toBe(0);
    expect(
      parseProgress(
        JSON.stringify({ version: 99, levels: { 1: completed(3) } }),
      ).levels,
    ).toEqual({});
  });

  test('clamps non-finite or out-of-range star values instead of poisoning totals', () => {
    const entries = buildAlbum(
      withLevels({
        1: { ...completed(9), stars: 9 },
        2: { ...completed(1), stars: Number.NaN },
        3: { ...completed(1), stars: -4 },
      }),
    );
    expect(entries[0].stars).toBe(3);
    expect(Number.isFinite(entries[0].stars)).toBe(true);
  });
});
