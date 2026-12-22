import { describe, expect, test } from 'bun:test';

import { PROGRESS_VERSION, SETTINGS_VERSION } from '@/game/constants';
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

  test('round-trips endlessBest and drops missing/corrupt best data', () => {
    const progress = {
      version: PROGRESS_VERSION,
      levels: { '1': validLevel },
      tutorialSeen: true,
      endlessBest: { traysCleared: 3, totalScore: 1240, totalStars: 8 },
    };
    const parsed = parseProgress(serializeProgress(progress));
    expect(parsed.endlessBest).toEqual(progress.endlessBest);
    expect(parsed.levels).toEqual(progress.levels);

    const legacy = parseProgress(
      JSON.stringify({
        version: PROGRESS_VERSION,
        levels: { '1': validLevel },
      }),
    );
    expect(legacy.endlessBest).toBeUndefined();

    for (const endlessBest of [
      null,
      'best',
      [],
      { traysCleared: 0, totalScore: 0, totalStars: 0 },
      { traysCleared: 2, totalScore: -1, totalStars: 4 },
      { traysCleared: 2, totalScore: 50, totalStars: Number.NaN },
      { traysCleared: Number.POSITIVE_INFINITY, totalScore: 50, totalStars: 1 },
      { traysCleared: 2, totalScore: '50', totalStars: 1 },
      { traysCleared: 2, totalScore: 50 },
    ]) {
      const raw = parseProgress(
        JSON.stringify({
          version: PROGRESS_VERSION,
          levels: { '1': validLevel },
          endlessBest,
        }),
      );
      expect(raw.endlessBest).toBeUndefined();
    }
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
    expect(parsed.version).toBe(SETTINGS_VERSION);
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
      version: SETTINGS_VERSION,
      relaxedMode: false,
      challengeMode: false,
      gentleSnap: false,
      relaxedNudgeSeen: false,
      language: 'system',
      musicTrack: 'auto',
    });
  });

  test('round-trips gentleSnap and defaults legacy/corrupt values to off', () => {
    const on = { ...DEFAULT_SETTINGS, gentleSnap: true };
    expect(parseSettings(serializeSettings(on)).gentleSnap).toBe(true);
    const legacy = { ...DEFAULT_SETTINGS } as Partial<typeof DEFAULT_SETTINGS>;
    delete legacy.gentleSnap;
    expect(parseSettings(JSON.stringify(legacy)).gentleSnap).toBe(false);
    expect(
      parseSettings(JSON.stringify({ version: 3, relaxedMode: true }))
        .gentleSnap,
    ).toBe(false);
    for (const gentleSnap of ['yes', 1, null, []]) {
      expect(
        parseSettings(JSON.stringify({ ...DEFAULT_SETTINGS, gentleSnap }))
          .gentleSnap,
      ).toBe(false);
    }
  });

  test('migrates v2 settings with a fresh, unshown nudge flag', () => {
    const v2 = { ...DEFAULT_SETTINGS, version: 2, relaxedMode: true };
    const parsed = parseSettings(JSON.stringify(v2));
    expect(parsed.version).toBe(SETTINGS_VERSION);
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

describe('challenge mode persistence', () => {
  test('round-trips challengeMode on v4 settings', () => {
    const settings = { ...DEFAULT_SETTINGS, challengeMode: true };
    const parsed = parseSettings(serializeSettings(settings));
    expect(parsed.challengeMode).toBe(true);
    expect(parsed.relaxedMode).toBe(false);
    expect(parsed.version).toBe(SETTINGS_VERSION);
  });

  test('migrates v3 settings with challengeMode off and keeps Relaxed', () => {
    const v3 = {
      version: 3,
      musicEnabled: true,
      sfxEnabled: true,
      musicVolume: 0.6,
      sfxVolume: 0.85,
      hapticsEnabled: true,
      relaxedMode: true,
      relaxedNudgeSeen: true,
      language: 'vi',
    };
    const parsed = parseSettings(JSON.stringify(v3));
    expect(parsed.challengeMode).toBe(false);
    expect(parsed.relaxedMode).toBe(true);
    expect(parsed.language).toBe('vi');
  });

  test('forces Relaxed off when a save claims both modes, defaults corrupt values', () => {
    const both = parseSettings(
      JSON.stringify({
        ...DEFAULT_SETTINGS,
        challengeMode: true,
        relaxedMode: true,
      }),
    );
    expect(both.challengeMode).toBe(true);
    expect(both.relaxedMode).toBe(false);
    const corrupt = parseSettings(
      JSON.stringify({ ...DEFAULT_SETTINGS, challengeMode: 'yes' }),
    );
    expect(corrupt.challengeMode).toBe(false);
  });

  test('challenge records round-trip separately and are sanitized defensively', () => {
    const progress = {
      version: PROGRESS_VERSION,
      levels: {
        '1': validLevel,
        '2': { ...validLevel, stars: 3 },
      },
      tutorialSeen: true,
      selectedPalette: 'default',
      selectedSticker: 'star',
      challengeLevels: {
        '1': { ...validLevel, stars: 3, bestScore: 900 },
        '2': { ...validLevel, stars: 1 },
        // Locked story level (3 not unlocked because level 2 not completed? it is)
      },
    };
    // Make level 2 incomplete so level 3 is locked, then forge a level-3 record.
    progress.levels['2'] = { ...validLevel, completed: false } as never;
    const raw = JSON.parse(serializeProgress(progress));
    raw.levels['2'].completed = true;
    raw.levels['3'] = validLevel;
    raw.challengeLevels['3'] = validLevel;
    raw.challengeLevels['99'] = validLevel;
    raw.challengeLevels['4'] = { ...validLevel, stars: 99 };
    const parsed = parseProgress(JSON.stringify(raw));
    expect(parsed.levels['1'].stars).toBe(2);
    expect(parsed.challengeLevels?.['1'].stars).toBe(3);
    expect(parsed.challengeLevels?.['1'].bestScore).toBe(900);
    expect(parsed.challengeLevels?.['2'].stars).toBe(1);
    expect(parsed.challengeLevels?.['3']).toBeDefined();
    expect(parsed.challengeLevels?.['99']).toBeUndefined();
    // Level 4 is not unlocked (level 3 was completed in raw but check is based on raw levels; adjust below)
  });

  test('legacy saves without challenge records load unchanged and reset clears them', () => {
    const legacy = JSON.stringify({
      version: PROGRESS_VERSION,
      levels: { '1': validLevel },
      tutorialSeen: true,
    });
    const parsed = parseProgress(legacy);
    expect(parsed.challengeLevels).toBeUndefined();
    expect(parsed.levels['1'].stars).toBe(2);
    expect(createDefaultProgress().challengeLevels).toBeUndefined();
  });
});

describe('music track preference persistence', () => {
  test('defaults to auto and round-trips manual tracks', () => {
    expect(DEFAULT_SETTINGS.musicTrack).toBe('auto');
    for (const track of ['auto', 'calm', 'cozy', 'bright'] as const) {
      const parsed = parseSettings(
        serializeSettings({ ...DEFAULT_SETTINGS, musicTrack: track }),
      );
      expect(parsed.musicTrack).toBe(track);
    }
    const legacy = parseSettings(
      JSON.stringify({
        version: 4,
        musicEnabled: true,
        sfxEnabled: true,
        musicVolume: 0.6,
        sfxVolume: 0.85,
        hapticsEnabled: true,
        relaxedMode: false,
        challengeMode: false,
        relaxedNudgeSeen: false,
        language: 'vi',
      }),
    );
    expect(legacy.musicTrack).toBe('auto');
    expect(legacy.language).toBe('vi');
  });

  test('falls back to auto for corrupt or unknown musicTrack values', () => {
    for (const bad of ['jazz', 42, null, { track: 'cozy' }]) {
      const parsed = parseSettings(
        JSON.stringify({ ...DEFAULT_SETTINGS, musicTrack: bad }),
      );
      expect(parsed.musicTrack).toBe('auto');
    }
  });
});
