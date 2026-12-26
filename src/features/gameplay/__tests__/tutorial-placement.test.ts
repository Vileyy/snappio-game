import { describe, expect, test } from 'bun:test';

import { getLevelById } from '@/game/levels/levels';
import { generateLevelLayout } from '@/game/levels/layout';
import {
  BOARD_PADDING,
  BOARD_WORLD,
  tutorialBubbleBottom,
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
