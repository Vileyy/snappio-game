+++
id = "TODO-048"
title = "Audit all screens on device and fix UI issues"
status = "wip"
prio = "P4"
bucket = "Hardening"
area = "src/app, src/components, TESTING.md"
agent = "Vileyy"
commit = "WIP"
created = "2026-12-25"
updated = "2026-12-26"
+++
# TODO-048 · Audit all screens on device and fix UI issues

## Context

The app has not had a full visual pass across every screen on real device
geometry. Screens: Home, Levels, Gameplay (HUD, tutorial, pause, completion,
time-up), Album, Achievements, Settings (including reset/import modals) and
Privacy. Typical Android risks: edge-to-edge safe-area insets, clipped or
overlapping text at large font scale, contrast, and truncation in Vietnamese.
This is the umbrella UI-inspection task; fix concrete issues found here (single
component fixes that already have their own task stay there: backup modal
keyboard TODO-049, touch targets TODO-051, vi overflow TODO-052).

## Acceptance criteria

- [ ] **AC-1 —** On a booted Android emulator/device, inspect every screen above
      and record findings (with screen, locale, font scale, issue) in the task
      notes; at minimum cover default setup and large font scale, en + vi where
      practical.
- [ ] **AC-2 —** Fix every real UI issue found (clipped/overflowing text,
      wrong safe-area/inset padding, overlapping or invisible controls,
      unreadable contrast) using existing design tokens/components; no visual
      redesign and no unrelated copy changes.
- [ ] **AC-3 —** Record the device/emulator geometry, build under test and
      screenshot summary in `TESTING.md` §3 as a dated QA note, keeping existing
      test counts/rows untouched unless tests change.
- [ ] **AC-4 —** Gates pass (`format:check`, `typecheck`, `lint`, `test`,
      `test:roadmap`, `test:workflow`, `todo check`,
      `bun audit --audit-level=high`).

## Notes

- Requires a booted emulator/device (`adb devices`); reuse `scripts/e2e-lib.ts`
  or `scripts/store-capture.ts` for coordinate/screenshot helpers.
- Do not add a visual-regression framework or new dependency; screenshots stay
  local/`/tmp` evidence.
- Known related tasks: TODO-049 (backup modal keyboard), TODO-051 (touch
  targets), TODO-052 (vi/font overflow).
