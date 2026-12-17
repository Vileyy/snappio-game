+++
id = "TODO-020"
title = "Add special twist levels for variety within drag-snap"
status = "done"
prio = "P4"
bucket = "Architecture"
area = "Content"
agent = "Vileyy"
commit = "02ad788"
created = "2026-12-17"
updated = "2026-12-17"
+++
# TODO-020 · Add special twist levels for variety within drag-snap

## Context

All 60 levels currently use the same rule: drag each item to its matching cutout
within tolerance before the timer ends; only item count, theme art, tolerance and
time vary. Similar puzzle games keep players engaged by introducing periodic
rule twists (occluded/partial silhouettes, rotated shapes, order constraints,
bonus targets) while reusing the same core interaction. Snappio's data-driven
levels and pure session/layout engine make it cheap to add a few optional level
modifiers without breaking the flat 2D board or the 8-item budget.

## Acceptance criteria

- [x] **AC-1 —** Define a small typed `LevelTwist` (or optional per-level flags)
      supported by the pure engine, e.g. one of: silhouette-only slots for N items,
      rotated item poses snapped at any rotation, or a bonus "tidy extra" item —
      pick 1–2 twists that reuse existing art and engine math and document rules.
- [x] **AC-2 —** At least 4 existing levels across different themes (or new
      numbered levels if total changes) are marked with twists, with tutorial-free
      visual cues and hint/tolerance behavior defined; non-twist levels are
      unchanged.
- [x] **AC-3 —** Pure engine/layout tests cover each twist (acceptance/rejection,
      scoring, hints, completion, deterministic layout) and assert all 60 level
      definitions remain valid; typecheck/lint/tests pass.
- [x] **AC-4 —** Redmi 12 QA plays one twist level start-to-finish (snap, wrong
      drop, hint, pause, completion) with no overlap/clipping; docs
      (`GAME_DESIGN.md`) describe twists; store copy avoids promising unbuilt modes.

## Notes

- Keep FlatBoard's View+Image board budget and one-node-per-item approach; no new
  physics/GL/renderer dependency.
- Do not change the default drag-snap feel or existing level ids; if new levels are
  needed, coordinate with TODO-014.

## Implementation notes (2026-12-17)

- Chosen twist: `LevelTwist = { kind: 'order' }` (typed optional `twist` on
  `LevelDef`). Slots must be filled in order 1→N. `session.ts` adds `isOrderTwist`,
  `nextOrderIndex`; `evaluateDrop` rejects an out-of-order own-target drop as a
  mistake; `requestHint(state, preferred, ordered)` returns the next required item
  and slot. Unit tests cover acceptance, out-of-order rejection, ordered hints,
  completion/scoring and valid twist content; existing deterministic layout tests
  still pass for all 60 levels.
- Four existing levels across different themes carry the twist: Level 16 Travel
  Packing, 26 Toy Room, 37 Café Counter, 46 Science Lab. Other 56 levels are
  unchanged. `FlatBoard.tsx` draws numbered slot badges for unfilled slots; gameplay
  shows the tip "Snap items in order 1 → N" and ordered hints say
  "Next up: the <item> goes in slot N".
- Redmi 12 QA on Level 16 (5 items): badges 1–5 + tip visible without overlap; hint
  1 "Next up: the passport goes in slot 1"; out-of-order Camera→slot 2 rejected
  (progress stayed 0/5); Passport→slot 1 accepted (1/5); hint 2 "Next up: the camera
  goes in slot 2"; pause/resume kept 1/5; remaining items completed the level —
  3★, score 492, 6 moves (one rejected mistake), 1:14, 2 hints. No clipping. Docs
  updated in `GAME_DESIGN.md`; QA notes/screenshots in `TESTING.md`; store copy lists
  "special order-twist levels" but no unbuilt modes.
