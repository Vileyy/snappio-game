+++
id = "TODO-024"
title = "Add achievements and play-stats derived from progress"
status = "done"
prio = "P3"
bucket = "Architecture"
area = "Progression"
agent = "Vileyy"
commit = "44e96f0"
created = "2026-12-17"
updated = "2026-12-19"
+++
# TODO-024 · Add achievements and play-stats derived from progress

## Context

The app tracks best stars/score/moves/time per level but surfaces almost none of it beyond
stars and album stamps. A read-only achievements/stats view gives completionists goals
and makes progress feel rewarding, derivable from existing saved data without a backend
or schema change.

## Acceptance criteria

- [x] **AC-1 —** Define 8–12 pure achievements (e.g. first snap, 3-star a room, finish a
      room without hints, complete all 20 stamps, snap 100 items, finish 10/30/60 levels,
      beat a best time) derived only from existing progress/stats (add counters to
      progress additively if needed, with codec tests).
- [x] **AC-2 —** A read-only Achievements/Stats screen reachable from Home or Album (or a
      section inside Album) shows unlocked/locked achievements with dates where stored and
      summary stats (levels done, total stars, perfect rooms, hints/mistakes totals or
      similar); EN + VI strings, empty/locked states clear.
- [x] **AC-3 —** Unlock notifications do not interrupt gameplay or require new native
      deps; Reset Progress clears achievement/stats state consistently with documented
      rules; old saves load unchanged.
- [x] **AC-4 —** Pure tests cover each achievement derivation and codec round-trip; device
      QA verifies a newly unlocked achievement appears and survives relaunch.

## Notes

- Derive from `ProgressData` where possible; extend `recordLevelResult` only if required.
- Do not add analytics or remote calls.
