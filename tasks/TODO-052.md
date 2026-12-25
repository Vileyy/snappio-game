+++
id = "TODO-052"
title = "Fix Vietnamese long strings and large font overflow on main screens"
status = "wip"
prio = "P3"
bucket = "Correctness"
area = "src/app, src/i18n"
agent = "Vileyy"
commit = "WIP"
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

- [ ] **AC-1 —** Inspect Home, Levels, Settings and the completion/time-up/pause
      modals in Vietnamese at large font scale; list every truncated/overflowing
      label (screen + key) in the task notes.
- [ ] **AC-2 —** Fix each: allow the text container to wrap/grow or shorten the
      `vi` copy where the design needs one line; keep `en`/`vi` key parity and
      meaning, and keep touch targets/accessibility labels intact.
- [ ] **AC-3 —** i18n/content tests and all existing tests pass; note the
      before/after check on a booted device/emulator if available.
- [ ] **AC-4 —** Gates pass (`format:check`, `typecheck`, `lint`, `test`,
      `test:roadmap`, `test:workflow`, `todo check`,
      `bun audit --audit-level=high`).

## Notes

- Files: `src/app/index.tsx`, `src/app/levels.tsx`, `src/app/settings.tsx`,
  `src/features/gameplay/*.tsx`, `src/i18n/{en,vi}.ts`, `src/i18n/content.ts`.
- Overlaps with the umbrella audit TODO-048; claim separately to keep diffs
  reviewable.
