+++
id = "TODO-029"
title = "Rebalance late-game difficulty curve levels 31–60"
status = "done"
prio = "P5"
bucket = "Architecture"
area = "Content"
agent = "Vileyy"
commit = "1069f0b"
created = "2026-12-17"
updated = "2026-12-19"
+++
# TODO-029 · Rebalance late-game difficulty curve levels 31–60

## Context

Late levels only tighten snap tolerance 0.56→0.41 and the timer floors at 45 s; with 8
items and clear silhouettes this feels easy for many players. A documented rebalance of
31–60 raises the challenge ceiling step by step without making early levels harder.

## Acceptance criteria

- [x] **AC-1 —** Rebalance tolerance curve for 31–60 (e.g. 0.56 → ~0.32, step size
      documented) and timer floor (e.g. 45 s → 35 s or level-scaled) in pure helpers,
      keeping level 1–30 values unchanged; verify board clearance/overlap remains valid
      at the tightest tolerance.
- [x] **AC-2 —** Add order-twist (or other existing twist) levels to a few more late
      rooms (documented count/placement) and ensure hints/order badge UI/i18n still
      read correctly; no engine fork or new twist kind required.
- [x] **AC-3 —** Pure tests cover `timeLimitMs`, tolerance helper values at boundaries
      (levels 1, 30, 31, 60), star/score sanity at tighter tolerance, and layout tests
      for every changed level; `GAME_DESIGN.md` curve table updated.
- [x] **AC-4 —** Device QA plays early (1, 30) and late (31, 60) levels in Normal and
      Relaxed, confirms difficulty feels fair and no timer/tolerance regressions.

## Notes

- Pure data + helper math; no new art or native dependency. Depends on TODO-027
  semantics for mistakes/stars if done together.
