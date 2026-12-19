+++
id = "TODO-026"
title = "Add optional Hard Challenge mode with tighter snap, shorter timer and limited hints"
status = "done"
prio = "P4"
bucket = "Architecture"
area = "Gameplay"
agent = "Vileyy"
commit = "86011ef"
created = "2026-12-17"
updated = "2026-12-19"
+++
# TODO-026 · Add optional Hard Challenge mode with tighter snap, shorter timer and limited hints

## Context

Players report the default game feels too easy: tolerance 0.41–0.62, generous timers
(90→45 s) and unlimited hints. A separate optional Challenge mode gives experienced
players a real test while Normal/Relaxed stay unchanged for everyone else.

## Acceptance criteria

- [x] **AC-1 —** Settings (or Levels header) has an opt-in Challenge mode toggle
      (off by default, persisted defensively). Challenge shrinks snap tolerance by a
      documented factor (e.g. ×0.7 with a floor), shortens the timer by a documented
      factor/floor (e.g. ×0.75, floor 30 s) and caps hints per level (e.g. 2).
- [x] **AC-2 —** Hints beyond the cap are rejected with a clear message (EN + VI) and
      do not count; Relaxed Mode is unavailable/forced off while Challenge is on, and
      toggling modes mid-level is either blocked or documented; Normal/Relaxed
      behavior and the existing 60-level progression are unaffected.
- [x] **AC-3 —** Challenge results are stored without corrupting Normal stars/records
      (separate namespace or additive fields with versioned defensive codec and old-save
      compatibility tests); Album, Home totals and completion modal clearly reflect
      Challenge state without breaking Normal layouts.
- [x] **AC-4 —** Pure tests cover tolerance/timer/hint-cap helpers per level, star/score
      outcomes under Challenge, codec migration; device QA completes one early and one
      late level in Challenge and verifies Normal progress untouched.

## Notes

- Keep all modifiers pure functions of `(level, mode)` so engine remains pure/tested.
- Reuse settings store; additive settings version with migration if new persisted field.
