import { describe, expect, test } from 'bun:test';

import { PROGRESS_VERSION } from '@/game/constants';
import { createDefaultProgress } from '@/game/engine/progression';
import {
  WEEKLY_DISTRACTOR_COUNTS,
  WEEKLY_LEVEL_ID_BASE,
  WEEKLY_TRAY_COUNT,
  generateWeeklyLevel,
  hasWeeklyBadge,
  localWeekKey,
  parseWeeklyProgress,
  recordWeeklyCompletion,
  weekKeyForDateKey,
  weeklyBadgeCount,
  weeklyNextTray,
  weeklyProgressFor,
} from '@/game/weekly';
import { generateLevelLayout, levelDistractors } from '@/game/levels/layout';
import { parseProgress, serializeProgress } from '@/services/persistence/codec';
import type { ProgressData } from '@/types/game';

function progressWithWeekly(weekly: unknown): ProgressData {
  return {
    version: PROGRESS_VERSION,
    levels: {},
    tutorialSeen: true,
    weekly: weekly as never,
  };
}

describe('weekly week keys and deterministic trays', () => {
  test('week keys normalise local dates to their Monday', () => {
    expect(weekKeyForDateKey('2026-12-14')).toBe('2026-12-14'); // Mon
    expect(weekKeyForDateKey('2026-12-19')).toBe('2026-12-14'); // Sat
    expect(weekKeyForDateKey('2026-12-20')).toBe('2026-12-14'); // Sun
    expect(weekKeyForDateKey('2026-12-21')).toBe('2026-12-21'); // next Mon
    expect(() => weekKeyForDateKey('bad')).toThrow();
  });

  test('same week generates the same 3 trays; next week changes cleanly', () => {
    const a = [0, 1, 2].map((t) => generateWeeklyLevel('2026-12-14', t));
    const b = [0, 1, 2].map((t) => generateWeeklyLevel('2026-12-19', t));
    expect(a).toEqual(b);
    const next = [0, 1, 2].map((t) => generateWeeklyLevel('2026-12-21', t));
    expect(next).not.toEqual(a);
    expect(new Set(a.map((l) => l.id)).size).toBe(3);
    for (const l of a)
      expect(l.id).toBeGreaterThanOrEqual(WEEKLY_LEVEL_ID_BASE);
    for (const l of next) expect(l.id).not.toBe(a[0].id);
  });

  test('trays escalate items/tolerance/timer and keep layout clearance', () => {
    const levels = [0, 1, 2].map((t) => generateWeeklyLevel('2026-12-14', t));
    expect(levels.map((l) => l.items.length)).toEqual([6, 7, 8]);
    expect(levels.map((l) => levelDistractors(l).length)).toEqual([1, 2, 3]);
    expect(levels.map((l) => l.tolerance)).toEqual([0.56, 0.52, 0.48]);
    expect(levels.map((l) => l.timeLimitMs)).toEqual([80_000, 72_000, 64_000]);
    for (const level of levels) {
      expect(new Set(level.items.map((i) => i.model)).size).toBe(
        level.items.length,
      );
      const spares = levelDistractors(level);
      expect(level.items.length + spares.length).toBeLessThanOrEqual(11);
      const models = new Set(level.items.map((i) => i.model));
      const labels = new Set(level.items.map((i) => i.label));
      for (const spare of spares) {
        expect(models.has(spare.model)).toBe(false);
        expect(labels.has(spare.label)).toBe(false);
        models.add(spare.model);
        labels.add(spare.label);
      }
      const layout = generateLevelLayout(level);
      expect(layout.targets).toHaveLength(level.items.length);
      expect(layout.scatter).toHaveLength(level.items.length + spares.length);
      for (let i = 0; i < layout.targets.length; i++) {
        for (let j = i + 1; j < layout.targets.length; j++) {
          const d = Math.hypot(
            layout.targets[i].x - layout.targets[j].x,
            layout.targets[i].z - layout.targets[j].z,
          );
          expect(d).toBeGreaterThan((level.tolerance ?? 0.62) * 1.2);
        }
      }
      for (let i = 0; i < layout.scatter.length; i++) {
        for (let j = i + 1; j < layout.scatter.length; j++) {
          const a = layout.scatter[i];
          const b = layout.scatter[j];
          const gap = Math.max(
            Math.abs(a.x - b.x) - 0.78,
            Math.abs(a.z - b.z) - 0.75,
          );
          expect(gap).toBeGreaterThan(0.08);
        }
      }
      const maxTargetZ = Math.max(...layout.targets.map((t) => t.z));
      const minScatterZ = Math.min(...layout.scatter.map((s) => s.z));
      expect(minScatterZ - maxTargetZ).toBeGreaterThan(0.4);
    }
    expect(() => generateWeeklyLevel('2026-12-14', 3)).toThrow();
    expect(() => generateWeeklyLevel('bad', 0)).toThrow();
  });

  test('weekly spares are deterministic per week and match the tray rule', () => {
    expect(WEEKLY_DISTRACTOR_COUNTS).toEqual([1, 2, 3]);
    for (const week of ['2026-12-14', '2026-12-21']) {
      for (let tray = 0; tray < WEEKLY_TRAY_COUNT; tray++) {
        const a = generateWeeklyLevel(week, tray);
        const b = generateWeeklyLevel(
          week === '2026-12-14' ? '2026-12-20' : '2026-12-27',
          tray,
        );
        expect(a).toEqual(b);
        expect(a.distractors).toHaveLength(WEEKLY_DISTRACTOR_COUNTS[tray]);
        expect(a.items.length + a.distractors!.length).toBeLessThanOrEqual(11);
        expect(generateWeeklyLevel(week, tray)).toEqual(a);
      }
    }
  });
});

describe('weekly progress, idempotency and badges', () => {
  test('completing trays is idempotent and records a badge only after all 3', () => {
    const week = '2026-12-14';
    let progress = createDefaultProgress();
    expect(weeklyNextTray(progress, week)).toBe(0);
    progress = recordWeeklyCompletion(progress, week, 0);
    expect(weeklyNextTray(progress, week)).toBe(1);
    expect(weeklyProgressFor(progress, week).completed).toEqual([0]);
    expect(hasWeeklyBadge(progress, week)).toBe(false);
    expect(recordWeeklyCompletion(progress, week, 0)).toBe(progress);
    progress = recordWeeklyCompletion(progress, week, 2);
    progress = recordWeeklyCompletion(progress, week, 1);
    expect(weeklyProgressFor(progress, week).completed).toEqual([0, 1, 2]);
    expect(hasWeeklyBadge(progress, week)).toBe(true);
    expect(weeklyBadgeCount(progress)).toBe(1);
    // Replays or later weeks never remove past badges.
    const nextWeek = recordWeeklyCompletion(progress, '2026-12-21', 0);
    expect(weeklyProgressFor(nextWeek, '2026-12-21').completed).toEqual([0]);
    expect(weeklyBadgeCount(nextWeek)).toBe(1);
    expect(hasWeeklyBadge(nextWeek, week)).toBe(true);
    expect(weeklyNextTray(nextWeek, '2026-12-14')).toBe(0); // current week reset
  });

  test('invalid week/tray writes are ignored', () => {
    const p = createDefaultProgress();
    expect(recordWeeklyCompletion(p, 'bad', 0)).toBe(p);
    expect(recordWeeklyCompletion(p, '2026-12-14', -1)).toBe(p);
    expect(recordWeeklyCompletion(p, '2026-12-14', 3)).toBe(p);
    expect(recordWeeklyCompletion(p, '2026-12-14', 1.5)).toBe(p);
  });

  test('localWeekKey matches the calendar for a known date', () => {
    expect(localWeekKey(new Date(2026, 11, 19, 12))).toBe('2026-12-14');
  });
});

describe('weekly persistence through the defensive codec', () => {
  test('round-trips weekly progress and keeps legacy saves unchanged', () => {
    let progress = createDefaultProgress();
    progress = recordWeeklyCompletion(progress, '2026-12-14', 0);
    progress = recordWeeklyCompletion(progress, '2026-12-14', 1);
    progress = recordWeeklyCompletion(progress, '2026-12-14', 2);
    const parsed = parseProgress(serializeProgress(progress));
    expect(parsed.weekly).toEqual({
      weekKey: '2026-12-14',
      completed: [0, 1, 2],
      badges: ['2026-12-14'],
    });
    const legacy = parseProgress(
      JSON.stringify({
        version: PROGRESS_VERSION,
        levels: { '1': { completed: true, stars: 3 } },
        tutorialSeen: true,
      }),
    );
    expect(legacy.weekly).toBeUndefined();
    expect(createDefaultProgress().weekly).toBeUndefined();
  });

  test('sanitizes corrupt weekly payloads defensively', () => {
    expect(parseWeeklyProgress(null)).toBeNull();
    expect(parseWeeklyProgress({ weekKey: 'nope' })).toBeNull();
    expect(
      parseWeeklyProgress({
        weekKey: '2026-12-14',
        completed: [2, 2, 7, -1, '1', 0.5, 0],
        badges: ['2026-12-14', 'bad', '2026-12-14', 42],
      }),
    ).toEqual({
      weekKey: '2026-12-14',
      completed: [0, 2],
      badges: ['2026-12-14'],
    });
    const corrupt = parseProgress(
      JSON.stringify({
        version: PROGRESS_VERSION,
        levels: {},
        weekly: { weekKey: 'bad' },
      }),
    );
    expect(corrupt.weekly).toBeUndefined();
    const raw = JSON.parse(
      serializeProgress(
        progressWithWeekly({
          weekKey: '2026-12-14',
          completed: [1],
          badges: ['2026-12-07'],
        }),
      ),
    );
    expect(parseProgress(JSON.stringify(raw)).weekly).toEqual({
      weekKey: '2026-12-14',
      completed: [1],
      badges: ['2026-12-07'],
    });
  });

  test('tray count constant is 3', () => {
    expect(WEEKLY_TRAY_COUNT).toBe(3);
  });
});
