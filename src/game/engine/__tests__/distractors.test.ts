import { describe, expect, test } from 'bun:test';

import { generateDailyLevel } from '@/game/daily';
import { generateEndlessTray } from '@/game/endless';
import { generateWeeklyLevel } from '@/game/weekly';
import { levelForMode } from '@/game/challenge';
import { PROGRESS_VERSION } from '@/game/constants';
import {
  createDefaultProgress,
  recordLevelResult,
} from '@/game/engine/progression';
import { generateLevelLayout, levelDistractors } from '@/game/levels/layout';
import { getLevelById } from '@/game/levels/levels';
import { parseProgress, serializeProgress } from '@/services/persistence/codec';
import type { LevelDef, ProgressData } from '@/types/game';

import {
  activeLimitedSlots,
  applyDrop,
  computeResult,
  createSession,
  evaluateDrop,
  isOrderTwist,
  objectIdForIndex,
  requestHint,
  type GameSessionState,
} from '../session';

const T0 = 1_700_000_000_000;

function mustLevel(id: number): LevelDef {
  const level = getLevelById(id);
  if (!level) throw new Error(`Missing level ${id}`);
  return level;
}

function completeRequired(
  level: LevelDef,
  layout: ReturnType<typeof generateLevelLayout>,
  start: GameSessionState,
  order: number[] = level.items.map((_, i) => i),
): GameSessionState {
  let state = start;
  for (const index of order) {
    const target = layout.targets[index];
    const res = applyDrop(
      level,
      layout,
      state,
      {
        objectId: objectIdForIndex(index),
        x: target.x,
        z: target.z,
      },
      T0 + 1000 * (index + 1),
    );
    expect(res.outcome.result).toBe('snap');
    state = res.state;
  }
  return state;
}

describe('distractor tray items in the engine', () => {
  test('createSession counts required items only and completion ignores leftovers', () => {
    const level = mustLevel(52);
    const layout = generateLevelLayout(level);
    const spares = levelDistractors(level);
    expect(level.items).toHaveLength(6);
    expect(spares).toHaveLength(2);
    const state = createSession(level, T0);
    expect(state.totalObjects).toBe(level.items.length);

    const done = completeRequired(level, layout, state);
    expect(done.status).toBe('completed');
    expect(done.snappedCount).toBe(level.items.length);
    expect(done.moves).toBe(level.items.length);
    expect(Object.keys(done.placed)).toHaveLength(level.items.length);
    expect(done.completedAt).toBe(T0 + 6000);

    const result = computeResult(done, level, T0 + 9000);
    expect(result.stars).toBe(3);
    expect(result.perfect).toBe(true);
    expect(result.score).toBe(level.items.length * 100 + 60);
    expect(result.moves).toBe(level.items.length);
    expect(result.mistakes).toBe(0);
  });

  test('dropping a distractor onto any slot rejects gently as a mistake', () => {
    const level = mustLevel(52);
    const layout = generateLevelLayout(level);
    const state = createSession(level, T0);
    const distractorIds = levelDistractors(level).map((_, i) =>
      objectIdForIndex(level.items.length + i),
    );
    expect(distractorIds).toEqual(['obj-6', 'obj-7']);
    for (const objectId of distractorIds) {
      for (const slotIndex of [0, 5]) {
        const target = layout.targets[slotIndex];
        const evaluation = evaluateDrop(level, layout, state, {
          objectId,
          x: target.x,
          z: target.z,
        });
        expect(evaluation.result).toBe('reject');
        if (evaluation.result === 'reject') {
          expect(evaluation.mistake).toBe(true);
          expect(evaluation.wrongTargetId).toBe(`slot-${slotIndex}`);
        }
      }
    }
    const target = layout.targets[2];
    const res = applyDrop(level, layout, state, {
      objectId: distractorIds[0],
      x: target.x,
      z: target.z,
    });
    expect(res.outcome.result).toBe('reject');
    expect(res.state.moves).toBe(1);
    expect(res.state.mistakes).toBe(1);
    expect(res.state.snappedCount).toBe(0);
    expect(res.state.accuracySum).toBe(0);
    expect(res.state.placed[distractorIds[0]]).toBeUndefined();
    expect(res.state.status).toBe('playing');
  });

  test('dropping a distractor on the table away from slots is ignored without penalty', () => {
    const level = mustLevel(52);
    const layout = generateLevelLayout(level);
    const state = createSession(level, T0);
    const spareId = objectIdForIndex(level.items.length);
    const res = applyDrop(level, layout, state, {
      objectId: spareId,
      x: 0,
      z: 2.9,
    });
    expect(res.outcome).toEqual({ result: 'ignored' });
    expect(res.state).toBe(state);
    expect(res.state.moves).toBe(0);
    expect(res.state.mistakes).toBe(0);

    const tolerance = level.tolerance ?? 0.62;
    const justOutside = evaluateDrop(level, layout, state, {
      objectId: spareId,
      x: layout.targets[0].x + tolerance,
      z: layout.targets[0].z,
    });
    expect(justOutside).toEqual({ result: 'ignored' });

    const beyond = evaluateDrop(level, layout, state, {
      objectId: objectIdForIndex(
        level.items.length + levelDistractors(level).length,
      ),
      x: layout.targets[0].x,
      z: layout.targets[0].z,
    });
    expect(beyond).toEqual({ result: 'ignored' });
  });

  test('hints point only at required unplaced items even when a spare is selected', () => {
    const level = mustLevel(52);
    const layout = generateLevelLayout(level);
    const spareId = objectIdForIndex(level.items.length);
    let state = createSession(level, T0);

    const first = requestHint(state, spareId);
    expect(first.hint?.objectId).toBe(objectIdForIndex(0));
    expect(first.hint?.targetId).toBe('slot-0');
    expect(first.state.hintsUsed).toBe(1);
    expect(first.state.activeHintObjectId).toBe(objectIdForIndex(0));
    state = first.state;

    state = applyDrop(level, layout, state, {
      objectId: objectIdForIndex(0),
      x: layout.targets[0].x,
      z: layout.targets[0].z,
    }).state;
    const second = requestHint(state, objectIdForIndex(level.items.length + 1));
    expect(second.hint?.objectId).toBe(objectIdForIndex(1));
    state = second.state;

    state = completeRequired(level, layout, state, [1, 2, 3, 4, 5]);
    expect(state.status).toBe('completed');
    const exhausted = requestHint(state, spareId);
    expect(exhausted.hint).toBeNull();
    expect(exhausted.state).toBe(state);
  });

  test('empty distractors behave exactly like no distractors', () => {
    const base = mustLevel(1);
    const withEmpty: LevelDef = { ...base, distractors: [] };
    expect(levelDistractors(withEmpty)).toEqual([]);
    expect(generateLevelLayout(withEmpty)).toEqual(generateLevelLayout(base));
    const layout = generateLevelLayout(withEmpty);
    const res = applyDrop(withEmpty, layout, createSession(withEmpty, T0), {
      objectId: objectIdForIndex(base.items.length),
      x: layout.targets[0].x,
      z: layout.targets[0].z,
    });
    expect(res.outcome.result).toBe('ignored');
    expect(res.state.moves).toBe(0);
  });

  test('duplicate distractor labels stay distinct objects and never steal hints', () => {
    const base = mustLevel(1);
    const mugIndex = base.items.findIndex((item) => item.label === 'Mug');
    expect(mugIndex).toBeGreaterThanOrEqual(0);
    const level: LevelDef = {
      ...base,
      distractors: [
        { model: 'mug', label: 'Mug' },
        { model: 'mug', label: 'Mug' },
      ],
    };
    const layout = generateLevelLayout(level);
    expect(layout.scatter).toHaveLength(base.items.length + 2);
    const spareId = objectIdForIndex(base.items.length);
    expect(spareId).not.toBe(objectIdForIndex(mugIndex));

    const state = createSession(level, T0);
    const hint = requestHint(state, spareId);
    expect(hint.hint?.objectId).toBe(objectIdForIndex(0));
    expect(hint.hint?.objectId).not.toBe(spareId);

    const rejected = applyDrop(level, layout, state, {
      objectId: spareId,
      x: layout.targets[0].x,
      z: layout.targets[0].z,
    });
    expect(rejected.outcome.result).toBe('reject');
    if (rejected.outcome.result === 'reject')
      expect(rejected.outcome.mistake).toBe(true);
    const ignored = applyDrop(level, layout, state, {
      objectId: objectIdForIndex(base.items.length + 1),
      x: 0,
      z: 2.9,
    });
    expect(ignored.outcome.result).toBe('ignored');
    expect(ignored.state).toBe(state);
  });

  test('order twist levels keep sequence, hints and scoring on required items', () => {
    const level = mustLevel(46);
    expect(isOrderTwist(level)).toBe(true);
    expect(levelDistractors(level)).toHaveLength(1);
    const layout = generateLevelLayout(level);
    const spareId = objectIdForIndex(level.items.length);

    let state = createSession(level, T0);
    const spareDrop = applyDrop(level, layout, state, {
      objectId: spareId,
      x: layout.targets[0].x,
      z: layout.targets[0].z,
    });
    expect(spareDrop.outcome.result).toBe('reject');
    if (spareDrop.outcome.result === 'reject')
      expect(spareDrop.outcome.mistake).toBe(true);
    expect(spareDrop.state.snappedCount).toBe(0);
    expect(spareDrop.state.mistakes).toBe(1);
    expect(spareDrop.state.status).toBe('playing');
    state = spareDrop.state;

    const hint = requestHint(state, spareId, true, false, level);
    expect(hint.hint?.objectId).toBe(objectIdForIndex(0));
    expect(hint.hint?.targetId).toBe('slot-0');
    state = hint.state;

    const early = applyDrop(level, layout, state, {
      objectId: objectIdForIndex(1),
      x: layout.targets[1].x,
      z: layout.targets[1].z,
    });
    expect(early.outcome.result).toBe('reject');
    if (early.outcome.result === 'reject')
      expect(early.outcome.mistake).toBe(true);
    expect(early.state.snappedCount).toBe(0);

    const clean = completeRequired(level, layout, createSession(level, T0));
    expect(clean.status).toBe('completed');
    const result = computeResult(clean, level, T0 + 9000);
    expect(result.stars).toBe(3);
    expect(result.perfect).toBe(true);
    expect(result.score).toBe(level.items.length * 100 + 60);
    expect(result.moves).toBe(level.items.length);
  });

  test('limited tray twist with distractors never opens extra slots or hints spares', () => {
    const base = mustLevel(1);
    const level: LevelDef = {
      id: 9001,
      name: 'Limited Spares',
      theme: base.theme,
      difficulty: 2,
      twist: { kind: 'limited', capacity: 2 },
      items: base.items.slice(0, 4),
      distractors: [
        { model: 'pills', label: 'Sample Tray' },
        { model: 'cd', label: 'Music Disc' },
      ],
    };
    const layout = generateLevelLayout(level);
    const spareId = objectIdForIndex(level.items.length);
    let state = createSession(level, T0);
    expect(activeLimitedSlots(level, state.placed)).toEqual([0, 1]);

    for (const slotIndex of [0, 3]) {
      const evaluation = evaluateDrop(level, layout, state, {
        objectId: spareId,
        x: layout.targets[slotIndex].x,
        z: layout.targets[slotIndex].z,
      });
      expect(evaluation.result).toBe('reject');
      if (evaluation.result === 'reject') {
        expect(evaluation.mistake).toBe(true);
        expect(evaluation.wrongTargetId).toBe(`slot-${slotIndex}`);
      }
    }

    const hint = requestHint(state, spareId, false, false, level);
    expect(hint.hint?.objectId).toBe(objectIdForIndex(0));
    expect(hint.hint?.targetId).toBe('slot-0');
    state = hint.state;

    state = applyDrop(level, layout, state, {
      objectId: objectIdForIndex(0),
      x: layout.targets[0].x,
      z: layout.targets[0].z,
    }).state;
    expect(activeLimitedSlots(level, state.placed)).toEqual([0, 1]);
    const next = requestHint(state, spareId, false, false, level);
    expect(next.hint?.objectId).toBe(objectIdForIndex(1));
    state = next.state;

    state = applyDrop(level, layout, state, {
      objectId: objectIdForIndex(1),
      x: layout.targets[1].x,
      z: layout.targets[1].z,
    }).state;
    expect(activeLimitedSlots(level, state.placed)).toEqual([2, 3]);
    state = applyDrop(level, layout, state, {
      objectId: objectIdForIndex(2),
      x: layout.targets[2].x,
      z: layout.targets[2].z,
    }).state;
    state = applyDrop(level, layout, state, {
      objectId: objectIdForIndex(3),
      x: layout.targets[3].x,
      z: layout.targets[3].z,
    }).state;
    expect(state.status).toBe('completed');

    const clean = completeRequired(level, layout, createSession(level, T0));
    const result = computeResult(clean, level, T0 + 9000);
    expect(result.stars).toBe(3);
    expect(result.score).toBe(4 * 100 + 60);
  });

  test('hidden twist does not combine with distractors in v1', () => {
    const hidden = mustLevel(14);
    const combo: LevelDef = {
      ...hidden,
      distractors: [{ model: 'pills', label: 'Sample Tray' }],
    };
    expect(levelDistractors(combo)).toEqual([]);
    const layout = generateLevelLayout(combo);
    expect(layout.scatter).toHaveLength(hidden.items.length);
    const state = createSession(combo, T0);
    expect(state.totalObjects).toBe(hidden.items.length);
    const res = evaluateDrop(combo, layout, state, {
      objectId: objectIdForIndex(hidden.items.length),
      x: layout.targets[0].x,
      z: layout.targets[0].z,
    });
    expect(res.result).toBe('ignored');
  });

  test('existing saves and new completions keep the unchanged progress shape', () => {
    const level = mustLevel(52);
    const layout = generateLevelLayout(level);
    const done = completeRequired(level, layout, createSession(level, T0));
    const result = computeResult(done, level, T0 + 6000);
    let progress: ProgressData = createDefaultProgress();
    for (let id = 1; id <= 51; id++) {
      progress = recordLevelResult(progress, {
        levelId: id,
        score: 100,
        stars: 1,
        moves: 1,
        mistakes: 0,
        hintsUsed: 0,
        timeMs: 1000,
        perfect: false,
      });
    }
    const saved = parseProgress(
      serializeProgress(recordLevelResult(progress, result)),
    );
    expect(saved.levels['52']?.completed).toBe(true);
    expect(saved.levels['52']?.stars).toBe(3);
    expect(saved.levels['52']?.bestScore).toBe(660);
    expect(saved.stats?.perfectRuns).toBe(1);

    const legacyLevels = Object.fromEntries(
      Array.from({ length: 52 }, (_, i) => [
        String(i + 1),
        {
          completed: true,
          stars: 1,
          bestScore: 100,
          bestMoves: 1,
          bestTimeMs: 1000,
          timesPlayed: 1,
        },
      ]),
    );
    const legacy = parseProgress(
      JSON.stringify({
        version: PROGRESS_VERSION,
        levels: legacyLevels,
        tutorialSeen: true,
      }),
    );
    expect(legacy.levels['52']).toEqual({
      completed: true,
      stars: 1,
      bestScore: 100,
      bestMoves: 1,
      bestTimeMs: 1000,
      timesPlayed: 1,
    });
  });

  test('mode trays with spares score, hint and complete on required items only', () => {
    const levels: LevelDef[] = [
      generateDailyLevel('2026-12-19', { streak: 6, hard: true }),
      generateEndlessTray(42, 7),
      generateWeeklyLevel('2026-12-14', 2),
      levelForMode(mustLevel(38), true),
      levelForMode(mustLevel(61), true),
    ];
    for (const level of levels) {
      const spares = levelDistractors(level);
      expect(spares.length).toBeGreaterThan(0);
      const layout = generateLevelLayout(level);
      expect(layout.targets).toHaveLength(level.items.length);
      expect(layout.scatter).toHaveLength(level.items.length + spares.length);
      expect(level.items.length + spares.length).toBeLessThanOrEqual(11);

      let state = createSession(level, T0);
      const spareId = objectIdForIndex(level.items.length);
      const hint = requestHint(state, spareId, false, false, level);
      expect(hint.hint?.objectId).toBe(objectIdForIndex(0));
      state = hint.state;
      const spareDrop = applyDrop(level, layout, state, {
        objectId: spareId,
        x: layout.targets[0].x,
        z: layout.targets[0].z,
      });
      expect(spareDrop.outcome.result).toBe('reject');
      expect(spareDrop.state.mistakes).toBe(1);

      const clean = completeRequired(level, layout, createSession(level, T0));
      expect(clean.status).toBe('completed');
      expect(clean.snappedCount).toBe(level.items.length);
      const result = computeResult(clean, level, T0 + 10_000);
      expect(result.stars).toBe(3);
      expect(result.perfect).toBe(true);
      expect(result.score).toBe(level.items.length * 100 + 60);
      expect(result.moves).toBe(level.items.length);
    }
  });
});
