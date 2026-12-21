import { mulberry32 } from '@/game/levels/layout';
import { pickSpares } from '@/game/levels/spares';
import { LEVELS } from '@/game/levels/levels';
import { THEMES } from '@/game/levels/themes';
import { ITEM_IDS } from '@/game/objects/item-ids';
import type { LevelDef, LevelItemDef, ThemeId } from '@/types/game';

export const DAILY_PROGRESS_VERSION = 1;
export const DAILY_ITEM_COUNT = 7;
export const DAILY_TOLERANCE = 0.52;
export const DAILY_TIME_LIMIT_MS = 75_000;
/** Spare tray items cap on harder daily tiers (total tray ≤ 10). */
export const DAILY_MAX_DISTRACTORS = 2;
/** Weekend / hard-variant escalation clamp (tier 0–4). */
export const DAILY_MAX_TIER = 4;
export const DAILY_TOLERANCE_STEP = 0.02;
export const DAILY_TOLERANCE_FLOOR = 0.44;
export const DAILY_TIME_STEP_MS = 3_000;
export const DAILY_TIME_FLOOR_MS = 63_000;
/** Daily level ids live in a reserved range so they never collide with story levels. */
export const DAILY_LEVEL_ID_BASE = 10_000;

export interface DailyProgress {
  version: number;
  lastCompletedDate: string | null;
  streak: number;
  bestStreak: number;
  totalCompleted: number;
}

/** Local calendar date as YYYY-MM-DD (not UTC, so the daily resets at local midnight). */
export function localDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDateKey(key: string): { y: number; m: number; d: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const probe = new Date(Date.UTC(y, m - 1, d));
  if (
    probe.getUTCFullYear() !== y ||
    probe.getUTCMonth() !== m - 1 ||
    probe.getUTCDate() !== d
  ) {
    return null;
  }
  return { y, m, d };
}

export function isValidDateKey(key: string): boolean {
  return parseDateKey(key) !== null;
}

/** UTC-safe calendar day arithmetic (no DST drift) for YYYY-MM-DD keys. */
export function shiftDateKey(key: string, days: number): string {
  const parts = parseDateKey(key);
  if (!parts) return key;
  const date = new Date(Date.UTC(parts.y, parts.m - 1, parts.d + days));
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function dayNumberForDateKey(key: string): number {
  const parts = parseDateKey(key);
  if (!parts) throw new Error(`Invalid date key: ${key}`);
  return Math.floor(Date.UTC(parts.y, parts.m - 1, parts.d) / 86_400_000);
}

function dailySeed(key: string): number {
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export interface DailyDifficulty {
  /** 0 (calm weekday) .. 4 (weekend/streak/hard variant capped). */
  tier: number;
  itemCount: number;
  /** Spare tray items: 0 on tiers 0–1, 1 on tier 2, 2 on tiers 3–4. */
  distractorCount: number;
  tolerance: number;
  timeLimitMs: number;
}

export interface DailyDifficultyOptions {
  /** Active streak; every 3 days adds one difficulty tier (max +2). */
  streak?: number;
  /** Opt-in hard variant toggle adds one tier. */
  hard?: boolean;
}

/** Deterministic spare-item count from daily tier (weekend/hard get extras). */
export function dailyDistractorCount(tier: number): number {
  if (!Number.isFinite(tier)) return 0;
  const t = Math.max(0, Math.min(DAILY_MAX_TIER, Math.floor(tier)));
  if (t >= 3) return 2;
  return t >= 2 ? 1 : 0;
}

/** Deterministic daily difficulty from calendar date + optional streak/hard toggle. */
export function dailyDifficultyFor(
  dateKey: string,
  options: DailyDifficultyOptions = {},
): DailyDifficulty {
  if (!isValidDateKey(dateKey))
    throw new Error(`Invalid daily date key: ${dateKey}`);
  const dayNumber = dayNumberForDateKey(dateKey);
  // 0 = Sunday .. 6 = Saturday; Mon–Thu calm, Friday +1, weekend +2.
  const weekday = (((dayNumber + 4) % 7) + 7) % 7;
  const weekdayTier =
    weekday === 0 || weekday === 6 ? 2 : weekday === 5 ? 1 : 0;
  const rawStreak = options.streak;
  const streak = Number.isFinite(rawStreak)
    ? Math.max(0, Math.floor(rawStreak as number))
    : 0;
  const streakTier = Math.min(2, Math.floor(streak / 3));
  const tier = Math.min(
    DAILY_MAX_TIER,
    weekdayTier + streakTier + (options.hard ? 1 : 0),
  );
  const itemCount = DAILY_ITEM_COUNT + (tier >= 2 ? 1 : 0);
  const tolerance = Math.max(
    DAILY_TOLERANCE_FLOOR,
    Math.round((DAILY_TOLERANCE - DAILY_TOLERANCE_STEP * tier) * 100) / 100,
  );
  const timeLimitMs = Math.max(
    DAILY_TIME_FLOOR_MS,
    DAILY_TIME_LIMIT_MS - DAILY_TIME_STEP_MS * tier,
  );
  return {
    tier,
    itemCount,
    distractorCount: dailyDistractorCount(tier),
    tolerance,
    timeLimitMs,
  };
}

/** Deterministic date-seeded daily level using existing themes and item art. */
export function generateDailyLevel(
  dateKey: string,
  options: DailyDifficultyOptions = {},
): LevelDef {
  if (!isValidDateKey(dateKey))
    throw new Error(`Invalid daily date key: ${dateKey}`);
  const dayNumber = dayNumberForDateKey(dateKey);
  const difficulty = dailyDifficultyFor(dateKey, options);
  const themeIds = Object.keys(THEMES) as ThemeId[];
  const themeId = themeIds[Math.abs(dayNumber) % themeIds.length];
  const seed = dailySeed(dateKey);
  const rand = mulberry32(seed);

  const seen = new Set<string>();
  const themeItems: LevelItemDef[] = [];
  const globalItems: LevelItemDef[] = [];
  for (const level of LEVELS) {
    for (const item of level.items) {
      if (seen.has(item.model)) continue;
      seen.add(item.model);
      globalItems.push(item);
      if (level.theme === themeId) themeItems.push(item);
    }
  }
  // Safety for sparse custom theme sets: top up from the shared item pool.
  for (const model of ITEM_IDS) {
    if (themeItems.length >= difficulty.itemCount) break;
    if (themeItems.some((item) => item.model === model)) continue;
    const fallback = globalItems.find((item) => item.model === model);
    if (fallback) themeItems.push(fallback);
  }
  const pool = [...themeItems];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const items = pool.slice(0, difficulty.itemCount);
  const distractors = pickSpares(
    items,
    difficulty.distractorCount,
    rand,
    pool.slice(difficulty.itemCount),
  );
  return {
    id: DAILY_LEVEL_ID_BASE + dayNumber,
    name: 'Daily Tidy',
    theme: themeId,
    difficulty: 3,
    tolerance: difficulty.tolerance,
    timeLimitMs: difficulty.timeLimitMs,
    ...(difficulty.tier >= 3
      ? { twist: { kind: 'limited' as const, capacity: 2 } }
      : null),
    items,
    ...(distractors.length > 0 ? { distractors } : null),
  };
}

export function createDefaultDailyProgress(): DailyProgress {
  return {
    version: DAILY_PROGRESS_VERSION,
    lastCompletedDate: null,
    streak: 0,
    bestStreak: 0,
    totalCompleted: 0,
  };
}

/** Defensive decoder for the separately persisted daily streak state. */
export function parseDailyProgress(
  raw: string | null | undefined,
): DailyProgress {
  const fallback = createDefaultDailyProgress();
  if (!raw) return fallback;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return fallback;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed))
    return fallback;
  const record = parsed as Record<string, unknown>;
  if (record.version !== DAILY_PROGRESS_VERSION) return fallback;

  const toCount = (value: unknown): number =>
    typeof value === 'number' && Number.isFinite(value)
      ? Math.max(0, Math.round(value))
      : 0;

  let lastCompletedDate: string | null =
    typeof record.lastCompletedDate === 'string' &&
    isValidDateKey(record.lastCompletedDate)
      ? record.lastCompletedDate
      : null;
  let streak = toCount(record.streak);
  let bestStreak = toCount(record.bestStreak);
  let totalCompleted = toCount(record.totalCompleted);

  if (!lastCompletedDate) {
    streak = 0;
  } else if (streak < 1) {
    streak = 1;
  }
  if (!lastCompletedDate && bestStreak === 0)
    totalCompleted = Math.max(0, totalCompleted);
  bestStreak = Math.max(bestStreak, streak);
  totalCompleted = Math.max(totalCompleted, streak);
  return {
    version: DAILY_PROGRESS_VERSION,
    lastCompletedDate,
    streak,
    bestStreak,
    totalCompleted,
  };
}

export function serializeDailyProgress(progress: DailyProgress): string {
  return JSON.stringify(progress);
}

export function isDailyCompleted(
  progress: DailyProgress,
  dateKey: string,
): boolean {
  return progress.lastCompletedDate === dateKey;
}

/** Yesterday or today keeps the streak alive; an older gap means no active streak. */
export function displayStreak(
  progress: DailyProgress,
  todayKey: string,
): number {
  if (!progress.lastCompletedDate) return 0;
  if (progress.lastCompletedDate === todayKey) return progress.streak;
  if (shiftDateKey(progress.lastCompletedDate, 1) === todayKey)
    return progress.streak;
  return 0;
}

/** Records a daily completion idempotently per local day and updates the streak. */
export function recordDailyCompletion(
  progress: DailyProgress,
  dateKey: string,
): DailyProgress {
  if (!isValidDateKey(dateKey)) return progress;
  if (progress.lastCompletedDate === dateKey) return progress;
  const consecutive =
    progress.lastCompletedDate !== null &&
    shiftDateKey(progress.lastCompletedDate, 1) === dateKey;
  const streak = consecutive ? Math.max(1, progress.streak + 1) : 1;
  return {
    version: DAILY_PROGRESS_VERSION,
    lastCompletedDate: dateKey,
    streak,
    bestStreak: Math.max(progress.bestStreak, streak),
    totalCompleted: progress.totalCompleted + 1,
  };
}
