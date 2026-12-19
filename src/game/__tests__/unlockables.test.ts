import { describe, expect, test } from 'bun:test';

import { PROGRESS_VERSION } from '@/game/constants';
import { createDefaultProgress } from '@/game/engine/progression';
import {
  PALETTES,
  STICKERS,
  isPaletteUnlocked,
  isStickerUnlocked,
  paletteDef,
  resolveTrayPalette,
  selectPalette,
  selectSticker,
  stickerDef,
  unlockStats,
} from '@/game/unlockables';
import { parseProgress, serializeProgress } from '@/services/persistence/codec';
import type { LevelProgress, ProgressData } from '@/types/game';

function progressWith(
  entries: Record<number, Partial<LevelProgress>>,
): ProgressData {
  const levels: Record<string, LevelProgress> = {};
  for (const [id, entry] of Object.entries(entries)) {
    levels[id] = {
      completed: true,
      stars: 3,
      bestScore: 100,
      bestMoves: 5,
      bestTimeMs: 1000,
      timesPlayed: 1,
      ...entry,
    };
  }
  return { version: PROGRESS_VERSION, levels, tutorialSeen: true };
}

function everyLevel(starCount: number): ProgressData {
  const entries: Record<number, Partial<LevelProgress>> = {};
  for (let id = 1; id <= 69; id++) entries[id] = { stars: starCount };
  return progressWith(entries);
}

describe('unlockables catalog and derivation', () => {
  test('catalog has 4-6 unlockables with unique ids and default items', () => {
    const unlockables = [
      ...PALETTES.filter((p) => p.requirement.kind !== 'always'),
      ...STICKERS.filter((s) => s.requirement.kind !== 'always'),
    ];
    expect(unlockables.length).toBeGreaterThanOrEqual(4);
    expect(unlockables.length).toBeLessThanOrEqual(6);
    expect(paletteDef('default').requirement.kind).toBe('always');
    expect(stickerDef('star').requirement.kind).toBe('always');
    expect(paletteDef('nope').id).toBe('default');
    expect(stickerDef('nope').id).toBe('star');
  });

  test('derives stars and room stamps from progress only', () => {
    expect(unlockStats(createDefaultProgress())).toEqual({
      stars: 0,
      stamps: 0,
    });
    // One full room stamped at 1 star each = 3 stars, 1 stamp.
    const room = progressWith({
      1: { stars: 1 },
      2: { stars: 1 },
      3: { stars: 1 },
    });
    expect(unlockStats(room)).toEqual({ stars: 3, stamps: 1 });
  });

  test('unlocks palettes and stickers at documented thresholds', () => {
    const fresh = createDefaultProgress();
    expect(isPaletteUnlocked('default', fresh)).toBe(true);
    expect(isPaletteUnlocked('mint', fresh)).toBe(false);
    expect(isPaletteUnlocked('mint', progressWith({ 1: { stars: 3 } }))).toBe(
      false,
    );
    // 12 stars unlocks mint exactly at the boundary.
    const twelve = progressWith({
      1: { stars: 3 },
      2: { stars: 3 },
      3: { stars: 3 },
      4: { stars: 3 },
    });
    expect(unlockStats(twelve).stars).toBe(12);
    expect(isPaletteUnlocked('mint', twelve)).toBe(true);
    expect(isPaletteUnlocked('sunset', twelve)).toBe(false);

    const max = everyLevel(3);
    expect(isPaletteUnlocked('sunset', max)).toBe(true);
    expect(isPaletteUnlocked('lavender', max)).toBe(true);
    expect(isStickerUnlocked('crown', max)).toBe(true);
    expect(isPaletteUnlocked('unknown', max)).toBe(false);
    expect(isStickerUnlocked('unknown', max)).toBe(false);
  });

  test('room stamps unlock stickers and lavender palette', () => {
    // Three stamped rooms: 9 levels completed at least 1 star.
    const entries: Record<number, Partial<LevelProgress>> = {};
    for (let id = 1; id <= 9; id++) entries[id] = { stars: 1 };
    const threeRooms = progressWith(entries);
    expect(unlockStats(threeRooms)).toEqual({ stars: 9, stamps: 3 });
    expect(isStickerUnlocked('bloom', threeRooms)).toBe(true);
    expect(isPaletteUnlocked('lavender', threeRooms)).toBe(true);
    expect(isStickerUnlocked('crown', threeRooms)).toBe(false);
  });

  test('locked selections are rejected and unlocked selections apply', () => {
    const fresh = createDefaultProgress();
    expect(selectPalette(fresh, 'mint')).toBe(fresh);
    expect(selectSticker(fresh, 'crown')).toBe(fresh);

    const max = everyLevel(3);
    const withMint = selectPalette(max, 'mint');
    expect(withMint.selectedPalette).toBe('mint');
    // Re-selecting the same id is a no-op.
    expect(selectPalette(withMint, 'mint')).toBe(withMint);
    expect(selectSticker(max, 'crown').selectedSticker).toBe('crown');
  });

  test('resolves tray palette colors and falls back when locked', () => {
    const fallback = { frame: '#AAA', insert: '#BBB' };
    const fresh = createDefaultProgress();
    expect(resolveTrayPalette('default', fresh, fallback)).toEqual(fallback);
    expect(resolveTrayPalette('mint', fresh, fallback)).toEqual(fallback);
    const max = everyLevel(3);
    expect(resolveTrayPalette('mint', max, fallback)).toEqual({
      frame: '#3FAE92',
      insert: '#D9F6EE',
    });
  });
});

describe('cosmetic persistence through the defensive codec', () => {
  test('round-trips selections for unlocked items', () => {
    const max = everyLevel(3);
    const chosen = selectSticker(selectPalette(max, 'lavender'), 'crown');
    const parsed = parseProgress(serializeProgress(chosen));
    expect(parsed.selectedPalette).toBe('lavender');
    expect(parsed.selectedSticker).toBe('crown');
  });

  test('legacy saves without cosmetic fields load with defaults', () => {
    const legacy = JSON.stringify({
      version: PROGRESS_VERSION,
      levels: {
        1: {
          completed: true,
          stars: 3,
          bestScore: 560,
          bestMoves: 5,
          bestTimeMs: 9000,
          timesPlayed: 1,
        },
      },
      tutorialSeen: true,
    });
    const parsed = parseProgress(legacy);
    expect(parsed.selectedPalette).toBe('default');
    expect(parsed.selectedSticker).toBe('star');
    expect(parsed.levels['1'].stars).toBe(3);
  });

  test('corrupt, unknown or no-longer-unlocked selections fall back safely', () => {
    const base = {
      version: PROGRESS_VERSION,
      levels: {
        1: {
          completed: true,
          stars: 3,
          bestScore: 560,
          bestMoves: 5,
          bestTimeMs: 9000,
          timesPlayed: 1,
        },
      },
      tutorialSeen: true,
    };
    expect(
      parseProgress(
        JSON.stringify({
          ...base,
          selectedPalette: 'rainbow',
          selectedSticker: 42,
        }),
      ),
    ).toMatchObject({ selectedPalette: 'default', selectedSticker: 'star' });
    // Mint needs 12 stars; a 3-star save cannot keep a forged mint selection.
    expect(
      parseProgress(
        JSON.stringify({
          ...base,
          selectedPalette: 'mint',
          selectedSticker: 'crown',
        }),
      ),
    ).toMatchObject({ selectedPalette: 'default', selectedSticker: 'star' });
  });

  test('default progress resets cosmetics when progress is cleared', () => {
    const fresh = createDefaultProgress();
    expect(fresh.selectedPalette).toBe('default');
    expect(fresh.selectedSticker).toBe('star');
  });
});
