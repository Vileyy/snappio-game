+++
id = "TODO-051"
title = "Raise interactive touch targets to at least 44dp"
status = "wip"
prio = "P3"
bucket = "Hardening"
area = "src/app, src/components"
agent = "Vileyy"
commit = "WIP"
created = "2026-12-25"
updated = "2026-12-28"
+++
# TODO-051 · Raise interactive touch targets to at least 44dp

## Context

The accessibility rule is touch targets ≥ 44dp, but some controls are smaller:
e.g. Settings `trackOption` pills are `minHeight: 42` (`src/app/settings.tsx`),
and not every `Pressable`/`RoundButton`/toggle has been audited against the
44×44dp minimum. This is a quick, low-risk pass to enforce the minimum
consistently.

## Acceptance criteria

- [ ] **AC-1 —** Audit every interactive control across `src/app` and
      `src/components` (buttons, pills, toggles, level cards, nav items, modal
      actions) and record the list in the task notes; bring anything under
      44×44dp effective target up to at least 44dp using `minHeight`/`minWidth`
      or `hitSlop`.
- [ ] **AC-2 —** `trackOption` in Settings is fixed; visual layout/spacing keeps
      the existing design tokens and no control overlaps a neighbour's target.
- [ ] **AC-3 —** Gates pass (`format:check`, `typecheck`, `lint`, `test`,
      `test:roadmap`, `test:workflow`, `todo check`,
      `bun audit --audit-level=high`).

## Notes

- Files: `src/app/*.tsx`, `src/components/common/*.tsx`.
- Prefer `hitSlop` where increasing min height would break a compact row.
