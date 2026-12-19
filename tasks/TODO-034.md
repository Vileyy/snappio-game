+++
id = "TODO-034"
title = "Add a weekly seeded challenge with a short-term goal and badge"
status = "done"
prio = "P4"
bucket = "Architecture"
area = "Retention"
agent = "Vileyy"
commit = "8822cbc"
created = "2026-12-19"
updated = "2026-12-19"
+++
# TODO-034 · Add a weekly seeded challenge with a short-term goal and badge

## Context

Daily Tidy (`TODO-011`), Zen Endless (`TODO-021`), medals and Achievements give
long-term and day-level goals, but there is no shared weekly reason to come back.
A deterministic weekly challenge built from existing themes/items needs no backend,
energy system or notifications: a local week key seeds a small set of trays/levels
with a documented rule, tracked separately in additive progress with a weekly badge.

## Acceptance criteria

- [x] **AC-1 —** Define a pure weekly challenge generator and week key (e.g. local
      `YYYY-Www`/week start): same week produces the same 3 trays/levels from existing
      themes/items, with documented deterministic difficulty/tolerance/timer rules and
      clean rollover when the local week changes; no network or clock inside pure logic.
- [x] **AC-2 —** Home shows the current weekly challenge card with progress (0/3 to 3/3)
      and a play flow through all 3 trays; completion is idempotent per tray/week, persisted
      in an additive optional progress field decoded defensively with old-save
      compatibility, and Reset Progress clears weekly state by documented rules.
- [x] **AC-3 —** Award a weekly badge/sticker or achievement derived from weekly
      completion; Normal stars/records/progression are never modified, completion/Home
      states reflect weekly progress clearly, and EN + VI strings cover all labels.
- [x] **AC-4 —** Pure tests cover deterministic seed/week generation, week rollover,
      idempotent completion, codec migration/corrupt data; docs (`GAME_DESIGN.md`)
      updated; device QA completes at least one weekly tray, restarts and verifies
      persisted weekly progress without corrupting Normal progress.

## Notes

- Derive week deterministically from the local calendar like `daily.ts`; do not add
  push notifications or background work.
