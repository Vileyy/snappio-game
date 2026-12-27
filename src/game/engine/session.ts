import { DEFAULT_TOLERANCE, levelDistractors } from '@/game/levels/layout';
import type {
  LevelDef,
  LevelLayout,
  LevelResult,
  ObjectPose,
} from '@/types/game';

export interface GameSessionState {
  levelId: number;
  totalObjects: number;
  /** objectId -> true once snapped into its target. */
  placed: Record<string, true>;
  moves: number;
  mistakes: number;
  hintsUsed: number;
  /** Sum of snap accuracy (0..1) for scoring. */
  accuracySum: number;
  snappedCount: number;
  status: 'playing' | 'completed' | 'failed';
  activeHintObjectId: string | null;
  startedAt: number;
  completedAt: number | null;
}

export interface DropInput {
  objectId: string;
  x: number;
  z: number;
}

export type DropEvaluation =
  | { result: 'snap'; objectId: string; targetId: string; accuracy: number }
  | {
      result: 'reject';
      objectId: string;
      wrongTargetId: string | null;
      mistake: boolean;
    }
  | { result: 'ignored' };

export type DropOutcome = DropEvaluation;

export function objectIdForIndex(index: number): string {
  return `obj-${index}`;
}

export function targetIdForIndex(index: number): string {
  return `slot-${index}`;
}

export function objectIndexFromId(objectId: string): number {
  const match = /^obj-(\d+)$/.exec(objectId);
  return match ? Number(match[1]) : -1;
}

/** Countdown budget: 90 s on level 1, −1 s per level, floored at 35 s. */
export function timeLimitMs(levelId: number): number {
  return Math.max(35, 90 - (Math.max(1, levelId) - 1)) * 1000;
}

/** Relaxed mode skips the countdown, so expiry never fails a playing session. */
export function expireSession(
  state: GameSessionState,
  relaxed = false,
): GameSessionState {
  if (relaxed || state.status !== 'playing') return state;
  return { ...state, status: 'failed' };
}

export function isOrderTwist(level: Pick<LevelDef, 'twist'>): boolean {
  return level.twist?.kind === 'order' || level.twist?.kind === 'reverse';
}

export function isReverseTwist(level: Pick<LevelDef, 'twist'>): boolean {
  return level.twist?.kind === 'reverse';
}

export function isHiddenTwist(level: Pick<LevelDef, 'twist'>): boolean {
  return level.twist?.kind === 'hidden';
}

export function isLimitedTwist(level: Pick<LevelDef, 'twist'>): boolean {
  return level.twist?.kind === 'limited';
}

/** Sanitized batch capacity (>=1) for a limited-tray level, or null otherwise. */
export function limitedCapacity(level: Pick<LevelDef, 'twist'>): number | null {
  const twist = level.twist;
  if (twist?.kind !== 'limited') return null;
  const raw = twist.capacity;
  return Number.isFinite(raw) ? Math.max(1, Math.floor(raw)) : 2;
}

/** Slot indices currently open in the active batch (empty when all are placed). */
export function activeLimitedSlots(
  level: Pick<LevelDef, 'items' | 'twist'>,
  placed: Record<string, true>,
): number[] {
  const capacity = limitedCapacity(level);
  if (capacity === null) return [];
  const total = level.items.length;
  let firstUnplaced = 0;
  while (firstUnplaced < total && placed[objectIdForIndex(firstUnplaced)])
    firstUnplaced++;
  if (firstUnplaced >= total) return [];
  const start = Math.floor(firstUnplaced / capacity) * capacity;
  const slots: number[] = [];
  for (let i = start; i < Math.min(total, start + capacity); i++) slots.push(i);
  return slots;
}

/** Index of the next required object (slot order, or reverse N→1); -1 when done. */
export function nextOrderIndex(
  state: GameSessionState,
  reverse = false,
): number {
  if (reverse) {
    for (let i = state.totalObjects - 1; i >= 0; i--) {
      if (!state.placed[objectIdForIndex(i)]) return i;
    }
    return -1;
  }
  for (let i = 0; i < state.totalObjects; i++) {
    if (!state.placed[objectIdForIndex(i)]) return i;
  }
  return -1;
}

export function createSession(
  level: Pick<LevelDef, 'id' | 'items'>,
  now: number = Date.now(),
): GameSessionState {
  return {
    levelId: level.id,
    totalObjects: level.items.length,
    placed: {},
    moves: 0,
    mistakes: 0,
    hintsUsed: 0,
    accuracySum: 0,
    snappedCount: 0,
    status: 'playing',
    activeHintObjectId: null,
    startedAt: now,
    completedAt: null,
  };
}

function nearestTargetId(
  layout: LevelLayout,
  x: number,
  z: number,
  radius: number,
  skipIndex = -1,
): string | null {
  let wrongTargetId: string | null = null;
  let wrongDist = Infinity;
  for (let i = 0; i < layout.targets.length; i++) {
    if (i === skipIndex) continue;
    const t = layout.targets[i];
    const d = Math.hypot(t.x - x, t.z - z);
    if (d <= radius && d < wrongDist) {
      wrongDist = d;
      wrongTargetId = targetIdForIndex(i);
    }
  }
  return wrongTargetId;
}

/**
 * Pure placement validation. Correct placement requires the object's OWN target
 * within tolerance. Landing on someone else's target reports a mistake.
 * Spare tray items have no target: any slot rejects as a mistake, elsewhere is ignored.
 */
export function evaluateDrop(
  level: LevelDef,
  layout: LevelLayout,
  state: GameSessionState,
  input: DropInput,
): DropEvaluation {
  const required = level.items.length;
  const index = objectIndexFromId(input.objectId);
  if (index < 0 || index >= required + levelDistractors(level).length)
    return { result: 'ignored' };
  if (state.placed[input.objectId] || state.status !== 'playing')
    return { result: 'ignored' };

  const tolerance = level.tolerance ?? DEFAULT_TOLERANCE;
  if (index >= required) {
    const wrongTargetId = nearestTargetId(
      layout,
      input.x,
      input.z,
      tolerance * 0.95,
    );
    if (wrongTargetId === null) return { result: 'ignored' };
    return {
      result: 'reject',
      objectId: input.objectId,
      wrongTargetId,
      mistake: true,
    };
  }

  const own: ObjectPose = layout.targets[index];
  const ownDist = Math.hypot(own.x - input.x, own.z - input.z);
  if (ownDist <= tolerance) {
    if (
      isOrderTwist(level) &&
      index !== nextOrderIndex(state, isReverseTwist(level))
    ) {
      return {
        result: 'reject',
        objectId: input.objectId,
        wrongTargetId: targetIdForIndex(index),
        mistake: true,
      };
    }
    if (
      isLimitedTwist(level) &&
      !activeLimitedSlots(level, state.placed).includes(index)
    ) {
      return {
        result: 'reject',
        objectId: input.objectId,
        wrongTargetId: targetIdForIndex(index),
        mistake: true,
      };
    }
    const accuracy = Math.max(0, Math.min(1, 1 - ownDist / tolerance));
    return {
      result: 'snap',
      objectId: input.objectId,
      targetId: targetIdForIndex(index),
      accuracy,
    };
  }

  // Did the player drop it onto (or very near) another item's target?
  const wrongTargetId = nearestTargetId(
    layout,
    input.x,
    input.z,
    tolerance * 0.95,
    index,
  );

  return {
    result: 'reject',
    objectId: input.objectId,
    wrongTargetId,
    // Any missed drop (wrong target or empty table) counts as a mistake.
    mistake: true,
  };
}

export interface DropResolution {
  state: GameSessionState;
  outcome: DropOutcome;
}

/** Applies a drop transactionally: state changes exactly once per release. */
export function applyDrop(
  level: LevelDef,
  layout: LevelLayout,
  state: GameSessionState,
  input: DropInput,
  now: number = Date.now(),
): DropResolution {
  const evaluation = evaluateDrop(level, layout, state, input);
  if (evaluation.result === 'ignored') {
    return { state, outcome: evaluation };
  }

  if (evaluation.result === 'snap') {
    const placed = { ...state.placed, [evaluation.objectId]: true as const };
    const snappedCount = state.snappedCount + 1;
    const completed = snappedCount >= state.totalObjects;
    const next: GameSessionState = {
      ...state,
      placed,
      moves: state.moves + 1,
      accuracySum: state.accuracySum + evaluation.accuracy,
      snappedCount,
      status: completed ? 'completed' : 'playing',
      completedAt: completed ? now : null,
      activeHintObjectId:
        state.activeHintObjectId === evaluation.objectId
          ? null
          : state.activeHintObjectId,
    };
    return { state: next, outcome: evaluation };
  }

  const next: GameSessionState = {
    ...state,
    moves: state.moves + 1,
    mistakes: state.mistakes + (evaluation.mistake ? 1 : 0),
  };
  return { state: next, outcome: evaluation };
}

/** Cutout index for non-drag placement: own slot, or first open slot for a spare. */
export function accessibleTargetIndex(
  level: Pick<LevelDef, 'items' | 'distractors' | 'twist'>,
  targets: readonly { x: number; z: number }[],
  placed: Record<string, true>,
  objectId: string,
): number | null {
  const index = objectIndexFromId(objectId);
  const required = level.items.length;
  if (
    index < 0 ||
    index >= required + levelDistractors(level).length ||
    placed[objectId]
  )
    return null;
  if (index < required) return targets[index] ? index : null;
  for (let i = 0; i < targets.length; i++)
    if (!placed[objectIdForIndex(i)]) return i;
  return null;
}

/** Drop input for non-drag placement; explicit targetIndex enables wrong-slot tries. */
export function accessibleDropInput(
  level: Pick<LevelDef, 'items' | 'distractors' | 'twist'>,
  targets: readonly { x: number; z: number }[],
  placed: Record<string, true>,
  objectId: string,
  targetIndex?: number,
): DropInput | null {
  const index = objectIndexFromId(objectId);
  const required = level.items.length;
  if (
    index < 0 ||
    index >= required + levelDistractors(level).length ||
    placed[objectId]
  )
    return null;
  const slot =
    targetIndex === undefined
      ? accessibleTargetIndex(level, targets, placed, objectId)
      : Number.isInteger(targetIndex) && targets[targetIndex]
        ? targetIndex
        : null;
  if (slot === null) return null;
  const target = targets[slot];
  return { objectId, x: target.x, z: target.z };
}

export interface HintRequest {
  state: GameSessionState;
  hint: { objectId: string; targetId: string } | null;
}

/** Returns the target highlight for one unplaced object and counts the hint. */
export function requestHint(
  state: GameSessionState,
  preferredObjectId: string | null = null,
  ordered = false,
  reverse = false,
  level?: Pick<LevelDef, 'items' | 'twist'>,
): HintRequest {
  if (state.status !== 'playing') return { state, hint: null };
  let objectId: string | null = null;
  if (level && isLimitedTwist(level)) {
    const open = activeLimitedSlots(level, state.placed);
    const preferredIndex = preferredObjectId
      ? objectIndexFromId(preferredObjectId)
      : -1;
    if (
      preferredObjectId &&
      preferredIndex >= 0 &&
      open.includes(preferredIndex) &&
      !state.placed[preferredObjectId]
    ) {
      objectId = preferredObjectId;
    } else {
      for (const index of open) {
        const candidate = objectIdForIndex(index);
        if (!state.placed[candidate]) {
          objectId = candidate;
          break;
        }
      }
    }
  } else if (ordered) {
    // Ordered twists: always point at the next required slot in sequence.
    const next = nextOrderIndex(state, reverse);
    if (next >= 0) objectId = objectIdForIndex(next);
  } else if (
    preferredObjectId &&
    !state.placed[preferredObjectId] &&
    objectIndexFromId(preferredObjectId) >= 0 &&
    objectIndexFromId(preferredObjectId) < state.totalObjects
  ) {
    objectId = preferredObjectId;
  } else {
    for (let i = 0; i < state.totalObjects; i++) {
      const candidate = objectIdForIndex(i);
      if (!state.placed[candidate]) {
        objectId = candidate;
        break;
      }
    }
  }
  if (!objectId) return { state, hint: null };
  return {
    state: {
      ...state,
      hintsUsed: state.hintsUsed + 1,
      activeHintObjectId: objectId,
    },
    hint: { objectId, targetId: targetIdForIndex(objectIndexFromId(objectId)) },
  };
}

export function remainingCount(state: GameSessionState): number {
  return state.totalObjects - state.snappedCount;
}

/**
 * Star table: 3★ = no hints and no mistakes; 2★ = no hints with ≤1 mistake, or
 * ≤1 hint with no mistakes; 1★ = completed otherwise. Time never affects stars.
 */
export function starsForRun(hintsUsed: number, mistakes: number): number {
  if (hintsUsed === 0 && mistakes === 0) return 3;
  if ((hintsUsed === 0 && mistakes <= 1) || (hintsUsed <= 1 && mistakes === 0))
    return 2;
  return 1;
}

export type StarTipKey =
  | 'game.starTip.perfect'
  | 'game.starTip.avoidHints'
  | 'game.starTip.avoidMistakes'
  | 'game.starTip.avoidBoth';

export interface StarTip {
  stars: number;
  key: StarTipKey;
  avoidHints: boolean;
  avoidMistakes: boolean;
}

function sanitizeCount(value: number): number {
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

/** One actionable next-star goal derived from the same thresholds as starsForRun. */
export function starTip(hintsUsed: number, mistakes: number): StarTip {
  const hints = sanitizeCount(hintsUsed);
  const errors = sanitizeCount(mistakes);
  const stars = starsForRun(hints, errors);
  if (stars === 3) {
    return {
      stars,
      key: 'game.starTip.perfect',
      avoidHints: false,
      avoidMistakes: false,
    };
  }
  if (stars === 2) {
    return hints === 0
      ? {
          stars,
          key: 'game.starTip.avoidMistakes',
          avoidHints: false,
          avoidMistakes: true,
        }
      : {
          stars,
          key: 'game.starTip.avoidHints',
          avoidHints: true,
          avoidMistakes: false,
        };
  }
  return {
    stars,
    key: 'game.starTip.avoidBoth',
    avoidHints: true,
    avoidMistakes: true,
  };
}

/** Final 1–3 star scoring (completion only; timed-out sessions never score). */
export function computeResult(
  state: GameSessionState,
  level: Pick<LevelDef, 'id' | 'items'>,
  now: number = Date.now(),
): LevelResult {
  const n = level.items.length;
  const avgAccuracy =
    state.snappedCount > 0 ? state.accuracySum / state.snappedCount : 0;
  const raw =
    n * 100 + avgAccuracy * 60 - state.hintsUsed * 25 - state.mistakes * 10;
  const score = Math.max(n * 50, Math.round(raw));
  const stars = starsForRun(state.hintsUsed, state.mistakes);
  const end = state.completedAt ?? now;
  return {
    levelId: level.id,
    score,
    stars,
    moves: state.moves,
    mistakes: state.mistakes,
    hintsUsed: state.hintsUsed,
    timeMs: Math.max(0, end - state.startedAt),
    perfect: stars === 3,
  };
}
