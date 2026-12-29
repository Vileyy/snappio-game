/** Shared game types (pure data, no renderer or React Native imports). */
import type { ItemId } from '@/game/objects/item-ids';

export type ThemeId =
  | 'study'
  | 'bedroom'
  | 'kitchen'
  | 'bathroom'
  | 'beauty'
  | 'travel'
  | 'workspace'
  | 'living'
  | 'toys'
  | 'picnic'
  | 'garage'
  | 'studio'
  | 'cafe'
  | 'music'
  | 'market'
  | 'science'
  | 'camping'
  | 'beach'
  | 'cabin'
  | 'arcade'
  | 'library'
  | 'garden'
  | 'pantry';

/** Flat 2D item art keys (Kenney Generic Items, CC0). */
export type ModelId = ItemId;

export interface LevelItemDef {
  /** Item art key from the bundled 2D item set. */
  model: ModelId;
  /** Friendly name shown in hints. */
  label: string;
}

/**
 * Optional per-level rule modifier (see GAME_DESIGN.md):
 * order = snap 1→N, reverse = snap N→1, hidden = legacy twist (all levels now hide
 * silhouettes at rest; the five hidden-twist levels keep their spare-free rules).
 */
export type LevelTwist =
  | { kind: 'order' }
  | { kind: 'reverse' }
  | { kind: 'hidden' }
  | { kind: 'limited'; capacity: number };

export interface LevelDef {
  /** Stable 1-based level number, also used as route param. */
  id: number;
  name: string;
  theme: ThemeId;
  difficulty: 1 | 2 | 3;
  items: LevelItemDef[];
  /** Optional spare tray items that match no slot (see GAME_DESIGN.md). */
  distractors?: LevelItemDef[];
  /** Optional custom drop tolerance in world units (default 0.62). */
  tolerance?: number;
  /** Optional countdown override in ms (used by escalated Daily Tidy). */
  timeLimitMs?: number;
  /** Optional twist changing how a level is played. */
  twist?: LevelTwist;
}

export interface Vec2 {
  x: number;
  z: number;
}

export interface ObjectPose extends Vec2 {
  rotY: number;
}

export interface LevelLayout {
  /** Target slot pose per item index. */
  targets: ObjectPose[];
  /** Initial scattered pose per item index. */
  scatter: ObjectPose[];
}

export interface LevelProgress {
  completed: boolean;
  stars: number;
  bestScore: number;
  bestMoves: number;
  bestTimeMs: number;
  timesPlayed: number;
  /** True when the level was ever cleared without hints (achievements). */
  noHintClear?: boolean;
}

/** Additive lifetime counters updated on Normal completions. */
export interface PlayStats {
  hints: number;
  mistakes: number;
  timeBeats: number;
  perfectRuns: number;
}

export type LanguagePreference = 'system' | 'en' | 'vi';

export interface ProgressData {
  version: number;
  levels: Record<string, LevelProgress>;
  /** Separate Challenge-mode records; never mixed into Normal stars/records. */
  challengeLevels?: Record<string, LevelProgress>;
  /** True once the Level 1 first-run coach cue has been completed or skipped. */
  tutorialSeen?: boolean;
  /** Cosmetic choices; optional so legacy saves load with defaults. */
  selectedPalette?: string;
  selectedSticker?: string;
  /** Additive play-stat counters and achievement unlock timestamps. */
  stats?: PlayStats;
  achievementDates?: Record<string, number>;
  /** Additive weekly challenge completion and badge history. */
  weekly?: WeeklyProgress;
  /** Additive per-day goal counters (reset when dateKey changes). */
  dailyGoals?: DailyGoalState;
  /** Additive Zen Endless personal best; absent on legacy saves. */
  endlessBest?: EndlessBest;
}

export interface EndlessBest {
  traysCleared: number;
  totalScore: number;
  totalStars: number;
}

export interface DailyGoalCounters {
  daily: number;
  stars: number;
  levels: number;
  snaps: number;
  stamps: number;
}

export interface DailyGoalState {
  /** Local YYYY-MM-DD date the counters belong to. */
  dateKey: string;
  counters: DailyGoalCounters;
}

export interface WeeklyProgress {
  /** Monday date key of the current week (YYYY-MM-DD). */
  weekKey: string;
  /** 0-based trays completed in that week (0..2). */
  completed: number[];
  /** Historical week keys whose badge has been earned (bounded to last 52). */
  badges: string[];
}

export type MusicTrackPreference = 'auto' | 'calm' | 'cozy' | 'bright';

export interface SettingsData {
  version: number;
  musicEnabled: boolean;
  /** Manual background-track override; `auto` follows screen/mode context. */
  musicTrack: MusicTrackPreference;
  sfxEnabled: boolean;
  musicVolume: number;
  sfxVolume: number;
  hapticsEnabled: boolean;
  relaxedMode: boolean;
  /** Opt-in Challenge mode; mutually exclusive with Relaxed Mode. */
  challengeMode: boolean;
  /** Opt-in Gentle Snap tolerance assist for story Normal/Relaxed play. */
  gentleSnap?: boolean;
  /** True once the one-time post-Time's-Up Relaxed Mode nudge has been shown. */
  relaxedNudgeSeen: boolean;
  language: LanguagePreference;
}

export interface LevelResult {
  levelId: number;
  score: number;
  stars: number;
  moves: number;
  mistakes: number;
  hintsUsed: number;
  timeMs: number;
  perfect: boolean;
}

export type SfxName =
  | 'tap'
  | 'select'
  | 'pick'
  | 'snap'
  | 'snapWood'
  | 'snapCeramic'
  | 'snapFabric'
  | 'snapAiry'
  | 'correct'
  | 'correctWood'
  | 'correctCeramic'
  | 'correctFabric'
  | 'correctAiry'
  | 'wrong'
  | 'complete'
  | 'star'
  | 'transition'
  | 'hint'
  | 'pause'
  | 'resume';
