import { describe, expect, test } from 'bun:test';

import { DEFAULT_TOLERANCE, TABLE, generateLevelLayout, getTargetSlots, mulberry32 } from '@/game/levels/layout';
import { LEVELS } from '@/game/levels/levels';
import { THEMES } from '@/game/levels/themes';

describe('level content', () => {
  test('30 levels with unique ascending ids and valid themes', () => {
    expect(LEVELS.length).toBe(30);
    const ids = LEVELS.map((l) => l.id);
    expect(new Set(ids).size).toBe(30);
    expect(ids).toEqual([...ids].sort((a, b) => a - b));
    for (const level of LEVELS) {
      expect(THEMES[level.theme]).toBeDefined();
      expect(level.items.length).toBeGreaterThanOrEqual(5);
      expect(level.items.length).toBeLessThanOrEqual(8);
      expect(level.name.length).toBeGreaterThan(2);
      for (const item of level.items) {
        expect(item.label.length).toBeGreaterThan(1);
      }
    }
  });

  test('every theme has exactly three levels, ramping in size', () => {
    for (const theme of Object.keys(THEMES)) {
      const ofTheme = LEVELS.filter((l) => l.theme === theme);
      expect(ofTheme.length).toBe(3);
      expect(ofTheme[0].items.length).toBe(5);
      expect(ofTheme[1].items.length).toBeGreaterThanOrEqual(6);
      expect(ofTheme[2].items.length).toBe(8);
    }
  });
});

describe('layout generation', () => {
  test('is deterministic per level', () => {
    for (const level of LEVELS) {
      const a = generateLevelLayout(level);
      const b = generateLevelLayout(level);
      expect(a).toEqual(b);
    }
  });

  test('provides one target and one scatter pose per item, inside the table', () => {
    for (const level of LEVELS) {
      const layout = generateLevelLayout(level);
      expect(layout.targets.length).toBe(level.items.length);
      expect(layout.scatter.length).toBe(level.items.length);
      for (const pose of [...layout.targets, ...layout.scatter]) {
        expect(pose.x).toBeGreaterThan(TABLE.minX);
        expect(pose.x).toBeLessThan(TABLE.maxX);
        expect(pose.z).toBeGreaterThan(TABLE.minZ);
        expect(pose.z).toBeLessThan(TABLE.maxZ);
        expect(Number.isFinite(pose.x)).toBe(true);
        expect(Number.isFinite(pose.z)).toBe(true);
      }
    }
  });

  test('targets never overlap and stay clear of the scatter zone', () => {
    for (const level of LEVELS) {
      const layout = generateLevelLayout(level);
      for (let i = 0; i < layout.targets.length; i++) {
        for (let j = i + 1; j < layout.targets.length; j++) {
          const d = Math.hypot(
            layout.targets[i].x - layout.targets[j].x,
            layout.targets[i].z - layout.targets[j].z,
          );
          expect(d).toBeGreaterThan(DEFAULT_TOLERANCE * 1.2);
        }
      }
      const minTargetZ = Math.max(...layout.targets.map((t) => t.z));
      const minScatterZ = Math.min(...layout.scatter.map((s) => s.z));
      expect(minScatterZ - minTargetZ).toBeGreaterThan(0.4);
    }
  });

  test('scattered objects do not intersect each other', () => {
    for (const level of LEVELS) {
      const layout = generateLevelLayout(level);
      for (let i = 0; i < layout.scatter.length; i++) {
        for (let j = i + 1; j < layout.scatter.length; j++) {
          const d = Math.hypot(
            layout.scatter[i].x - layout.scatter[j].x,
            layout.scatter[i].z - layout.scatter[j].z,
          );
          expect(d).toBeGreaterThan(0.55);
        }
      }
    }
  });

  test('slot helper handles odd counts without duplicate positions', () => {
    const five = getTargetSlots(5);
    expect(five.length).toBe(5);
    expect(five[4].x).toBe(0);
    const keys = new Set(five.map((p) => `${p.x}:${p.z}`));
    expect(keys.size).toBe(5);
  });

  test('seeded PRNG is stable and bounded', () => {
    const a = mulberry32(123);
    const b = mulberry32(123);
    for (let i = 0; i < 20; i++) {
      const v = a();
      expect(v).toBe(b());
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});
