+++
id = "TODO-046"
title = "Retire empty item-assets test placeholder and refresh TESTING counts"
status = "done"
prio = "P3"
bucket = "Cleanup"
area = "src/game/__tests__, TESTING.md"
agent = "Vileyy"
commit = "9283e9d"
created = "2026-12-25"
updated = "2026-12-28"
+++
# TODO-046 · Retire empty item-assets test placeholder and refresh TESTING counts

## Context

`src/game/__tests__/item-assets.test.ts` is an empty file with 0 tests. `bun test`
still counts it as a 30th test file, and `TESTING.md` §2 documents it as an empty
placeholder, including the awkward 270 tests / 30 files arithmetic. Asset coverage is
already enforced elsewhere: `ITEM_ASSETS` is typed `Record<ItemId, number>` so every
item id needs a require entry at compile time, and `layout.test.ts` checks every item
has an art asset on disk. The placeholder adds no protection; either delete it or
replace it with a real parity check (e.g. runtime `ITEM_IDS` ↔ `ITEM_ASSETS` keys and
require targets existing on disk).

## Acceptance criteria

- [x] **AC-1 —** Remove the empty placeholder (or implement a real parity test);
      `bun test` no longer reports a 0-test file.
- [x] **AC-2 —** Update `TESTING.md` §2 header, the file's table row/removal, total
      file count, and the quoted "current result" block so every number matches a
      fresh `bun test` run exactly.
- [x] **AC-3 —** Gates pass (`format:check`, `typecheck`, `lint`, `test`,
      `test:roadmap`, `test:workflow`, `todo check`,
      `bun audit --audit-level=high`).

## Notes

- Files: `src/game/__tests__/item-assets.test.ts`, `TESTING.md`.
- Deleting is preferred unless a concrete runtime failure mode is found that the
  type system and existing tests cannot cover.
