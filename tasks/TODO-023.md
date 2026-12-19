+++
id = "TODO-023"
title = "Give stars a long-term use with unlockable tray palettes and stickers"
status = "done"
prio = "P4"
bucket = "Architecture"
area = "Progression"
agent = "Vileyy"
commit = "4172f89"
created = "2026-12-17"
updated = "2026-12-19"
+++
# TODO-023 · Give stars a long-term use with unlockable tray palettes and stickers

## Context

Stars currently only show totals; there is nothing to spend them on and no reward after
3-starring rooms. Competitors use cosmetic progression to retain players. Unlockable
tray/background palettes and album stickers can be derived from/recorded in local
progress with no ads, purchases or backend.

## Acceptance criteria

- [x] **AC-1 —** Define a small catalog of unlockables (e.g. 4–6 tray palettes or album
      stickers) with star thresholds or room/star milestones; unlocking is automatic via
      pure selector logic from saved progress, no currency grind.
- [x] **AC-2 —** Players can choose an unlocked palette/sticker in a tidy UI (e.g. from
      Tidy Album or Settings → Appearance) and the choice persists; locked items show
      their requirement and locked state, and Reset Progress re-locks them while keeping
      settings consistent with documented rules.
- [x] **AC-3 —** Chosen palette visibly applies to the board trace/tray or album without
      breaking contrast, Reduce Motion or large-font layouts; no new native dependency.
- [x] **AC-4 —** Pure tests cover unlock derivation, selection persistence and codec
      migration (old saves load unchanged); EN + VI strings added; device QA toggles a
      palette, restarts app, and checks locked state after Reset Progress.

## Notes

- Prefer additive versioned progress fields through the defensive codec, or derive
  purely from existing stars/level completion if persistence can be avoided.
