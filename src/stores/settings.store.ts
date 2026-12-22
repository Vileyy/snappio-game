import { create } from 'zustand';

import { DEFAULT_SETTINGS } from '@/services/persistence/codec';
import { saveSettings } from '@/services/persistence/storage';
import { audioManager } from '@/services/audio/audio-manager';
import type {
  LanguagePreference,
  MusicTrackPreference,
  SettingsData,
} from '@/types/game';

interface SettingsState extends SettingsData {
  hydrated: boolean;
  hydrate: (settings: SettingsData) => void;
  setMusicEnabled: (value: boolean) => void;
  setMusicTrack: (value: MusicTrackPreference) => void;
  setSfxEnabled: (value: boolean) => void;
  setMusicVolume: (value: number) => void;
  setSfxVolume: (value: number) => void;
  setHapticsEnabled: (value: boolean) => void;
  setRelaxedMode: (value: boolean) => void;
  setChallengeMode: (value: boolean) => void;
  setGentleSnap: (value: boolean) => void;
  setRelaxedNudgeSeen: (value: boolean) => void;
  setLanguage: (value: LanguagePreference) => void;
  resetSettings: () => void;
  replaceSettings: (settings: SettingsData) => void;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, Math.round(value * 100) / 100));
}

function pickData(state: SettingsState): SettingsData {
  return {
    version: state.version,
    musicEnabled: state.musicEnabled,
    musicTrack: state.musicTrack,
    sfxEnabled: state.sfxEnabled,
    musicVolume: state.musicVolume,
    sfxVolume: state.sfxVolume,
    hapticsEnabled: state.hapticsEnabled,
    relaxedMode: state.relaxedMode,
    challengeMode: state.challengeMode,
    gentleSnap: state.gentleSnap === true,
    relaxedNudgeSeen: state.relaxedNudgeSeen,
    language: state.language,
  };
}

function commit(
  set: (partial: Partial<SettingsState>) => void,
  get: () => SettingsState,
  patch: Partial<SettingsData>,
): void {
  set(patch);
  const next = pickData(get());
  audioManager.applySettings(next);
  void saveSettings(next);
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...DEFAULT_SETTINGS,
  hydrated: false,

  hydrate: (settings) => {
    set({ ...settings, hydrated: true });
    audioManager.applySettings(settings);
  },
  setMusicEnabled: (value) => commit(set, get, { musicEnabled: value }),
  setMusicTrack: (value) => commit(set, get, { musicTrack: value }),
  setSfxEnabled: (value) => commit(set, get, { sfxEnabled: value }),
  setMusicVolume: (value) => commit(set, get, { musicVolume: clamp01(value) }),
  setSfxVolume: (value) => commit(set, get, { sfxVolume: clamp01(value) }),
  setHapticsEnabled: (value) => commit(set, get, { hapticsEnabled: value }),
  setRelaxedMode: (value) =>
    commit(set, get, {
      relaxedMode: value,
      ...(value ? { challengeMode: false } : null),
    }),
  setChallengeMode: (value) =>
    commit(set, get, {
      challengeMode: value,
      ...(value ? { relaxedMode: false } : null),
    }),
  setGentleSnap: (value) => commit(set, get, { gentleSnap: value }),
  setRelaxedNudgeSeen: (value) => commit(set, get, { relaxedNudgeSeen: value }),
  setLanguage: (value) => {
    set({ language: value });
    void saveSettings(pickData(get()));
  },
  resetSettings: () => {
    commit(set, get, { ...DEFAULT_SETTINGS });
  },
  replaceSettings: (settings) => {
    set({ ...settings });
    const next = pickData(get());
    audioManager.applySettings(next);
    void saveSettings(next);
  },
}));
