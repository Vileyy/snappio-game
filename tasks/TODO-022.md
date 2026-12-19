+++
id = "TODO-022"
title = "Expand twist variety with hidden-silhouette and limited-tray twists"
status = "done"
prio = "P4"
bucket = "Architecture"
area = "Gameplay"
agent = "Vileyy"
commit = "8276a23"
created = "2026-12-17"
updated = "2026-12-19"
+++
# TODO-022 · Expand twist variety with hidden-silhouette and limited-tray twists

## Context

Only 4 of 60 levels have the order twist; the rest are plain drag-and-snap. Competitors
keep variety with hidden objects and limited holding space (e.g. Tidy Nook). Adding one
or two data-driven twists on the existing engine gives existing themes more range without
new art or backend.

## Acceptance criteria

- [x] **AC-1 —** Add a `hidden` twist kind where a level's slot ghost silhouettes are
      hidden (or only shown briefly/after selection), with hint behavior defined and a
      documented list of levels using it (4–6 levels across rooms).
- [x] **AC-2 —** Add a second twist (e.g. limited temporary tray / must clear in batches
      or item covers another) OR a reverse/alternating order variant, implemented as pure
      engine state validation with no FlatBoard fork; invalid drops reject gently as
      mistakes consistent with existing rules.
- [x] **AC-3 —** Scoring/stars/tolerance/hints/i18n (EN + VI) and completion flow remain
      coherent for twist levels; non-twist levels unchanged; docs (`GAME_DESIGN.md`)
      describe each twist.
- [x] **AC-4 —** Pure engine tests cover accept/reject/hint paths for each new twist and
      layout tests confirm every twist level still passes non-overlap/clearance; device
      QA plays one level of each twist.

## Notes

- Keep `levels.ts` data-driven; only extend `Level` type and engine session logic.
- Reuse existing step-by-step hint tip card for twist instructions.
