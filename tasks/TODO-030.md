+++
id = "TODO-030"
title = "Add time-attack speed medals and escalating Daily/Endless difficulty"
status = "done"
prio = "P3"
bucket = "Architecture"
area = "Gameplay"
agent = "Vileyy"
commit = "35d79e3"
created = "2026-12-17"
updated = "2026-12-19"
+++
# TODO-030 · Add time-attack speed medals and escalating Daily/Endless difficulty

## Context

Best times are already saved but never celebrated, and Daily/Endless modes (TODO-011,
TODO-021) need a difficulty ramp to stay engaging. Time medals give optional extra goals
for skilled players without penalizing relaxed players, and escalating generators keep
daily/endless runs interesting over time.

## Acceptance criteria

- [x] **AC-1 —** Define per-level or formula-based speed medal thresholds (e.g. gold/
      silver based on level's time limit) derived purely from level + result time;
      completion modal and/or Levels card shows earned medal without changing star
      calculation, scoring or Normal progress semantics; old saves load unchanged.
- [x] **AC-2 —** Daily Tidy seeds can scale difficulty by weekday/streak (documented
      tolerance/time/item-count rules) and allow a harder variant toggle where defined;
      Endless trays escalate gradually (item count 5→8, tightening tolerance, optional
      timer tier) with deterministic behavior from the seed.
- [x] **AC-3 —** Pure tests cover medal thresholds, deterministic Daily difficulty per
      date, Endless escalation across many trays and layout/clearance under tighter
      settings; codec/migration tests cover any additive saved fields.
- [x] **AC-4 —** EN + VI strings for medals/difficulty labels; device QA verifies a
      medal appears and persists, plus a Daily and an escalated Endless tray.

## Notes

- Blocked by TODO-011 (Daily) and TODO-021 (Endless) for the second half; medal logic
  can be implemented independently first.
- Keep additions additive and optional; never downgrade saved stars/records.
