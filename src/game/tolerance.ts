import { DEFAULT_TOLERANCE } from '@/game/levels/layout';
import type { LevelDef } from '@/types/game';

export const GENTLE_SNAP_FACTOR = 1.25;
export const GENTLE_SNAP_CAP = 0.78;

export type RunMode = 'story' | 'challenge' | 'daily' | 'weekly' | 'endless';

/** Gentle Snap only assists story play in Normal or Relaxed, never other modes. */
export function allowsGentleSnap(mode: RunMode): boolean {
  return mode === 'story';
}

/** Widens a valid tolerance by ×1.25 rounded to 2 decimals, capped at 0.78. */
export function effectiveTolerance(
  baseTolerance: number,
  gentleSnap: boolean,
): number {
  const base =
    Number.isFinite(baseTolerance) && baseTolerance > 0
      ? baseTolerance
      : DEFAULT_TOLERANCE;
  if (!gentleSnap) return base;
  return (
    Math.round(Math.min(GENTLE_SNAP_CAP, base * GENTLE_SNAP_FACTOR) * 100) / 100
  );
}

export function toleranceForRun(
  baseTolerance: number,
  mode: RunMode,
  gentleSnap: boolean,
): number {
  return effectiveTolerance(
    baseTolerance,
    gentleSnap && allowsGentleSnap(mode),
  );
}

/** Resolves the effective level tolerance shared by engine validation and FlatBoard. */
export function withToleranceForRun(
  level: LevelDef,
  mode: RunMode,
  gentleSnap: boolean,
): LevelDef {
  const tolerance = toleranceForRun(
    level.tolerance ?? DEFAULT_TOLERANCE,
    mode,
    gentleSnap,
  );
  if (tolerance === level.tolerance) return level;
  return { ...level, tolerance };
}
