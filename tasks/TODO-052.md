+++
id = "TODO-052"
title = "Fix Vietnamese long strings and large font overflow on main screens"
status = "done"
prio = "P3"
bucket = "Correctness"
area = "src/app, src/i18n"
agent = "Vileyy"
commit = "520fba4"
created = "2026-12-25"
updated = "2026-12-25"
+++
# TODO-052 · Fix Vietnamese long strings and large font overflow on main screens

## Context

Home, Levels and modal cards use `AppText` with `numberOfLines={1}`/`{2}` and
compact row layouts. Vietnamese strings are often longer than English, so at
increased system font scale labels can truncate with `…`, collide or shrink
below readability. Need a focused pass on the main screens in `vi` (and `en`
parity) at large font scale.

## Acceptance criteria

- [x] **AC-1 —** Inspect Home, Levels, Settings and the completion/time-up/pause
      modals in Vietnamese at large font scale; list every truncated/overflowing
      label (screen + key) in the task notes.
- [x] **AC-2 —** Fix each: allow the text container to wrap/grow or shorten the
      `vi` copy where the design needs one line; keep `en`/`vi` key parity and
      meaning, and keep touch targets/accessibility labels intact.
- [x] **AC-3 —** i18n/content tests and all existing tests pass; note the
      before/after check on a booted device/emulator if available.
- [x] **AC-4 —** Gates pass (`format:check`, `typecheck`, `lint`, `test`,
      `test:roadmap`, `test:workflow`, `todo check`,
      `bun audit --audit-level=high`).

## Notes

- Files: `src/app/index.tsx`, `src/app/levels.tsx`, `src/app/settings.tsx`,
  `src/features/gameplay/*.tsx`, `src/i18n/{en,vi}.ts`, `src/i18n/content.ts`.
- Overlaps with the umbrella audit TODO-048; claim separately to keep diffs
  reviewable.
- Inspection at font scale 2.0 (AppText caps at 1.25×) on Redmi 12, Vietnamese UI:
  Home full scroll, Levels all 23 chapters, Settings full scroll, gameplay HUD and
  the pause/time-up/completion modals. Issues found:
  - Home — weekly progress caption (`weekly.progress` + `weekly.badgeHint`,
    `src/app/index.tsx`): ellipsized after "…để nhận…" by `numberOfLines={2}`.
  - Levels — Level 46 card (`LEVEL_NAMES_VI[46]` "Chuẩn bị phòng thí nghiệm",
    `src/app/levels.tsx`): ellipsized to "Chuẩn bị phòng thí ng…" by `numberOfLines={2}`.
  - Settings — backup import modal Check button (`settings.backupCheck`
    "Kiểm tra bản sao lưu" / "Check backup"): ellipsized in the half-width
    `PrimaryButton` single-line label (EN also overflows at large font scale).
  Pause, time-up and completion modals and the level 1 HUD fit without truncation.
- After fix (same device/build/font scale): weekly caption wraps to 3 full lines,
  Level 46 card wraps to 3 full lines, import modal button reads "Kiểm tra" / "Validate"
  with no ellipsis; i18n test added to keep that label ≤ 10 chars per locale.
  Device font scale and animation scales restored after QA.
