+++
id = "TODO-033"
title = "Add an optional limited-tray twist for Challenge, Daily and Endless"
status = "done"
prio = "P4"
bucket = "Architecture"
area = "Gameplay"
agent = "Vileyy"
commit = "4492412"
created = "2026-12-19"
updated = "2026-12-19"
+++
# TODO-033 · Add an optional limited-tray twist for Challenge, Daily and Endless

## Context

Twists (`order`, `reverse`, `hidden`) already add variety to story levels, and
Challenge mode / Daily Tidy / Zen Endless have their own difficulty scaling
(`TODO-022`, `TODO-026`, `TODO-030`). A "limited tray" rule — only a small batch of
target slots is open at a time until those items are cleared — is a data-driven way to
add optional depth for experienced players without touching Normal/Relaxed story flow.

## Acceptance criteria

- [x] **AC-1 —** Add a pure `limited` twist kind (e.g. `{ kind: 'limited', capacity }`)
      to the `LevelDef`/session engine: only `capacity` target slots are active at once,
      clearing the batch opens the next slots, and drops on locked slots reject gently as
      mistakes consistent with existing rejection/hint rules; `FlatBoard` shows locked vs
      open slots/states without a board fork and uses existing design tokens.
- [x] **AC-2 —** Enable the twist only in opt-in modes with documented deterministic
      rules (e.g. Challenge on selected late levels, Daily hard variant/streak tiers,
      escalated Endless trays) — Normal and Relaxed story behavior is unchanged and
      verified; selected levels/trays remain deterministic from date/seed.
- [x] **AC-3 —** EN + VI strings cover the limited-tray tip/hint/locked feedback,
      scoring/stars/completion/tolerance remain coherent, Reduce Motion/accessibility
      work, and no new native dependency or backend is added.
- [x] **AC-4 —** Pure engine tests cover accept/reject/hint/batch transitions and edge
      cases (capacity 1, fewer remaining items, invalid twist data); layout/clearance
      tests cover every generated limited-tray level/tray; docs (`GAME_DESIGN.md`)
      describe the twist and device QA plays one limited-tray level in each applicable
      mode without breaking Normal/Relaxed layouts.

## Notes

- Reuse `TODO-022` twist data shape and existing hint card; avoid new art/assets.
