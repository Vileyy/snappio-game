import { useCallback, useMemo } from 'react';

import { useSettingsStore } from '@/stores/settings.store';
import type { ThemeId } from '@/types/game';

import {
  getDeviceLocaleTag,
  itemLabel as itemLabelPure,
  levelName as levelNamePure,
  resolveLocale,
  themeName as themeNamePure,
  themeTagline as themeTaglinePure,
  translate,
  type Locale,
  type TranslationKey,
} from './index';

export interface Translator {
  locale: Locale;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
  itemLabel: (englishLabel: string) => string;
  themeName: (themeId: ThemeId, fallback: string) => string;
  themeTagline: (themeId: ThemeId, fallback: string) => string;
  levelName: (levelId: number, fallback: string) => string;
}

/** Reactive translator bound to the persisted language preference. */
export function useT(): Translator {
  const preference = useSettingsStore((s) => s.language);
  const locale = resolveLocale(preference, getDeviceLocaleTag());

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) =>
      translate(locale, key, params),
    [locale],
  );

  return useMemo(
    () => ({
      locale,
      t,
      itemLabel: (englishLabel: string) => itemLabelPure(locale, englishLabel),
      themeName: (themeId: ThemeId, fallback: string) =>
        themeNamePure(locale, themeId, fallback),
      themeTagline: (themeId: ThemeId, fallback: string) =>
        themeTaglinePure(locale, themeId, fallback),
      levelName: (levelId: number, fallback: string) =>
        levelNamePure(locale, levelId, fallback),
    }),
    [locale, t],
  );
}
