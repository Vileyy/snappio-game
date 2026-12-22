import { create } from 'zustand';

import { TOTAL_LEVELS, STORAGE_KEYS } from '@/game/constants';
import {
  createDefaultProgress,
  isLevelUnlocked,
  recordLevelResult,
} from '@/game/engine/progression';
import { clearProgress, saveProgress } from '@/services/persistence/storage';
import { selectPalette, selectSticker } from '@/game/unlockables';
import { recordAchievementUnlocks } from '@/game/achievements';
import { recordWeeklyCompletion } from '@/game/weekly';
import { mergeEndlessBest, type EndlessRun } from '@/game/endless';
import {
  ensureDailyGoals,
  recordDailyGoalLevel,
  recordDailyTidyGoal,
} from '@/game/daily-goals';
import { localDateKey } from '@/game/daily';
import type { ProgressData } from '@/types/game';

interface ProgressState {
  progress: ProgressData;
  hydrated: boolean;
  hydrate: (progress: ProgressData) => void;
  completeLevel: (
    result: Parameters<typeof recordLevelResult>[1],
  ) => ProgressData;
  completeChallengeLevel: (
    result: Parameters<typeof recordLevelResult>[1],
  ) => ProgressData;
  completeWeekly: (weekKey: string, tray: number) => ProgressData;
  recordDailyTidy: (dateKey: string) => ProgressData;
  syncDailyGoals: (dateKey: string, dailyDone: boolean) => ProgressData;
  recordEndlessBest: (run: EndlessRun) => boolean;
  markTutorialSeen: () => void;
  setPalette: (id: string) => void;
  setSticker: (id: string) => void;
  replaceProgress: (progress: ProgressData) => void;
  resetProgress: () => void;
}

export const useProgressStore = create<ProgressState>((set, get) => ({
  progress: createDefaultProgress(),
  hydrated: false,

  hydrate: (progress) => set({ progress, hydrated: true }),

  completeLevel: (result) => {
    const prev = get().progress;
    const recorded = recordLevelResult(prev, result);
    const withGoals = recordDailyGoalLevel(
      prev,
      recorded,
      result,
      localDateKey(),
    );
    const next = recordAchievementUnlocks(withGoals, Date.now());
    set({ progress: next });
    void saveProgress(next);
    return next;
  },

  completeChallengeLevel: (result) => {
    const current = get().progress;
    const base: ProgressData = {
      ...current,
      levels: current.challengeLevels ?? {},
    };
    const merged = recordLevelResult(base, result);
    const next: ProgressData = {
      ...current,
      challengeLevels: merged.levels,
    };
    set({ progress: next });
    void saveProgress(next);
    return next;
  },

  completeWeekly: (weekKey, tray) => {
    const current = get().progress;
    const next = recordWeeklyCompletion(current, weekKey, tray);
    if (next !== current) {
      set({ progress: next });
      void saveProgress(next);
    }
    return next;
  },

  recordDailyTidy: (dateKey) => {
    const current = get().progress;
    const next = recordDailyTidyGoal(current, dateKey);
    if (next !== current) {
      set({ progress: next });
      void saveProgress(next);
    }
    return next;
  },

  syncDailyGoals: (dateKey, dailyDone) => {
    const current = get().progress;
    const next = ensureDailyGoals(current, dateKey, { dailyDone });
    if (next !== current) {
      set({ progress: next });
      void saveProgress(next);
    }
    return next;
  },

  markTutorialSeen: () => {
    const current = get().progress;
    if (current.tutorialSeen) return;
    const next = { ...current, tutorialSeen: true };
    set({ progress: next });
    void saveProgress(next);
  },

  setPalette: (id) => {
    const current = get().progress;
    const next = selectPalette(current, id);
    if (next === current) return;
    set({ progress: next });
    void saveProgress(next);
  },

  setSticker: (id) => {
    const current = get().progress;
    const next = selectSticker(current, id);
    if (next === current) return;
    set({ progress: next });
    void saveProgress(next);
  },

  recordEndlessBest: (run) => {
    const prev = get().progress;
    const before = prev.endlessBest;
    const best = mergeEndlessBest(before, run);
    const improved =
      !before ||
      best.traysCleared > before.traysCleared ||
      best.totalScore > before.totalScore ||
      best.totalStars > before.totalStars;
    if (!improved) return false;
    const next: ProgressData = { ...prev, endlessBest: best };
    set({ progress: next });
    void saveProgress(next);
    return true;
  },

  replaceProgress: (progress) => {
    set({ progress });
    void saveProgress(progress);
  },

  resetProgress: () => {
    const empty = {
      ...createDefaultProgress(),
      tutorialSeen: get().progress.tutorialSeen === true,
    };
    set({ progress: empty });
    void clearProgress();
    void saveProgress(empty);
  },
}));

/** Convenience selectors (non-reactive helpers usable anywhere). */
export function selectIsUnlocked(levelId: number): boolean {
  return isLevelUnlocked(useProgressStore.getState().progress, levelId);
}

export { TOTAL_LEVELS, STORAGE_KEYS };
