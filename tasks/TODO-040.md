+++
id = "TODO-040"
title = "Add optional Gentle Snap tolerance assist setting"
status = "done"
prio = "P4"
bucket = "Architecture"
area = "Accessibility"
agent = "Vileyy"
commit = "4e5869c"
created = "2026-12-20"
updated = "2026-12-22"
+++
# TODO-040 · Add optional Gentle Snap tolerance assist setting

## Context

Relaxed Mode removes the countdown, but drop tolerance still tightens down to
0.32 in late levels (`toleranceForLevel` in `levels.ts`) and Challenge
multiplies it further (×0.7 in `src/game/challenge.ts`). Players with limited
motor precision or vision may still fail drops even with no timer. An opt-in
"Gentle Snap" setting (default off) that widens drop tolerance for Normal and
Relaxed story play adds an accessibility path without changing scoring, stars
or timer rules.

## Acceptance criteria

- [x] **AC-1 —** Add an additive `SettingsData` flag (e.g. `gentleSnap?: boolean`,
      default `false`) parsed defensively in `codec.ts` so existing settings load
      unchanged; Settings → Play gets a toggle using the existing `ToggleSwitch`
      with EN + VI labels, helper text and accessibility label.
- [x] **AC-2 —** A pure helper derives effective tolerance from level tolerance
      + assist (e.g. ×1.25, clamped to a safe cap) and is used consistently by
      engine drop validation (`evaluateDrop`/`applyDrop`) and FlatBoard drag
      proximity/tolerance (`dragProximity`, passed tolerance); accuracy stays
      computed against the effective tolerance. Assist applies only to story
      Normal/Relaxed play; Challenge, Daily, Weekly and Endless ignore it
      (documented and tested).
- [x] **AC-3 —** Unit tests cover effective tolerance (assist off unchanged,
      multiplier/cap, invalid values), accept/reject boundary drops with and
      without assist, FlatBoard proximity parity, settings codec back-compat,
      and mode exclusions (no assist in Challenge/Daily/Weekly/Endless).
- [x] **AC-4 —** `GAME_DESIGN.md` + `README.md` settings docs describe the
      assist and exclusions; gates pass (`format:check`, `typecheck`, `lint`,
      `test` with coverage on changed modules, `test:roadmap`, `test:workflow`,
      `todo check`); device QA toggles it and plays one late tight-tolerance
      level confirming drops accept more forgivingly with stars/hints unchanged.

## Notes

- Do not change existing tolerance curves for players who leave the toggle off;
  no new dependency or native code.
- Reuse the existing Settings toggle patterns and theme tokens.
