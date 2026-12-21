import { LEVELS } from '@/game/levels/levels';
import type { LevelItemDef, ThemeId } from '@/types/game';

/** Unique-by-model item definitions available in one theme's story levels. */
export function themeItemDefs(themeId: ThemeId): LevelItemDef[] {
  const seen = new Set<string>();
  const items: LevelItemDef[] = [];
  for (const level of LEVELS) {
    if (level.theme !== themeId) continue;
    for (const item of level.items) {
      if (seen.has(item.model)) continue;
      seen.add(item.model);
      items.push(item);
    }
  }
  return items;
}

function shuffle<T>(list: T[], rand: () => number): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/**
 * Picks deterministic spare tray items distinct in model and label from the
 * required set, preferring theme items before falling back to the global pool.
 */
export function pickSpares(
  required: readonly LevelItemDef[],
  count: number,
  rand: () => number,
  preferred: readonly LevelItemDef[] = [],
): LevelItemDef[] {
  const safe = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  if (safe === 0) return [];
  const usedModels = new Set(required.map((item) => item.model));
  const usedLabels = new Set(required.map((item) => item.label));
  const available = (source: readonly LevelItemDef[]): LevelItemDef[] => {
    const picked: LevelItemDef[] = [];
    for (const item of source) {
      if (usedModels.has(item.model) || usedLabels.has(item.label)) continue;
      usedModels.add(item.model);
      usedLabels.add(item.label);
      picked.push(item);
    }
    return picked;
  };
  const themePool = shuffle(available(preferred), rand);
  const globalPool = shuffle(
    available(LEVELS.flatMap((level) => level.items)),
    rand,
  );
  return [...themePool, ...globalPool].slice(0, safe);
}
