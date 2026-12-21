import { mulberry32 } from '@/game/levels/layout';
import { pickSpares } from '@/game/levels/spares';
import { LEVELS } from '@/game/levels/levels';
import { THEMES } from '@/game/levels/themes';
import { ITEM_IDS } from '@/game/objects/item-ids';
import {
  dayNumberForDateKey,
  isValidDateKey,
  localDateKey,
  shiftDateKey,
} from '@/game/daily';
import type {
  LevelDef,
  LevelItemDef,
  ProgressData,
  ThemeId,
  WeeklyProgress,
} from '@/types/game';

export const WEEKLY_PROGRESS_VERSION = 1;
export const WEEKLY_LEVEL_ID_BASE = 30_000;
export const WEEKLY_TRAY_COUNT = 3;
export const WEEKLY_ITEM_COUNTS = [6, 7, 8] as const;
export const WEEKLY_DISTRACTOR_COUNTS = [1, 2, 3] as const;
export const WEEKLY_TOLERANCES = [0.56, 0.52, 0.48] as const;
export const WEEKLY_TIME_LIMITS_MS = [80_000, 72_000, 64_000] as const;

/** Monday local date key (`YYYY-MM-DD`) identifying the current week. */
export function weekKeyForDateKey(dateKey: string): string {
  if (!isValidDateKey(dateKey)) throw new Error(`Invalid date key: ${dateKey}`);
  const dayNumber = dayNumberForDateKey(dateKey);
  const weekday = (((dayNumber + 4) % 7) + 7) % 7; // 0 Sunday .. 6 Saturday
  const offsetMonday = weekday === 0 ? 6 : weekday - 1;
  return shiftDateKey(dateKey, -offsetMonday);
}

export function localWeekKey(date: Date = new Date()): string {
  return weekKeyForDateKey(localDateKey(date));
}

function weeklySeed(weekKey: string): number {
  let hash = 2166136261;
  for (let i = 0; i < weekKey.length; i++) {
    hash ^= weekKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function themeItemsFor(themeId: ThemeId): LevelItemDef[] {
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
  return [...themeItems, ...globalItems].filter(
    (item, index, list) =>
      list.findIndex((x) => x.model === item.model) === index,
  );
}

/** Pure deterministic weekly tray: 3 trays per local week with escalating rules. */
export function generateWeeklyLevel(weekKey: string, tray: number): LevelDef {
  const normalized = weekKeyForDateKey(weekKey);
  if (!Number.isInteger(tray) || tray < 0 || tray >= WEEKLY_TRAY_COUNT)
    throw new Error(`Invalid weekly tray: ${tray}`);
  const seed = weeklySeed(normalized);
  const rand = mulberry32(seed);
  const themeIds = (Object.keys(THEMES) as ThemeId[]).slice();
  for (let i = themeIds.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [themeIds[i], themeIds[j]] = [themeIds[j], themeIds[i]];
  }
  const themeId = themeIds[tray % themeIds.length];
  const count = WEEKLY_ITEM_COUNTS[tray];
  const pool = themeItemsFor(themeId);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const items = pool.slice(0, count);
  if (items.length < count) {
    for (const model of ITEM_IDS) {
      if (items.length >= count) break;
      if (items.some((item) => item.model === model)) continue;
      const found = LEVELS.flatMap((l) => l.items).find(
        (item) => item.model === model,
      );
      if (found) items.push(found);
    }
  }
  const weekIndex = Math.floor(dayNumberForDateKey(normalized) / 7);
  const distractors = pickSpares(
    items,
    WEEKLY_DISTRACTOR_COUNTS[tray],
    rand,
    pool.slice(count),
  );
  return {
    id: WEEKLY_LEVEL_ID_BASE + Math.abs(weekIndex) * 10 + tray,
    name: `Weekly Tidy ${tray + 1}`,
    theme: themeId,
    difficulty: 3,
    tolerance: WEEKLY_TOLERANCES[tray],
    timeLimitMs: WEEKLY_TIME_LIMITS_MS[tray],
    items: items.slice(0, count),
    ...(distractors.length > 0 ? { distractors } : null),
  };
}

export function createDefaultWeeklyProgress(weekKey: string): WeeklyProgress {
  return { weekKey, completed: [], badges: [] };
}

export function weeklyProgressFor(
  progress: ProgressData,
  weekKey: string,
): WeeklyProgress {
  const key = weekKeyForDateKey(weekKey);
  const saved = progress.weekly;
  if (saved && saved.weekKey === key) return saved;
  return {
    weekKey: key,
    completed: [],
    badges: [...(saved?.badges ?? [])],
  };
}

export function isWeeklyTrayDone(
  progress: ProgressData,
  weekKey: string,
  tray: number,
): boolean {
  return weeklyProgressFor(progress, weekKey).completed.includes(tray);
}

export function isWeeklyComplete(
  progress: ProgressData,
  weekKey: string,
): boolean {
  return (
    weeklyProgressFor(progress, weekKey).completed.length >= WEEKLY_TRAY_COUNT
  );
}

export function weeklyBadgeCount(progress: ProgressData): number {
  return progress.weekly?.badges.length ?? 0;
}

export function hasWeeklyBadge(
  progress: ProgressData,
  weekKey: string,
): boolean {
  const key = weekKeyForDateKey(weekKey);
  return (progress.weekly?.badges ?? []).includes(key);
}

export function weeklyNextTray(
  progress: ProgressData,
  weekKey: string,
): number {
  const cur = weeklyProgressFor(progress, weekKey);
  for (let i = 0; i < WEEKLY_TRAY_COUNT; i++) {
    if (!cur.completed.includes(i)) return i;
  }
  return 0;
}

/** Idempotent per tray; completing all 3 records the weekly badge by week key. */
export function recordWeeklyCompletion(
  progress: ProgressData,
  weekKey: string,
  tray: number,
): ProgressData {
  if (!isValidDateKey(weekKey)) return progress;
  if (!Number.isInteger(tray) || tray < 0 || tray >= WEEKLY_TRAY_COUNT)
    return progress;
  const key = weekKeyForDateKey(weekKey);
  const cur = weeklyProgressFor(progress, key);
  if (cur.completed.includes(tray)) return progress;
  const completed = [...cur.completed, tray].sort((a, b) => a - b);
  const badges = [...cur.badges];
  if (completed.length >= WEEKLY_TRAY_COUNT && !badges.includes(key))
    badges.push(key);
  return { ...progress, weekly: { weekKey: key, completed, badges } };
}

/** Defensive codec helper for the optional progress.weekly field. */
export function parseWeeklyProgress(raw: unknown): WeeklyProgress | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw))
    return null;
  const record = raw as Record<string, unknown>;
  if (typeof record.weekKey !== 'string' || !isValidDateKey(record.weekKey))
    return null;
  const completedRaw = Array.isArray(record.completed) ? record.completed : [];
  const completed = [
    ...new Set(
      completedRaw.filter(
        (v): v is number =>
          Number.isInteger(v) &&
          (v as number) >= 0 &&
          (v as number) < WEEKLY_TRAY_COUNT,
      ),
    ),
  ].sort((a, b) => a - b);
  const badgesRaw = Array.isArray(record.badges) ? record.badges : [];
  const badges = [
    ...new Set(
      badgesRaw.filter(
        (v): v is string => typeof v === 'string' && isValidDateKey(v),
      ),
    ),
  ].slice(-52);
  return { weekKey: weekKeyForDateKey(record.weekKey), completed, badges };
}
