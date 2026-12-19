+++
id = "TODO-027"
title = "Tighten star and hint rules and count empty-table drops as mistakes"
status = "done"
prio = "P5"
bucket = "Correctness"
area = "Scoring"
agent = "Vileyy"
commit = "835bd51"
created = "2026-12-17"
updated = "2026-12-19"
+++
# TODO-027 · Tighten star and hint rules and count empty-table drops as mistakes

## Context

Current rules make 3 stars easy to secure: any number of hints still allows 2 stars and
2 mistakes still allow 2 stars, and dropping an item on empty table only bumps moves.
Tightening star tiers and counting empty drops as mistakes makes stars meaningful again
and rewards careful play, without adding new controls.

## Acceptance criteria

- [x] **AC-1 —** Document and implement tightened star thresholds, e.g. 3★ = 0 hints and
      0 mistakes (including empty-table drops); 2★ = 0 hints and ≤1 mistake, or ≤1 hint
      and 0 mistakes; 1★ = completed otherwise. Exact table must be encoded in pure
      engine and reflected in docs.
- [x] **AC-2 —** Dropping on empty table counts as a mistake (and still increments moves)
      consistently in session state, score and star calculation; wrong-target and
      ignored/invalid drops keep current defined behavior; order-twist out-of-order
      rejection still counts as one mistake as before.
- [x] **AC-3 —** Score formula stays coherent with existing minimum/accuracy/hint/mistake
      terms and is covered by pure tests for boundary cases (0/1 hints, 0/1/2/3
      mistakes, empty drops, best-star merge never downgrades saved stars).
- [x] **AC-4 —** `GAME_DESIGN.md` scoring/stars section and any tests/fixtures updated;
      device QA verifies empty drop shows mistake feedback and prevents 3★.

## Notes

- Pure engine change in `src/game/engine/session.ts`; check `progression.ts` merge tests.
- Consider existing users' saved stars: only new runs use new rules; never downgrade.
