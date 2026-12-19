import { buildAlbum, summarizeAlbum } from '@/game/album';
import type { ProgressData } from '@/types/game';

export type UnlockRequirement =
  | { kind: 'always' }
  | { kind: 'stars'; value: number }
  | { kind: 'stamps'; value: number };

export interface PaletteDef {
  id: 'default' | 'mint' | 'sunset' | 'lavender';
  requirement: UnlockRequirement;
  /** Tray frame/insert overrides; undefined keeps the theme's own colors. */
  frame?: string;
  insert?: string;
}

export interface StickerDef {
  id: 'star' | 'bloom' | 'crown';
  glyph: string;
  requirement: UnlockRequirement;
}

export const DEFAULT_PALETTE_ID = 'default';
export const DEFAULT_STICKER_ID = 'star';

export const PALETTES: readonly PaletteDef[] = [
  { id: 'default', requirement: { kind: 'always' } },
  {
    id: 'mint',
    requirement: { kind: 'stars', value: 12 },
    frame: '#3FAE92',
    insert: '#D9F6EE',
  },
  {
    id: 'sunset',
    requirement: { kind: 'stars', value: 36 },
    frame: '#E07A3F',
    insert: '#FFE1D8',
  },
  {
    id: 'lavender',
    requirement: { kind: 'stamps', value: 3 },
    frame: '#8065DE',
    insert: '#ECE3FF',
  },
];

export const STICKERS: readonly StickerDef[] = [
  { id: 'star', glyph: '★', requirement: { kind: 'always' } },
  { id: 'bloom', glyph: '✿', requirement: { kind: 'stamps', value: 1 } },
  { id: 'crown', glyph: '♛', requirement: { kind: 'stamps', value: 8 } },
];

export interface UnlockStats {
  stars: number;
  stamps: number;
}

/** Pure totals used for unlock checks; derived only from saved progress. */
export function unlockStats(progress: ProgressData): UnlockStats {
  return {
    stars: Object.values(progress.levels).reduce(
      (sum, level) =>
        sum + Math.max(0, Math.min(3, Math.round(level?.stars ?? 0))),
      0,
    ),
    stamps: summarizeAlbum(buildAlbum(progress)).stamps,
  };
}

export function isRequirementMet(
  requirement: UnlockRequirement,
  stats: UnlockStats,
): boolean {
  if (requirement.kind === 'always') return true;
  if (requirement.kind === 'stars') return stats.stars >= requirement.value;
  return stats.stamps >= requirement.value;
}

export function paletteDef(id: string | undefined | null): PaletteDef {
  return PALETTES.find((p) => p.id === id) ?? PALETTES[0];
}

export function stickerDef(id: string | undefined | null): StickerDef {
  return STICKERS.find((s) => s.id === id) ?? STICKERS[0];
}

export function isPaletteUnlocked(id: string, progress: ProgressData): boolean {
  const def = PALETTES.find((p) => p.id === id);
  return !!def && isRequirementMet(def.requirement, unlockStats(progress));
}

export function isStickerUnlocked(id: string, progress: ProgressData): boolean {
  const def = STICKERS.find((s) => s.id === id);
  return !!def && isRequirementMet(def.requirement, unlockStats(progress));
}

/** Resolves the saved palette id to concrete tray colors, falling back safely. */
export function resolveTrayPalette(
  id: string | undefined | null,
  progress: ProgressData,
  fallback: { frame: string; insert: string },
): { frame: string; insert: string } {
  const def = paletteDef(id);
  if (!isRequirementMet(def.requirement, unlockStats(progress)))
    return fallback;
  return {
    frame: def.frame ?? fallback.frame,
    insert: def.insert ?? fallback.insert,
  };
}

/** Selects an unlocked palette/sticker; locked or unknown ids leave progress unchanged. */
export function selectPalette(
  progress: ProgressData,
  id: string,
): ProgressData {
  if (!isPaletteUnlocked(id, progress)) return progress;
  if (progress.selectedPalette === id) return progress;
  return { ...progress, selectedPalette: id };
}

export function selectSticker(
  progress: ProgressData,
  id: string,
): ProgressData {
  if (!isStickerUnlocked(id, progress)) return progress;
  if (progress.selectedSticker === id) return progress;
  return { ...progress, selectedSticker: id };
}
