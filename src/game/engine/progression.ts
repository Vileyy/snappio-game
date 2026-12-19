import { PROGRESS_VERSION } from '@/game/constants';
import type { LevelProgress, LevelResult, ProgressData } from '@/types/game';

export function createDefaultProgress(): ProgressData {
  return {
    version: PROGRESS_VERSION,
    levels: {},
    tutorialSeen: false,
    selectedPalette: 'default',
    selectedSticker: 'star',
  };
}

export function isLevelUnlocked(
  progress: ProgressData,
  levelId: number,
): boolean {
  if (levelId <= 1) return true;
  return progress.levels[String(levelId - 1)]?.completed === true;
}

export function getTotalStars(progress: ProgressData): number {
  return Object.values(progress.levels).reduce(
    (sum, l) => sum + (l?.stars ?? 0),
    0,
  );
}

export function getCompletedCount(progress: ProgressData): number {
  return Object.values(progress.levels).filter((l) => l?.completed).length;
}

/** First level that is not yet completed (or the last level if all are done). */
export function getContinueLevelId(
  progress: ProgressData,
  totalLevels: number,
): number {
  for (let id = 1; id <= totalLevels; id++) {
    if (!progress.levels[String(id)]?.completed) return id;
  }
  return totalLevels;
}

export function getNextLevelId(
  progress: ProgressData,
  levelId: number,
  totalLevels: number,
): number | null {
  const next = levelId + 1;
  if (next > totalLevels) return null;
  return isLevelUnlocked(progress, next) ? next : null;
}

export function getChallengeStars(progress: ProgressData): number {
  return Object.values(progress.challengeLevels ?? {}).reduce(
    (sum, l) => sum + (l?.stars ?? 0),
    0,
  );
}

export function getChallengeCompletedCount(progress: ProgressData): number {
  return Object.values(progress.challengeLevels ?? {}).filter(
    (l) => l?.completed,
  ).length;
}

/** Merges a completed run into saved progress without ever losing a best record. */
export function recordLevelResult(
  progress: ProgressData,
  result: LevelResult,
): ProgressData {
  const key = String(result.levelId);
  const prev: LevelProgress | undefined = progress.levels[key];
  const merged: LevelProgress = prev
    ? {
        completed: true,
        stars: Math.max(prev.stars, result.stars),
        bestScore: Math.max(prev.bestScore, result.score),
        bestMoves: Math.min(
          prev.bestMoves > 0 ? prev.bestMoves : result.moves,
          result.moves,
        ),
        bestTimeMs: Math.min(
          prev.bestTimeMs > 0 ? prev.bestTimeMs : result.timeMs,
          result.timeMs,
        ),
        timesPlayed: prev.timesPlayed + 1,
      }
    : {
        completed: true,
        stars: result.stars,
        bestScore: result.score,
        bestMoves: result.moves,
        bestTimeMs: result.timeMs,
        timesPlayed: 1,
      };
  return { ...progress, levels: { ...progress.levels, [key]: merged } };
}
