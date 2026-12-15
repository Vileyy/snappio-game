import { create } from 'zustand';

import { TOTAL_LEVELS, STORAGE_KEYS } from '@/game/constants';
import { createDefaultProgress, isLevelUnlocked, recordLevelResult } from '@/game/engine/progression';
import { clearProgress, saveProgress } from '@/services/persistence/storage';
import type { ProgressData } from '@/types/game';

interface ProgressState {
  progress: ProgressData;
  hydrated: boolean;
  hydrate: (progress: ProgressData) => void;
  completeLevel: (result: Parameters<typeof recordLevelResult>[1]) => ProgressData;
  resetProgress: () => void;
}

export const useProgressStore = create<ProgressState>((set, get) => ({
  progress: createDefaultProgress(),
  hydrated: false,

  hydrate: (progress) => set({ progress, hydrated: true }),

  completeLevel: (result) => {
    const next = recordLevelResult(get().progress, result);
    set({ progress: next });
    void saveProgress(next);
    return next;
  },

  resetProgress: () => {
    const empty = createDefaultProgress();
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
