import { mulberry32 } from '@/game/levels/layout';
import { pickSpares } from '@/game/levels/spares';
import { LEVELS } from '@/game/levels/levels';
import { THEMES } from '@/game/levels/themes';
import { ITEM_IDS } from '@/game/objects/item-ids';
import type {
  EndlessBest,
  LevelDef,
  LevelItemDef,
  LevelResult,
  ThemeId,
} from '@/types/game';

/** Endless tray ids live in a reserved range so they never collide with story or daily ids. */
export const ENDLESS_LEVEL_ID_BASE = 20_000;
export const ENDLESS_TOLERANCE = 0.62;
export const ENDLESS_TOLERANCE_STEP = 0.02;
export const ENDLESS_TOLERANCE_FLOOR = 0.42;
/** Spares start from tray index 3 (1 spare) and cap at 2 from tray index 6. */
export const ENDLESS_DISTRACTOR_START_TRAY = 3;
export const ENDLESS_MAX_DISTRACTORS = 2;

/** In-memory run state for a Zen Endless session; only the best summary persists. */
export interface EndlessRun {
  seed: number;
  /** 0-based current tray index. */
  tray: number;
  traysCleared: number;
  totalScore: number;
  totalStars: number;
}

function normalizeSeed(seed: number): number {
  if (!Number.isFinite(seed)) return 1;
  return Math.abs(Math.trunc(seed)) >>> 0;
}

function mixSeed(seed: number, tray: number): number {
  let hash = (seed ^ Math.imul((tray + 1) >>> 0, 0x9e3779b1)) >>> 0;
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b) >>> 0;
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35) >>> 0;
  return (hash ^ (hash >>> 16)) >>> 0;
}

/** Tray size ramps 5 → 6 → 7 → 8 and stays at 8 from tray 4 onward. */
export function trayItemCount(tray: number): number {
  const index = Number.isFinite(tray) ? Math.max(0, Math.floor(tray)) : 0;
  return Math.min(8, 5 + index);
}

/** Tolerance tightens 0.02 per tray from 0.62 and floors at 0.42 from tray 10. */
export function trayTolerance(tray: number): number {
  const index = Number.isFinite(tray) ? Math.max(0, Math.floor(tray)) : 0;
  return Math.max(
    ENDLESS_TOLERANCE_FLOOR,
    Math.round((ENDLESS_TOLERANCE - ENDLESS_TOLERANCE_STEP * index) * 100) /
      100,
  );
}

/** Spare tray items: none before tray 3, 1 on trays 3–5, 2 from tray 6 (total ≤ 10). */
export function endlessDistractorCount(tray: number): number {
  const index = Number.isFinite(tray) ? Math.max(0, Math.floor(tray)) : 0;
  if (index < ENDLESS_DISTRACTOR_START_TRAY) return 0;
  return index >= 6 ? ENDLESS_MAX_DISTRACTORS : 1;
}

/** Deterministic tray for a run seed and 0-based tray index. Pure; no persistence. */
export function generateEndlessTray(
  runSeed: number,
  trayIndex: number,
): LevelDef {
  const seed = normalizeSeed(runSeed);
  const index = Number.isFinite(trayIndex)
    ? Math.max(0, Math.floor(trayIndex))
    : 0;
  const rand = mulberry32(mixSeed(seed, index));
  const themeIds = Object.keys(THEMES) as ThemeId[];
  const themeId = themeIds[Math.floor(rand() * themeIds.length)];
  const count = trayItemCount(index);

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
  for (const model of ITEM_IDS) {
    if (themeItems.length >= count) break;
    if (themeItems.some((item) => item.model === model)) continue;
    const fallback = globalItems.find((item) => item.model === model);
    if (fallback) themeItems.push(fallback);
  }
  const pool = [...themeItems];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const items = pool.slice(0, count);
  const distractors = pickSpares(
    items,
    endlessDistractorCount(index),
    rand,
    pool.slice(count),
  );
  return {
    id: ENDLESS_LEVEL_ID_BASE + index,
    name: 'Zen Endless',
    theme: themeId,
    difficulty: 2,
    tolerance: trayTolerance(index),
    ...(index >= 6
      ? { twist: { kind: 'limited' as const, capacity: 2 } }
      : null),
    items,
    ...(distractors.length > 0 ? { distractors } : null),
  };
}

export function createEndlessRun(seed: number): EndlessRun {
  return {
    seed: normalizeSeed(seed),
    tray: 0,
    traysCleared: 0,
    totalScore: 0,
    totalStars: 0,
  };
}

function sanitizeCount(value: number): number {
  return Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
}

/**
 * Merges a run into the personal best component-wise, strictly monotonically.
 * Missing best starts from the sanitized run; worse runs and ties keep the best.
 */
export function mergeEndlessBest(
  best: EndlessBest | null | undefined,
  run: Pick<EndlessRun, 'traysCleared' | 'totalScore' | 'totalStars'>,
): EndlessBest {
  const safeRun: EndlessBest = {
    traysCleared: sanitizeCount(run.traysCleared),
    totalScore: sanitizeCount(run.totalScore),
    totalStars: sanitizeCount(run.totalStars),
  };
  if (!best) return safeRun;
  return {
    traysCleared: Math.max(
      sanitizeCount(best.traysCleared),
      safeRun.traysCleared,
    ),
    totalScore: Math.max(sanitizeCount(best.totalScore), safeRun.totalScore),
    totalStars: Math.max(sanitizeCount(best.totalStars), safeRun.totalStars),
  };
}

/** Records a completed tray and rolls the run to the next tray (pure, immutable). */
export function advanceEndlessRun(
  run: EndlessRun,
  result: Pick<LevelResult, 'score' | 'stars'>,
): EndlessRun {
  const score = Number.isFinite(result.score)
    ? Math.max(0, Math.round(result.score))
    : 0;
  const stars = Number.isFinite(result.stars)
    ? Math.max(0, Math.min(3, Math.round(result.stars)))
    : 0;
  return {
    ...run,
    tray: run.tray + 1,
    traysCleared: run.traysCleared + 1,
    totalScore: run.totalScore + score,
    totalStars: run.totalStars + stars,
  };
}
