+++
id = "TODO-047"
title = "Add device E2E smoke for Daily Tidy and Zen Endless"
status = "done"
prio = "P4"
bucket = "Hardening"
area = "scripts/, TESTING.md"
agent = "Vileyy"
commit = "b3cd026"
created = "2026-12-25"
updated = "2026-12-26"
+++
# TODO-047 · Add device E2E smoke for Daily Tidy and Zen Endless

## Context

On-device coverage (`scripts/e2e-smoke.ts`, `scripts/stress-fast.ts`) only exercises
the story path: open Level 1 from All Levels, drag/snap, complete, pause/restart and
background/foreground churn. Daily Tidy and Zen Endless are covered by pure unit
tests, but their real UI entry from Home, board layout under mode rules, completion/
next-tray flow and navigation back home have never been smoke-tested on a device,
even though they are headline Home modes. `e2e-lib.ts` already resolves device
geometry/insets so a mode smoke can stay resolution-independent.

## Acceptance criteria

- [x] **AC-1 —** Add a device smoke (new `scripts/e2e-modes.ts` or an option in
      `e2e-smoke.ts`) that on a booted Android device/emulator: enters **Daily Tidy**
      from Home, completes its board using geometry-derived drag coordinates,
      handles the completion state and returns Home; then enters **Zen Endless**,
      completes at least one tray, advances to the next tray, and returns Home.
- [x] **AC-2 —** Script uses `e2e-lib.ts` helpers (`ANDROID_SERIAL`, `wm size`/density,
      insets/ui dump) with no hardcoded pixel coordinates and saves screenshots to
      `/tmp/e2e-*.png` like `e2e-smoke.ts`.
- [x] **AC-3 —** Document usage and the latest verified device/emulator run result in
      `TESTING.md` §3; run it against the current QA/release build and record pass.
- [x] **AC-4 —** Gates pass (`format:check`, `typecheck`, `lint`, `test`,
      `test:roadmap`, `test:workflow`, `todo check`,
      `bun audit --audit-level=high`).

## Notes

- Files: `scripts/e2e-modes.ts` (or `scripts/e2e-smoke.ts`), `scripts/e2e-lib.ts`,
  `TESTING.md`.
- Keep the existing story smoke working unchanged; no app runtime changes expected.
