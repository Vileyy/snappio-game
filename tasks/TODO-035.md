+++
id = "TODO-035"
title = "Add daily goals derived from Daily Tidy and Album progress"
status = "done"
prio = "P4"
bucket = "Architecture"
area = "Retention"
agent = "Vileyy"
commit = "cdfe04b"
created = "2026-12-19"
updated = "2026-12-19"
+++
# TODO-035 · Add daily goals derived from Daily Tidy and Album progress

## Context

Daily Tidy, Album stamps and Achievements show totals, but players get no small
"today" checklist that gives an immediate reason to play. Goals can be derived locally
from existing progress (Daily completion, levels finished, stars earned, snaps) with a
deterministic per-date selection, no energy, currency, backend or notifications.
`TODO-011`/`TODO-018`/`TODO-024` already provide the underlying saved data and codec.

## Acceptance criteria

- [x] **AC-1 —** Define a pure daily-goals generator from the local date and relevant
      progress context with 3 goals per day (e.g. complete today's Daily Tidy, earn 3
      stars on any level, finish N levels or snap N items), deterministic for the same
      date and stable when progress changes during the day; goals auto-complete from
      saved progress/completion events without energy or currency.
- [x] **AC-2 —** Home shows today's goals with progress/checkmarks and a clear empty/
      all-done state; goals reset at local midnight, persisted state is additive/optional
      with defensive old-save codec compatibility, and Reset Progress clears goal state
      consistently with documented rules.
- [x] **AC-3 —** All user-facing strings are added in EN + VI; layouts work with large
      font scale and Reduce Motion; scoring/stars/Daily streak semantics are unchanged;
      no backend, analytics, notifications or new native dependencies.
- [x] **AC-4 —** Pure tests cover deterministic goal selection, progress/completion
      derivation per day, midnight rollover and codec/corrupt/legacy data; docs
      (`GAME_DESIGN.md`) describe goals; device QA completes at least one goal, restarts
      and verifies persisted/cleared state.

## Notes

- Reuse progress counters and daily date-key helpers; never duplicate saved truth that
  can be derived from progress.
