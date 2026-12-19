import {
  PROGRESS_VERSION,
  SETTINGS_VERSION,
  TOTAL_LEVELS,
} from '@/game/constants';
import { getCompletedCount, getTotalStars } from '@/game/engine/progression';
import type { ProgressData, SettingsData } from '@/types/game';

import {
  parseProgress,
  parseSettings,
  serializeProgress,
  serializeSettings,
} from './codec';

export const BACKUP_FORMAT = 'snappio-backup';
export const BACKUP_VERSION = 1;

export type BackupError =
  | 'invalid-json'
  | 'invalid-format'
  | 'unsupported-version'
  | 'invalid-progress'
  | 'invalid-settings';

export interface BackupSnapshot {
  format: typeof BACKUP_FORMAT;
  version: number;
  appVersion: string;
  exportedAt: string;
  progress: ProgressData;
  settings: SettingsData;
}

export interface BackupSummary {
  completed: number;
  totalLevels: number;
  stars: number;
  maxStars: number;
  exportedAt: string;
  appVersion: string;
}

export type BackupDecodeResult =
  | { ok: true; snapshot: BackupSnapshot; summary: BackupSummary }
  | { ok: false; error: BackupError };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function summarize(snapshot: BackupSnapshot): BackupSummary {
  return {
    completed: getCompletedCount(snapshot.progress),
    totalLevels: TOTAL_LEVELS,
    stars: getTotalStars(snapshot.progress),
    maxStars: TOTAL_LEVELS * 3,
    exportedAt: snapshot.exportedAt,
    appVersion: snapshot.appVersion,
  };
}

/** Serializes a versioned, self-describing local backup snapshot (no network). */
export function createBackup(
  progress: ProgressData,
  settings: SettingsData,
  meta: { appVersion: string; exportedAt?: string },
): string {
  // Round-trip through the defensive codecs so exports never carry malformed fields.
  const safeProgress = parseProgress(serializeProgress(progress), TOTAL_LEVELS);
  const safeSettings = parseSettings(serializeSettings(settings));
  const snapshot: BackupSnapshot = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    appVersion: meta.appVersion,
    exportedAt: meta.exportedAt ?? new Date().toISOString(),
    progress: safeProgress,
    settings: safeSettings,
  };
  return JSON.stringify(snapshot, null, 2);
}

/** Validates and sanitizes a pasted backup; never throws and never partially imports. */
export function parseBackup(raw: string): BackupDecodeResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'invalid-json' };
  }
  if (!isRecord(parsed) || parsed.format !== BACKUP_FORMAT) {
    return { ok: false, error: 'invalid-format' };
  }
  if (typeof parsed.version !== 'number' || parsed.version !== BACKUP_VERSION) {
    return { ok: false, error: 'unsupported-version' };
  }
  const progressRaw = parsed.progress;
  if (
    !isRecord(progressRaw) ||
    progressRaw.version !== PROGRESS_VERSION ||
    !isRecord(progressRaw.levels)
  ) {
    return { ok: false, error: 'invalid-progress' };
  }
  const settingsRaw = parsed.settings;
  if (
    !isRecord(settingsRaw) ||
    (settingsRaw.version !== SETTINGS_VERSION &&
      settingsRaw.version !== 1 &&
      settingsRaw.version !== 2 &&
      settingsRaw.version !== 3)
  ) {
    return { ok: false, error: 'invalid-settings' };
  }
  const progress = parseProgress(JSON.stringify(progressRaw), TOTAL_LEVELS);
  const settings = parseSettings(JSON.stringify(settingsRaw));
  const appVersion =
    typeof parsed.appVersion === 'string' ? parsed.appVersion.slice(0, 32) : '';
  const exportedAt =
    typeof parsed.exportedAt === 'string' ? parsed.exportedAt.slice(0, 64) : '';
  const snapshot: BackupSnapshot = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    appVersion,
    exportedAt,
    progress,
    settings,
  };
  return { ok: true, snapshot, summary: summarize(snapshot) };
}
