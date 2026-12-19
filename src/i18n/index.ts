import type { LanguagePreference, ThemeId } from '@/types/game';

import { en, type TranslationDictionary, type TranslationKey } from './en';
import { vi } from './vi';
import {
  localizedItemLabel,
  localizedLevelName,
  localizedThemeText,
} from './content';

export type { TranslationKey } from './en';
export type Locale = 'en' | 'vi';
export const LOCALES: readonly Locale[] = ['en', 'vi'];
export const DICTIONARIES: Record<Locale, TranslationDictionary> = { en, vi };

/** Maps a BCP-47 device tag like "vi-VN" to a supported locale; unknown falls back to English. */
export function localeFromTag(tag: string | null | undefined): Locale {
  const normalized = (tag ?? '').trim().toLowerCase();
  if (
    normalized === 'vi' ||
    normalized.startsWith('vi-') ||
    normalized.startsWith('vi_')
  )
    return 'vi';
  return 'en';
}

export function resolveLocale(
  preference: LanguagePreference,
  deviceTag: string | null | undefined,
): Locale {
  if (preference === 'en' || preference === 'vi') return preference;
  return localeFromTag(deviceTag);
}

let cachedDeviceTag: string | null = null;
export function getDeviceLocaleTag(): string {
  if (cachedDeviceTag !== null) return cachedDeviceTag;
  try {
    cachedDeviceTag = Intl.DateTimeFormat().resolvedOptions().locale ?? 'en';
  } catch {
    cachedDeviceTag = 'en';
  }
  return cachedDeviceTag;
}

export function translate(
  locale: Locale,
  key: TranslationKey,
  params?: Record<string, string | number>,
): string {
  const template = DICTIONARIES[locale]?.[key] ?? en[key];
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(params, name)
      ? String(params[name])
      : match,
  );
}

export function itemLabel(locale: Locale, englishLabel: string): string {
  return localizedItemLabel(locale, englishLabel);
}

export function themeName(
  locale: Locale,
  themeId: ThemeId,
  fallback: string,
): string {
  return localizedThemeText(locale, themeId)?.name ?? fallback;
}

export function themeTagline(
  locale: Locale,
  themeId: ThemeId,
  fallback: string,
): string {
  return localizedThemeText(locale, themeId)?.tagline ?? fallback;
}

export function levelName(
  locale: Locale,
  levelId: number,
  fallback: string,
): string {
  return localizedLevelName(locale, levelId) ?? fallback;
}
