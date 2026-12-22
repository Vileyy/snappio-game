import { describe, expect, test } from 'bun:test';

import {
  ENDLESS_DISTRACTOR_START_TRAY,
  ENDLESS_LEVEL_ID_BASE,
  ENDLESS_MAX_DISTRACTORS,
  ENDLESS_TOLERANCE,
  ENDLESS_TOLERANCE_FLOOR,
  advanceEndlessRun,
  createEndlessRun,
  endlessDistractorCount,
  generateEndlessTray,
  mergeEndlessBest,
  trayItemCount,
  trayTolerance,
} from '@/game/endless';
import {
  TABLE,
  generateLevelLayout,
  levelDistractors,
} from '@/game/levels/layout';
import { LEVELS } from '@/game/levels/levels';
import { THEMES } from '@/game/levels/themes';
import { ITEM_IDS } from '@/game/objects/item-ids';
import { ITEM_LABELS_VI } from '@/i18n/content';

describe('zen endless tray generation', () => {
  test('same run seed and tray always generate the same tray', () => {
    for (const seed of [1, 42, 987654321]) {
      for (let tray = 0; tray < 8; tray++) {
        const a = generateEndlessTray(seed, tray);
        const b = generateEndlessTray(seed, tray);
        expect(a).toEqual(b);
        expect(a.id).toBe(ENDLESS_LEVEL_ID_BASE + tray);
        expect(a.name).toBe('Zen Endless');
        expect(a.tolerance).toBe(trayTolerance(tray));
        expect(THEMES[a.theme]).toBeDefined();
      }
    }
  });

  test('different seeds and tray indexes vary from each other', () => {
    const signatures = new Set(
      Array.from({ length: 20 }, (_, seed) => {
        const tray = generateEndlessTray(seed + 1, 0);
        return `${tray.theme}:${tray.items.map((item) => item.model).join(',')}`;
      }),
    );
    expect(signatures.size).toBeGreaterThan(1);
    const run = createEndlessRun(123);
    const first = generateEndlessTray(run.seed, 0);
    const second = generateEndlessTray(run.seed, 1);
    expect(first.id).not.toBe(second.id);
    expect(`${first.theme}:${first.items.map((i) => i.model)}`).not.toBe(
      `${second.theme}:${second.items.map((i) => i.model)}`,
    );
  });

  test('tolerance tightens gradually per tray and floors at 0.42 from tray 10', () => {
    expect(trayTolerance(0)).toBe(ENDLESS_TOLERANCE);
    expect(trayTolerance(1)).toBe(0.6);
    expect(trayTolerance(5)).toBe(0.52);
    expect(trayTolerance(10)).toBe(ENDLESS_TOLERANCE_FLOOR);
    expect(trayTolerance(50)).toBe(ENDLESS_TOLERANCE_FLOOR);
    expect(trayTolerance(Number.NaN)).toBe(ENDLESS_TOLERANCE);
    expect(generateEndlessTray(77, 0).tolerance).toBe(0.62);
    expect(generateEndlessTray(77, 3).tolerance).toBe(0.56);
    expect(generateEndlessTray(77, 12).tolerance).toBe(0.42);
    // Still untimed (no timer tier).
    expect(generateEndlessTray(77, 12).timeLimitMs).toBeUndefined();
  });

  test('limited-tray twist starts at tray 6 with capacity 2 deterministically', () => {
    for (let tray = 0; tray < 12; tray++) {
      const level = generateEndlessTray(321, tray);
      if (tray >= 6) {
        expect(level.twist).toEqual({ kind: 'limited', capacity: 2 });
      } else {
        expect(level.twist).toBeUndefined();
      }
      expect(generateEndlessTray(321, tray)).toEqual(level);
    }
  });

  test('tray size ramps 5 → 8 with unique valid items and translated labels', () => {
    expect([0, 1, 2, 3, 4, 10].map(trayItemCount)).toEqual([5, 6, 7, 8, 8, 8]);
    expect(trayItemCount(-5)).toBe(5);
    expect(trayItemCount(Number.NaN)).toBe(5);
    for (let tray = 0; tray < 20; tray++) {
      const level = generateEndlessTray(777, tray);
      expect(level.items).toHaveLength(trayItemCount(tray));
      expect(level.items.every((item) => ITEM_IDS.includes(item.model))).toBe(
        true,
      );
      expect(new Set(level.items.map((item) => item.model)).size).toBe(
        level.items.length,
      );
      for (const item of level.items) {
        expect(ITEM_LABELS_VI[item.label]?.trim().length ?? 0).toBeGreaterThan(
          0,
        );
      }
    }
  });

  test('spares start at tray 3 and cap at 2 with unique tray objects', () => {
    expect(ENDLESS_DISTRACTOR_START_TRAY).toBe(3);
    expect(ENDLESS_MAX_DISTRACTORS).toBe(2);
    expect([0, 1, 2, 3, 5, 6, 7, 30].map(endlessDistractorCount)).toEqual([
      0, 0, 0, 1, 1, 2, 2, 2,
    ]);
    expect(endlessDistractorCount(-5)).toBe(0);
    expect(endlessDistractorCount(Number.NaN)).toBe(0);
    for (let tray = 0; tray < 12; tray++) {
      const level = generateEndlessTray(321, tray);
      const spares = levelDistractors(level);
      const expected = endlessDistractorCount(tray);
      expect(spares).toHaveLength(expected);
      expect(level.items.length + spares.length).toBeLessThanOrEqual(10);
      if (expected === 0) {
        expect(level.distractors).toBeUndefined();
      } else {
        expect(level.distractors).toEqual(spares);
      }
      const models = new Set(level.items.map((i) => i.model));
      const labels = new Set(level.items.map((i) => i.label));
      for (const spare of spares) {
        expect(models.has(spare.model)).toBe(false);
        expect(labels.has(spare.label)).toBe(false);
        expect(ITEM_LABELS_VI[spare.label]?.trim().length ?? 0).toBeGreaterThan(
          0,
        );
        models.add(spare.model);
        labels.add(spare.label);
      }
      expect(generateEndlessTray(321, tray)).toEqual(level);
    }
  });

  test('many consecutive trays never overlap and cover valid targets and scatter poses', () => {
    const footprintX = 0.78;
    const footprintZ = 0.75;
    for (const seed of [1, 7, 99, 12345, 424242]) {
      for (let tray = 0; tray < 30; tray++) {
        const level = generateEndlessTray(seed, tray);
        expect(LEVELS.some((story) => story.id === level.id)).toBe(false);
        const layout = generateLevelLayout(level);
        expect(layout.targets).toHaveLength(level.items.length);
        expect(layout.scatter).toHaveLength(
          level.items.length + levelDistractors(level).length,
        );
        for (const pose of [...layout.targets, ...layout.scatter]) {
          expect(pose.x).toBeGreaterThan(TABLE.minX);
          expect(pose.x).toBeLessThan(TABLE.maxX);
          expect(pose.z).toBeGreaterThan(TABLE.minZ);
          expect(pose.z).toBeLessThan(TABLE.maxZ);
        }
        for (let i = 0; i < layout.targets.length; i++) {
          for (let j = i + 1; j < layout.targets.length; j++) {
            const d = Math.hypot(
              layout.targets[i].x - layout.targets[j].x,
              layout.targets[i].z - layout.targets[j].z,
            );
            expect(d).toBeGreaterThan(level.tolerance! * 1.2);
          }
        }
        for (let i = 0; i < layout.scatter.length; i++) {
          for (let j = i + 1; j < layout.scatter.length; j++) {
            const a = layout.scatter[i];
            const b = layout.scatter[j];
            const gap = Math.max(
              Math.abs(a.x - b.x) - footprintX,
              Math.abs(a.z - b.z) - footprintZ,
            );
            expect(gap).toBeGreaterThan(0.08);
          }
        }
        const minTargetZ = Math.max(...layout.targets.map((t) => t.z));
        const minScatterZ = Math.min(...layout.scatter.map((s) => s.z));
        expect(minScatterZ - minTargetZ).toBeGreaterThan(0.4);
      }
    }
  });
});

describe('zen endless run state', () => {
  test('run counter, score and stars advance immutably per completed tray', () => {
    const start = createEndlessRun(42);
    expect(start).toEqual({
      seed: 42,
      tray: 0,
      traysCleared: 0,
      totalScore: 0,
      totalStars: 0,
    });

    const first = advanceEndlessRun(start, { score: 540, stars: 3 });
    expect(start.tray).toBe(0);
    expect(first.tray).toBe(1);
    expect(first.traysCleared).toBe(1);
    expect(first.totalScore).toBe(540);
    expect(first.totalStars).toBe(3);

    const second = advanceEndlessRun(first, { score: 410, stars: 2 });
    expect(second.seed).toBe(42);
    expect(second.tray).toBe(2);
    expect(second.traysCleared).toBe(2);
    expect(second.totalScore).toBe(950);
    expect(second.totalStars).toBe(5);

    const next = generateEndlessTray(second.seed, second.tray);
    expect(next.items).toHaveLength(7);
  });

  test('normalizes bad seeds and clamps corrupt result values', () => {
    expect(createEndlessRun(-7).seed).toBe(7);
    expect(createEndlessRun(Number.NaN).seed).toBe(1);
    const normalized = advanceEndlessRun(createEndlessRun(5), {
      score: -50,
      stars: 9,
    });
    expect(normalized.totalScore).toBe(0);
    expect(normalized.totalStars).toBe(3);
    const nan = advanceEndlessRun(createEndlessRun(5), {
      score: Number.NaN,
      stars: Number.NaN,
    });
    expect(nan.totalScore).toBe(0);
    expect(nan.totalStars).toBe(0);
  });
});

describe('zen endless personal best', () => {
  test('first run seeds the best from the completed run', () => {
    expect(mergeEndlessBest(undefined, createEndlessRun(1))).toEqual({
      traysCleared: 0,
      totalScore: 0,
      totalStars: 0,
    });
    const run = {
      traysCleared: 2,
      totalScore: 910,
      totalStars: 5,
    };
    expect(mergeEndlessBest(null, run)).toEqual(run);
  });

  test('improvements update each metric, worse runs and ties keep the best', () => {
    const best = { traysCleared: 3, totalScore: 900, totalStars: 7 };
    expect(
      mergeEndlessBest(best, {
        traysCleared: 4,
        totalScore: 1200,
        totalStars: 9,
      }),
    ).toEqual({ traysCleared: 4, totalScore: 1200, totalStars: 9 });
    expect(
      mergeEndlessBest(best, {
        traysCleared: 1,
        totalScore: 300,
        totalStars: 1,
      }),
    ).toEqual(best);
    expect(mergeEndlessBest(best, { ...best })).toEqual(best);
    expect(
      mergeEndlessBest(best, {
        traysCleared: 2,
        totalScore: 1000,
        totalStars: 6,
      }),
    ).toEqual({ traysCleared: 3, totalScore: 1000, totalStars: 7 });
    expect(best).toEqual({ traysCleared: 3, totalScore: 900, totalStars: 7 });
  });

  test('sanitizes negative, fractional and non-finite inputs', () => {
    expect(
      mergeEndlessBest(
        { traysCleared: -2, totalScore: Number.NaN, totalStars: Infinity },
        {
          traysCleared: -4,
          totalScore: -50,
          totalStars: Number.NEGATIVE_INFINITY,
        },
      ),
    ).toEqual({ traysCleared: 0, totalScore: 0, totalStars: 0 });
    expect(
      mergeEndlessBest(
        { traysCleared: 2.4, totalScore: 500.4, totalStars: 3.6 },
        { traysCleared: 1.6, totalScore: 500.6, totalStars: 2.2 },
      ),
    ).toEqual({ traysCleared: 2, totalScore: 501, totalStars: 4 });
  });
});
