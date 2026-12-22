import { describe, expect, test } from 'bun:test';

import { PROGRESS_VERSION, SETTINGS_VERSION } from '@/game/constants';
import { createDefaultProgress } from '@/game/engine/progression';

import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  createBackup,
  parseBackup,
} from '../backup';
import { DEFAULT_SETTINGS } from '../codec';

const validLevel = {
  completed: true,
  stars: 2,
  bestScore: 640,
  bestMoves: 5,
  bestTimeMs: 42_000,
  timesPlayed: 3,
};

const progress = {
  version: PROGRESS_VERSION,
  levels: {
    '1': validLevel,
    '2': { ...validLevel, stars: 3, bestScore: 820 },
  },
  tutorialSeen: true,
  selectedPalette: 'default',
  selectedSticker: 'star',
};
const settings = {
  ...DEFAULT_SETTINGS,
  musicEnabled: false,
  musicVolume: 0.35,
  relaxedMode: true,
  gentleSnap: true,
  language: 'vi' as const,
};

describe('progress backup', () => {
  test('exports a versioned snapshot and round-trips through parseBackup', () => {
    const raw = createBackup(progress, settings, {
      appVersion: '1.0.2',
      exportedAt: '2026-12-17T12:00:00.000Z',
    });
    const parsed = JSON.parse(raw);
    expect(parsed.format).toBe(BACKUP_FORMAT);
    expect(parsed.version).toBe(BACKUP_VERSION);
    expect(parsed.appVersion).toBe('1.0.2');
    expect(parsed.exportedAt).toBe('2026-12-17T12:00:00.000Z');

    const result = parseBackup(raw);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.snapshot.progress).toEqual(progress);
    expect(result.snapshot.settings).toEqual(settings);
    expect(result.summary).toEqual({
      completed: 2,
      totalLevels: 69,
      stars: 5,
      maxStars: 207,
      exportedAt: '2026-12-17T12:00:00.000Z',
      appVersion: '1.0.2',
    });
  });

  test('round-trips endlessBest through export and import', () => {
    const withBest = {
      ...progress,
      endlessBest: { traysCleared: 4, totalScore: 1880, totalStars: 10 },
    };
    const raw = createBackup(withBest, settings, {
      appVersion: '1.0.6',
      exportedAt: '2026-12-22T00:00:00.000Z',
    });
    const result = parseBackup(raw);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.snapshot.progress.endlessBest).toEqual(withBest.endlessBest);
  });

  test('sanitizes progress ranges and unlock gaps during import', () => {
    const raw = JSON.stringify({
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      progress: {
        version: PROGRESS_VERSION,
        levels: {
          '1': { ...validLevel, stars: 99, bestScore: -10 },
          '2': { ...validLevel, completed: false },
          '4': validLevel,
        },
      },
      settings,
    });
    const result = parseBackup(raw);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.snapshot.progress.levels['1'].stars).toBe(3);
    expect(result.snapshot.progress.levels['1'].bestScore).toBe(0);
    expect(result.snapshot.progress.levels['2']).toBeUndefined();
    expect(result.snapshot.progress.levels['4']).toBeUndefined();
    expect(result.summary.completed).toBe(1);
    expect(result.summary.stars).toBe(3);
  });

  test('clamps volumes and migrates valid v1 settings payloads', () => {
    const raw = JSON.stringify({
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      progress,
      settings: {
        version: 1,
        musicEnabled: false,
        sfxEnabled: true,
        musicVolume: 5,
        sfxVolume: -1,
        hapticsEnabled: false,
      },
    });
    const result = parseBackup(raw);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.snapshot.settings.version).toBe(SETTINGS_VERSION);
    expect(result.snapshot.settings.musicVolume).toBe(1);
    expect(result.snapshot.settings.sfxVolume).toBe(0);
    expect(result.snapshot.settings.relaxedMode).toBe(false);
    expect(result.snapshot.settings.gentleSnap).toBe(false);
    expect(result.snapshot.settings.relaxedNudgeSeen).toBe(false);
    expect(result.snapshot.settings.language).toBe('system');
  });

  test('accepts v2 settings payloads and adds the default nudge flag', () => {
    const v2 = { ...settings, version: 2 };
    delete (v2 as Partial<typeof v2>).relaxedNudgeSeen;
    const raw = JSON.stringify({
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      progress,
      settings: v2,
    });
    const result = parseBackup(raw);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.snapshot.settings.version).toBe(SETTINGS_VERSION);
    expect(result.snapshot.settings.relaxedMode).toBe(true);
    expect(result.snapshot.settings.relaxedNudgeSeen).toBe(false);
  });

  test('rejects corrupt, wrong-format, future-version and incomplete backups', () => {
    const base = {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      progress,
      settings,
    };
    expect(parseBackup('{oops')).toEqual({ ok: false, error: 'invalid-json' });
    expect(parseBackup('[]')).toEqual({ ok: false, error: 'invalid-format' });
    expect(parseBackup(JSON.stringify({ ...base, format: 'other' }))).toEqual({
      ok: false,
      error: 'invalid-format',
    });
    expect(parseBackup(JSON.stringify({ ...base, version: 99 }))).toEqual({
      ok: false,
      error: 'unsupported-version',
    });
    expect(parseBackup(JSON.stringify({ ...base, version: '1' }))).toEqual({
      ok: false,
      error: 'unsupported-version',
    });
    expect(parseBackup(JSON.stringify({ ...base, progress: null }))).toEqual({
      ok: false,
      error: 'invalid-progress',
    });
    expect(
      parseBackup(
        JSON.stringify({ ...base, progress: { ...progress, version: 99 } }),
      ),
    ).toEqual({ ok: false, error: 'invalid-progress' });
    expect(
      parseBackup(
        JSON.stringify({ ...base, progress: { ...progress, levels: [] } }),
      ),
    ).toEqual({ ok: false, error: 'invalid-progress' });
    expect(parseBackup(JSON.stringify({ ...base, settings: 'nope' }))).toEqual({
      ok: false,
      error: 'invalid-settings',
    });
    expect(
      parseBackup(
        JSON.stringify({ ...base, settings: { ...settings, version: 99 } }),
      ),
    ).toEqual({ ok: false, error: 'invalid-settings' });
  });

  test('never mutates the source objects while exporting', () => {
    const beforeProgress = JSON.stringify(progress);
    const beforeSettings = JSON.stringify(settings);
    createBackup(progress, settings, { appVersion: '1.0.2' });
    expect(JSON.stringify(progress)).toBe(beforeProgress);
    expect(JSON.stringify(settings)).toBe(beforeSettings);
    expect(
      parseBackup(
        createBackup(createDefaultProgress(), DEFAULT_SETTINGS, {
          appVersion: 'x',
        }),
      ).ok,
    ).toBe(true);
  });
});
