import { describe, expect, test } from 'bun:test';

import { challengeTimeLimitMs } from '@/game/challenge';
import { PROGRESS_VERSION } from '@/game/constants';
import { recordLevelResult } from '@/game/engine/progression';
import {
  computeResult,
  createSession,
  timeLimitMs,
} from '@/game/engine/session';
import { speedMedal } from '@/game/medals';
import { generateDailyLevel } from '@/game/daily';
import { parseProgress, serializeProgress } from '@/services/persistence/codec';
import type { LevelDef } from '@/types/game';

const T0 = 1_700_000_000_000;

describe('speed medals', () => {
  const limit = 90_000;

  test('gold, silver and bronze thresholds are inclusive and ratio-based', () => {
    expect(speedMedal(0, limit)).toBe('gold');
    expect(speedMedal(45_000, limit)).toBe('gold');
    expect(speedMedal(45_001, limit)).toBe('silver');
    expect(speedMedal(67_500, limit)).toBe('silver');
    expect(speedMedal(67_501, limit)).toBe('bronze');
    expect(speedMedal(90_000, limit)).toBe('bronze');
    expect(speedMedal(90_001, limit)).toBeNull();
  });

  test('untimed or invalid inputs never award a medal', () => {
    expect(speedMedal(10_000, 0)).toBeNull();
    expect(speedMedal(10_000, -5)).toBeNull();
    expect(speedMedal(-1, limit)).toBeNull();
    expect(speedMedal(Number.NaN, limit)).toBeNull();
    expect(speedMedal(10_000, Number.NaN)).toBeNull();
    expect(speedMedal(Number.POSITIVE_INFINITY, limit)).toBeNull();
  });

  test('thresholds adapt to Daily and Challenge limits without changing stars', () => {
    const daily = generateDailyLevel('2026-12-19'); // Saturday tier 2: 69 s
    expect(daily.timeLimitMs).toBe(69_000);
    expect(speedMedal(34_500, daily.timeLimitMs!)).toBe('gold');
    expect(speedMedal(51_000, daily.timeLimitMs!)).toBe('silver');
    expect(speedMedal(68_000, daily.timeLimitMs!)).toBe('bronze');

    const challengeLimit = challengeTimeLimitMs(timeLimitMs(1));
    expect(challengeLimit).toBe(68_000);
    expect(speedMedal(34_000, challengeLimit)).toBe('gold');
    expect(speedMedal(34_500, challengeLimit)).toBe('silver');

    // Stars/scoring ignore time entirely; a slow run keeps the same stars.
    const level = {
      id: 1,
      name: 'Desk Rescue',
      theme: 'study',
      difficulty: 1,
      items: Array.from({ length: 5 }, (_, i) => ({
        model: 'pencil',
        label: `${i}`,
      })),
    } as unknown as LevelDef;
    const slow = createSession(level, T0);
    const slowDone = computeResult(
      {
        ...slow,
        snappedCount: 5,
        accuracySum: 5,
        status: 'completed',
        completedAt: T0 + 89_000,
      },
      level,
      T0 + 89_000,
    );
    const fastDone = computeResult(
      {
        ...slow,
        snappedCount: 5,
        accuracySum: 5,
        status: 'completed',
        completedAt: T0 + 10_000,
      },
      level,
      T0 + 10_000,
    );
    expect(slowDone.stars).toBe(fastDone.stars);
    expect(slowDone.score).toBe(fastDone.score);
    expect(speedMedal(slowDone.timeMs, timeLimitMs(1))).toBe('bronze');
    expect(speedMedal(fastDone.timeMs, timeLimitMs(1))).toBe('gold');
  });

  test('medal derived from saved best time survives codec round-trip and old saves', () => {
    const level = {
      id: 1,
      theme: 'study',
      items: Array.from({ length: 5 }, (_, i) => ({
        model: 'pencil',
        label: `${i}`,
      })),
    } as unknown as LevelDef;
    const session = createSession(level, T0);
    const done = computeResult(
      {
        ...session,
        snappedCount: 5,
        accuracySum: 5,
        status: 'completed',
        completedAt: T0 + 30_000,
      },
      level,
      T0 + 30_000,
    );
    const progress = recordLevelResult(
      { version: PROGRESS_VERSION, levels: {} },
      done,
    );
    const parsed = parseProgress(serializeProgress(progress));
    expect(speedMedal(parsed.levels['1'].bestTimeMs, timeLimitMs(1))).toBe(
      'gold',
    );
    // Legacy save shape without additive fields still derives a medal.
    const legacy = parseProgress(
      JSON.stringify({
        version: PROGRESS_VERSION,
        levels: {
          1: {
            completed: true,
            stars: 3,
            bestScore: 550,
            bestMoves: 5,
            bestTimeMs: 60_000,
            timesPlayed: 1,
          },
        },
      }),
    );
    expect(speedMedal(legacy.levels['1'].bestTimeMs, timeLimitMs(1))).toBe(
      'silver',
    );
  });
});
