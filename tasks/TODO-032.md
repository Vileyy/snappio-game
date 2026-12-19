+++
id = "TODO-032"
title = "Polish snap and missed-drag feel with stronger juice and feedback"
status = "done"
prio = "P5"
bucket = "Architecture"
area = "Gameplay feedback"
agent = "Vileyy"
commit = "eb96aee"
created = "2026-12-19"
updated = "2026-12-19"
+++
# TODO-032 · Polish snap and missed-drag feel with stronger juice and feedback

## Context

Snaps currently use one fixed sparkle burst plus theme SFX/haptic, and rejected drops
just spring back with a generic wrong sound/haptic; there is little differentiation
between hovering near your own slot, near a wrong slot or empty table. This is the
"feel" casual players notice immediately. The board must stay plain Views + Animated
values in `FlatBoard` (`PanResponder`, no React state per drag frame), respect Reduce
Motion, SFX/haptics/music settings and never alter engine rules, scoring or stars.

## Acceptance criteria

- [x] **AC-1 —** Upgrade the snap payoff (pop scale/bounce, sparkle ring/timing and
      subtle accuracy-based pitch/scale variation) using existing Animated/PanResponder
      patterns, with a static fallback under Reduce Motion and no extra React re-renders
      during drag frames.
- [x] **AC-2 —** Add clear drag proximity feedback: approaching the item's own slot vs a
      wrong slot/empty table produces distinguishable visual cue and/or gentle haptic/SFX,
      and a rejected drop returns/wobbles gently so the next drag is immediately usable;
      engine accept/reject/mistake semantics and star/score results stay unchanged.
- [x] **AC-3 —** Feedback respects the existing SFX/haptics settings through
      `audioManager`/`haptics`, adds no audio calls outside `audioManager`, no new native
      dependency and no per-frame JS loops; interaction targets/accessibility labels
      stay unchanged.
- [x] **AC-4 —** Pure tests cover any new pure helper (proximity/feedback selection or
      accuracy-to-pitch mapping) and edge cases; `GAME_DESIGN.md`/`AUDIO_GUIDE.md`
      describe the feedback rules; device QA checks correct snap, wrong-target drop,
      empty-table drop and Reduce Motion path.

## Notes

- Do not change tolerance, timing, hint cap or mistake accounting; this is presentation
  and feedback only.
