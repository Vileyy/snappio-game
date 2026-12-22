+++
id = "TODO-039"
title = "Persist Zen Endless personal best and show it on Home"
status = "done"
prio = "P4"
bucket = "Architecture"
area = "Gameplay"
agent = "Vileyy"
commit = "adc40b6"
created = "2026-12-20"
updated = "2026-12-22"
+++
# TODO-039 · Persist Zen Endless personal best and show it on Home

## Context

`EndlessRun` in `src/game/endless.ts` lives in memory only: leaving a run
discards it and no result is ever saved, unlike story levels, Challenge, Daily
Tidy and Weekly. Players have no reason to chase a better Endless run and no
way to see their previous best. Adding an additive optional record to
`ProgressData` (defensive decode, backup/export, reset) and surfacing it on the
Home Endless row and completion summary gives the mode a long-term goal.

## Acceptance criteria

- [x] **AC-1 —** Add a pure record helper (e.g. `mergeEndlessBest(best, run)`)
      that computes personal bests (trays cleared, score, stars) monotonically:
      first run, improvement, worse run and ties keep the best; non-finite or
      negative inputs are sanitized. Unit tests cover every branch.
- [x] **AC-2 —** Persist the best as an optional additive `ProgressData` field
      (e.g. `endlessBest`) decoded defensively in
      `src/services/persistence/codec.ts`: missing/corrupt data yields no best,
      legacy saves load unchanged, Reset Progress clears it, and backup
      export/import round-trips it. Update the related codec/backup tests.
- [x] **AC-3 —** Home's Endless row shows the best (or a clear "no runs yet"
      state) and the Endless completion summary shows a "new best" cue only
      when the best was beaten, with EN + VI strings and accessibility labels;
      tray generation, scoring, stars and run flow stay unchanged.
- [x] **AC-4 —** Docs follow (`GAME_DESIGN.md` Zen Endless section and any
      README line saying Endless is memory-only); gates pass (`format:check`,
      `typecheck`, `lint`, `test` with coverage on changed modules,
      `test:roadmap`, `test:workflow`, `todo check`); device QA plays a few
      trays, leaves mid-run and confirms the saved best on Home.

## Notes

- Keep `createEndlessRun`/`advanceEndlessRun` pure; the persistence hook belongs
  in the existing progress store/service boundary.
- No new dependency, backend or analytics.
