import type { LevelLayout } from '@/types/game';

/** Must match WORLD in FlatBoard.tsx. */
export const BOARD_WORLD = { minX: -1.9, maxX: 1.9, minZ: -3.75, maxZ: 3.3 };

/** Must match FlatBoard's vertical HUD reservation (96 dp top / 88 dp bottom). */
export const BOARD_PADDING = { top: 96, bottom: 88 };

const ITEM_HALF_DP = 32;
const ROW_GAP_DP = 6;

export interface TutorialBounds {
  height: number;
  insetTop: number;
  insetBottom: number;
}

/**
 * CSS `bottom` offset (dp) that parks the Level 1 tutorial bubble in the empty
 * band between the target tray and the first scattered item row.
 */
export function tutorialBubbleBottom(
  layout: LevelLayout,
  bounds: TutorialBounds,
): number {
  const padTop = bounds.insetTop + BOARD_PADDING.top;
  const padBottom = bounds.insetBottom + BOARD_PADDING.bottom;
  const usableH = Math.max(1, bounds.height - padTop - padBottom);
  const sy = usableH / (BOARD_WORLD.maxZ - BOARD_WORLD.minZ);
  if (layout.scatter.length === 0) return padBottom;
  const itemTopZ = Math.min(...layout.scatter.map((pose) => pose.z));
  const itemTopY = padTop + (itemTopZ - BOARD_WORLD.minZ) * sy - ITEM_HALF_DP;
  return Math.max(padBottom, bounds.height - itemTopY + ROW_GAP_DP);
}
