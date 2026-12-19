import { describe, expect, test } from 'bun:test';
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { MUSIC_TRACKS, musicTrackFor } from '@/game/audio-plan';
import { LEVELS } from '@/game/levels/levels';
import { THEMES } from '@/game/levels/themes';

describe('music track selector', () => {
  test('always returns one of the three catalogued tracks', () => {
    expect(MUSIC_TRACKS).toEqual(['calm', 'cozy', 'bright']);
    for (const themeId of Object.keys(THEMES)) {
      const track = musicTrackFor({ mode: 'story', themeId: themeId as never });
      expect(MUSIC_TRACKS).toContain(track);
    }
  });

  test('is deterministic for the same context', () => {
    for (const themeId of Object.keys(THEMES)) {
      const ctx = {
        mode: 'story' as const,
        themeId: themeId as never,
        replay: 2,
      };
      expect(musicTrackFor(ctx)).toBe(musicTrackFor(ctx));
    }
    expect(musicTrackFor()).toBe(musicTrackFor({ mode: 'story' }));
  });

  test('relaxed and endless use calm; challenge and weekly use bright; daily uses cozy', () => {
    expect(
      musicTrackFor({ mode: 'story', relaxed: true, challenge: true }),
    ).toBe('calm');
    expect(musicTrackFor({ mode: 'endless', challenge: true })).toBe('calm');
    expect(musicTrackFor({ mode: 'weekly', relaxed: true })).toBe('calm');
    expect(musicTrackFor({ mode: 'weekly' })).toBe('bright');
    expect(musicTrackFor({ mode: 'story', challenge: true })).toBe('bright');
    expect(musicTrackFor({ mode: 'story', challenge: true, replay: 4 })).toBe(
      'bright',
    );
    expect(musicTrackFor({ mode: 'daily' })).toBe('cozy');
  });

  test('story rotation varies across themes and advances on replay', () => {
    const tracks = new Set(
      LEVELS.slice(0, 12).map((level) =>
        musicTrackFor({ mode: 'story', themeId: level.theme }),
      ),
    );
    expect(tracks.size).toBe(3);
    const base = { mode: 'story' as const, themeId: 'study' as const };
    const first = musicTrackFor(base);
    const second = musicTrackFor({ ...base, replay: 1 });
    const third = musicTrackFor({ ...base, replay: 2 });
    expect(new Set([first, second, third]).size).toBe(3);
    expect(musicTrackFor({ ...base, replay: 3 })).toBe(first);
  });

  test('sanitizes invalid replay values', () => {
    const base = { mode: 'story' as const, themeId: 'kitchen' as const };
    expect(musicTrackFor({ ...base, replay: Number.NaN })).toBe(
      musicTrackFor(base),
    );
    expect(musicTrackFor({ ...base, replay: -5 })).toBe(musicTrackFor(base));
    expect(musicTrackFor({ ...base, replay: 1.9 })).toBe(
      musicTrackFor({ ...base, replay: 1 }),
    );
  });
});

describe('music assets', () => {
  test('all three synthesized tracks exist as non-placeholder m4a files', () => {
    const root = join(import.meta.dir, '..', '..', '..');
    const files = ['main_loop.m4a', 'cozy_loop.m4a', 'bright_loop.m4a'];
    for (const file of files) {
      const path = join(root, 'assets', 'audio', file);
      expect(existsSync(path)).toBe(true);
      expect(statSync(path).size).toBeGreaterThan(100_000);
    }
  });
});
