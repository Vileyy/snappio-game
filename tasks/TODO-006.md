+++
id = "TODO-006"
title = "Add a consistency test for level counts, level names and store copy"
status = "done"
prio = "P6"
bucket = "Prevention"
area = "Tests"
agent = "Vileyy"
commit = "6d4f00c"
created = "2026-12-17"
updated = "2026-12-17"
+++
# TODO-006 · Add a consistency test for level counts, level names and store copy

## Context

Hand-maintained docs and store copy drifted silently during the 60-level expansion:
`store/STORE_LISTING.md` still advertises 30 puzzles / 10 rooms, `GAME_DESIGN.md`
has the wrong Level 2 name, and `scripts/generate-store-assets.py` still renders
"30 cozy organizing puzzles". A small pure test can catch this class of drift.

## Acceptance criteria

- [x] **AC-1 —** New bun test under `src/game/` reads the docs/script and asserts:
      `STORE_LISTING.md` copy and `RELEASE_CHECKLIST.md` copy blocks match
      `TOTAL_LEVELS` (60) and the theme count (20); `GAME_DESIGN.md` theme rows
      match `THEMES`/`LEVELS` names; the feature-graphic string in
      `generate-store-assets.py` matches `TOTAL_LEVELS`.
- [x] **AC-2 —** Parsing is scoped to copy blocks and markdown table rows so
      headings like "Title (30 chars max)" or unrelated numbers do not trigger
      false positives; the test runs offline in `bun test`.
- [x] **AC-3 —** The test fails against the current stale docs/script (before
      TODO-003/TODO-005) and passes after those fixes.
- [x] **AC-4 —** No production code change; test is picked up by default `bun test`.

## Notes

- Depends on TODO-003 and TODO-005; land once copy/docs are fixed.
- Read constants from `constants.ts`/`themes.ts` instead of duplicating numbers.
