import { describe, expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { THEMES } from '@/game/levels/themes';
import type { ThemeId } from '@/types/game';

import {
  THEME_SOUND,
  THEME_SOUND_PROFILES,
  getThemeAudio,
  type HapticProfile,
  type ThemeSoundProfile,
} from '../themeAudio';

const ROOT = join(import.meta.dir, '..', '..', '..', '..');
const SFX_DIR = join(ROOT, 'assets', 'audio', 'sfx');
const HAPTICS: HapticProfile[] = ['soft', 'light', 'medium', 'rigid'];
const PROFILES = Object.keys(THEME_SOUND_PROFILES) as ThemeSoundProfile[];

describe('theme audio profiles', () => {
  test('every theme has a valid sound/haptic profile and is in sync with THEMES', () => {
    const themeIds = Object.keys(THEMES) as ThemeId[];
    expect(themeIds.length).toBe(23);
    expect(Object.keys(THEME_SOUND).sort()).toEqual([...themeIds].sort());
    expect(Object.keys(THEME_SOUND_PROFILES).sort()).toEqual([
      'airy',
      'ceramic',
      'fabric',
      'wood',
    ]);
    for (const themeId of themeIds) {
      const profile = THEME_SOUND[themeId];
      expect(PROFILES).toContain(profile);
      const audio = getThemeAudio(themeId);
      expect(audio.profile).toBe(profile);
      expect(HAPTICS).toContain(audio.haptic);
      expect(audio.snap.length).toBeGreaterThan(0);
      expect(audio.correct.length).toBeGreaterThan(0);
    }
  });

  test('each profile uses its own snap/correct variant plus the matching haptic style', () => {
    const snaps = new Set<string>();
    const corrects = new Set<string>();
    const haptics = new Set<string>();
    for (const profile of PROFILES) {
      const def = THEME_SOUND_PROFILES[profile];
      expect(def.snap.startsWith('snap')).toBe(true);
      expect(def.correct.startsWith('correct')).toBe(true);
      snaps.add(def.snap);
      corrects.add(def.correct);
      haptics.add(def.haptic);
    }
    expect(snaps.size).toBe(4);
    expect(corrects.size).toBe(4);
    expect(haptics.size).toBeGreaterThanOrEqual(3);
  });

  test('every profile snap/correct asset exists on disk', () => {
    for (const profile of PROFILES) {
      const def = THEME_SOUND_PROFILES[profile];
      expect(existsSync(join(SFX_DIR, `${def.snap}.mp3`))).toBe(true);
      expect(existsSync(join(SFX_DIR, `${def.correct}.mp3`))).toBe(true);
    }
    for (const base of ['snap', 'correct']) {
      expect(existsSync(join(SFX_DIR, `${base}.mp3`))).toBe(true);
    }
  });

  test('unknown theme ids fall back safely to the wood profile', () => {
    const fallback = getThemeAudio('unknown' as ThemeId);
    expect(fallback.profile).toBe('wood');
    expect(fallback.snap).toBe(THEME_SOUND_PROFILES.wood.snap);
    expect(fallback.correct).toBe(THEME_SOUND_PROFILES.wood.correct);
  });
});
