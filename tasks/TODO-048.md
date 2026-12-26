+++
id = "TODO-048"
title = "Audit all screens on device and fix UI issues"
status = "done"
prio = "P4"
bucket = "Hardening"
area = "src/app, src/components, TESTING.md"
agent = "Vileyy"
commit = "3ed3d60"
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

- [x] **AC-1 —** On a booted Android emulator/device, inspect every screen above
      and record findings (with screen, locale, font scale, issue) in the task
      notes; at minimum cover default setup and large font scale, en + vi where
      practical.
- [x] **AC-2 —** Fix every real UI issue found (clipped/overflowing text,
      wrong safe-area/inset padding, overlapping or invisible controls,
      unreadable contrast) using existing design tokens/components; no visual
      redesign and no unrelated copy changes.
- [x] **AC-3 —** Record the device/emulator geometry, build under test and
      screenshot summary in `TESTING.md` §3 as a dated QA note, keeping existing
      test counts/rows untouched unless tests change.
- [x] **AC-4 —** Gates pass (`format:check`, `typecheck`, `lint`, `test`,
      `test:roadmap`, `test:workflow`, `todo check`,
      `bun audit --audit-level=high`).

## Notes

- Requires a booted emulator/device (`adb devices`); reuse `scripts/e2e-lib.ts`
  or `scripts/store-capture.ts` for coordinate/screenshot helpers.
- Do not add a visual-regression framework or new dependency; screenshots stay
  local/`/tmp` evidence.
- Known related tasks: TODO-049 (backup modal keyboard), TODO-051 (touch
  targets), TODO-052 (vi/font overflow).

## Audit findings (Redmi 12, 2026-12-26, QA release APK 1.0.9)

Device: Redmi 12 `23053RN02A`, Android 15, 1080×2460 @ 440 dpi (density 2.75),
status-bar inset 104 px / bottom inset 0 px. Checked VI at font scale 1.0 and 1.5,
and EN at font scale 1.0 and 1.5 (AppText caps at 1.25×); screenshots `/tmp/qa-*.png`.

| Screen | Locale / font scale | Issue | Status |
| --- | --- | --- | --- |
| Gameplay — Level 1 tutorial | VI 1.0, VI 1.5, EN 1.5 | Coach bubble + Skip sat above the bottom HUD row and covered the bottom scatter row: at 1.5 the blue folder was hidden and the red mug almost fully occluded; at 1.0 their lower edges were covered. | Fixed — bubble parked between tray and first item row (`tutorial-placement.ts`), Skip moved into bottom HUD row next to Hint, duplicate tip card hidden while tutorial is active unless a hint label is showing. Verified VI 1.0/1.5 + EN 1.5, hint and Skip flows. |
| Achievements — stat tiles | VI 1.5, EN 1.5 | Values wrapped mid-number (`0/20` + `7`, `3/20` + `7`); EN labels broke mid-word (`MISTAKE` + `S`) and `BEST-TIME BEATS` wrapped to 3 lines. | Fixed — 2-column tiles when `fontScale > 1.1`, values single-line with `adjustsFontSizeToFit` (min 0.65); 1.0 keeps 4 columns. Verified VI 1.0/1.5 + EN 1.5 (incl. `3/207`). |

No other issues found: Home (incl. long VI weekly caption + holiday decoration),
Levels (all chapters, locked/unlocked cards), Album (empty + in-progress), Settings
(all sections, reset/import modals with keyboard at 1.5), Privacy, pause, completion
and time-up (+ Relaxed nudge) fit at 1.0 and 1.5 in VI and at 1.0/1.5 in EN. Long VI
header titles on Album/Achievements/Privacy wrap to two lines without clipping; the
holiday tree/Santa backdrop stays behind scrolling content as designed. No copy or
visual-redesign changes; see `TESTING.md` §3 for the dated QA note and screenshot summary.
