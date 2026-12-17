+++
id = "TODO-009"
title = "Respect system Reduce Motion and large font scale"
status = "done"
prio = "P5"
bucket = "Hardening"
area = "Accessibility"
agent = "Vileyy"
commit = "7cc3e95"
created = "2026-12-17"
updated = "2026-12-17"
+++
# TODO-009 · Respect system Reduce Motion and large font scale

## Context

The board always runs confetti, snap bursts, pulsing hint rings, spring bounces and
scale animations, and card layouts assume the default system font scale. Android
offers "Remove animations" / animator scale 0 and font sizes up to 200%; the app
should stay clear and usable for both.

## Acceptance criteria

- [ ] **AC-1 —** A small motion helper reads `AccessibilityInfo.isReduceMotionEnabled()`
      and listens for `reduceMotionChanged`; when motion is reduced, decorative
      loops/bounces/confetti are skipped or instant while snap/reject/hint feedback
      stays clear via static highlight + sound/haptic.
- [ ] **AC-2 —** Preference updates live without restart and listeners clean up; no
      behaviour change when reduce motion is off.
- [ ] **AC-3 —** At font scale 1.5 and 2.0 on a 393 dp width, Home, Levels cards with
      two-line names, gameplay HUD/tip, pause/completion/time-up modals and Settings
      show no clipped buttons or overlapping text; long content scrolls.
- [ ] **AC-4 —** Pure motion-decision logic is unit tested; Redmi 12 QA screenshots
      and checklist results recorded in `TESTING.md`.

## Notes

- Respect the OS setting rather than only adding an app toggle; a manual override
  can be considered if it stays simple.
- Check `scripts/e2e-*` screenshots remain readable at default scale.
