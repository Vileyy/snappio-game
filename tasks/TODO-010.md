+++
id = "TODO-010"
title = "Add a first-run tutorial cue for Level 1"
status = "done"
prio = "P5"
bucket = "Architecture"
area = "Onboarding"
agent = "Vileyy"
commit = "7cc3e95"
created = "2026-12-17"
updated = "2026-12-17"
+++
# TODO-010 · Add a first-run tutorial cue for Level 1

## Context

Level 1 shows the bottom tip "Drag each item to its matching cutout", but a fresh
player gets no explicit first-run guide for dragging or the Hint button. A
lightweight, non-blocking coach cue on Level 1 helps without changing gameplay.

## Acceptance criteria

- [ ] **AC-1 —** A fresh install on Level 1 shows a non-blocking coach cue (e.g.
      animated hand/pointer + "Drag each item into its matching cutout") and a Hint
      callout; it disappears after the first successful snap or a Skip tap.
- [ ] **AC-2 —** Seen state persists across relaunch; existing profiles with saved
      progress skip the cue; missing/corrupt/old persisted data falls back safely
      via `codec.ts` with unit tests.
- [ ] **AC-3 —** The cue never intercepts drags or taps, appears only on Level 1,
      respects Reduce Motion (TODO-009) and works fully offline.
- [ ] **AC-4 —** Verified on the Redmi 12 with a fresh profile (back up/restore real
      progress first); screenshot and `TESTING.md` notes added.

## Notes

- Keep it lightweight: Animated views + persisted flag, no new dependency or modal
  that blocks the first drag.
- Tutorial persists in the existing progress/settings payload only if the codec
  version handling stays backward compatible.
