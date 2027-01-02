import { describe, expect, test } from 'bun:test';

import { getLevelById } from '@/game/levels/levels';
import { generateLevelLayout } from '@/game/levels/layout';
import {
  BOARD_PADDING,
  BOARD_WORLD,
  boardProjection,
  tutorialBubbleBottom,
  tutorialStepIndex,
  tutorialStepPoints,
} from '../tutorial-placement';

describe('tutorial bubble placement', () => {
  test('anchors above the first item row with a fixed gap', () => {
    const level = getLevelById(1);
    expect(level).toBeDefined();
    const layout = generateLevelLayout(level!);
    const bounds = { height: 894, insetTop: 38, insetBottom: 0 };
    const padTop = bounds.insetTop + BOARD_PADDING.top;
    const usableH = bounds.height - padTop - BOARD_PADDING.bottom;
    const sy = usableH / (BOARD_WORLD.maxZ - BOARD_WORLD.minZ);
    const firstItemTop =
      padTop +
      (Math.min(...layout.scatter.map((pose) => pose.z)) - BOARD_WORLD.minZ) *
        sy -
      32;
    const bottom = tutorialBubbleBottom(layout, bounds);
    expect(bounds.height - bottom).toBeCloseTo(firstItemTop - 6, 5);
  });

  test('falls back to the HUD bottom inset when there is nothing to anchor to', () => {
    const bottom = tutorialBubbleBottom(
      { targets: [], scatter: [] },
      { height: 800, insetTop: 30, insetBottom: 12 },
    );
    expect(bottom).toBe(12 + BOARD_PADDING.bottom);
  });
});

describe('tutorial step geometry', () => {
  const viewport = {
    width: 393,
    height: 852,
    insetTop: 38,
    insetBottom: 0,
  };

  test('maps the current item and its cutout with the FlatBoard projection', () => {
    const level = getLevelById(1)!;
    const layout = generateLevelLayout(level);
    const points = tutorialStepPoints(layout, 2, viewport);
    expect(points).not.toBeNull();
    const project = boardProjection(viewport);
    const scatter = layout.scatter[2];
    const target = layout.targets[2];
    expect(points!.item.x).toBeCloseTo(project.x(scatter.x), 5);
    expect(points!.item.y).toBeCloseTo(project.y(scatter.z), 5);
    expect(points!.slot.x).toBeCloseTo(project.x(target.x), 5);
    expect(points!.slot.y).toBeCloseTo(project.y(target.z), 5);
    expect(points!.slot.y).toBeLessThan(points!.item.y);
  });

  test('returns null for missing steps or an empty layout', () => {
    const level = getLevelById(1)!;
    const layout = generateLevelLayout(level);
    expect(tutorialStepPoints(layout, 5, viewport)).toBeNull();
    expect(
      tutorialStepPoints({ targets: [], scatter: [] }, 0, viewport),
    ).toBeNull();
  });

  test('advances to the first unplaced item and ends after the last one', () => {
    expect(tutorialStepIndex({}, 5)).toBe(0);
    expect(tutorialStepIndex({ 'obj-2': true }, 5)).toBe(0);
    expect(tutorialStepIndex({ 'obj-0': true }, 5)).toBe(1);
    const allButLast: Record<string, true> = {
      'obj-0': true,
      'obj-1': true,
      'obj-2': true,
      'obj-3': true,
    };
    expect(tutorialStepIndex(allButLast, 5)).toBe(4);
    expect(tutorialStepIndex({ ...allButLast, 'obj-4': true }, 5)).toBe(-1);
    expect(tutorialStepIndex({}, 0)).toBe(-1);
  });
});
