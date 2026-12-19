# SNAPPIO — Audio Guide

All audio is **original, project-owned work** synthesized from scratch by
`scripts/generate-audio.py` (Python standard library + ffmpeg). No third-party
recordings, samples, loops or copyrighted music are used. License: same as the project
(`LICENSE`, MIT-style project license). Re-running the script reproduces the same files.

## 1. Music

| File                           | Mood / use                              | Format                                | Duration              | Bitrate | Size    |
| ------------------------------ | --------------------------------------- | ------------------------------------- | --------------------- | ------- | ------- |
| `assets/audio/main_loop.m4a`   | Calm — Relaxed, Endless, Home, story %3 | AAC-LC, stereo, 32 kHz, MP4 faststart | 40.0 s, seamless loop | 96 kbps | ~497 KB |
| `assets/audio/cozy_loop.m4a`   | Cozy — Daily Tidy and story %3          | AAC-LC, stereo, 32 kHz, MP4 faststart | 42.0 s, seamless loop | 96 kbps | ~515 KB |
| `assets/audio/bright_loop.m4a` | Bright — Challenge, Weekly and story %3 | AAC-LC, stereo, 32 kHz, MP4 faststart | 40.7 s, seamless loop | 96 kbps | ~512 KB |

"Tidy Morning" (`main_loop.m4a`) — 96 BPM, C major progression C–Am–F–G ×4 bars, 16 bars:

- kalimba-style additive plucks in 8th-note arpeggios with dotted-8th echo,
- warm detuned sine/triangle pad per bar + soft sub bass on beats 1 & 3,
- quiet high-passed shaker on off-beats,
- sparse bell melody in two 8-bar phrases (C pentatonic),
- circular mixing (note tails wrap modulo the loop length) so the loop seam is silent.

`cozy_loop.m4a` ("Cozy Afternoon") — 80 BPM, D major progression D–Bm–G–A, 14 bars,
slower plucks and a gentle warm bell motif. `bright_loop.m4a` ("Bright Start") — 118 BPM,
A minor progression Am–F–G–Em, 20 bars, 16th-note plucks with light bell ticks.

### Track selection (`src/game/audio-plan.ts`)

Pure `musicTrackFor(context)` picks the track deterministically: Relaxed or Endless →
`calm`; Challenge or Weekly → `bright`; Daily → `cozy`; story levels hash the theme into
the 3-track rotation and compose with the replay count so restarting advances the track.
Home resets to `calm`. `audioManager.setMusicTrack` pauses the previous player and starts
only the selected loop (no overlap/leak); `applySettings` updates all created music
players' volume; `dispose()` removes all of them and the SFX players. Selection is memoized
per render, never run inside drag frames.

## 2. Sound effects (`assets/audio/sfx/*.mp3`, mono 44.1 kHz, 80 kbps)

| Name                 | Used for                                          | Length | Size     |
| -------------------- | ------------------------------------------------- | ------ | -------- |
| `tap.mp3`            | Generic button taps, restart                      | 0.12 s | ~1.9 KB  |
| `pick.mp3`           | Short object tick (reserved / available)          | 0.08 s | ~1.6 KB  |
| `select.mp3`         | Object touch-down selection                       | 0.16 s | ~2.4 KB  |
| `snap.mp3`           | Object snap impact (layered with correct)         | 0.30 s | ~3.7 KB  |
| `correct.mp3`        | Correct placement rising 3-note chime             | 0.50 s | ~5.8 KB  |
| `wrong.mp3`          | Gentle descending "boop" on wrong target          | 0.36 s | ~4.2 KB  |
| `complete.mp3`       | Level complete fanfare                            | 1.9 s  | ~19.6 KB |
| `star.mp3`           | Each star popping in on completion                | 0.42 s | ~5.0 KB  |
| `transition.mp3`     | Next level / screen transition whoosh             | 0.38 s | ~4.5 KB  |
| `hint.mp3`           | Hint activation sparkle arpeggio                  | 0.60 s | ~6.6 KB  |
| `pause.mp3`          | Pause modal open                                  | 0.22 s | ~2.9 KB  |
| `resume.mp3`         | Resume from pause                                 | 0.22 s | ~2.9 KB  |
| `snapWood.mp3`       | Wood rooms snap (wood knock + tick)               | 0.24 s | ~3.2 KB  |
| `snapCeramic.mp3`    | Ceramic/tile rooms snap (bright clink)            | 0.20 s | ~2.7 KB  |
| `snapFabric.mp3`     | Fabric/soft rooms snap (muffled thump)            | 0.22 s | ~2.9 KB  |
| `snapAiry.mp3`       | Airy/outdoor rooms snap (soft puff + light chime) | 0.26 s | ~3.2 KB  |
| `correctWood.mp3`    | Wood rooms correct (warm marimba rise)            | 0.52 s | ~5.8 KB  |
| `correctCeramic.mp3` | Ceramic rooms correct (glassy high arpeggio)      | 0.42 s | ~5.0 KB  |
| `correctFabric.mp3`  | Fabric rooms correct (soft low two-note chime)    | 0.50 s | ~5.8 KB  |
| `correctAiry.mp3`    | Airy rooms correct (shimmering high chime)        | 0.55 s | ~6.3 KB  |

Total audio payload: **~1.6 MB** (3 music tracks ~1.5 MB, SFX ~97 KB).
No WAV files ship; WAVs are only temporary files written to the OS temp directory during
generation.

### 2b. Per-theme profiles (`src/game/levels/themeAudio.ts`)

Pure `ThemeId → profile` map (unit-tested against all 20 `THEMES`):

| Profile   | Themes                                                            | Snap / Correct                   | Haptic     |
| --------- | ----------------------------------------------------------------- | -------------------------------- | ---------- |
| `wood`    | Study Desk, Living Room, Garage Bench, Café Counter, Winter Cabin | `snapWood` / `correctWood`       | `medium()` |
| `ceramic` | Kitchen, Bathroom, Dresser Top, Workspace, Science Lab            | `snapCeramic` / `correctCeramic` | `rigid()`  |
| `fabric`  | Bedroom, Travel Packing, Toy Room, Picnic Setup, Weekend Market   | `snapFabric` / `correctFabric`   | `soft()`   |
| `airy`    | Art Studio, Music Room, Camping Trip, Beach Vacation, Game Night  | `snapAiry` / `correctAiry`       | `light()`  |

Gameplay calls `audioManager.playThemeSfx(theme, 'snap' | 'correct')` and
`haptics[profile.haptic]()` on each snap. Haptics wrappers respect the user's Haptics
toggle; audio respects SFX enabled/volume.

## 2c. Snap/drag visual-haptic feedback (`src/game/feedback.ts`)

`dragProximity` returns `own` / `wrong` / `none` plus accuracy; `FlatBoard` drives two
Animated opacity rings (accent near own slot, `Palette.danger` near a wrong slot) and a
single `haptics.light()` zone-entry cue instead of per-frame React state. Accuracy scales
the snap pop (`snapPopScale`) and sparkle burst (`snapBurstScale`). Rejected drops wobble
briefly via an Animated shake before the spring return. Reduce Motion keeps the static
fallback and none of this changes engine scoring/rules.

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
  `playThemeSfx` resolves the room's variant from `themeAudio.ts` and falls back to the
  base `snap`/`correct` sound if the variant player cannot be created. SFX volume =
  `sfxVolume`. Disabled/zero-volume plays return immediately.
- **Lifecycle**: `handleAppState('background' | 'inactive')` pauses music; returning to
  `'active'` resumes only if music is enabled. Gameplay also pauses rendering and opens
  the pause modal on background. `dispose()` pauses and removes all players.
- **Errors**: every native audio call is wrapped; failures warn and gameplay continues
  silently (never crashes).

## 4. Settings integration

`src/stores/settings.store.ts` persists `musicEnabled`, `sfxEnabled`, `musicVolume`,
`sfxVolume` (0–1, 5% steps in the UI), `musicTrack` (`auto` default or a fixed
`calm`/`cozy`/`bright` override chosen in Settings → Sound → Background track) and
notifies the audio manager on every change. Manual selection overrides the contextual
`setMusicTrack` choices from Home/game screens and applies/persists immediately; choosing
Auto returns control to the contextual selector (calm on Home). Legacy saves without
`musicTrack` load with `auto`.
Verified behaviors: toggling music off pauses immediately and hides its volume slider;
toggling on restarts the loop; SFX off silences all effects immediately; enabling SFX
plays a confirmation tap; volume changes apply live; settings restore after app restart.

## 5. Optimization notes

- Compressed AAC music + MP3 SFX, low bitrates chosen for casual playback;
- at most 3 cached looping music players (one active at a time); SFX decoded on demand and reused (max 20 players);
- no duplicate files; no background playback service (smaller manifest, better battery);
- music stops in background and when leaving the mix is not required.

## 6. Reproducing / editing

```bash
python3 scripts/generate-audio.py   # rewrites assets/audio/**
```

Edit the note tables, synthesis functions or SFX definitions in the script; keep loop
mixing circular (`mix_circular`) so the music stays seamless.
