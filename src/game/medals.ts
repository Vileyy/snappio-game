/** Speed medals are an optional cosmetic goal; stars/score never depend on them. */
export type MedalId = 'gold' | 'silver' | 'bronze';

export const MEDAL_GOLD_RATIO = 0.5;
export const MEDAL_SILVER_RATIO = 0.75;

/**
 * Pure medal derivation from a run's elapsed time and the level's countdown.
 * Gold ≤ 50% of the limit, silver ≤ 75%, bronze ≤ 100%; untimed → no medal.
 */
export function speedMedal(timeMs: number, limitMs: number): MedalId | null {
  if (
    !Number.isFinite(timeMs) ||
    !Number.isFinite(limitMs) ||
    timeMs < 0 ||
    limitMs <= 0
  )
    return null;
  if (timeMs <= limitMs * MEDAL_GOLD_RATIO) return 'gold';
  if (timeMs <= limitMs * MEDAL_SILVER_RATIO) return 'silver';
  if (timeMs <= limitMs) return 'bronze';
  return null;
}
