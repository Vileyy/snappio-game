import { describe, expect, test } from 'bun:test';

import { LEVELS } from '@/game/levels/levels';
import { THEMES } from '@/game/levels/themes';
import type { ThemeId } from '@/types/game';

import { ITEM_LABELS_VI, LEVEL_NAMES_VI, THEME_TEXT_VI } from '../content';
import {
  DICTIONARIES,
  levelName,
  localeFromTag,
  resolveLocale,
  themeName,
  themeTagline,
  translate,
} from '../index';
import { en } from '../en';
import { vi } from '../vi';

describe('i18n dictionary', () => {
  test('en and vi key sets match with non-empty strings', () => {
    const enKeys = Object.keys(en).sort();
    const viKeys = Object.keys(vi).sort();
    expect(viKeys).toEqual(enKeys);
    for (const key of enKeys as (keyof typeof en)[]) {
      expect(en[key].trim().length).toBeGreaterThan(0);
      expect(vi[key].trim().length).toBeGreaterThan(0);
    }
  });

  test('interpolates params and leaves unknown placeholders intact', () => {
    expect(translate('en', 'home.playLevel', { id: 7 })).toBe('Play · Level 7');
    expect(translate('vi', 'home.playLevel', { id: 7 })).toBe('Chơi · Màn 7');
    expect(
      translate('vi', 'home.upNext', { theme: 'Bàn Học', level: 'X' }),
    ).toBe('Tiếp theo · Bàn Học: X');
  });

  test('falls back to English for unsupported locales', () => {
    const unknown = 'fr' as 'en';
    expect(translate(unknown, 'common.home')).toBe('Home');
    expect(DICTIONARIES.en['common.reset']).toBe('Reset');
  });

  test('detects device locale tags and resolves preference', () => {
    expect(localeFromTag('vi-VN')).toBe('vi');
    expect(localeFromTag('vi')).toBe('vi');
    expect(localeFromTag('en-US')).toBe('en');
    expect(localeFromTag('fr-FR')).toBe('en');
    expect(localeFromTag(null)).toBe('en');
    expect(resolveLocale('system', 'vi-VN')).toBe('vi');
    expect(resolveLocale('en', 'vi-VN')).toBe('en');
    expect(resolveLocale('vi', 'en-US')).toBe('vi');
  });

  test('distractor copy exists in EN and VI with interpolated cues', () => {
    const keys = [
      'game.distractorTip',
      'game.spareCueShort',
      'game.spareCount',
      'game.hudSpareA11y',
      'game.hudProgressA11y',
      'game.itemPlaceA11y',
      'game.spareItemA11y',
      'game.placeMatchingA11y',
      'game.placeCutoutA11y',
      'game.distractorHint',
      'game.distractorReject',
    ] as const;
    for (const key of keys) {
      expect(en[key].trim().length).toBeGreaterThan(0);
      expect(vi[key].trim().length).toBeGreaterThan(0);
    }
    expect(translate('en', 'game.distractorHint', { item: 'Mug' })).toBe(
      'Only the Mug fits this spot',
    );
    expect(translate('vi', 'game.spareCount', { count: 2 })).toContain('2');
    expect(translate('vi', 'game.distractorTip')).toContain('thừa');
    expect(translate('en', 'game.spareItemA11y', { item: 'Mug' })).toContain(
      'Mug',
    );
    expect(translate('en', 'game.itemPlaceA11y', { item: 'Mug' })).toContain(
      'Mug',
    );
    expect(translate('en', 'game.placeCutoutA11y', { n: 2 })).toBe(
      'Place in cutout 2',
    );
    expect(translate('vi', 'game.placeCutoutA11y', { n: 2 })).toBe(
      'Đặt vào ô số 2',
    );
    expect(translate('vi', 'game.placeMatchingA11y').length).toBeGreaterThan(0);
    expect(
      translate('vi', 'game.hudSpareA11y', { placed: 3, total: 6, count: 2 }),
    ).toContain('3/6');
  });

  test('default slot tip explains silhouettes appear on pickup (EN + VI)', () => {
    expect(translate('en', 'game.hiddenTip').toLowerCase()).toContain(
      'pick up',
    );
    expect(translate('vi', 'game.hiddenTip').toLowerCase()).toContain('nhấc');
  });

  test('Home keeps its mode, goal and nav copy in EN and VI', () => {
    const keys = [
      'home.progressTitle',
      'home.playLevel',
      'home.playAgain',
      'daily.title',
      'daily.play',
      'daily.replay',
      'daily.hardToggle',
      'daily.hardA11y',
      'weekly.title',
      'weekly.play',
      'weekly.replay',
      'endless.title',
      'endless.play',
      'goals.title',
      'goals.a11y',
      'home.navLevels',
      'home.navAlbum',
      'home.navAchievements',
      'home.settings',
    ] as const;
    for (const key of keys) {
      expect(en[key].trim().length).toBeGreaterThan(0);
      expect(vi[key].trim().length).toBeGreaterThan(0);
    }
  });

  test('backup modal check label fits the half-width button', () => {
    // Cancel/Check share one modal row; at large font scale a longer label
    // ellipsizes on narrow phones.
    expect(en['settings.backupCheck'].length).toBeLessThanOrEqual(10);
    expect(vi['settings.backupCheck'].length).toBeLessThanOrEqual(10);
  });

  test('every level item label has a Vietnamese translation', () => {
    const labels = new Set(
      LEVELS.flatMap((level) => [
        ...level.items.map((item) => item.label),
        ...(level.distractors ?? []).map((item) => item.label),
      ]),
    );
    for (const label of labels) {
      expect(ITEM_LABELS_VI[label]?.trim().length ?? 0).toBeGreaterThan(0);
    }
  });

  test('every theme and level has a Vietnamese name and tagline', () => {
    for (const themeId of Object.keys(THEMES) as ThemeId[]) {
      expect(THEME_TEXT_VI[themeId]?.name.trim().length ?? 0).toBeGreaterThan(
        0,
      );
      expect(
        THEME_TEXT_VI[themeId]?.tagline.trim().length ?? 0,
      ).toBeGreaterThan(0);
      expect(themeName('vi', themeId, THEMES[themeId].name)).toBe(
        THEME_TEXT_VI[themeId].name,
      );
      expect(themeTagline('vi', themeId, THEMES[themeId].tagline)).toBe(
        THEME_TEXT_VI[themeId].tagline,
      );
      expect(themeName('en', themeId, THEMES[themeId].name)).toBe(
        THEMES[themeId].name,
      );
    }
    for (const level of LEVELS) {
      expect(LEVEL_NAMES_VI[level.id]?.trim().length ?? 0).toBeGreaterThan(0);
      expect(levelName('vi', level.id, level.name)).toBe(
        LEVEL_NAMES_VI[level.id],
      );
      expect(levelName('en', level.id, level.name)).toBe(level.name);
    }
  });
});
