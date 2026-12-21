+++
id = "TODO-036"
title = "Add distractor tray items so levels can have more objects than slots"
status = "done"
prio = "P6"
bucket = "Architecture"
area = "Gameplay"
agent = "Vileyy"
commit = "bf7e7be"
created = "2026-12-20"
updated = "2026-12-21"
+++
# TODO-036 · Add distractor tray items so levels can have more objects than slots

## Context

Every level today is 1:1 items ↔ slots: `level.items` drives both the target grid
and the scatter (`generateLevelLayout` in `src/game/levels/layout.ts`),
`createSession` sets `totalObjects = level.items.length`, and
`evaluateDrop`/`requestHint`/`computeResult` in `src/game/engine/session.ts`
assume object index `i` belongs to slot `i`. `FlatBoard` renders one draggable
item per `level.items` entry and the HUD shows placed/total.

We want levels that are also about *choosing* the right items — e.g. 6 slots
with 8–10 scattered objects where 2–4 are distractors that fit no slot. The
player must pick which items belong. Existing lookalike/duplicate levels
(TODO-028) and twists (TODO-022, TODO-033) stay unchanged.

Missing: optional extra tray definitions, scatter poses for non-slot objects,
engine rules for distractor drops/hints/completion/score, board rendering and
HUD wording, tests, docs and pilot content.

## Acceptance criteria

- [x] **AC-1 —** Add an optional distractor list (e.g. `distractors?: LevelItemDef[]`)
      to `LevelDef` in `src/types/game.ts`. `generateLevelLayout` produces scatter
      poses for `items.length + distractors.length` objects (up to 10) inside the
      tabletop bounds with no overlap/clearance regression, while targets stay 1:1
      with required `items`. Levels without distractors produce identical layouts
      to today and existing layout tests stay green.
- [x] **AC-2 —** Pure engine (`src/game/engine/session.ts`) handles extra objects:
      unique ids beyond the required indices; dropping a distractor onto any slot
      rejects gently as a mistake; dropping it elsewhere on the table is ignored
      without a mistake; hints only ever point at required unplaced items;
      completion, stars, score, tolerance and `perfect` use required items only;
      existing progress/records stay valid. Distractor levels are explicitly not
      combined with the `hidden` twist in v1 (documented and enforced by tests).
- [x] **AC-3 —** `FlatBoard` renders every tray object (required + distractors) as
      a distinct draggable item using the existing Animated/PanResponder pattern
      (no per-frame React re-renders); HUD shows required progress (e.g. `3/6`)
      plus spare-item count; completion flow/summary is not blocked or miscounted
      by leftover distractors; EN + VI i18n strings cover the new cue, hint and
      reject feedback; accessibility (labels, Reduce Motion, touch targets) and
      board node budget hold; no new art or native dependency.
- [x] **AC-4 —** Pilot 2–3 mid/late levels (e.g. a 6-slot level with 2 extras and
      a 7-slot level with 2 extras) get distractors as data-only entries in
      `levels.ts`; pure engine tests cover accept/reject/ignored/hint/completion
      and edge cases (empty distractors, duplicate labels, distractors with order
      or limited twists); layout tests prove non-overlap for every pilot level;
      `GAME_DESIGN.md` describes the rule; device QA plays one distractor level
      end to end.

## Notes

- Reuse existing item art, the deterministic PRNG in `layout.ts`, and existing
  reject/hint feedback — no new assets, no FlatBoard fork, no new dependency.
- Keep `LevelDef` data-driven; `TODO-037` rolls the rule out across the level
  curve and opt-in modes after this core lands.
