import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

import type { SettingsData, SfxName } from '@/types/game';

const MUSIC_SOURCE = require('../../../assets/audio/main_loop.m4a') as number;

const SFX_SOURCES: Record<SfxName, number> = {
  tap: require('../../../assets/audio/sfx/tap.mp3') as number,
  select: require('../../../assets/audio/sfx/select.mp3') as number,
  pick: require('../../../assets/audio/sfx/pick.mp3') as number,
  snap: require('../../../assets/audio/sfx/snap.mp3') as number,
  correct: require('../../../assets/audio/sfx/correct.mp3') as number,
  wrong: require('../../../assets/audio/sfx/wrong.mp3') as number,
  complete: require('../../../assets/audio/sfx/complete.mp3') as number,
  star: require('../../../assets/audio/sfx/star.mp3') as number,
  transition: require('../../../assets/audio/sfx/transition.mp3') as number,
  hint: require('../../../assets/audio/sfx/hint.mp3') as number,
  pause: require('../../../assets/audio/sfx/pause.mp3') as number,
  resume: require('../../../assets/audio/sfx/resume.mp3') as number,
};

type AppStateStatusLike = 'active' | 'background' | 'inactive' | 'unknown' | 'extension';

/** Minimum gap between repeated plays of the same SFX to avoid machine-gun audio. */
const MIN_REPLAY_MS = 40;

/**
 * Central audio service built on expo-audio.
 * - Music player is created once and looped; starts only when needed.
 * - SFX players are created lazily on first use and reused.
 * - Respects settings, app lifecycle (background/foreground) and never throws.
 */
class AudioManager {
  private music: AudioPlayer | null = null;
  private sfx = new Map<SfxName, AudioPlayer>();
  private lastPlayed = new Map<SfxName, number>();
  private settings: SettingsData | null = null;
  private initialized = false;
  private appActive = true;
  private disposed = false;

  async init(settings: SettingsData): Promise<void> {
    this.settings = { ...settings };
    if (this.initialized) {
      this.applySettings(settings);
      return;
    }
    try {
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: false,
        interruptionMode: 'doNotMix',
        allowsRecording: false,
      });
      this.music = createAudioPlayer(MUSIC_SOURCE);
      this.music.loop = true;
      this.music.volume = this.musicTargetVolume();
      this.initialized = true;
    } catch (error) {
      console.warn('[audio] init failed, continuing silently', error);
    }
  }

  private musicTargetVolume(): number {
    const s = this.settings;
    if (!s || !s.musicEnabled) return 0;
    // Perceptual curve: slider 0..1 -> slightly softer low end.
    return Math.round(s.musicVolume * 0.75 * 100) / 100;
  }

  private sfxTargetVolume(): number {
    const s = this.settings;
    if (!s || !s.sfxEnabled) return 0;
    return Math.round(s.sfxVolume * 100) / 100;
  }

  applySettings(settings: SettingsData): void {
    this.settings = { ...settings };
    if (this.music) {
      this.music.volume = this.musicTargetVolume();
    }
    for (const [name, player] of this.sfx) {
      player.volume = this.sfxTargetVolume();
      void name;
    }
    if (settings.musicEnabled && this.appActive) {
      this.startMusic();
    } else {
      this.pauseMusic();
    }
  }

  startMusic(): void {
    if (!this.initialized || !this.music || this.disposed) return;
    if (!this.settings?.musicEnabled || !this.appActive) return;
    try {
      this.music.volume = this.musicTargetVolume();
      this.music.play();
    } catch (error) {
      console.warn('[audio] music play failed', error);
    }
  }

  pauseMusic(): void {
    if (!this.music) return;
    try {
      this.music.pause();
    } catch (error) {
      console.warn('[audio] music pause failed', error);
    }
  }

  private getSfxPlayer(name: SfxName): AudioPlayer | null {
    if (!this.initialized || this.disposed) return null;
    let player = this.sfx.get(name);
    if (!player) {
      try {
        player = createAudioPlayer(SFX_SOURCES[name]);
        player.volume = this.sfxTargetVolume();
        this.sfx.set(name, player);
      } catch (error) {
        console.warn('[audio] could not create sfx player', name, error);
        return null;
      }
    }
    return player;
  }

  /** Plays a short UI/gameplay sound effect; overlapping same-name plays are throttled. */
  playSfx(name: SfxName): void {
    if (!this.settings?.sfxEnabled || !this.appActive || this.disposed) return;
    if (this.sfxTargetVolume() <= 0) return;
    const now = Date.now();
    const last = this.lastPlayed.get(name) ?? 0;
    if (now - last < MIN_REPLAY_MS) return;
    this.lastPlayed.set(name, now);
    const player = this.getSfxPlayer(name);
    if (!player) return;
    try {
      player.volume = this.sfxTargetVolume();
      player.seekTo(0).catch(() => undefined);
      player.play();
    } catch (error) {
      console.warn('[audio] sfx play failed', name, error);
    }
  }

  /** Called from AppState changes so music never keeps playing in the background. */
  handleAppState(next: AppStateStatusLike): void {
    const nowActive = next === 'active';
    if (nowActive === this.appActive) return;
    this.appActive = nowActive;
    if (!nowActive) {
      this.pauseMusic();
    } else if (this.settings?.musicEnabled) {
      this.startMusic();
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.pauseMusic();
    try {
      this.music?.remove();
    } catch (error) {
      console.warn('[audio] music release failed', error);
    }
    this.music = null;
    for (const player of this.sfx.values()) {
      try {
        player.remove();
      } catch (error) {
        console.warn('[audio] sfx release failed', error);
      }
    }
    this.sfx.clear();
    this.initialized = false;
  }
}

export const audioManager = new AudioManager();
