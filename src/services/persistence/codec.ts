import {
  PROGRESS_VERSION,
  SETTINGS_VERSION,
  TOTAL_LEVELS,
} from '@/game/constants';
import {
  createDefaultProgress,
  isLevelUnlocked,
} from '@/game/engine/progression';
import { ACHIEVEMENT_IDS, isAchievementId } from '@/game/achievements';
import { parseWeeklyProgress } from '@/game/weekly';
import { parseDailyGoalState } from '@/game/daily-goals';
import {
  DEFAULT_PALETTE_ID,
  DEFAULT_STICKER_ID,
  isPaletteUnlocked,
  isStickerUnlocked,
} from '@/game/unlockables';
import type {
  EndlessBest,
  LanguagePreference,
  MusicTrackPreference,
  LevelProgress,
  ProgressData,
  SettingsData,
} from '@/types/game';

const LANGUAGES: readonly LanguagePreference[] = ['system', 'en', 'vi'];
const MUSIC_TRACKS: readonly MusicTrackPreference[] = [
  'auto',
  'calm',
  'cozy',
  'bright',
];

export const DEFAULT_SETTINGS: SettingsData = {
  version: SETTINGS_VERSION,
  musicEnabled: true,
  musicTrack: 'auto',
  sfxEnabled: true,
  musicVolume: 0.6,
  sfxVolume: 0.85,
  hapticsEnabled: true,
  relaxedMode: false,
  challengeMode: false,
  gentleSnap: false,
  relaxedNudgeSeen: false,
  language: 'system',
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function parseLevelProgress(raw: unknown): LevelProgress | null {
  if (!isRecord(raw)) return null;
  const completed = raw.completed === true;
  const stars = clamp(Math.round(finiteNumber(raw.stars, 0)), 0, 3);
  if (!completed) return null;
  const parsed: LevelProgress = {
    completed: true,
    stars: Math.max(1, stars),
    bestScore: Math.max(0, Math.round(finiteNumber(raw.bestScore, 0))),
    bestMoves: Math.max(0, Math.round(finiteNumber(raw.bestMoves, 0))),
    bestTimeMs: Math.max(0, Math.round(finiteNumber(raw.bestTimeMs, 0))),
    timesPlayed: Math.max(1, Math.round(finiteNumber(raw.timesPlayed, 1))),
  };
  if (raw.noHintClear === true) parsed.noHintClear = true;
  return parsed;
}

function parseEndlessBest(raw: unknown): EndlessBest | undefined {
  if (!isRecord(raw)) return undefined;
  const { traysCleared, totalScore, totalStars } = raw;
  if (
    typeof traysCleared !== 'number' ||
    !Number.isFinite(traysCleared) ||
    traysCleared < 1 ||
    typeof totalScore !== 'number' ||
    !Number.isFinite(totalScore) ||
    totalScore < 0 ||
    typeof totalStars !== 'number' ||
    !Number.isFinite(totalStars) ||
    totalStars < 0
  ) {
    return undefined;
  }
  return {
    traysCleared: Math.floor(traysCleared),
    totalScore: Math.round(totalScore),
    totalStars: Math.round(totalStars),
  };
}

/**
 * Defensive progress decoder: corrupted JSON, wrong versions, NaN values and
 * out-of-range level ids all fall back safely instead of crashing.
 */
export function parseProgress(
  raw: string | null | undefined,
  totalLevels: number = TOTAL_LEVELS,
): ProgressData {
  const fallback = createDefaultProgress();
  if (!raw) return fallback;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return fallback;
  }
  if (!isRecord(parsed)) return fallback;
  // Unsupported future version -> ignore rather than misread.
  if (parsed.version !== PROGRESS_VERSION) return fallback;
  const levelsRaw = parsed.levels;
  if (!isRecord(levelsRaw)) return fallback;

  const levels: Record<string, LevelProgress> = {};
  for (let id = 1; id <= totalLevels; id++) {
    const entry = levelsRaw[String(id)];
    const parsedLevel = parseLevelProgress(entry);
    if (parsedLevel) levels[String(id)] = parsedLevel;
  }

  // Enforce sequential unlocking even if the saved data claims impossible gaps:
  // keep only levels reachable from level 1.
  const sanitized: Record<string, LevelProgress> = {};
  for (let id = 1; id <= totalLevels; id++) {
    const entry = levels[String(id)];
    if (!entry) break;
    sanitized[String(id)] = entry;
  }
  // Legacy saves with play history predate the cue; never show onboarding to them.
  const tutorialSeen =
    typeof parsed.tutorialSeen === 'boolean'
      ? parsed.tutorialSeen
      : Object.keys(sanitized).length > 0;
  const base: ProgressData = {
    version: PROGRESS_VERSION,
    levels: sanitized,
    tutorialSeen,
    selectedPalette: DEFAULT_PALETTE_ID,
    selectedSticker: DEFAULT_STICKER_ID,
  };
  // Cosmetic choices are optional additive fields; unknown or locked ids fall back.
  const paletteRaw =
    typeof parsed.selectedPalette === 'string'
      ? parsed.selectedPalette
      : DEFAULT_PALETTE_ID;
  const stickerRaw =
    typeof parsed.selectedSticker === 'string'
      ? parsed.selectedSticker
      : DEFAULT_STICKER_ID;
  const parsedProgress: ProgressData = {
    ...base,
    selectedPalette: isPaletteUnlocked(paletteRaw, base)
      ? paletteRaw
      : DEFAULT_PALETTE_ID,
    selectedSticker: isStickerUnlocked(stickerRaw, base)
      ? stickerRaw
      : DEFAULT_STICKER_ID,
  };
  // Additive lifetime counters; absent in legacy saves and sanitized defensively.
  if (isRecord(parsed.stats)) {
    const count = (value: unknown) =>
      Math.max(0, Math.round(finiteNumber(value, 0)));
    parsedProgress.stats = {
      hints: count(parsed.stats.hints),
      mistakes: count(parsed.stats.mistakes),
      timeBeats: count(parsed.stats.timeBeats),
      perfectRuns: count(parsed.stats.perfectRuns),
    };
  }
  if (isRecord(parsed.achievementDates)) {
    const dates: Record<string, number> = {};
    for (const id of ACHIEVEMENT_IDS) {
      const value = parsed.achievementDates[id];
      if (
        isAchievementId(id) &&
        typeof value === 'number' &&
        Number.isFinite(value) &&
        value > 0
      ) {
        dates[id] = Math.round(value);
      }
    }
    if (Object.keys(dates).length > 0) parsedProgress.achievementDates = dates;
  }
  const weekly = parseWeeklyProgress(parsed.weekly);
  if (weekly) parsedProgress.weekly = weekly;
  const dailyGoals = parseDailyGoalState(parsed.dailyGoals);
  if (dailyGoals) parsedProgress.dailyGoals = dailyGoals;
  const endlessBest = parseEndlessBest(parsed.endlessBest);
  if (endlessBest) parsedProgress.endlessBest = endlessBest;
  // Challenge records are optional/additive; keep only valid entries on unlocked
  // story levels so corrupted data cannot leak or corrupt Normal progress.
  const challengeRaw = parsed.challengeLevels;
  if (isRecord(challengeRaw)) {
    const challenge: Record<string, LevelProgress> = {};
    for (let id = 1; id <= totalLevels; id++) {
      if (!isLevelUnlocked(parsedProgress, id)) continue;
      const entry = parseLevelProgress(challengeRaw[String(id)]);
      if (entry) challenge[String(id)] = entry;
    }
    if (Object.keys(challenge).length > 0)
      parsedProgress.challengeLevels = challenge;
  }
  return parsedProgress;
}

export function serializeProgress(progress: ProgressData): string {
  return JSON.stringify(progress);
}

export function parseSettings(raw: string | null | undefined): SettingsData {
  if (!raw) return { ...DEFAULT_SETTINGS };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
  // v1 predates relaxedMode/language, v2 predates the Relaxed nudge flag,
  // v3 predates Challenge mode; older versions fill missing fields with defaults.
  if (
    !isRecord(parsed) ||
    (parsed.version !== SETTINGS_VERSION &&
      parsed.version !== 1 &&
      parsed.version !== 2 &&
      parsed.version !== 3)
  ) {
    return { ...DEFAULT_SETTINGS };
  }
  const language = LANGUAGES.includes(parsed.language as LanguagePreference)
    ? (parsed.language as LanguagePreference)
    : DEFAULT_SETTINGS.language;
  const musicTrack = MUSIC_TRACKS.includes(
    parsed.musicTrack as MusicTrackPreference,
  )
    ? (parsed.musicTrack as MusicTrackPreference)
    : DEFAULT_SETTINGS.musicTrack;
  const challengeMode =
    typeof parsed.challengeMode === 'boolean'
      ? parsed.challengeMode
      : DEFAULT_SETTINGS.challengeMode;
  const relaxedMode =
    typeof parsed.relaxedMode === 'boolean'
      ? parsed.relaxedMode
      : DEFAULT_SETTINGS.relaxedMode;
  return {
    version: SETTINGS_VERSION,
    musicTrack,
    musicEnabled:
      typeof parsed.musicEnabled === 'boolean'
        ? parsed.musicEnabled
        : DEFAULT_SETTINGS.musicEnabled,
    sfxEnabled:
      typeof parsed.sfxEnabled === 'boolean'
        ? parsed.sfxEnabled
        : DEFAULT_SETTINGS.sfxEnabled,
    musicVolume: clamp(
      finiteNumber(parsed.musicVolume, DEFAULT_SETTINGS.musicVolume),
      0,
      1,
    ),
    sfxVolume: clamp(
      finiteNumber(parsed.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
      0,
      1,
    ),
    hapticsEnabled:
      typeof parsed.hapticsEnabled === 'boolean'
        ? parsed.hapticsEnabled
        : DEFAULT_SETTINGS.hapticsEnabled,
    relaxedMode: challengeMode ? false : relaxedMode,
    challengeMode,
    gentleSnap:
      typeof parsed.gentleSnap === 'boolean'
        ? parsed.gentleSnap
        : (DEFAULT_SETTINGS.gentleSnap ?? false),
    relaxedNudgeSeen:
      typeof parsed.relaxedNudgeSeen === 'boolean'
        ? parsed.relaxedNudgeSeen
        : DEFAULT_SETTINGS.relaxedNudgeSeen,
    language,
  };
}

/** One-time nudge after the first Time's Up, only while the timer is still on. */
export function shouldOfferRelaxedNudge(
  settings: Pick<SettingsData, 'relaxedMode' | 'relaxedNudgeSeen'>,
): boolean {
  return !settings.relaxedMode && !settings.relaxedNudgeSeen;
}

export function serializeSettings(settings: SettingsData): string {
  return JSON.stringify(settings);
}
