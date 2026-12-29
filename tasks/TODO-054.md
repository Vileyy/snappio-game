+++
id = "TODO-054"
title = "Hide slot silhouettes at rest until an item is picked up or hinted"
status = "done"
prio = "P4"
bucket = "Architecture"
area = "src/features/gameplay/FlatBoard.tsx"
agent = "Vileyy"
commit = "69f51b5"
created = "2026-12-29"
updated = "2026-12-29"
+++
# TODO-054 · Hide slot silhouettes at rest until an item is picked up or hinted

## Context

Players report that the slot ghost silhouettes shown at rest make every level too easy;
they want to search for the matching slot themselves. Today `FlatBoard` renders a faint
item silhouette in every empty slot, except the five `hidden`-twist levels
(14, 34, 50, 59, 68), which reveal only the selected spot or the hinted one.

Change the board so silhouettes are hidden at rest on every level and mode, and appear
only for the item currently picked up/selected and for the hinted slot during a hint.
Hint, order, limited-tray, access assist and save behaviour stay unchanged, and the
existing `hidden` twist data/rules (no spares, challenge exemption) stay intact so level
content and layouts do not shift.

## Acceptance criteria

- [x] **AC-1 —** Every story level and opt-in mode (Daily, Weekly, Endless, Challenge)
      renders no slot silhouette at rest (empty slots stay visually empty apart from
      existing order badges / limited-tray lock cues); picking up/selecting an item
      reveals only that item's own unplaced slot silhouette, and a hint still
      reveals/glows the hinted slot for its duration. Filled slots never show a ghost.
- [x] **AC-2 —** Existing `hidden`-twist levels keep their data and rules unchanged
      (spare-free layout, challenge spare exemption, deterministic layouts), with no
      save schema change; the separately approved proxy bump only updates the
      `node-forge` lockfile entry for the audit advisory.
- [x] **AC-3 —** Default gameplay tip (EN + VI) and affected docs (`GAME_DESIGN.md`,
      `ARCHITECTURE.md`, `ASSET_GUIDE.md`, `TESTING.md`) describe the silhouettes hidden
      at rest / revealed on pickup or hint; unit tests cover the slot-reveal rule
      (empty slot at rest, selected, hinted, filled, unselected neighbours).
- [x] **AC-4 —** Device QA on the Redmi 12 confirms silhouettes are hidden at level
      start, appear for the lifted item and hint, and a level can still be completed;
      all gates pass (`format:check`, `typecheck`, `lint`, `test`, `test:roadmap`,
      `test:workflow`, `todo check`, `bun audit --audit-level=high`).

## Notes

- User feedback: hide the faint slot silhouettes so players find the matching spot
  themselves; pick "hidden at rest, reveal selected item's slot on pickup and on hint".
- Keep `LevelTwist` `hidden` handling for backwards-compatible level data and existing
  tests; the renderer change applies to all levels. The `game.hiddenTip` copy becomes
  the default tip where no twist/spare tip takes priority.
