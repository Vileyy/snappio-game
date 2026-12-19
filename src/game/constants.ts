/** Pure engine constants shared by gameplay, persistence and tests. */
export const PROGRESS_VERSION = 1;
export const SETTINGS_VERSION = 3;
export const TOTAL_LEVELS = 69;
export const STORAGE_KEYS = {
  progress: 'snappio:progress:v1',
  settings: 'snappio:settings:v1',
  daily: 'snappio:daily:v1',
} as const;

/** Player performance targets (documented in PERFORMANCE.md). */
export const PERF_TARGET_FPS = 60;
