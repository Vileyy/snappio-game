import {
  DEFAULT_TOLERANCE,
  levelDistractors,
  mulberry32,
} from '@/game/levels/layout';
import { pickSpares, themeItemDefs } from '@/game/levels/spares';
import type { LevelDef } from '@/types/game';

/**
 * Challenge mode modifiers (see GAME_DESIGN.md). Normal mode never changes
 * tolerance, countdown or hint allowance, so existing levels stay identical.
 */
export const CHALLENGE_TOLERANCE_FACTOR = 0.7;
export const CHALLENGE_TOLERANCE_FLOOR = 0.2;
export const CHALLENGE_TIME_FACTOR = 0.75;
export const CHALLENGE_TIME_FLOOR_MS = 30_000;
export const CHALLENGE_HINT_CAP = 2;
export const CHALLENGE_DISTRACTOR_START_LEVEL = 31;
export const CHALLENGE_MAX_TRAY_ITEMS = 11;

/** Tighter snap tolerance: ×0.7 rounded to 2 decimals, floored at 0.2. */
export function challengeTolerance(base: number): number {
  const safe = Number.isFinite(base) && base > 0 ? base : DEFAULT_TOLERANCE;
  const scaled = Math.max(
    CHALLENGE_TOLERANCE_FLOOR,
    safe * CHALLENGE_TOLERANCE_FACTOR,
  );
  return Math.round(scaled * 100) / 100;
}

/** Shorter countdown: ×0.75 rounded to whole seconds, floored at 30 s; 0 = untimed. */
export function challengeTimeLimitMs(baseMs: number): number {
  if (!Number.isFinite(baseMs) || baseMs <= 0) return 0;
  const seconds = Math.max(
    CHALLENGE_TIME_FLOOR_MS,
    Math.round((baseMs * CHALLENGE_TIME_FACTOR) / 1000) * 1000,
  );
  return seconds;
}

/** Pure per-level modifier resolver; returns the same level object in Normal. */
/** Challenge adds a limited-tray twist on every 4th late level without a twist. */
export function challengeLimitedCapacity(
  level: Pick<LevelDef, 'id' | 'items' | 'twist'>,
): number | null {
  if (level.twist) return null;
  if (level.id < 31 || level.id % 4 !== 2) return null;
  return level.items.length >= 8 ? 3 : 2;
}

/** Challenge adds one spare on late levels (31+) while keeping tray ≤ 11 items. */
export function challengeExtraDistractorCount(
  level: Pick<LevelDef, 'id' | 'items' | 'distractors' | 'twist'>,
): number {
  if (level.id < CHALLENGE_DISTRACTOR_START_LEVEL) return 0;
  if (level.twist?.kind === 'hidden') return 0;
  const room =
    CHALLENGE_MAX_TRAY_ITEMS -
    level.items.length -
    levelDistractors(level).length;
  return Math.min(1, Math.max(0, room));
}

function challengeDistractors(level: LevelDef): LevelDef['distractors'] {
  const base = levelDistractors(level);
  const extra = challengeExtraDistractorCount(level);
  if (extra === 0) return level.distractors;
  const picked = pickSpares(
    [...level.items, ...base],
    extra,
    mulberry32(level.id * 7919 + 911),
    themeItemDefs(level.theme),
  );
  return [...base, ...picked];
}

export function levelForMode(level: LevelDef, challenge: boolean): LevelDef {
  if (!challenge) return level;
  const capacity = challengeLimitedCapacity(level);
  const distractors = challengeDistractors(level);
  return {
    ...level,
    tolerance: challengeTolerance(level.tolerance ?? DEFAULT_TOLERANCE),
    ...(capacity === null
      ? null
      : { twist: { kind: 'limited' as const, capacity } }),
    ...(distractors === undefined ? null : { distractors }),
  };
}

/** Challenge caps hints per level; Normal mode allows unlimited hints. */
export function canRequestHint(hintsUsed: number, challenge: boolean): boolean {
  if (!challenge) return true;
  return hintsUsed < CHALLENGE_HINT_CAP;
}

export function hintsRemaining(hintsUsed: number, challenge: boolean): number {
  if (!challenge) return Number.POSITIVE_INFINITY;
  return Math.max(0, CHALLENGE_HINT_CAP - Math.max(0, hintsUsed));
}
