+++
id = "TODO-021"
title = "Add Zen Endless tray mode with random generated levels"
status = "done"
prio = "P5"
bucket = "Architecture"
area = "Gameplay"
agent = "Vileyy"
commit = "8cbdd1b"
created = "2026-12-17"
updated = "2026-12-19"
+++
# TODO-021 · Add Zen Endless tray mode with random generated levels

## Context

Competitor tidy-up games lose players to harsh timers; SNAPPIO already has Relaxed Mode
but only 60 fixed levels, so after finishing them there is little to play. A Zen Endless
mode can reuse the deterministic layout generator, item pool, FlatBoard and audio without
new art or backend, giving unlimited no-pressure play. Runs are not part of level progress.

## Acceptance criteria

- [x] **AC-1 —** Home (or Levels) has a Zen Endless entry that starts an endless run of
      procedurally generated trays using existing themes/items/layout generator, seeded
      from a run seed (random per run, optionally date-free) so each tray is deterministic
      and progressively mixes 5–8 items; no countdown and no Time's Up, no level progress
      unlock changes.
- [x] **AC-2 —** Each completed tray advances to a new tray of the same run, tracks a
      simple run counter/score in memory and shows a calm completion/next-tray transition;
      pause, Restart, Home, background auto-pause, hints, mistakes, audio/haptics and
      Reduce Motion behave consistently with normal levels.
- [x] **AC-3 —** Leaving a run discards run-only state; existing 60-level progress and
      settings payloads load unchanged (no schema change unless additive, tested).
- [x] **AC-4 —** Pure tests cover deterministic tray generation from a seed, no overlap
      and valid item/target coverage across many consecutive trays, and progression of
      the run counter; device QA covers at least 3 consecutive trays plus pause/resume.

## Notes

- Reuse `src/game/levels/layout.ts` + FlatBoard; keep engine pure and don't fork scoring.
- Decide whether endless best score is saved (additive field) or run-only before coding.
