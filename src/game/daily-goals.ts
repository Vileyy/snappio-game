import { buildAlbum, summarizeAlbum } from '@/game/album';
import { dayNumberForDateKey, isValidDateKey } from '@/game/daily';
import { LEVELS } from '@/game/levels/levels';
import type {
  DailyGoalCounters,
  DailyGoalState,
  LevelResult,
  ProgressData,
} from '@/types/game';

export type DailyGoalId =
  'dailyTidy' | 'stars3' | 'levels2' | 'snaps20' | 'stamp';

export interface DailyGoalDef {
  id: DailyGoalId;
  target: number;
}

export const DAILY_GOAL_POOL: readonly DailyGoalDef[] = [
  { id: 'dailyTidy', target: 1 },
  { id: 'stars3', target: 3 },
  { id: 'levels2', target: 2 },
  { id: 'snaps20', target: 20 },
  { id: 'stamp', target: 1 },
];

const ITEMS_BY_LEVEL = new Map<number, number>(
  LEVELS.map((level) => [level.id, level.items.length]),
);

function emptyCounters(): DailyGoalCounters {
  return { daily: 0, stars: 0, levels: 0, snaps: 0, stamps: 0 };
}

/** Deterministic 3-goal selection for a local date key (rotates daily). */
export function dailyGoalsForDate(dateKey: string): DailyGoalDef[] {
  if (!isValidDateKey(dateKey))
    throw new Error(`Invalid daily goals date key: ${dateKey}`);
  const day = Math.abs(dayNumberForDateKey(dateKey));
  const start = day % DAILY_GOAL_POOL.length;
  return [0, 1, 2].map(
    (offset) => DAILY_GOAL_POOL[(start + offset) % DAILY_GOAL_POOL.length],
  );
}

function clampCount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(9999, Math.max(0, Math.round(value)))
    : 0;
}

function sanitizeCounters(raw: unknown): DailyGoalCounters {
  const record =
    typeof raw === 'object' && raw !== null && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  return {
    daily: clampCount(record.daily) > 0 ? 1 : 0,
    stars: clampCount(record.stars),
    levels: clampCount(record.levels),
    snaps: clampCount(record.snaps),
    stamps: clampCount(record.stamps),
  };
}

/** Defensive codec helper for the optional progress.dailyGoals field. */
export function parseDailyGoalState(raw: unknown): DailyGoalState | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw))
    return null;
  const record = raw as Record<string, unknown>;
  if (typeof record.dateKey !== 'string' || !isValidDateKey(record.dateKey))
    return null;
  return {
    dateKey: record.dateKey,
    counters: sanitizeCounters(record.counters),
  };
}

function currentState(progress: ProgressData, dateKey: string): DailyGoalState {
  const saved = progress.dailyGoals;
  if (saved && saved.dateKey === dateKey) return saved;
  return { dateKey, counters: emptyCounters() };
}

/** Initializes/resets today's counters; marks Daily Tidy done when already done. */
export function ensureDailyGoals(
  progress: ProgressData,
  dateKey: string,
  options: { dailyDone?: boolean } = {},
): ProgressData {
  if (!isValidDateKey(dateKey)) return progress;
  const saved = progress.dailyGoals;
  const sameDay = saved?.dateKey === dateKey;
  const counters: DailyGoalCounters = {
    ...(sameDay ? saved!.counters : emptyCounters()),
  };
  if (options.dailyDone) counters.daily = 1;
  const same =
    sameDay &&
    counters.daily === saved!.counters.daily &&
    counters.stars === saved!.counters.stars &&
    counters.levels === saved!.counters.levels &&
    counters.snaps === saved!.counters.snaps &&
    counters.stamps === saved!.counters.stamps;
  if (same) return progress;
  return {
    ...progress,
    dailyGoals: { dateKey, counters: { ...counters } },
  };
}

function stampsOf(progress: ProgressData): number {
  return summarizeAlbum(buildAlbum(progress)).stamps;
}

/**
 * Pure update after a Normal level completion: adds stars, plays, snapped
 * items (replays count) and any new room stamps for today's goals.
 */
export function recordDailyGoalLevel(
  prev: ProgressData,
  next: ProgressData,
  result: LevelResult,
  dateKey: string,
): ProgressData {
  if (!isValidDateKey(dateKey)) return next;
  const state = currentState(prev, dateKey);
  const counters: DailyGoalCounters = { ...state.counters };
  counters.levels += 1;
  counters.stars += Math.max(0, Math.round(result.stars));
  counters.snaps += ITEMS_BY_LEVEL.get(result.levelId) ?? 0;
  counters.stamps += Math.max(0, stampsOf(next) - stampsOf(prev));
  return {
    ...next,
    dailyGoals: {
      dateKey,
      counters: {
        daily: counters.daily,
        stars: counters.stars,
        levels: counters.levels,
        snaps: counters.snaps,
        stamps: counters.stamps,
      },
    },
  };
}

/** Marks today's Daily Tidy completed for the daily goals (idempotent). */
export function recordDailyTidyGoal(
  progress: ProgressData,
  dateKey: string,
): ProgressData {
  if (!isValidDateKey(dateKey)) return progress;
  const state = currentState(progress, dateKey);
  if (state.counters.daily >= 1 && progress.dailyGoals?.dateKey === dateKey)
    return progress;
  return {
    ...progress,
    dailyGoals: {
      dateKey,
      counters: { ...state.counters, daily: 1 },
    },
  };
}

export interface DailyGoalStatus {
  id: DailyGoalId;
  target: number;
  current: number;
  done: boolean;
}

function counterFor(id: DailyGoalId, counters: DailyGoalCounters): number {
  if (id === 'dailyTidy') return counters.daily;
  if (id === 'stars3') return counters.stars;
  if (id === 'levels2') return counters.levels;
  if (id === 'snaps20') return counters.snaps;
  return counters.stamps;
}

/** Pure evaluation of today's 3 goals from progress/counters (no mutation). */
export function evaluateDailyGoals(
  progress: ProgressData,
  dateKey: string,
): DailyGoalStatus[] {
  const state = currentState(progress, dateKey);
  return dailyGoalsForDate(dateKey).map((goal) => {
    const current = Math.min(goal.target, counterFor(goal.id, state.counters));
    return {
      id: goal.id,
      target: goal.target,
      current,
      done: current >= goal.target,
    };
  });
}
