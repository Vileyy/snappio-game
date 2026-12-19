+++
id = "TODO-031"
title = "Refresh the soundtrack with multiple varied original tracks"
status = "done"
prio = "P5"
bucket = "Architecture"
area = "Audio"
agent = "Vileyy"
commit = "8d6d368"
created = "2026-12-19"
updated = "2026-12-19"
+++
# TODO-031 · Refresh the soundtrack with multiple varied original tracks

## Context

The game currently ships one synthesized 40-second music loop from
`scripts/generate-audio.py`, played the same way on every screen and mode, so the
soundtrack feels repetitive quickly. Players asked for more musical variety without
adding licensed assets, a backend or new native dependencies. `audioManager`
(`src/services/audio/audio-manager.ts`) is the only audio entry point and already owns
music/SFX toggles, volume, pause and background lifecycle behavior.

## Acceptance criteria

- [x] **AC-1 —** Add at least 3 clearly distinct original looping tracks (different
      tempo/instrumentation/mood, e.g. calm, cozy, upbeat), synthesized deterministically
      by `scripts/generate-audio.py` with no external/licensed audio, and list every
      track with length/mood in `AUDIO_GUIDE.md`.
- [x] **AC-2 —** Add a pure, testable track selector (e.g. `src/game/audio-plan.ts`)
      that picks a track by context (theme/room, Daily/Endless, Relaxed/Challenge) and
      advances or rotates predictably between replays/screens; same input chooses the
      same track, and selection never runs inside drag/render hot paths.
- [x] **AC-3 —** `audioManager` plays the selected track and switches tracks cleanly
      without overlapping players or leaking resources, while music enabled/volume,
      app pause/background, SFX toggle and "never throw into gameplay" behavior stay
      unchanged; no new native dependency and no audio calls outside `audioManager`.
- [x] **AC-4 —** Pure tests cover selector determinism/variety/rotation and edge cases
      (missing settings, reset), `bun run test`, typecheck/lint and audio docs are
      updated; device QA confirms tracks vary and switching/restart keeps music settings
      coherent.

## Notes

- Keep generates deterministic and bundle size reasonable (avoid multi-minute WAVs).
- Existing `TODO-019` already added per-theme snap SFX/haptics; this task is only the
  looping music bed.
