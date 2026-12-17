+++
id = "TODO-008"
title = "Make adb E2E and stress scripts work on any device resolution"
status = "done"
prio = "P5"
bucket = "Hardening"
area = "QA tooling"
agent = "Vileyy"
commit = "6e72806"
created = "2026-12-17"
updated = "2026-12-17"
+++
# TODO-008 · Make adb E2E and stress scripts work on any device resolution

## Context

`scripts/e2e-lib.ts` and `scripts/e2e-coords.ts` hardcode 1080×2424, density 2.625
and 24 dp insets. `scripts/e2e-smoke.ts` and `scripts/stress-fast.ts` hardcode
emulator pixel coordinates for Pause/Hint/Play/Restart buttons and comments still
mention GL scenes. On the Redmi 12 (1080×2460, density 2.75) drags miss, and with
more than one adb device connected commands fail without `-s`.

## Acceptance criteria

- [x] **AC-1 —** Helpers resolve the adb serial (`ANDROID_SERIAL` or the single
      connected device, clear error when ambiguous), read `wm size` / `wm density`
      from the device, and derive HUD/drag/tap coordinates from the same
      WORLD/insets math as `FlatBoard.tsx` — no hardcoded emulator pixels.
- [x] **AC-2 —** `bun scripts/e2e-smoke.ts 1` passes on the Redmi 12 and on the
      1080×2424 emulator fast path: wrong-target drag, hint, all snaps, completion,
      Next Level, pause/restart, background/foreground.
- [x] **AC-3 —** `scripts/stress-fast.ts` uses device-derived coordinates and
      updated 2D-board comments; device runs back up/restore real progress or use a
      test profile.
- [x] **AC-4 —** `TESTING.md` usage notes updated (ANDROID_SERIAL, geometry) and
      `bun run typecheck` + `bun run lint` pass.

## Notes

- Dependency-free (adb + Bun only); no new packages.
- Coordinate with TODO-003 so store screenshot capture can reuse the same geometry.
