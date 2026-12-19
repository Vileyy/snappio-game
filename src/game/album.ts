import { isLevelUnlocked } from '@/game/engine/progression';
import { LEVELS } from '@/game/levels/levels';
import { THEMES } from '@/game/levels/themes';
import type { LevelDef, ProgressData, ThemeId } from '@/types/game';

export interface AlbumEntry {
  themeId: ThemeId;
  name: string;
  blurb: string;
  accent: string;
  accentSoft: string;
  levels: LevelDef[];
  completedCount: number;
  stars: number;
  maxStars: number;
  stampEarned: boolean;
  unlocked: boolean;
}

export interface AlbumSummary {
  stamps: number;
  total: number;
  /** First room without its stamp, highlighted as the next goal. */
  nextThemeId: ThemeId | null;
}

function safeStars(stars: unknown): number {
  return typeof stars === 'number' && Number.isFinite(stars)
    ? Math.max(0, Math.min(3, Math.round(stars)))
    : 0;
}

/** Derives the room stamp album from existing progress only. Pure. */
export function buildAlbum(
  progress: ProgressData,
  levels: LevelDef[] = LEVELS,
): AlbumEntry[] {
  const entries: AlbumEntry[] = [];
  for (const themeId of Object.keys(THEMES) as ThemeId[]) {
    const theme = THEMES[themeId];
    const roomLevels = levels.filter((level) => level.theme === themeId);
    if (roomLevels.length === 0) continue;
    let completedCount = 0;
    let stars = 0;
    let allCompleteWithStar = true;
    for (const level of roomLevels) {
      const saved = progress.levels[String(level.id)];
      if (!saved?.completed) {
        allCompleteWithStar = false;
        continue;
      }
      const levelStars = safeStars(saved.stars);
      if (levelStars < 1) allCompleteWithStar = false;
      completedCount += 1;
      stars += levelStars;
    }
    entries.push({
      themeId,
      name: theme.name,
      blurb: theme.tagline,
      accent: theme.accent,
      accentSoft: theme.accentSoft,
      levels: roomLevels,
      completedCount,
      stars,
      maxStars: roomLevels.length * 3,
      stampEarned: allCompleteWithStar,
      unlocked: roomLevels.some((level) => isLevelUnlocked(progress, level.id)),
    });
  }
  return entries;
}

export function summarizeAlbum(entries: AlbumEntry[]): AlbumSummary {
  const stamps = entries.filter((entry) => entry.stampEarned).length;
  const next = entries.find((entry) => !entry.stampEarned) ?? null;
  return { stamps, total: entries.length, nextThemeId: next?.themeId ?? null };
}
