import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
} from 'expo-audio';

import { getThemeAudio } from '@/game/levels/themeAudio';
import { MUSIC_TRACKS, type MusicTrackId } from '@/game/audio-plan';
import type {
  MusicTrackPreference,
  SettingsData,
  SfxName,
  ThemeId,
} from '@/types/game';

const MUSIC_SOURCES: Record<MusicTrackId, number> = {
  calm: require('../../../assets/audio/main_loop.m4a') as number,
  cozy: require('../../../assets/audio/cozy_loop.m4a') as number,
  bright: require('../../../assets/audio/bright_loop.m4a') as number,
};

const SFX_SOURCES: Record<SfxName, number> = {
  tap: require('../../../assets/audio/sfx/tap.mp3') as number,
  select: require('../../../assets/audio/sfx/select.mp3') as number,
  pick: require('../../../assets/audio/sfx/pick.mp3') as number,
  snap: require('../../../assets/audio/sfx/snap.mp3') as number,
  snapWood: require('../../../assets/audio/sfx/snapWood.mp3') as number,
  snapCeramic: require('../../../assets/audio/sfx/snapCeramic.mp3') as number,
  snapFabric: require('../../../assets/audio/sfx/snapFabric.mp3') as number,
  snapAiry: require('../../../assets/audio/sfx/snapAiry.mp3') as number,
  correct: require('../../../assets/audio/sfx/correct.mp3') as number,
  correctWood: require('../../../assets/audio/sfx/correctWood.mp3') as number,
  correctCeramic:
    require('../../../assets/audio/sfx/correctCeramic.mp3') as number,
  correctFabric:
    require('../../../assets/audio/sfx/correctFabric.mp3') as number,
  correctAiry: require('../../../assets/audio/sfx/correctAiry.mp3') as number,
  wrong: require('../../../assets/audio/sfx/wrong.mp3') as number,
  complete: require('../../../assets/audio/sfx/complete.mp3') as number,
  star: require('../../../assets/audio/sfx/star.mp3') as number,
  transition: require('../../../assets/audio/sfx/transition.mp3') as number,
  hint: require('../../../assets/audio/sfx/hint.mp3') as number,
  pause: require('../../../assets/audio/sfx/pause.mp3') as number,
  resume: require('../../../assets/audio/sfx/resume.mp3') as number,
};

type AppStateStatusLike =
  'active' | 'background' | 'inactive' | 'unknown' | 'extension';

/** Minimum gap between repeated plays of the same SFX to avoid machine-gun audio. */
const MIN_REPLAY_MS = 40;

/**
 * Central audio service built on expo-audio.
 * - Music player is created once and looped; starts only when needed.
 * - SFX players are created lazily on first use and reused.
 * - Respects settings, app lifecycle (background/foreground) and never throws.
 */
class AudioManager {
  private musicPlayers = new Map<MusicTrackId, AudioPlayer>();
  private currentTrack: MusicTrackId = 'calm';
  private musicPreference: MusicTrackPreference = 'auto';
  private sfx = new Map<SfxName, AudioPlayer>();
  private lastPlayed = new Map<SfxName, number>();
  private settings: SettingsData | null = null;
  private initialized = false;
  private appActive = true;
  private disposed = false;

  async init(settings: SettingsData): Promise<void> {
    this.settings = { ...settings };
    this.musicPreference = settings.musicTrack;
    if (settings.musicTrack !== 'auto') this.currentTrack = settings.musicTrack;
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
      const player = this.ensureMusicPlayer(this.currentTrack);
      if (player) {
        player.loop = true;
        player.volume = this.musicTargetVolume();
      }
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

  private ensureMusicPlayer(trackId: MusicTrackId): AudioPlayer | null {
    let player = this.musicPlayers.get(trackId);
    if (!player) {
      try {
        player = createAudioPlayer(MUSIC_SOURCES[trackId]);
        player.loop = true;
        player.volume = this.musicTargetVolume();
        this.musicPlayers.set(trackId, player);
      } catch (error) {
        console.warn('[audio] could not create music player', trackId, error);
        return null;
      }
    }
    return player;
  }

  /** Contextual track requests are ignored while the user picked a manual track. */
  setMusicTrack(trackId: MusicTrackId): void {
    if (this.musicPreference !== 'auto') return;
    this.switchMusicTrack(trackId);
  }

  /** Switches the looping track without overlapping players; keeps play state. */
  private switchMusicTrack(trackId: MusicTrackId): void {
    if (!MUSIC_TRACKS.includes(trackId) || trackId === this.currentTrack)
      return;
    try {
      const previous = this.musicPlayers.get(this.currentTrack);
      previous?.pause();
    } catch (error) {
      console.warn('[audio] music pause failed while switching', error);
    }
    this.currentTrack = trackId;
    if (!this.initialized || this.disposed) return;
    const next = this.ensureMusicPlayer(trackId);
    if (!next) return;
    next.volume = this.musicTargetVolume();
    if (this.settings?.musicEnabled && this.appActive) {
      try {
        next.play();
      } catch (error) {
        console.warn('[audio] music switch play failed', trackId, error);
      }
    }
  }

  getMusicTrack(): MusicTrackId {
    return this.currentTrack;
  }

  applySettings(settings: SettingsData): void {
    const previousPreference = this.musicPreference;
    this.musicPreference = settings.musicTrack;
    this.settings = { ...settings };
    if (settings.musicTrack !== 'auto') {
      this.switchMusicTrack(settings.musicTrack);
    } else if (previousPreference !== 'auto') {
      this.switchMusicTrack('calm');
    }
    for (const player of this.musicPlayers.values()) {
      player.volume = this.musicTargetVolume();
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
    if (!this.initialized || this.disposed) return;
    if (!this.settings?.musicEnabled || !this.appActive) return;
    const player = this.ensureMusicPlayer(this.currentTrack);
    if (!player) return;
    try {
      player.volume = this.musicTargetVolume();
      player.play();
    } catch (error) {
      console.warn('[audio] music play failed', error);
    }
  }

  pauseMusic(): void {
    for (const player of this.musicPlayers.values()) {
      try {
        player.pause();
      } catch (error) {
        console.warn('[audio] music pause failed', error);
      }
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
  playSfx(name: SfxName, fallback?: SfxName): void {
    if (!this.settings?.sfxEnabled || !this.appActive || this.disposed) return;
    if (this.sfxTargetVolume() <= 0) return;
    const now = Date.now();
    const last = this.lastPlayed.get(name) ?? 0;
    if (now - last < MIN_REPLAY_MS) return;
    let playedName = name;
    let player = this.getSfxPlayer(name);
    if (!player && fallback) {
      playedName = fallback;
      if (now - (this.lastPlayed.get(fallback) ?? 0) < MIN_REPLAY_MS) return;
      player = this.getSfxPlayer(fallback);
    }
    if (!player) return;
    this.lastPlayed.set(playedName, now);
    try {
      player.volume = this.sfxTargetVolume();
      player.seekTo(0).catch(() => undefined);
      player.play();
    } catch (error) {
      console.warn('[audio] sfx play failed', playedName, error);
    }
  }

  /** Plays the room's snap or correct variant, falling back to the base sound. */
  playThemeSfx(themeId: ThemeId, kind: 'snap' | 'correct'): void {
    const audio = getThemeAudio(themeId);
    const name = kind === 'snap' ? audio.snap : audio.correct;
    const fallback = kind === 'snap' ? 'snap' : 'correct';
    this.playSfx(name, fallback);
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
    for (const player of this.musicPlayers.values()) {
      try {
        player.remove();
      } catch (error) {
        console.warn('[audio] music release failed', error);
      }
    }
    this.musicPlayers.clear();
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
