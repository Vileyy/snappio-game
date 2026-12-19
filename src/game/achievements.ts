import { buildAlbum, summarizeAlbum, type AlbumEntry } from '@/game/album';
import { getCompletedCount, getTotalStars } from '@/game/engine/progression';
import { LEVELS } from '@/game/levels/levels';
import type { ProgressData } from '@/types/game';

export type AchievementId =
  | 'firstLevel'
  | 'levels10'
  | 'levels30'
  | 'levels60'
  | 'perfectRun'
  | 'perfectRoom'
  | 'noHintRoom'
  | 'allStamps'
  | 'snaps100'
  | 'timeBeat';

export interface PlayStatsSummary {
  completedLevels: number;
  totalStars: number;
  perfectRooms: number;
  stamps: number;
  totalRooms: number;
  snaps: number;
  plays: number;
  hints: number;
  mistakes: number;
  timeBeats: number;
  perfectRuns: number;
}

export interface AchievementStatus {
  id: AchievementId;
  unlocked: boolean;
  /** Timestamp stored when the achievement was first observed unlocked. */
  unlockedAt: number | null;
}

const ITEMS_PER_LEVEL = new Map<number, number>(
  LEVELS.map((level) => [level.id, level.items.length]),
);

function safeCount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.round(value))
    : 0;
}

/** Pure summary derived from saved progress (plus additive stored counters). */
export function computePlayStats(progress: ProgressData): PlayStatsSummary {
  const albums = buildAlbum(progress);
  const summary = summarizeAlbum(albums);
  const stats = progress.stats;
  let snaps = 0;
  let plays = 0;
  for (const [key, level] of Object.entries(progress.levels)) {
    const itemCount = ITEMS_PER_LEVEL.get(Number(key)) ?? 0;
    const times = safeCount(level?.timesPlayed);
    plays += times;
    snaps += itemCount * times;
  }
  return {
    completedLevels: getCompletedCount(progress),
    totalStars: getTotalStars(progress),
    perfectRooms: albums.filter(
      (room) => room.stampEarned && room.stars === room.maxStars,
    ).length,
    stamps: summary.stamps,
    totalRooms: summary.total,
    snaps,
    plays,
    hints: safeCount(stats?.hints),
    mistakes: safeCount(stats?.mistakes),
    timeBeats: safeCount(stats?.timeBeats),
    perfectRuns: safeCount(stats?.perfectRuns),
  };
}

function hasNoHintRoom(progress: ProgressData, albums: AlbumEntry[]): boolean {
  for (const room of albums) {
    if (
      room.levels.every(
        (level) =>
          progress.levels[String(level.id)]?.completed === true &&
          progress.levels[String(level.id)]?.noHintClear === true,
      )
    ) {
      return true;
    }
  }
  return false;
}

interface AchievementDef {
  id: AchievementId;
  isUnlocked: (progress: ProgressData, stats: PlayStatsSummary) => boolean;
}

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  {
    id: 'firstLevel',
    isUnlocked: (_p, s) => s.completedLevels >= 1,
  },
  {
    id: 'levels10',
    isUnlocked: (_p, s) => s.completedLevels >= 10,
  },
  {
    id: 'levels30',
    isUnlocked: (_p, s) => s.completedLevels >= 30,
  },
  {
    id: 'levels60',
    isUnlocked: (_p, s) => s.completedLevels >= 60,
  },
  {
    id: 'perfectRun',
    isUnlocked: (p) =>
      Object.values(p.levels).some(
        (level) => level.completed && level.stars === 3,
      ),
  },
  {
    id: 'perfectRoom',
    isUnlocked: (_p, s) => s.perfectRooms >= 1,
  },
  {
    id: 'noHintRoom',
    isUnlocked: (p) => hasNoHintRoom(p, buildAlbum(p)),
  },
  {
    id: 'allStamps',
    isUnlocked: (_p, s) => s.totalRooms > 0 && s.stamps >= s.totalRooms,
  },
  {
    id: 'snaps100',
    isUnlocked: (_p, s) => s.snaps >= 100,
  },
  {
    id: 'timeBeat',
    isUnlocked: (_p, s) => s.timeBeats >= 1,
  },
];

export const ACHIEVEMENT_IDS: readonly AchievementId[] = ACHIEVEMENTS.map(
  (achievement) => achievement.id,
);

export function isAchievementId(value: string): value is AchievementId {
  return (ACHIEVEMENT_IDS as readonly string[]).includes(value);
}

export function unlockedAchievementIds(
  progress: ProgressData,
): AchievementId[] {
  const stats = computePlayStats(progress);
  return ACHIEVEMENTS.filter((achievement) =>
    achievement.isUnlocked(progress, stats),
  ).map((achievement) => achievement.id);
}

/** Achievement list in display order with stored unlock dates when present. */
export function evaluateAchievements(
  progress: ProgressData,
): AchievementStatus[] {
  const stats = computePlayStats(progress);
  const dates = progress.achievementDates ?? {};
  return ACHIEVEMENTS.map((achievement) => {
    const unlocked = achievement.isUnlocked(progress, stats);
    const date = dates[achievement.id];
    return {
      id: achievement.id,
      unlocked,
      unlockedAt:
        unlocked &&
        typeof date === 'number' &&
        Number.isFinite(date) &&
        date > 0
          ? date
          : null,
    };
  });
}

/** Stamps first-observation timestamps for newly unlocked achievements. */
export function recordAchievementUnlocks(
  progress: ProgressData,
  now: number,
): ProgressData {
  const unlocked = unlockedAchievementIds(progress);
  const existing = progress.achievementDates ?? {};
  let changed = false;
  const dates: Record<string, number> = { ...existing };
  const stamp = Number.isFinite(now) && now > 0 ? Math.round(now) : 1;
  for (const id of unlocked) {
    if (typeof dates[id] !== 'number') {
      dates[id] = stamp;
      changed = true;
    }
  }
  return changed ? { ...progress, achievementDates: dates } : progress;
}

/** Ids unlocked in `after` that were not unlocked in `before`. */
export function newlyUnlockedIds(
  before: ProgressData,
  after: ProgressData,
): AchievementId[] {
  const seen = new Set(unlockedAchievementIds(before));
  return unlockedAchievementIds(after).filter((id) => !seen.has(id));
}
