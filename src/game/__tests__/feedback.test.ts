import { describe, expect, test } from 'bun:test';

import {
  dragProximity,
  shouldRevealSlotGhost,
  snapBurstScale,
  snapPopScale,
} from '@/game/feedback';

const targets = [
  { x: 0, z: 0 },
  { x: 1, z: 0 },
  { x: 0, z: 1 },
];

describe('drag proximity feedback', () => {
  test('reports own zone with accuracy inside tolerance', () => {
    expect(dragProximity(targets[0], targets, 0, 0, 0, 0.5)).toEqual({
      zone: 'own',
      accuracy: 1,
    });
    const edge = dragProximity(targets[0], targets, 0, 0.25, 0, 0.5);
    expect(edge.zone).toBe('own');
    expect(edge.accuracy).toBeCloseTo(0.5, 5);
    expect(dragProximity(targets[0], targets, 0, 0.5, 0, 0.5).zone).toBe('own');
  });

  test('reports wrong near another target and none elsewhere', () => {
    const wrong = dragProximity(targets[0], targets, 0, 1.1, 0, 0.5);
    expect(wrong).toEqual({ zone: 'wrong', accuracy: 0 });
    const tooFar = dragProximity(targets[0], targets, 0, 0.6, 0, 0.3);
    expect(tooFar.zone).toBe('none');
    expect(dragProximity(targets[0], targets, 0, 5, 5, 0.5).zone).toBe('none');
  });

  test('ignores its own index when scanning wrong targets', () => {
    // Even if targets array has duplicates, own check runs first.
    const p = dragProximity(targets[0], targets, 0, 0, 0.1, 0.5);
    expect(p.zone).toBe('own');
    expect(p.accuracy).toBeGreaterThan(0.7);
  });

  test('spare items without an own target only report wrong zones', () => {
    expect(dragProximity(null, targets, -1, 0.9, 0, 0.5)).toEqual({
      zone: 'wrong',
      accuracy: 0,
    });
    expect(dragProximity(null, targets, -1, 0, 0, 0.5).zone).toBe('wrong');
    expect(dragProximity(null, targets, -1, 0.9, 0, 0).zone).toBe('none');
    expect(dragProximity(null, targets, -1, 5, 5, 0.5).zone).toBe('none');
  });

  test('handles invalid tolerance and coordinates without throwing', () => {
    expect(dragProximity(targets[0], targets, 0, 0, 0, 0).zone).toBe('none');
    expect(dragProximity(targets[0], targets, 0, 0, 0, -1).zone).toBe('none');
    expect(dragProximity(targets[0], targets, 0, Number.NaN, 0, 0.5).zone).toBe(
      'none',
    );
  });
});

describe('slot silhouette reveal', () => {
  test('stays hidden at rest and reveals only the picked-up or hinted slot', () => {
    expect(shouldRevealSlotGhost(false, false, false)).toBe(false);
    expect(shouldRevealSlotGhost(false, true, false)).toBe(true);
    expect(shouldRevealSlotGhost(false, false, true)).toBe(true);
    expect(shouldRevealSlotGhost(false, true, true)).toBe(true);
  });

  test('filled slots never show a ghost even when selected or hinted', () => {
    expect(shouldRevealSlotGhost(true, false, false)).toBe(false);
    expect(shouldRevealSlotGhost(true, true, false)).toBe(false);
    expect(shouldRevealSlotGhost(true, false, true)).toBe(false);
    expect(shouldRevealSlotGhost(true, true, true)).toBe(false);
  });
});

describe('snap juice scaling', () => {
  test('pop and burst scales vary subtly with accuracy and clamp', () => {
    expect(snapPopScale(0)).toBe(1);
    expect(snapPopScale(1)).toBeCloseTo(1.12, 5);
    expect(snapPopScale(0.5)).toBeCloseTo(1.06, 5);
    expect(snapPopScale(5)).toBeCloseTo(1.12, 5);
    expect(snapPopScale(-2)).toBe(1);
    expect(snapPopScale(Number.NaN)).toBe(1);

    expect(snapBurstScale(0)).toBeCloseTo(0.88, 5);
    expect(snapBurstScale(1)).toBeCloseTo(1.16, 5);
    expect(snapBurstScale(0.5)).toBeCloseTo(1.02, 5);
    expect(snapBurstScale(9)).toBeCloseTo(1.16, 5);
  });
});
