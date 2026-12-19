+++
id = "TODO-028"
title = "Add lookalike and duplicate-item difficulty levels"
status = "done"
prio = "P5"
bucket = "Architecture"
area = "Content"
agent = "Vileyy"
commit = "df64e63"
created = "2026-12-17"
updated = "2026-12-19"
+++
# TODO-028 · Add lookalike and duplicate-item difficulty levels

## Context

Levels currently use visually distinct items with one target each, so matching is mostly
visual recognition. Adding levels with lookalike pairs (pen/pencil, book/openBook, plate/
bowl) and duplicate identical items assigned to different slots makes players slow down
and remember positions, at near-zero engineering cost (data + slot mapping already
supports duplicate art ids).

## Acceptance criteria

- [x] **AC-1 —** Identify 4–6 levels across rooms where difficulty warrants it (late
      rooms or selected mid-game) and update them with 1–2 lookalike pairs and/or a
      duplicate-item pair (two same `model` items with distinct labels/slots); existing
      non-target levels stay unchanged.
- [x] **AC-2 —** Duplicate items still render distinct drag objects and map to distinct
      targets in layout/session without collisions; hints/labels disambiguate them so a
      player is never stuck with identical labels pointing to two slots (e.g. numbered
      or differentiated labels, EN + VI).
- [x] **AC-3 —** Scoring/tolerance/twist behavior stays consistent; layout tests prove
      no overlap/clearance regressions and item art coverage for all modified levels.
- [x] **AC-4 —** `GAME_DESIGN.md` level table reflects changed items; store copy still
      true (60 levels/20 rooms); device QA plays one lookalike and one duplicate level.

## Notes

- Prefer data-only edits in `src/game/levels/levels.ts`; only extend types if duplicate
  labels need explicit idle names.
