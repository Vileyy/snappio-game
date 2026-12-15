import type { LevelDef, LevelLayout, ObjectPose } from '@/types/game';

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

/** Scatter zone sits in front of the target grid (closer to the player). */
export function getScatterZone(count: number) {
  const rows = Math.ceil(count / 2);
  return {
    minX: -1.18,
    maxX: 1.18,
    minZ: rows >= 4 ? 0.75 : 0.3,
    maxZ: 2.78,
  };
}

function jitteredGridFallback(count: number, rand: () => number, zone: ReturnType<typeof getScatterZone>): ObjectPose[] {
  const cols = count > 6 ? 4 : 3;
  const rows = Math.ceil(count / cols);
  const poses: ObjectPose[] = [];
  for (let i = 0; i < count; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const xStep = (zone.maxX - zone.minX) / Math.max(1, cols - 1);
    const zStep = (zone.maxZ - zone.minZ) / Math.max(1, rows - 1);
    poses.push({
      x: zone.minX + c * xStep + (rand() - 0.5) * xStep * 0.25,
      z: zone.minZ + r * zStep + (rand() - 0.5) * zStep * 0.25,
      rotY: (rand() - 0.5) * 0.9,
    });
  }
  return poses;
}

/**
 * Deterministic level layout: target grid + non-overlapping scattered objects.
 * Pure function of level.id and item count — unit tested.
 */
export function generateLevelLayout(level: Pick<LevelDef, 'id' | 'items'>): LevelLayout {
  const count = level.items.length;
  const targets = getTargetSlots(count);
  const zone = getScatterZone(count);
  const rand = mulberry32(level.id * 7919 + 13);
  const minDist = count > 6 ? 0.68 : 0.74;
  const scatter: ObjectPose[] = [];
  const maxAttempts = 6000;

  for (let i = 0; i < count; i++) {
    let placed = false;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const x = zone.minX + rand() * (zone.maxX - zone.minX);
      const z = zone.minZ + rand() * (zone.maxZ - zone.minZ);
      const ok = scatter.every((p) => Math.hypot(p.x - x, p.z - z) >= minDist);
      if (ok) {
        scatter.push({ x, z, rotY: (rand() - 0.5) * 1.1 });
        placed = true;
        break;
      }
    }
    if (!placed) {
      // Deterministic fallback: rebuild cleanly with a jittered grid.
      return { targets, scatter: jitteredGridFallback(count, rand, zone) };
    }
  }
  return { targets, scatter };
}

/** Keeps dragged objects on the tabletop. */
export function clampToTable(x: number, z: number, margin = 0.12): { x: number; z: number } {
  return {
    x: Math.max(TABLE.minX + margin, Math.min(TABLE.maxX - margin, x)),
    z: Math.max(TABLE.minZ + margin, Math.min(TABLE.maxZ - margin, z)),
  };
}
