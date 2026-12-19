import { describe, expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import {
  DEFAULT_TOLERANCE,
  TABLE,
  generateLevelLayout,
  getTargetSlots,
  mulberry32,
} from '@/game/levels/layout';
import { LEVELS, toleranceForLevel } from '@/game/levels/levels';
import { THEMES } from '@/game/levels/themes';
import { ITEM_IDS } from '@/game/objects/item-ids';

const ROOT = join(import.meta.dir, '..', '..', '..', '..');
const DUPLICATE_LEVEL_IDS = [33, 39, 48, 57, 63];

describe('level content', () => {
  test('69 levels with unique ascending ids and valid themes', () => {
    expect(LEVELS.length).toBe(69);
    const ids = LEVELS.map((l) => l.id);
    expect(new Set(ids).size).toBe(69);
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
    expect(Object.keys(THEMES).length).toBe(23);
    for (const theme of Object.keys(THEMES)) {
      const ofTheme = LEVELS.filter((l) => l.theme === theme);
      expect(ofTheme.length).toBe(3);
      expect(ofTheme[0].items.length).toBeGreaterThanOrEqual(5);
      expect(ofTheme[0].items.length).toBeLessThanOrEqual(
        ofTheme[1].items.length,
      );
      expect(ofTheme[1].items.length).toBeLessThanOrEqual(
        ofTheme[2].items.length,
      );
      expect(ofTheme[2].items.length).toBe(8);
    }
  });

  test('late levels require tighter snap tolerance than early ones', () => {
    let prev = DEFAULT_TOLERANCE;
    for (const level of LEVELS.filter((l) => l.id > 30)) {
      expect(level.tolerance).toBeDefined();
      expect(level.tolerance!).toBeLessThan(DEFAULT_TOLERANCE);
      expect(level.tolerance!).toBeGreaterThanOrEqual(0.32);
      expect(level.tolerance!).toBeLessThanOrEqual(prev);
      expect(level.tolerance!).toBe(toleranceForLevel(level.id));
      prev = level.tolerance!;
    }
    expect(prev).toBe(0.32);
    for (const level of LEVELS.filter((l) => l.id <= 30)) {
      expect(level.tolerance).toBeUndefined();
      expect(toleranceForLevel(level.id)).toBe(DEFAULT_TOLERANCE);
    }
  });

  test('tightest tolerance still leaves targets unambiguous', () => {
    const tight = toleranceForLevel(60);
    expect(tight).toBe(0.32);
    const slots = getTargetSlots(8);
    for (let i = 0; i < slots.length; i++) {
      for (let j = i + 1; j < slots.length; j++) {
        const d = Math.hypot(slots[i].x - slots[j].x, slots[i].z - slots[j].z);
        // Wrong-target detection uses 0.95 × tolerance; slots must stay clear of both.
        expect(d).toBeGreaterThan(tight * 2);
      }
    }
  });

  test('lookalike and duplicate levels have one numbered duplicate pair and unique labels', () => {
    const withDuplicates = LEVELS.filter(
      (l) => new Set(l.items.map((item) => item.model)).size < l.items.length,
    );
    expect(withDuplicates.map((l) => l.id)).toEqual(DUPLICATE_LEVEL_IDS);
    for (const id of DUPLICATE_LEVEL_IDS) {
      const level = LEVELS.find((l) => l.id === id)!;
      const counts = new Map<string, number>();
      for (const item of level.items)
        counts.set(item.model, (counts.get(item.model) ?? 0) + 1);
      const pairs = [...counts.values()].filter((n) => n > 1);
      expect(pairs).toEqual([2]);
      expect(new Set(level.items.map((item) => item.label)).size).toBe(
        level.items.length,
      );
      const dupItems = level.items.filter(
        (item) => counts.get(item.model) === 2,
      );
      expect(dupItems).toHaveLength(2);
      expect(dupItems.every((item) => /\d$/.test(item.label))).toBe(true);
      expect(level.items).toHaveLength(8);
    }
    const modelsOf = (id: number) =>
      LEVELS.find((l) => l.id === id)!.items.map((i) => i.model) as string[];
    expect(modelsOf(33)).toEqual(
      expect.arrayContaining(['paintbrush', 'brush2']),
    );
    expect(modelsOf(57)).toEqual(expect.arrayContaining(['book', 'openBook']));
    expect(modelsOf(63)).toEqual(
      expect.arrayContaining(['book', 'openBook', 'pen', 'pencil']),
    );
  });

  test('every level item maps to an existing art asset', () => {
    for (const level of LEVELS) {
      for (const item of level.items) {
        expect(ITEM_IDS as readonly string[]).toContain(item.model);
        expect(
          existsSync(join(ROOT, 'assets', 'items', `${item.model}.png`)),
        ).toBe(true);
      }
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

  test('scattered objects keep clear of each other', () => {
    // 64dp item is ~0.78 x 0.75 world units once tilted on a 360dp phone.
    const footprintX = 0.78;
    const footprintZ = 0.75;
    for (const level of LEVELS) {
      const layout = generateLevelLayout(level);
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
    }
  });

  test('modified duplicate/lookalike levels keep layout clearance and coverage', () => {
    for (const id of DUPLICATE_LEVEL_IDS) {
      const level = LEVELS.find((l) => l.id === id)!;
      const layout = generateLevelLayout(level);
      expect(layout.targets).toHaveLength(level.items.length);
      expect(layout.scatter).toHaveLength(level.items.length);
      const tolerance = level.tolerance ?? DEFAULT_TOLERANCE;
      for (let i = 0; i < layout.targets.length; i++) {
        for (let j = i + 1; j < layout.targets.length; j++) {
          const d = Math.hypot(
            layout.targets[i].x - layout.targets[j].x,
            layout.targets[i].z - layout.targets[j].z,
          );
          expect(d).toBeGreaterThan(tolerance * 1.2);
        }
      }
      const minTargetZ = Math.max(...layout.targets.map((t) => t.z));
      const minScatterZ = Math.min(...layout.scatter.map((s) => s.z));
      expect(minScatterZ - minTargetZ).toBeGreaterThan(0.4);
    }
  });

  test('every twist level keeps target non-overlap and scatter clearance', () => {
    const twistLevels = LEVELS.filter((l) => l.twist);
    expect(twistLevels.length).toBeGreaterThanOrEqual(14);
    for (const level of twistLevels) {
      const layout = generateLevelLayout(level);
      const tolerance = level.tolerance ?? DEFAULT_TOLERANCE;
      for (let i = 0; i < layout.targets.length; i++) {
        for (let j = i + 1; j < layout.targets.length; j++) {
          const d = Math.hypot(
            layout.targets[i].x - layout.targets[j].x,
            layout.targets[i].z - layout.targets[j].z,
          );
          expect(d).toBeGreaterThan(tolerance * 1.2);
        }
      }
      const minTargetZ = Math.max(...layout.targets.map((t) => t.z));
      const minScatterZ = Math.min(...layout.scatter.map((s) => s.z));
      expect(minScatterZ - minTargetZ).toBeGreaterThan(0.4);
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
