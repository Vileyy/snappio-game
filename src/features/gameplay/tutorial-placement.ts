import { objectIdForIndex } from '@/game/engine/session';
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

export interface TutorialViewport extends TutorialBounds {
  width: number;
}

/** Same world→dp projection as FlatBoard, used to align the coach overlay. */
export function boardProjection(viewport: TutorialViewport) {
  const padTop = viewport.insetTop + BOARD_PADDING.top;
  const padBottom = viewport.insetBottom + BOARD_PADDING.bottom;
  const sx = viewport.width / (BOARD_WORLD.maxX - BOARD_WORLD.minX);
  const usableH = Math.max(1, viewport.height - padTop - padBottom);
  const sy = usableH / (BOARD_WORLD.maxZ - BOARD_WORLD.minZ);
  return {
    x: (wx: number) => (wx - BOARD_WORLD.minX) * sx,
    y: (wz: number) => padTop + (wz - BOARD_WORLD.minZ) * sy,
    sx,
    sy,
  };
}

export interface TutorialStepPoints {
  /** Centre (dp) of the scattered item for the current step. */
  item: { x: number; y: number };
  /** Centre (dp) of that item's matching cutout. */
  slot: { x: number; y: number };
}

/** Screen points for one tutorial step, or null when the index is missing. */
export function tutorialStepPoints(
  layout: LevelLayout,
  stepIndex: number,
  viewport: TutorialViewport,
): TutorialStepPoints | null {
  const scatter = layout.scatter[stepIndex];
  const target = layout.targets[stepIndex];
  if (!scatter || !target) return null;
  const project = boardProjection(viewport);
  return {
    item: { x: project.x(scatter.x), y: project.y(scatter.z) },
    slot: { x: project.x(target.x), y: project.y(target.z) },
  };
}

/** First unplaced item index, or -1 once every required item is placed. */
export function tutorialStepIndex(
  placed: Record<string, true>,
  totalSteps: number,
): number {
  for (let i = 0; i < totalSteps; i++) {
    if (!placed[objectIdForIndex(i)]) return i;
  }
  return -1;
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
