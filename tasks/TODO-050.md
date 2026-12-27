+++
id = "TODO-050"
title = "Make board gameplay playable with TalkBack"
status = "done"
prio = "P4"
bucket = "Architecture"
area = "src/features/gameplay/FlatBoard.tsx"
agent = "Vileyy"
commit = "a39a575"
created = "2026-12-25"
updated = "2026-12-27"
+++
# TODO-050 · Make board gameplay playable with TalkBack

## Context

Board items in `FlatBoard.tsx` are marked `accessible` with
`accessibilityRole="button"`, a localized label and `accessibilityState`, but
they have no `onPress` or `accessibilityActions`. Touch drag is the only way to
place an item, so a TalkBack/screen-reader user can focus items but cannot
complete a level. A non-drag path (activate item → choose/confirm target, or
accessibility actions) should route through the same session evaluation/drop
logic so rules, feedback, hints and scoring stay identical.

## Acceptance criteria

- [x] **AC-1 —** A TalkBack user can select an item and place it on its matching
      target (or another free position) without dragging; correct snaps succeed
      and wrong-target drops give the same feedback/mistake semantics as drag
      drops through the existing engine (`evaluateDrop`/`applyDrop`), with no
      duplicated rules.
- [x] **AC-2 —** Touch/pointer drag behaviour, animations and layout are
      unchanged; new labels/actions exist in both `en` and `vi` locale files
      with no parity gaps.
- [x] **AC-3 —** Logic that can live in the pure engine (target selection /
      placement) is unit-tested (including wrong target, spare/distractor item,
      already-placed item and completion); existing tests stay green.
- [x] **AC-4 —** Verify the flow on a booted device/emulator with TalkBack
      enabled and note the result in the task.
- [x] **AC-5 —** Gates pass (`format:check`, `typecheck`, `lint`, `test`,
      `test:roadmap`, `test:workflow`, `todo check`,
      `bun audit --audit-level=high`).

## Notes

- Keep `src/game/engine/*` pure; React state changes only on discrete events,
  never per drag frame.
- Avoid new dependencies.

## Verification

- Pixel_9 emulator (API 37, TalkBack enabled): an accessibility probe read the
  board item actions (`Place in matching cutout` / `Place in cutout N`),
  activated Pencil -> HUD `1 of 5 items placed`, invoked wrong-target
  `Place in cutout 3` on Notepad -> HUD stayed `1 of 5`, then completed the
  remaining items through matching actions -> completion modal showed
  `NICE WORK!` (not `PERFECT!`), proving the wrong drop counted as a mistake
  through `applyDrop`.
- Physical Redmi 12 (Android 15): touch drag completed Level 1 (5 drags,
  3 stars) with layout and animations unchanged.
