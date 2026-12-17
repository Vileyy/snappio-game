+++
id = "TODO-018"
title = "Add Tidy Album with room stamps and theme blurbs"
status = "done"
prio = "P5"
bucket = "Architecture"
area = "Retention"
agent = "Vileyy"
commit = "02ad788"
created = "2026-12-17"
updated = "2026-12-17"
+++
# TODO-018 · Add Tidy Album with room stamps and theme blurbs

## Context

Completing a level only bumps progress/stars; 60 levels end with no keepsake of
the 20 rooms. Competitors like A Little to the Left (daily tidy / completions) and
Perfect Tidy / Oops! Tidy Up lean on collection-style progress (rooms, albums,
stamps) to make finished puzzles feel rewarding and to give players a reason to
earn all 3 stars. Each of Snappio's 20 themes already has a name in `themes.ts`
but no short room description or displayed collection entry.

A lightweight "Tidy Album" screen derived purely from existing progress (completing
all 3 levels of a theme awards that room's stamp) adds a collection loop with no
new persistence, no backend and no new art dependency beyond optional simple
generated stamps.

## Acceptance criteria

- [x] **AC-1 —** A pure helper derives 20 album entries from existing progress
      (theme id/name, short blurb, levels done 0–3, stars, stamp earned when 3/3
      completed with ≥1 star each, next locked room preview); unit tests cover
      empty/partial/complete/corrupt progress.
- [x] **AC-2 —** A Tidy Album screen (reachable from Home via a clear button/row)
      lists the 20 rooms with name + blurb + stars and shows a distinct stamp/medal
      for completed rooms, a dimmed state for in-progress/locked rooms; empty state
      explains how to earn the first stamp.
- [x] **AC-3 —** No progress/settings schema change and no new native dependency;
      existing saved progress loads unchanged; layout works at font scale 1.5 and
      respects Reduce Motion for stamp animations.
- [x] **AC-4 —** Pure tests pass; Redmi 12 QA with real progress (backed up/restored)
      shows the right earned/in-progress stamps, completing all 3 levels of Study
      Desk awards the Study Desk stamp; screenshots + `TESTING.md` notes; store
      copy/doc updated to mention collecting room stamps.

## Notes

- Stamps can be typographic/shape badges via Views + theme palette (no binary art
  required); if an asset is generated, follow `scripts/generate-icons.py` style.
- Keep the screen read-only over progress (reset progress clears stamps naturally).

## Implementation notes (2026-12-17)

- `src/game/album.ts` exposes pure `buildAlbum(progress)` and
  `summarizeAlbum(entries)`: 20 entries derived from `THEMES` for 3 levels (0–3 done,
  0–9 clamped stars), short theme blurbs, stamp only when all 3 levels are completed
  with ≥1 star each; next un-stamped theme tracked. 6 unit tests cover empty, partial,
  complete, corrupt progress and star clamping. No schema/storage change.
- `src/app/album.tsx` is a read-only `FlatList` route (registered in
  `src/app/_layout.tsx`); Home shows the stamp count and opens `/album`. Earned rooms
  get a solid seal/check, in-progress rooms a dashed progress ring + `IN PROGRESS`,
  locked rooms are dimmed; empty and complete states have explanatory copy. No stamp
  animations (Reduce Motion safe); title row wraps at font scale 1.5.
- Redmi 12 QA: real progress after finishing all 3 Study Desk levels → Home
  `Tidy Album · 1/20 stamps`, Album Study Desk `STAMPED · 3/3 LEVELS · ★ 9/9` with
  Bedroom `NEXT` and locked rooms dimmed; empty fixture showed the explanatory empty
  state; partial fixture (levels 1–4) showed Bedroom `IN PROGRESS · 1/3`; font scale
  1.5 rendered without clipping. Real progress restored. Store copy (`STORE_LISTING.md`)
  and docs updated; QA notes in `TESTING.md`.
