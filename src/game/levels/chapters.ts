import { isLevelUnlocked } from '@/game/engine/progression';
import { LEVELS } from '@/game/levels/levels';
import { THEMES } from '@/game/levels/themes';
import type { LevelDef, ProgressData, ThemeId } from '@/types/game';

export interface LevelChapter {
  themeId: ThemeId;
  name: string;
  tagline: string;
  accent: string;
  accentSoft: string;
  levels: LevelDef[];
  completedCount: number;
  stars: number;
  maxStars: number;
  unlocked: boolean;
  complete: boolean;
}

function safeStars(stars: unknown): number {
  return typeof stars === 'number' && Number.isFinite(stars)
    ? Math.max(0, Math.min(3, Math.round(stars)))
    : 0;
}

/** Groups all levels into ordered themed rooms with per-room progress. Pure. */
export function buildLevelChapters(
  progress: ProgressData,
  levels: LevelDef[] = LEVELS,
): LevelChapter[] {
  const chapters: LevelChapter[] = [];
  for (const themeId of Object.keys(THEMES) as ThemeId[]) {
    const theme = THEMES[themeId];
    const chapterLevels = levels.filter((level) => level.theme === themeId);
    if (chapterLevels.length === 0) continue;
    let completedCount = 0;
    let stars = 0;
    for (const level of chapterLevels) {
      const saved = progress.levels[String(level.id)];
      if (!saved?.completed) continue;
      completedCount += 1;
      stars += safeStars(saved.stars);
    }
    chapters.push({
      themeId,
      name: theme.name,
      tagline: theme.tagline,
      accent: theme.accent,
      accentSoft: theme.accentSoft,
      levels: chapterLevels,
      completedCount,
      stars,
      maxStars: chapterLevels.length * 3,
      unlocked: chapterLevels.some((level) =>
        isLevelUnlocked(progress, level.id),
      ),
      complete: completedCount === chapterLevels.length,
    });
  }
  return chapters;
}
