export type DragZone = 'none' | 'own' | 'wrong';

export interface FeedbackPose {
  x: number;
  z: number;
}

export interface DragProximity {
  zone: DragZone;
  /** Snap accuracy 0..1 when over the own target, otherwise 0. */
  accuracy: number;
}

/** Slot silhouettes stay hidden at rest; reveal only the picked-up or hinted slot. */
export function shouldRevealSlotGhost(
  filled: boolean,
  selected: boolean,
  hinted: boolean,
): boolean {
  return !filled && (selected || hinted);
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
}

/**
 * Pure proximity read for drag feedback. Matches the engine's acceptance rule:
 * own target within tolerance wins; otherwise a nearby other target is "wrong".
 */
export function dragProximity(
  ownTarget: FeedbackPose | null,
  targets: readonly FeedbackPose[],
  objectIndex: number,
  x: number,
  z: number,
  tolerance: number,
): DragProximity {
  if (!Number.isFinite(tolerance) || tolerance <= 0)
    return { zone: 'none', accuracy: 0 };
  if (ownTarget) {
    const ownDist = Math.hypot(ownTarget.x - x, ownTarget.z - z);
    if (ownDist <= tolerance) {
      return { zone: 'own', accuracy: clamp01(1 - ownDist / tolerance) };
    }
  }
  for (let i = 0; i < targets.length; i++) {
    if (i === objectIndex) continue;
    const t = targets[i];
    if (Math.hypot(t.x - x, t.z - z) <= tolerance * 0.95) {
      return { zone: 'wrong', accuracy: 0 };
    }
  }
  return { zone: 'none', accuracy: 0 };
}

/** Slightly bigger pop for more accurate snaps; clamped to a subtle range. */
export function snapPopScale(accuracy: number): number {
  return 1 + 0.12 * clamp01(accuracy);
}

/** Sparkle burst size multiplier for the snap accuracy. */
export function snapBurstScale(accuracy: number): number {
  return 0.88 + 0.28 * clamp01(accuracy);
}
