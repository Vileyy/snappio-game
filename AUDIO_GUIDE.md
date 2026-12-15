# SNAPPIO — Audio Guide

All audio is **original, project-owned work** synthesized from scratch by
`scripts/generate-audio.py` (Python standard library + ffmpeg). No third-party
recordings, samples, loops or copyrighted music are used. License: same as the project
(`LICENSE`, MIT-style project license). Re-running the script reproduces the same files.

## 1. Music

| File | Format | Duration | Bitrate | Size |
| --- | --- | --- | --- | --- |
| `assets/audio/main_loop.m4a` | AAC-LC, stereo, 32 kHz, MP4 faststart | 40.0 s, seamless loop | 96 kbps | ~497 KB |

"Tidy Morning" — 96 BPM, C major progression C–Am–F–G ×4 bars, 16 bars:
- kalimba-style additive plucks in 8th-note arpeggios with dotted-8th echo,
- warm detuned sine/triangle pad per bar + soft sub bass on beats 1 & 3,
- quiet high-passed shaker on off-beats,
- sparse bell melody in two 8-bar phrases (C pentatonic),
- circular mixing (note tails wrap modulo the loop length) so the loop seam is silent.

## 2. Sound effects (`assets/audio/sfx/*.mp3`, mono 44.1 kHz, 80 kbps)

| Name | Used for | Length | Size |
| --- | --- | --- | --- |
| `tap.mp3` | Generic button taps, restart | 0.12 s | ~1.9 KB |
| `pick.mp3` | Short object tick (reserved / available) | 0.08 s | ~1.6 KB |
| `select.mp3` | Object touch-down selection | 0.16 s | ~2.4 KB |
| `snap.mp3` | Object snap impact (layered with correct) | 0.30 s | ~3.7 KB |
| `correct.mp3` | Correct placement rising 3-note chime | 0.50 s | ~5.8 KB |
| `wrong.mp3` | Gentle descending "boop" on wrong target | 0.36 s | ~4.2 KB |
| `complete.mp3` | Level complete fanfare | 1.9 s | ~19.6 KB |
| `star.mp3` | Each star popping in on completion | 0.42 s | ~5.0 KB |
| `transition.mp3` | Next level / screen transition whoosh | 0.38 s | ~4.5 KB |
| `hint.mp3` | Hint activation sparkle arpeggio | 0.60 s | ~6.6 KB |
| `pause.mp3` | Pause modal open | 0.22 s | ~2.9 KB |
| `resume.mp3` | Resume from pause | 0.22 s | ~2.9 KB |

Total audio payload: **~632 KB** (music ~497 KB, SFX ~102 KB + container overhead).
No WAV files ship; WAVs are only temporary files written to the OS temp directory during
generation.

## 3. Audio manager (`src/services/audio/audio-manager.ts`)

Built on **expo-audio** (`createAudioPlayer`, `setAudioModeAsync`):

- **Init**: `setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false,
  interruptionMode: 'doNotMix', allowsRecording: false })`, then create the single music
  player with `loop = true`. Config plugin disables background playback, microphone and
  Android `RECORD_AUDIO` / foreground-service permissions.
- **Music**: created once; `applySettings` starts it when `musicEnabled` and the app is
  active, otherwise pauses it. Volume = `musicVolume × 0.75` (gentle headroom).
- **SFX**: players are created lazily on first use and cached per name (no all-at-startup
  decoding). Same-effect replays are throttled to one per 40 ms; replay restarts at 0.
  SFX volume = `sfxVolume`. Disabled/zero-volume plays return immediately.
- **Lifecycle**: `handleAppState('background' | 'inactive')` pauses music; returning to
  `'active'` resumes only if music is enabled. Gameplay also pauses rendering and opens
  the pause modal on background. `dispose()` pauses and removes all players.
- **Errors**: every native audio call is wrapped; failures warn and gameplay continues
  silently (never crashes).

## 4. Settings integration

`src/stores/settings.store.ts` persists `musicEnabled`, `sfxEnabled`, `musicVolume`,
`sfxVolume` (0–1, 5% steps in the UI) and notifies the audio manager on every change.
Verified behaviors: toggling music off pauses immediately and hides its volume slider;
toggling on restarts the loop; SFX off silences all effects immediately; enabling SFX
plays a confirmation tap; volume changes apply live; settings restore after app restart.

## 5. Optimization notes

- Compressed AAC music + MP3 SFX, low bitrates chosen for casual playback;
- only one looping music player; SFX decoded on demand and reused (max 12 players);
- no duplicate files; no background playback service (smaller manifest, better battery);
- music stops in background and when leaving the mix is not required.

## 6. Reproducing / editing

```bash
python3 scripts/generate-audio.py   # rewrites assets/audio/**
```

Edit the note tables, synthesis functions or SFX definitions in the script; keep loop
mixing circular (`mix_circular`) so the music stays seamless.
