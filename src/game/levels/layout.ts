import type {
  LevelDef,
  LevelItemDef,
  LevelLayout,
  ObjectPose,
} from '@/types/game';

/** Playable tabletop bounds in world units (shared by engine + renderer). */
export const TABLE = {
  minX: -1.8,
  maxX: 1.8,
  minZ: -3.6,
  maxZ: 3.2,
  topY: 0,
} as const;

export const DEFAULT_TOLERANCE = 0.62;

/** Small deterministic PRNG so layouts are stable across sessions/devices. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Target slots: tidy 2-column grid in the upper (far) part of the tabletop. */
export function getTargetSlots(count: number): ObjectPose[] {
  const colX = 0.74;
  const rowSpacing = 0.92;
  const zStart = -2.95;
  const slots: ObjectPose[] = [];
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / 2);
    const col = i % 2;
    const isLastOdd = i === count - 1 && count % 2 === 1;
    slots.push({
      x: isLastOdd ? 0 : col === 0 ? -colX : colX,
      z: zStart + row * rowSpacing,
      rotY: 0,
    });
  }
  return slots;
}

/** Spare tray items for a level; hidden-silhouette levels do not combine with spares in v1. */
export function levelDistractors(
  level: Pick<LevelDef, 'distractors' | 'twist'>,
): LevelItemDef[] {
  if (level.twist?.kind === 'hidden') return [];
  return level.distractors ?? [];
}

/** Scatter zone sits in front of the target grid (closer to the player). */
export function getScatterZone(count: number) {
  if (count > 8) {
    // Extra tray items need a wider 4×3 grid; still clear of the target grid.
    return {
      minX: -1.5,
      maxX: 1.5,
      minZ: 1.05,
      maxZ: 2.86,
    };
  }
  return {
    minX: -1.1,
    maxX: 1.1,
    minZ: count > 6 ? 1.1 : 0.5,
    maxZ: 2.86,
  };
}

/**
 * Deterministic level layout: target grid + evenly spaced scattered objects.
 * A 3-column jittered grid keeps item footprints apart on every screen size
 * (4 columns above 8 tray items so spares still clear each other);
 * the old random scatter let items overlap on most levels. Pure, unit tested.
 */
export function generateLevelLayout(
  level: Pick<LevelDef, 'id' | 'items' | 'distractors' | 'twist'>,
): LevelLayout {
  const count = level.items.length + levelDistractors(level).length;
  const targets = getTargetSlots(level.items.length);
  const zone = getScatterZone(count);
  const rand = mulberry32(level.id * 7919 + 13);
  const cols = count > 8 ? 4 : 3;
  const rows = Math.ceil(count / cols);
  const xStep = (zone.maxX - zone.minX) / (cols - 1);
  const rowStep =
    rows > 1 ? Math.min(0.95, (zone.maxZ - zone.minZ) / (rows - 1)) : 0;
  const zMid = (zone.minZ + zone.maxZ) / 2;
  const jitterX = count > 8 ? 0.08 : 0.12;
  const jitterZ = count > 8 ? 0.03 : 0.04;
  const scatter: ObjectPose[] = [];

  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const colsInRow = Math.min(cols, count - row * cols);
    // Center short rows (5th/8th/9th+ item) so the last row never hangs left.
    const x = -((colsInRow - 1) * xStep) / 2 + col * xStep;
    const z = zMid + (row - (rows - 1) / 2) * rowStep;
    scatter.push({
      x: x + (rand() - 0.5) * jitterX,
      z: z + (rand() - 0.5) * jitterZ,
      rotY: (rand() - 0.5) * 0.44,
    });
  }
  return { targets, scatter };
}

/** Keeps dragged objects on the tabletop. */
export function clampToTable(
  x: number,
  z: number,
  margin = 0.12,
): { x: number; z: number } {
  return {
    x: Math.max(TABLE.minX + margin, Math.min(TABLE.maxX - margin, x)),
    z: Math.max(TABLE.minZ + margin, Math.min(TABLE.maxZ - margin, z)),
  };
}
