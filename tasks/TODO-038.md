+++
id = "TODO-038"
title = "Explain next-star goals on the completion modal"
status = "done"
prio = "P5"
bucket = "Architecture"
area = "Gameplay"
agent = "Vileyy"
commit = "534ccb7"
created = "2026-12-20"
updated = "2026-12-22"
+++
# TODO-038 · Explain next-star goals on the completion modal

## Context

`CompletionModal` shows stars, score, moves, time, hints and an optional
medal, while `starsForRun` in `src/game/engine/session.ts` defines the rule:
3★ = 0 hints and 0 mistakes; 2★ = 0 hints with ≤1 mistake, or ≤1 hint with 0
mistakes; 1★ otherwise. A 1★ or 2★ run never says why a star was lost or what
one specific thing to improve next time, so players cannot connect mistakes/hints
to stars. Adding a pure tip helper and a calm one-line goal on the completion
modal closes that loop for every mode that uses it.

## Acceptance criteria

- [x] **AC-1 —** Add a pure helper (e.g. `starTip`/`nextStarHint` in
      `src/game/engine/session.ts`) returning a structured tip for any result:
      3★ = keep-perfect tone, 2★ = name the single issue (avoid hints or avoid
      mistakes), 1★ = both issues. Sanitize negative/non-finite inputs and cover
      every branch + all star bands in unit tests; the tip must always agree
      with `starsForRun`.
- [x] **AC-2 —** `CompletionModal` renders the tip for story, Daily, Weekly,
      Endless and Challenge completions with existing design tokens and
      typography, a calm (non-warning) tone on 3★, an accessibility label, no
      extra animation requirement (Reduce Motion safe), and EN + VI strings
      with matching keys.
- [x] **AC-3 —** The tip never contradicts scoring/stars: a table-driven test
      enumerates hints 0–3 × mistakes 0–3 and checks that following the tip
      reaches a higher star band where one is reachable (except 3★);
      `GAME_DESIGN.md` star section mentions the in-modal goal.
- [x] **AC-4 —** Gates pass (`bun run format:check`, `typecheck`, `lint`, `test`
      with coverage on changed pure modules, `test:roadmap`, `test:workflow`,
      `todo check`); device QA checks 1★, 2★ and 3★ completion modals in EN and
      VI without text overflow.

## Notes

- Reuse `starsForRun` thresholds instead of duplicating constants/copy rules.
- No persisted data, no new dependency, no layout changes outside the modal tip.
