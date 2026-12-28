+++
id = "TODO-053"
title = "Fix VolumeSlider touch target on Android"
status = "done"
prio = "P4"
bucket = "Hardening"
area = "src/components/common/VolumeSlider.tsx"
agent = "Vileyy"
commit = "e0bf3e8"
created = "2026-12-28"
updated = "2026-12-28"
+++
# TODO-053 · Fix VolumeSlider touch target on Android

## Context

TODO-051 raised the `VolumeSlider` wrapper and `Slider` style height from 40dp to 44dp,
but on the Redmi 12 (1080×2460 @ 440 dpi) the native `RNCSlider` node is still only
50 px (18.2dp) tall: `@react-native-community/slider` applies `style` to its outer View
and gives the native `SeekBar` no height. Dragging 25 px above the native node inside
the 44dp wrapper does nothing, so the effective touch target is still below 44dp.

## Acceptance criteria

- [x] **AC-1 —** `VolumeSlider` has a ≥ 44dp effective touch target on Android while
      keeping the existing visual track/thumb size and colors.
- [x] **AC-2 —** Device check on Redmi 12 confirms the native slider node is ≥ 44dp
      tall and a drag starting inside the 44dp area (outside the old 18dp track) changes
      the volume.
- [x] **AC-3 —** Regression test covers the slider target; gates pass
      (`format:check`, `typecheck`, `lint`, `test`, `test:roadmap`, `test:workflow`,
      `todo check`, `bun audit --audit-level=high`).

## Notes

- Found during Redmi 12 device QA of TODO-051 on 2026-12-28.
- Fix: replaced the native `@react-native-community/slider` touch surface with a
  44dp-tall `PanResponder` slider (`VolumeSlider.tsx` + pure `slider-math.ts`), keeping
  the same 4dp track / 16dp thumb visuals and 5% snapping. `thumbImage`/`thumbSize`
  was tried first and did not change the native SeekBar height (still 50px / 18.2dp).
- Redmi 12 QA (QA release APK 1.0.11, 1080×2460 @ 2.75x): slider node 121px (44.0dp)
  tall; drag starting 6px below the top edge changed volume 55% → 70%; screenshot
  `/tmp/qa-slider-custom.png`; `e2e-smoke.ts 1` and `e2e-modes.ts` passed.
- Files: `src/components/common/VolumeSlider.tsx`, `src/components/common/slider-math.ts`,
  `src/components/common/__tests__/touch-targets.test.ts`, `TESTING.md`.
