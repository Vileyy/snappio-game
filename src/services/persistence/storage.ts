import AsyncStorage from '@react-native-async-storage/async-storage';

import { STORAGE_KEYS, TOTAL_LEVELS } from '@/game/constants';
import type { ProgressData, SettingsData } from '@/types/game';

import {
  parseDailyProgress,
  serializeDailyProgress,
  type DailyProgress,
} from '@/game/daily';

import {
  parseProgress,
  parseSettings,
  serializeProgress,
  serializeSettings,
} from './codec';

/** Loads persisted progress; never throws (storage failures fall back to defaults). */
export async function loadProgress(): Promise<ProgressData> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.progress);
    return parseProgress(raw, TOTAL_LEVELS);
  } catch (error) {
    console.warn('[storage] failed to load progress, using defaults', error);
    return parseProgress(null, TOTAL_LEVELS);
  }
}

export async function saveProgress(progress: ProgressData): Promise<boolean> {
  try {
    await AsyncStorage.setItem(
      STORAGE_KEYS.progress,
      serializeProgress(progress),
    );
    return true;
  } catch (error) {
    console.warn('[storage] failed to save progress', error);
    return false;
  }
}

export async function loadSettings(): Promise<SettingsData> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.settings);
    return parseSettings(raw);
  } catch (error) {
    console.warn('[storage] failed to load settings, using defaults', error);
    return parseSettings(null);
  }
}

export async function saveSettings(settings: SettingsData): Promise<boolean> {
  try {
    await AsyncStorage.setItem(
      STORAGE_KEYS.settings,
      serializeSettings(settings),
    );
    return true;
  } catch (error) {
    console.warn('[storage] failed to save settings', error);
    return false;
  }
}

export async function clearProgress(): Promise<boolean> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEYS.progress);
    return true;
  } catch (error) {
    console.warn('[storage] failed to clear progress', error);
    return false;
  }
}

export async function loadDailyProgress(): Promise<DailyProgress> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.daily);
    return parseDailyProgress(raw);
  } catch (error) {
    console.warn(
      '[storage] failed to load daily progress, using defaults',
      error,
    );
    return parseDailyProgress(null);
  }
}

export async function saveDailyProgress(
  progress: DailyProgress,
): Promise<boolean> {
  try {
    await AsyncStorage.setItem(
      STORAGE_KEYS.daily,
      serializeDailyProgress(progress),
    );
    return true;
  } catch (error) {
    console.warn('[storage] failed to save daily progress', error);
    return false;
  }
}

export async function clearDailyProgress(): Promise<boolean> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEYS.daily);
    return true;
  } catch (error) {
    console.warn('[storage] failed to clear daily progress', error);
    return false;
  }
}
