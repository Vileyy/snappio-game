+++
id = "TODO-011"
title = "Add Daily Tidy seeded challenge with streak"
status = "done"
prio = "P4"
bucket = "Architecture"
area = "Gameplay"
agent = "Vileyy"
commit = "52fd2a2"
created = "2026-12-17"
updated = "2026-12-17"
+++
# TODO-011 · Add Daily Tidy seeded challenge with streak

## Context

After finishing the 60 levels there is no reason to reopen the offline app. A
date-seeded Daily Tidy challenge adds a retention loop with no backend, reusing the
existing level layout generator, pure engine and FlatBoard renderer.

## Acceptance criteria

- [x] **AC-1 —** Home shows a Daily Tidy card with today's completion state; tapping
      opens a deterministic level seeded from the local `YYYY-MM-DD` date using the
      existing item/theme pool (fixed item count, timer and tolerance documented).
- [x] **AC-2 —** Completing shows the result and updates a daily streak; revisiting
      the same day shows completed; the next local day produces a fresh deterministic
      level; everything works offline.
- [x] **AC-3 —** Daily state is persisted separately from the 60-level progress in a
      versioned defensive codec; Reset Progress behavior is defined/documented and
      existing saved progress loads unchanged.
- [x] **AC-4 —** Pure tests cover deterministic per-date generation, unique daily
      layout ids, non-overlap/clearance, streak + day rollover and corrupt storage;
      Redmi 12 QA covers same-day completion and a second date (mock clock or
      temporary storage edit).

## Notes

- Keep date math pure/testable (inject "today" into generator/store helper).
- Do not change main-level scoring or unlock rules.
