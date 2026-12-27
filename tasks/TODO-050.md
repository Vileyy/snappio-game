+++
id = "TODO-050"
title = "Make board gameplay playable with TalkBack"
status = "wip"
prio = "P4"
bucket = "Architecture"
area = "src/features/gameplay/FlatBoard.tsx"
agent = "Vileyy"
commit = "WIP"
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

- [ ] **AC-1 —** A TalkBack user can select an item and place it on its matching
      target (or another free position) without dragging; correct snaps succeed
      and wrong-target drops give the same feedback/mistake semantics as drag
      drops through the existing engine (`evaluateDrop`/`applyDrop`), with no
      duplicated rules.
- [ ] **AC-2 —** Touch/pointer drag behaviour, animations and layout are
      unchanged; new labels/actions exist in both `en` and `vi` locale files
      with no parity gaps.
- [ ] **AC-3 —** Logic that can live in the pure engine (target selection /
      placement) is unit-tested (including wrong target, spare/distractor item,
      already-placed item and completion); existing tests stay green.
- [ ] **AC-4 —** Verify the flow on a booted device/emulator with TalkBack
      enabled and note the result in the task.
- [ ] **AC-5 —** Gates pass (`format:check`, `typecheck`, `lint`, `test`,
      `test:roadmap`, `test:workflow`, `todo check`,
      `bun audit --audit-level=high`).

## Notes

- Keep `src/game/engine/*` pure; React state changes only on discrete events,
  never per drag frame.
- Avoid new dependencies.
