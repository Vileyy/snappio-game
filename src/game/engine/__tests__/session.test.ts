import { describe, expect, test } from 'bun:test';

import { LEVELS, getLevelById, toleranceForLevel } from '@/game/levels/levels';
import { generateLevelLayout } from '@/game/levels/layout';
import type { LevelDef } from '@/types/game';

import {
  accessibleDropInput,
  accessibleTargetIndex,
  applyDrop,
  computeResult,
  createSession,
  evaluateDrop,
  expireSession,
  isHiddenTwist,
  isOrderTwist,
  isReverseTwist,
  nextOrderIndex,
  timeLimitMs,
  objectIdForIndex,
  remainingCount,
  requestHint,
  starTip,
  starsForRun,
  targetIdForIndex,
  type GameSessionState,
} from '../session';

const level = getLevelById(1) as LevelDef;
const layout = generateLevelLayout(level);
const T0 = 1_700_000_000_000;

function fresh(): GameSessionState {
  return createSession(level, T0);
}

describe('placement validation', () => {
  test('snaps when dropped within tolerance of the object own target', () => {
    const state = fresh();
    const target = layout.targets[0];
    const evaluation = evaluateDrop(level, layout, state, {
      objectId: objectIdForIndex(0),
      x: target.x + 0.1,
      z: target.z - 0.1,
    });
    expect(evaluation.result).toBe('snap');
    if (evaluation.result === 'snap') {
      expect(evaluation.targetId).toBe(targetIdForIndex(0));
      expect(evaluation.accuracy).toBeGreaterThan(0.5);
      expect(evaluation.accuracy).toBeLessThanOrEqual(1);
    }
  });

  test('rejects a drop outside tolerance as an empty-table mistake', () => {
    const evaluation = evaluateDrop(level, layout, fresh(), {
      objectId: objectIdForIndex(0),
      x: -3,
      z: 0,
    });
    expect(evaluation.result).toBe('reject');
    if (evaluation.result === 'reject') {
      expect(evaluation.mistake).toBe(true);
      expect(evaluation.wrongTargetId).toBeNull();
    }
  });

  test('flags dropping on another item target as a mistake', () => {
    const other = layout.targets[3];
    const evaluation = evaluateDrop(level, layout, fresh(), {
      objectId: objectIdForIndex(0),
      x: other.x,
      z: other.z,
    });
    expect(evaluation.result).toBe('reject');
    if (evaluation.result === 'reject') {
      expect(evaluation.mistake).toBe(true);
      expect(evaluation.wrongTargetId).toBe(targetIdForIndex(3));
    }
  });

  test('ignores already placed objects and unknown ids', () => {
    const state = {
      ...fresh(),
      placed: { [objectIdForIndex(0)]: true as const },
    };
    expect(
      evaluateDrop(level, layout, state, {
        objectId: objectIdForIndex(0),
        x: 0,
        z: 0,
      }).result,
    ).toBe('ignored');
    expect(
      evaluateDrop(level, layout, fresh(), { objectId: 'nope', x: 0, z: 0 })
        .result,
    ).toBe('ignored');
  });

  test('tolerance is inclusive at the boundary', () => {
    const tolerance = level.tolerance ?? 0.62;
    const target = layout.targets[1];
    const evaluation = evaluateDrop(level, layout, fresh(), {
      objectId: objectIdForIndex(1),
      x: target.x + tolerance - 0.001,
      z: target.z,
    });
    expect(evaluation.result).toBe('snap');
  });
});

describe('drop application', () => {
  test('counts moves, accuracy and completion exactly once', () => {
    let state = fresh();
    for (let i = 0; i < level.items.length; i++) {
      const target = layout.targets[i];
      const resolution = applyDrop(
        level,
        layout,
        state,
        { objectId: objectIdForIndex(i), x: target.x, z: target.z },
        T0 + 5000,
      );
      state = resolution.state;
      expect(resolution.outcome.result).toBe('snap');
    }
    expect(state.snappedCount).toBe(level.items.length);
    expect(state.moves).toBe(level.items.length);
    expect(state.status).toBe('completed');
    expect(state.completedAt).toBe(T0 + 5000);
    expect(remainingCount(state)).toBe(0);

    // Dropping again after completion is ignored and cannot double-complete.
    const again = applyDrop(level, layout, state, {
      objectId: objectIdForIndex(0),
      x: layout.targets[0].x,
      z: layout.targets[0].z,
    });
    expect(again.outcome.result).toBe('ignored');
    expect(again.state).toBe(state);
  });

  test('wrong target and empty-table drops both increment mistakes and moves', () => {
    let state = fresh();
    const wrong = applyDrop(level, layout, state, {
      objectId: objectIdForIndex(0),
      x: layout.targets[1].x,
      z: layout.targets[1].z,
    });
    state = wrong.state;
    expect(wrong.outcome.result).toBe('reject');
    expect(state.mistakes).toBe(1);
    expect(state.moves).toBe(1);

    const empty = applyDrop(level, layout, state, {
      objectId: objectIdForIndex(0),
      x: 0,
      z: 2.9,
    });
    expect(empty.outcome.result).toBe('reject');
    if (empty.outcome.result === 'reject')
      expect(empty.outcome.mistake).toBe(true);
    expect(empty.state.mistakes).toBe(2);
    expect(empty.state.moves).toBe(2);
  });

  test('snap clears the active hint for that object', () => {
    let state = fresh();
    state = requestHint(state).state;
    expect(state.activeHintObjectId).toBe(objectIdForIndex(0));
    state = applyDrop(level, layout, state, {
      objectId: objectIdForIndex(0),
      x: layout.targets[0].x,
      z: layout.targets[0].z,
    }).state;
    expect(state.activeHintObjectId).toBeNull();
  });
});

describe('accessible non-drag placement', () => {
  test('activate input centers on the matching cutout and snaps through applyDrop', () => {
    const objectId = objectIdForIndex(0);
    expect(accessibleTargetIndex(level, layout.targets, {}, objectId)).toBe(0);
    const input = accessibleDropInput(level, layout.targets, {}, objectId);
    expect(input).toEqual({
      objectId,
      x: layout.targets[0].x,
      z: layout.targets[0].z,
    });
    const res = applyDrop(level, layout, fresh(), input!, T0 + 1000);
    expect(res.outcome.result).toBe('snap');
    expect(res.state.snappedCount).toBe(1);
    expect(res.state.mistakes).toBe(0);
  });

  test('an explicit target index reproduces wrong-target rejection and mistake', () => {
    const input = accessibleDropInput(
      level,
      layout.targets,
      {},
      objectIdForIndex(0),
      2,
    );
    expect(input).not.toBeNull();
    const res = applyDrop(level, layout, fresh(), input!, T0 + 1000);
    expect(res.outcome.result).toBe('reject');
    if (res.outcome.result === 'reject') {
      expect(res.outcome.wrongTargetId).toBe(targetIdForIndex(2));
      expect(res.outcome.mistake).toBe(true);
    }
    expect(res.state.mistakes).toBe(1);
    expect(res.state.moves).toBe(1);
    expect(res.state.snappedCount).toBe(0);
  });

  test('spare items default to the first open cutout and reject as mistakes', () => {
    const spareLevel = getLevelById(52) as LevelDef;
    const spareLayout = generateLevelLayout(spareLevel);
    const spareId = objectIdForIndex(spareLevel.items.length);
    expect(
      accessibleTargetIndex(spareLevel, spareLayout.targets, {}, spareId),
    ).toBe(0);
    const first = accessibleDropInput(
      spareLevel,
      spareLayout.targets,
      {},
      spareId,
    );
    expect(first).toEqual({
      objectId: spareId,
      x: spareLayout.targets[0].x,
      z: spareLayout.targets[0].z,
    });
    const rejected = applyDrop(
      spareLevel,
      spareLayout,
      createSession(spareLevel, T0),
      first!,
      T0 + 1000,
    );
    expect(rejected.outcome.result).toBe('reject');
    if (rejected.outcome.result === 'reject')
      expect(rejected.outcome.mistake).toBe(true);
    expect(rejected.state.mistakes).toBe(1);
    expect(rejected.state.snappedCount).toBe(0);

    const placed = {
      [objectIdForIndex(0)]: true as const,
      [objectIdForIndex(1)]: true as const,
    };
    expect(
      accessibleDropInput(spareLevel, spareLayout.targets, placed, spareId),
    ).toEqual({
      objectId: spareId,
      x: spareLayout.targets[2].x,
      z: spareLayout.targets[2].z,
    });
    const allPlaced = Object.fromEntries(
      spareLevel.items.map((_, i) => [objectIdForIndex(i), true as const]),
    );
    expect(
      accessibleTargetIndex(
        spareLevel,
        spareLayout.targets,
        allPlaced,
        spareId,
      ),
    ).toBeNull();
    expect(
      accessibleDropInput(spareLevel, spareLayout.targets, allPlaced, spareId),
    ).toBeNull();
  });

  test('returns null for already-placed items and invalid ids or targets', () => {
    const placed = { [objectIdForIndex(0)]: true as const };
    expect(
      accessibleTargetIndex(level, layout.targets, placed, objectIdForIndex(0)),
    ).toBeNull();
    expect(
      accessibleDropInput(level, layout.targets, placed, objectIdForIndex(0)),
    ).toBeNull();
    expect(accessibleDropInput(level, layout.targets, {}, 'nope')).toBeNull();
    expect(
      accessibleDropInput(
        level,
        layout.targets,
        {},
        objectIdForIndex(level.items.length),
      ),
    ).toBeNull();
    const objectId = objectIdForIndex(0);
    expect(
      accessibleDropInput(level, layout.targets, {}, objectId, -1),
    ).toBeNull();
    expect(
      accessibleDropInput(
        level,
        layout.targets,
        {},
        objectId,
        layout.targets.length,
      ),
    ).toBeNull();
    expect(
      accessibleDropInput(level, layout.targets, {}, objectId, 1.5),
    ).toBeNull();
    const stale = {
      objectId,
      x: layout.targets[0].x,
      z: layout.targets[0].z,
    };
    const res = applyDrop(
      level,
      layout,
      { ...fresh(), placed },
      stale,
      T0 + 1000,
    );
    expect(res.outcome.result).toBe('ignored');
  });

  test('completes a level through default non-drag placements', () => {
    let state = fresh();
    for (let i = 0; i < level.items.length; i++) {
      const input = accessibleDropInput(
        level,
        layout.targets,
        state.placed,
        objectIdForIndex(i),
      );
      expect(input).not.toBeNull();
      const res = applyDrop(level, layout, state, input!, T0 + 1000 * (i + 1));
      expect(res.outcome.result).toBe('snap');
      state = res.state;
    }
    expect(state.status).toBe('completed');
    expect(state.snappedCount).toBe(level.items.length);
    expect(
      accessibleDropInput(
        level,
        layout.targets,
        state.placed,
        objectIdForIndex(0),
      ),
    ).toBeNull();
  });

  test('order and limited twists still reject through the same engine rules', () => {
    const orderLevel = LEVELS.find(
      (candidate) => candidate.twist?.kind === 'order',
    ) as LevelDef;
    const orderLayout = generateLevelLayout(orderLevel);
    const initial = createSession(orderLevel, T0);
    const skip = accessibleDropInput(
      orderLevel,
      orderLayout.targets,
      initial.placed,
      objectIdForIndex(1),
    );
    expect(skip).not.toBeNull();
    const rejected = applyDrop(
      orderLevel,
      orderLayout,
      initial,
      skip!,
      T0 + 1000,
    );
    expect(rejected.outcome.result).toBe('reject');
    expect(rejected.state.mistakes).toBe(1);
    const first = accessibleDropInput(
      orderLevel,
      orderLayout.targets,
      rejected.state.placed,
      objectIdForIndex(0),
    );
    expect(
      applyDrop(orderLevel, orderLayout, rejected.state, first!, T0 + 2000)
        .outcome.result,
    ).toBe('snap');

    const limitedLevel: LevelDef = {
      ...orderLevel,
      id: 900,
      twist: { kind: 'limited', capacity: 2 },
    };
    const limitedLayout = generateLevelLayout(limitedLevel);
    const locked = accessibleDropInput(
      limitedLevel,
      limitedLayout.targets,
      {},
      objectIdForIndex(2),
    );
    const limitedRejected = applyDrop(
      limitedLevel,
      limitedLayout,
      createSession(limitedLevel, T0),
      locked!,
      T0 + 1000,
    );
    expect(limitedRejected.outcome.result).toBe('reject');
    expect(limitedRejected.state.mistakes).toBe(1);
  });
});

describe('hints', () => {
  test('prefers the selected object, skips placed ones and counts usage', () => {
    let state = fresh();
    state = { ...state, placed: { [objectIdForIndex(0)]: true as const } };
    const first = requestHint(state, objectIdForIndex(0));
    expect(first.hint?.objectId).toBe(objectIdForIndex(1));
    expect(first.state.hintsUsed).toBe(1);

    const preferred = requestHint(first.state, objectIdForIndex(3));
    expect(preferred.hint?.objectId).toBe(objectIdForIndex(3));
    expect(preferred.state.hintsUsed).toBe(2);
  });

  test('returns no hint once completed', () => {
    const completed: GameSessionState = { ...fresh(), status: 'completed' };
    const res = requestHint(completed);
    expect(res.hint).toBeNull();
    expect(res.state).toBe(completed);
  });
});

describe('duplicate and lookalike levels', () => {
  const dup = getLevelById(33) as LevelDef;
  const dupLayout = generateLevelLayout(dup);

  test('duplicate items stay distinct objects and map to their own targets', () => {
    const state = createSession(dup, T0);
    expect(dup.items[1].model).toBe(dup.items[2].model);
    expect(dup.items[1].label).not.toBe(dup.items[2].label);
    expect(objectIdForIndex(1)).not.toBe(objectIdForIndex(2));
    expect(targetIdForIndex(1)).not.toBe(targetIdForIndex(2));

    const wrong = evaluateDrop(dup, dupLayout, state, {
      objectId: objectIdForIndex(2),
      x: dupLayout.targets[1].x,
      z: dupLayout.targets[1].z,
    });
    expect(wrong.result).toBe('reject');
    if (wrong.result === 'reject') {
      expect(wrong.wrongTargetId).toBe(targetIdForIndex(1));
      expect(wrong.mistake).toBe(true);
    }

    const right = evaluateDrop(dup, dupLayout, state, {
      objectId: objectIdForIndex(2),
      x: dupLayout.targets[2].x,
      z: dupLayout.targets[2].z,
    });
    expect(right.result).toBe('snap');
    if (right.result === 'snap')
      expect(right.targetId).toBe(targetIdForIndex(2));

    const { state: hinted, hint } = requestHint(state, objectIdForIndex(2));
    expect(hinted.activeHintObjectId).toBe(objectIdForIndex(2));
    expect(hint?.objectId).toBe(objectIdForIndex(2));
    expect(hint?.targetId).toBe(targetIdForIndex(2));
  });

  test('duplicate level keeps scoring, tolerance and twist behavior unchanged', () => {
    expect(dup.tolerance).toBe(toleranceForLevel(33));
    expect(isOrderTwist(dup)).toBe(false);
    let state = createSession(dup, T0);
    for (let i = 0; i < dup.items.length; i++) {
      state = applyDrop(dup, dupLayout, state, {
        objectId: objectIdForIndex(i),
        x: dupLayout.targets[i].x,
        z: dupLayout.targets[i].z,
      }).state;
    }
    const result = computeResult(state, dup, T0 + 10_000);
    expect(result.stars).toBe(3);
    expect(result.score).toBe(dup.items.length * 100 + 60);
    expect(result.moves).toBe(dup.items.length);
    expect(result.mistakes).toBe(0);
  });

  test('lookalike art stays distinct and rejects the wrong twin slot', () => {
    const library = getLevelById(63) as LevelDef;
    const libraryLayout = generateLevelLayout(library);
    const penIndex = library.items.findIndex((item) => item.model === 'pen');
    const pencilIndex = library.items.findIndex(
      (item) => item.model === 'pencil',
    );
    expect(penIndex).toBeGreaterThanOrEqual(0);
    expect(pencilIndex).toBeGreaterThanOrEqual(0);
    const wrong = evaluateDrop(
      library,
      libraryLayout,
      createSession(library, T0),
      {
        objectId: objectIdForIndex(penIndex),
        x: libraryLayout.targets[pencilIndex].x,
        z: libraryLayout.targets[pencilIndex].z,
      },
    );
    expect(wrong.result).toBe('reject');
    if (wrong.result === 'reject') expect(wrong.mistake).toBe(true);
  });
});

describe('scoring', () => {
  function completedState(
    overrides: Partial<GameSessionState> = {},
  ): GameSessionState {
    return {
      ...fresh(),
      placed: Object.fromEntries(
        level.items.map((_, i) => [objectIdForIndex(i), true as const]),
      ),
      snappedCount: level.items.length,
      accuracySum: level.items.length,
      status: 'completed',
      completedAt: T0 + 12_000,
      ...overrides,
    };
  }

  test('perfect run earns 3 stars and a strong score', () => {
    const result = computeResult(completedState(), level, T0 + 12_000);
    expect(result.stars).toBe(3);
    expect(result.perfect).toBe(true);
    expect(result.timeMs).toBe(12_000);
    expect(result.score).toBe(level.items.length * 100 + 60);
  });

  test('star table covers hint and mistake boundaries', () => {
    const cases: [number, number, number][] = [
      [0, 0, 3],
      [0, 1, 2],
      [0, 2, 1],
      [0, 3, 1],
      [1, 0, 2],
      [1, 1, 1],
      [2, 0, 1],
      [3, 0, 1],
    ];
    for (const [hints, mistakes, stars] of cases) {
      expect(starsForRun(hints, mistakes)).toBe(stars);
      expect(
        computeResult(completedState({ hintsUsed: hints, mistakes }), level)
          .stars,
      ).toBe(stars);
    }
  });

  test('an empty-table drop prevents 3 stars but keeps the score formula', () => {
    let state = fresh();
    state = applyDrop(level, layout, state, {
      objectId: objectIdForIndex(0),
      x: 0,
      z: 2.9,
    }).state;
    expect(state.mistakes).toBe(1);
    for (let i = 0; i < level.items.length; i++) {
      const target = layout.targets[i];
      state = applyDrop(level, layout, state, {
        objectId: objectIdForIndex(i),
        x: target.x,
        z: target.z,
      }).state;
    }
    const result = computeResult(state, level, T0 + 10_000);
    expect(result.stars).toBe(2);
    expect(result.mistakes).toBe(1);
    expect(result.moves).toBe(level.items.length + 1);
    expect(result.score).toBe(level.items.length * 100 + 60 - 10);
  });

  test('score has a floor and never becomes negative', () => {
    const result = computeResult(
      completedState({ hintsUsed: 50, mistakes: 50, accuracySum: 0 }),
      level,
    );
    expect(result.score).toBe(level.items.length * 50);
  });
});

describe('star tip', () => {
  test('names the single issue on 2 stars and both issues on 1 star', () => {
    expect(starTip(0, 0)).toEqual({
      stars: 3,
      key: 'game.starTip.perfect',
      avoidHints: false,
      avoidMistakes: false,
    });
    expect(starTip(0, 1)).toEqual({
      stars: 2,
      key: 'game.starTip.avoidMistakes',
      avoidHints: false,
      avoidMistakes: true,
    });
    expect(starTip(1, 0)).toEqual({
      stars: 2,
      key: 'game.starTip.avoidHints',
      avoidHints: true,
      avoidMistakes: false,
    });
    for (const [hints, mistakes] of [
      [1, 1],
      [2, 0],
      [0, 2],
      [3, 3],
    ]) {
      expect(starTip(hints, mistakes)).toEqual({
        stars: 1,
        key: 'game.starTip.avoidBoth',
        avoidHints: true,
        avoidMistakes: true,
      });
    }
  });

  test('sanitizes negative, fractional and non-finite inputs', () => {
    expect(starTip(-2, -5).key).toBe('game.starTip.perfect');
    expect(starTip(Number.NaN, Number.POSITIVE_INFINITY).key).toBe(
      'game.starTip.perfect',
    );
    expect(starTip(Number.NEGATIVE_INFINITY, 2).key).toBe(
      'game.starTip.avoidBoth',
    );
    expect(starTip(0.9, 0).stars).toBe(3);
    expect(starTip(1.9, 0).key).toBe('game.starTip.avoidHints');
    expect(starTip(0, 1.9).key).toBe('game.starTip.avoidMistakes');
  });

  test('every hint/mistake band agrees with starsForRun and a reachable higher band', () => {
    for (let hints = 0; hints <= 3; hints++) {
      for (let mistakes = 0; mistakes <= 3; mistakes++) {
        const tip = starTip(hints, mistakes);
        expect(tip.stars).toBe(starsForRun(hints, mistakes));
        const nextHints = tip.avoidHints ? 0 : hints;
        const nextMistakes = tip.avoidMistakes ? 0 : mistakes;
        const nextStars = starsForRun(nextHints, nextMistakes);
        if (tip.stars === 3) {
          expect(tip.avoidHints || tip.avoidMistakes).toBe(false);
          expect(nextStars).toBe(3);
        } else {
          expect(nextStars).toBeGreaterThan(tip.stars);
        }
      }
    }
  });
});

describe('time limit', () => {
  test('countdown shrinks each level and floors at 35 s from level 56', () => {
    expect(timeLimitMs(1)).toBe(90_000);
    expect(timeLimitMs(2)).toBe(89_000);
    expect(timeLimitMs(30)).toBe(61_000);
    expect(timeLimitMs(31)).toBe(60_000);
    expect(timeLimitMs(55)).toBe(36_000);
    expect(timeLimitMs(56)).toBe(35_000);
    expect(timeLimitMs(60)).toBe(35_000);
    expect(timeLimitMs(999)).toBe(35_000);
    expect(timeLimitMs(0)).toBe(90_000);
  });

  test('tolerance curve tightens only after level 30 and floors at 0.32', () => {
    expect(toleranceForLevel(1)).toBe(0.62);
    expect(toleranceForLevel(30)).toBe(0.62);
    expect(toleranceForLevel(31)).toBe(0.56);
    expect(toleranceForLevel(35)).toBe(0.56);
    expect(toleranceForLevel(36)).toBe(0.51);
    expect(toleranceForLevel(60)).toBe(0.32);
    expect(toleranceForLevel(69)).toBe(0.32);
  });

  test('level 60 snaps inside 0.32 and rejects just outside it', () => {
    const late = getLevelById(60) as LevelDef;
    const lateLayout = generateLevelLayout(late);
    const target = lateLayout.targets[0];
    const inside = evaluateDrop(late, lateLayout, createSession(late, T0), {
      objectId: objectIdForIndex(0),
      x: target.x + 0.31,
      z: target.z,
    });
    expect(inside.result).toBe('snap');
    if (inside.result === 'snap') expect(inside.accuracy).toBeGreaterThan(0);

    const outside = evaluateDrop(late, lateLayout, createSession(late, T0), {
      objectId: objectIdForIndex(0),
      x: target.x + 0.33,
      z: target.z,
    });
    expect(outside.result).toBe('reject');
    if (outside.result === 'reject') expect(outside.mistake).toBe(true);
  });

  test('level 60 scoring and stars are unchanged by the tighter tolerance', () => {
    const late = getLevelById(60) as LevelDef;
    const lateLayout = generateLevelLayout(late);
    let clean = createSession(late, T0);
    for (let i = 0; i < late.items.length; i++) {
      clean = applyDrop(late, lateLayout, clean, {
        objectId: objectIdForIndex(i),
        x: lateLayout.targets[i].x,
        z: lateLayout.targets[i].z,
      }).state;
    }
    const perfect = computeResult(clean, late, T0 + 10_000);
    expect(perfect.stars).toBe(3);
    expect(perfect.score).toBe(late.items.length * 100 + 60);

    const afterMistake = applyDrop(late, lateLayout, createSession(late, T0), {
      objectId: objectIdForIndex(0),
      x: 0,
      z: 3.15,
    }).state;
    let sloppy = afterMistake;
    for (let i = 0; i < late.items.length; i++) {
      sloppy = applyDrop(late, lateLayout, sloppy, {
        objectId: objectIdForIndex(i),
        x: lateLayout.targets[i].x,
        z: lateLayout.targets[i].z,
      }).state;
    }
    const result = computeResult(sloppy, late, T0 + 10_000);
    expect(result.stars).toBe(2);
    expect(result.score).toBe(late.items.length * 100 + 60 - 10);
  });

  test('expireSession fails a playing session once and ignores finished ones', () => {
    const failed = expireSession(fresh());
    expect(failed.status).toBe('failed');
    const completed: GameSessionState = { ...fresh(), status: 'completed' };
    expect(expireSession(completed)).toBe(completed);
    expect(expireSession(failed)).toBe(failed);

    // Relaxed mode makes expiry a no-op while playing, without changing state.
    const playing = fresh();
    expect(expireSession(playing, true)).toBe(playing);
    expect(expireSession(playing, true).status).toBe('playing');
    expect(expireSession(completed, true)).toBe(completed);

    const target = layout.targets[0];
    const drop = applyDrop(level, layout, failed, {
      objectId: objectIdForIndex(0),
      x: target.x,
      z: target.z,
    });
    expect(drop.outcome.result).toBe('ignored');
    expect(drop.state).toBe(failed);
  });

  test('relaxed completion keeps the same stars, score and hints as timed play', () => {
    const state: GameSessionState = {
      ...fresh(),
      placed: Object.fromEntries(
        level.items.map((_, i) => [objectIdForIndex(i), true as const]),
      ),
      snappedCount: level.items.length,
      accuracySum: level.items.length,
      status: 'completed',
      completedAt: T0 + 95_000,
    };
    const relaxedResult = computeResult(state, level, T0 + 95_000);
    expect(relaxedResult.stars).toBe(3);
    expect(relaxedResult.timeMs).toBe(95_000);
    expect(relaxedResult.score).toBe(level.items.length * 100 + 60);
  });
});

describe('order twist', () => {
  const twistLevel = getLevelById(16) as LevelDef;
  const twistLayout = generateLevelLayout(twistLevel);

  test('twist content: documented order levels across themes, valid ids and known kinds only', () => {
    const twists = LEVELS.filter((l) => l.twist?.kind === 'order');
    expect(twists.map((l) => l.id)).toEqual([16, 26, 37, 46, 55, 61, 67]);
    expect(new Set(twists.map((l) => l.theme)).size).toBe(7);
    const kinds = new Set(['order', 'reverse', 'hidden']);
    for (const l of LEVELS) {
      if (l.twist) expect(kinds.has(l.twist.kind)).toBe(true);
      else expect(isOrderTwist(l)).toBe(false);
    }
    expect(LEVELS.filter((l) => l.twist)).toHaveLength(16);
  });

  test('rejects dropping an item out of order even on its own target', () => {
    const state = createSession(twistLevel, T0);
    const target = twistLayout.targets[1];
    const evaluation = evaluateDrop(twistLevel, twistLayout, state, {
      objectId: objectIdForIndex(1),
      x: target.x,
      z: target.z,
    });
    expect(evaluation.result).toBe('reject');
    if (evaluation.result === 'reject') {
      expect(evaluation.mistake).toBe(true);
      expect(evaluation.wrongTargetId).toBe(targetIdForIndex(1));
    }
    const resolution = applyDrop(twistLevel, twistLayout, state, {
      objectId: objectIdForIndex(1),
      x: target.x,
      z: target.z,
    });
    expect(resolution.outcome.result).toBe('reject');
    expect(resolution.state.snappedCount).toBe(0);
    expect(resolution.state.mistakes).toBe(1);
    expect(resolution.state.placed[objectIdForIndex(1)]).toBeUndefined();
  });

  test('accepts items in sequence, completes once and scores like a normal level', () => {
    let state = createSession(twistLevel, T0);
    for (let i = 0; i < twistLevel.items.length; i++) {
      const target = twistLayout.targets[i];
      const resolution = applyDrop(
        twistLevel,
        twistLayout,
        state,
        { objectId: objectIdForIndex(i), x: target.x, z: target.z },
        T0 + 1000 * (i + 1),
      );
      state = resolution.state;
      expect(resolution.outcome.result).toBe('snap');
    }
    expect(state.status).toBe('completed');
    expect(state.snappedCount).toBe(twistLevel.items.length);
    expect(state.moves).toBe(twistLevel.items.length);
    const result = computeResult(state, twistLevel, T0 + 8000);
    expect(result.stars).toBe(3);
    expect(result.score).toBe(twistLevel.items.length * 100 + 60);
  });

  test('ordered hints always point at the next required item', () => {
    let state = createSession(twistLevel, T0);
    const first = requestHint(state, objectIdForIndex(3), true);
    expect(first.hint?.objectId).toBe(objectIdForIndex(0));
    expect(first.state.hintsUsed).toBe(1);

    const target = twistLayout.targets[0];
    state = applyDrop(twistLevel, twistLayout, first.state, {
      objectId: objectIdForIndex(0),
      x: target.x + 0.05,
      z: target.z,
    }).state;
    const second = requestHint(state, objectIdForIndex(4), true);
    expect(second.hint?.objectId).toBe(objectIdForIndex(1));
    expect(second.hint?.targetId).toBe(targetIdForIndex(1));
  });

  test('non-twist levels keep free ordering and deterministic layouts still hold for twists', () => {
    const plain = getLevelById(1) as LevelDef;
    const plainLayout = generateLevelLayout(plain);
    const target = plainLayout.targets[4];
    expect(
      evaluateDrop(plain, plainLayout, createSession(plain, T0), {
        objectId: objectIdForIndex(4),
        x: target.x,
        z: target.z,
      }).result,
    ).toBe('snap');
    expect(generateLevelLayout(twistLevel)).toEqual(twistLayout);
  });
});

describe('reverse twist', () => {
  const reverseLevel = getLevelById(8) as LevelDef;
  const reverseLayout = generateLevelLayout(reverseLevel);
  const last = reverseLevel.items.length - 1;

  test('reverse levels are documented, flagged and not order/hidden', () => {
    const reversed = LEVELS.filter((l) => isReverseTwist(l));
    expect(reversed.map((l) => l.id)).toEqual([8, 21, 42, 65]);
    expect(new Set(reversed.map((l) => l.theme)).size).toBe(4);
    for (const l of reversed) {
      expect(isOrderTwist(l)).toBe(true);
      expect(isHiddenTwist(l)).toBe(false);
    }
  });

  test('requires snapping from the highest slot down and rejects early snaps', () => {
    let state = createSession(reverseLevel, T0);
    expect(nextOrderIndex(state, true)).toBe(last);
    const early = evaluateDrop(reverseLevel, reverseLayout, state, {
      objectId: objectIdForIndex(0),
      x: reverseLayout.targets[0].x,
      z: reverseLayout.targets[0].z,
    });
    expect(early.result).toBe('reject');
    if (early.result === 'reject') {
      expect(early.mistake).toBe(true);
      expect(early.wrongTargetId).toBe(targetIdForIndex(0));
    }
    for (let i = last; i >= 0; i--) {
      const target = reverseLayout.targets[i];
      const res = applyDrop(reverseLevel, reverseLayout, state, {
        objectId: objectIdForIndex(i),
        x: target.x,
        z: target.z,
      });
      expect(res.outcome.result).toBe('snap');
      state = res.state;
    }
    expect(state.status).toBe('completed');
    expect(computeResult(state, reverseLevel, T0 + 9000).stars).toBe(3);
  });

  test('reverse hints always point at the next slot in the descending sequence', () => {
    let state = createSession(reverseLevel, T0);
    const first = requestHint(state, objectIdForIndex(0), true, true);
    expect(first.hint?.objectId).toBe(objectIdForIndex(last));
    state = first.state;
    const target = reverseLayout.targets[last];
    state = applyDrop(reverseLevel, reverseLayout, state, {
      objectId: objectIdForIndex(last),
      x: target.x,
      z: target.z,
    }).state;
    const next = requestHint(state, objectIdForIndex(0), true, true);
    expect(next.hint?.objectId).toBe(objectIdForIndex(last - 1));
  });
});

describe('hidden twist', () => {
  const hiddenLevel = getLevelById(14) as LevelDef;
  const hiddenLayout = generateLevelLayout(hiddenLevel);

  test('hidden levels are documented and keep normal free-order placement', () => {
    const hidden = LEVELS.filter((l) => isHiddenTwist(l));
    expect(hidden.map((l) => l.id)).toEqual([14, 34, 50, 59, 68]);
    expect(new Set(hidden.map((l) => l.theme)).size).toBe(5);
    for (const l of hidden) {
      expect(l.twist?.kind).toBe('hidden');
      expect(isOrderTwist(l)).toBe(false);
    }
    // Any item can snap first, out of slot order.
    const last = hiddenLevel.items.length - 1;
    const target = hiddenLayout.targets[last];
    const res = applyDrop(
      hiddenLevel,
      hiddenLayout,
      createSession(hiddenLevel, T0),
      {
        objectId: objectIdForIndex(last),
        x: target.x,
        z: target.z,
      },
    );
    expect(res.outcome.result).toBe('snap');
    expect(res.state.placed[objectIdForIndex(last)]).toBe(true);
  });

  test('wrong targets still reject gently as mistakes and hints reveal the own slot', () => {
    const state = createSession(hiddenLevel, T0);
    const wrong = evaluateDrop(hiddenLevel, hiddenLayout, state, {
      objectId: objectIdForIndex(0),
      x: hiddenLayout.targets[1].x,
      z: hiddenLayout.targets[1].z,
    });
    expect(wrong.result).toBe('reject');
    if (wrong.result === 'reject') expect(wrong.mistake).toBe(true);
    const { state: hinted, hint } = requestHint(state, objectIdForIndex(3));
    expect(hint?.objectId).toBe(objectIdForIndex(3));
    expect(hint?.targetId).toBe(targetIdForIndex(3));
    expect(hinted.activeHintObjectId).toBe(objectIdForIndex(3));
  });
});
