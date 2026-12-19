import { create } from 'zustand';

import {
  createDefaultDailyProgress,
  recordDailyCompletion,
  type DailyProgress,
} from '@/game/daily';
import {
  clearDailyProgress,
  saveDailyProgress,
} from '@/services/persistence/storage';

interface DailyState {
  daily: DailyProgress;
  hydrated: boolean;
  hydrate: (daily: DailyProgress) => void;
  completeDaily: (dateKey: string) => DailyProgress;
  resetDaily: () => void;
}

export const useDailyStore = create<DailyState>((set, get) => ({
  daily: createDefaultDailyProgress(),
  hydrated: false,

  hydrate: (daily) => set({ daily, hydrated: true }),

  completeDaily: (dateKey) => {
    const next = recordDailyCompletion(get().daily, dateKey);
    if (next !== get().daily) {
      set({ daily: next });
      void saveDailyProgress(next);
    }
    return next;
  },

  resetDaily: () => {
    const empty = createDefaultDailyProgress();
    set({ daily: empty });
    void clearDailyProgress();
    void saveDailyProgress(empty);
  },
}));
