import { describe, expect, test } from 'bun:test';

import { PROGRESS_VERSION } from '@/game/constants';
import { createDefaultProgress } from '@/game/engine/progression';

import {
  DEFAULT_SETTINGS,
  parseProgress,
  parseSettings,
  serializeProgress,
  serializeSettings,
  shouldOfferRelaxedNudge,
} from '../codec';

const validLevel = {
  completed: true,
  stars: 2,
  bestScore: 640,
  bestMoves: 5,
  bestTimeMs: 42_000,
  timesPlayed: 3,
};

describe('progress codec', () => {
  test('round-trips valid progress', () => {
    const progress = {
      version: PROGRESS_VERSION,
      levels: { '1': validLevel },
      tutorialSeen: true,
    };
    const parsed = parseProgress(serializeProgress(progress));
    expect(parsed).toEqual({
      ...progress,
      selectedPalette: 'default',
      selectedSticker: 'star',
    });
  });

  test('falls back safely for corrupted or missing data', () => {
    for (const raw of [
      null,
      undefined,
      '',
      '{oops',
      '[]',
      '"string"',
      JSON.stringify({ version: 99, levels: {} }),
    ]) {
      expect(parseProgress(raw)).toEqual(createDefaultProgress());
    }
  });

  test('clamps invalid values and drops impossible gaps', () => {
    const raw = JSON.stringify({
      version: PROGRESS_VERSION,
      levels: {
        '1': { ...validLevel, stars: 99, bestScore: -50 },
        '2': { ...validLevel, completed: false },
        '3': { ...validLevel, bestScore: Number.NaN },
        '8': validLevel,
      },
    });
    const parsed = parseProgress(raw);
    expect(parsed.levels['1'].stars).toBe(3);
    expect(parsed.levels['1'].bestScore).toBe(0);
    expect(parsed.levels['2']).toBeUndefined();
    // Level 8 is unreachable (gap at 2/3), so it must be removed.
    expect(parsed.levels['8']).toBeUndefined();
    expect(parsed.levels['3']).toBeUndefined();
  });

  test('respects the total level count', () => {
    const raw = JSON.stringify({
      version: PROGRESS_VERSION,
      levels: { '1': validLevel, '2': validLevel },
    });
    const parsed = parseProgress(raw, 1);
    expect(Object.keys(parsed.levels)).toEqual(['1']);
  });
});

describe('settings codec', () => {
  test('round-trips valid settings', () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      musicEnabled: false,
      musicVolume: 0.35,
      sfxVolume: 0.7,
      hapticsEnabled: false,
    };
    expect(parseSettings(serializeSettings(settings))).toEqual(settings);
  });

  test('falls back for corrupt data and clamps volumes', () => {
    expect(parseSettings('{bad')).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings(JSON.stringify({ version: 77 }))).toEqual(
      DEFAULT_SETTINGS,
    );
    const parsed = parseSettings(
      JSON.stringify({
        ...DEFAULT_SETTINGS,
        musicVolume: 4,
        sfxVolume: -2,
        hapticsEnabled: 'yes',
      }),
    );
    expect(parsed.musicVolume).toBe(1);
    expect(parsed.sfxVolume).toBe(0);
    expect(parsed.hapticsEnabled).toBe(DEFAULT_SETTINGS.hapticsEnabled);
  });

  test('round-trips relaxedMode and the nudge flag on v3 settings', () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      relaxedMode: true,
      relaxedNudgeSeen: true,
      sfxVolume: 0.4,
    };
    const parsed = parseSettings(serializeSettings(settings));
    expect(parsed.relaxedMode).toBe(true);
    expect(parsed.relaxedNudgeSeen).toBe(true);
    expect(parsed.sfxVolume).toBe(0.4);
    expect(parsed.version).toBe(3);
  });

  test('migrates v1 settings without relaxedMode, preserving saved values', () => {
    const v1 = {
      version: 1,
      musicEnabled: false,
      sfxEnabled: false,
      musicVolume: 0.25,
      sfxVolume: 0.5,
      hapticsEnabled: false,
    };
    const parsed = parseSettings(JSON.stringify(v1));
    expect(parsed).toEqual({
      ...v1,
      version: 3,
      relaxedMode: false,
      relaxedNudgeSeen: false,
      language: 'system',
    });
  });

  test('migrates v2 settings with a fresh, unshown nudge flag', () => {
    const v2 = { ...DEFAULT_SETTINGS, version: 2, relaxedMode: true };
    const parsed = parseSettings(JSON.stringify(v2));
    expect(parsed.version).toBe(3);
    expect(parsed.relaxedMode).toBe(true);
    expect(parsed.relaxedNudgeSeen).toBe(false);
  });

  test('defaults relaxedMode and nudge flag safely on corrupt values', () => {
    const raw = JSON.stringify({
      ...DEFAULT_SETTINGS,
      relaxedMode: 'yes',
      relaxedNudgeSeen: 'yes',
    });
    expect(parseSettings(raw).relaxedMode).toBe(false);
    expect(parseSettings(raw).relaxedNudgeSeen).toBe(false);
    expect(parseSettings(JSON.stringify({ version: 2 })).relaxedMode).toBe(
      false,
    );
    expect(parseSettings(JSON.stringify({ version: 2 })).relaxedNudgeSeen).toBe(
      false,
    );
  });

  test('offers the Relaxed nudge only once while the timer is on', () => {
    expect(
      shouldOfferRelaxedNudge({ relaxedMode: false, relaxedNudgeSeen: false }),
    ).toBe(true);
    expect(
      shouldOfferRelaxedNudge({ relaxedMode: false, relaxedNudgeSeen: true }),
    ).toBe(false);
    expect(
      shouldOfferRelaxedNudge({ relaxedMode: true, relaxedNudgeSeen: false }),
    ).toBe(false);
    expect(
      shouldOfferRelaxedNudge({ relaxedMode: true, relaxedNudgeSeen: true }),
    ).toBe(false);
  });

  test('round-trips language preference and rejects invalid values', () => {
    const viSettings = { ...DEFAULT_SETTINGS, language: 'vi' as const };
    expect(parseSettings(serializeSettings(viSettings)).language).toBe('vi');
    expect(
      parseSettings(JSON.stringify({ ...DEFAULT_SETTINGS, language: 'fr' }))
        .language,
    ).toBe('system');
    expect(
      parseSettings(JSON.stringify({ ...DEFAULT_SETTINGS, language: 42 }))
        .language,
    ).toBe('system');
  });
});

describe('tutorial flag codec', () => {
  test('fresh and corrupt progress shows the tutorial (false)', () => {
    expect(parseProgress(null).tutorialSeen).toBe(false);
    expect(parseProgress('{corrupt').tutorialSeen).toBe(false);
    expect(
      JSON.parse(serializeProgress(createDefaultProgress())).tutorialSeen,
    ).toBe(false);
  });

  test('legacy saves with progress skip the tutorial', () => {
    const legacy = JSON.stringify({
      version: PROGRESS_VERSION,
      levels: { '1': validLevel },
    });
    expect(parseProgress(legacy).tutorialSeen).toBe(true);
  });

  test('persists seen flag and falls back safely on invalid flag values', () => {
    const seen = { ...createDefaultProgress(), tutorialSeen: true };
    expect(parseProgress(serializeProgress(seen)).tutorialSeen).toBe(true);
    expect(
      parseProgress(JSON.stringify({ ...seen, tutorialSeen: 'nope' }))
        .tutorialSeen,
    ).toBe(false);
    expect(
      parseProgress(
        JSON.stringify({
          ...seen,
          tutorialSeen: 'nope',
          levels: { '1': validLevel },
        }),
      ).tutorialSeen,
    ).toBe(true);
  });
});
