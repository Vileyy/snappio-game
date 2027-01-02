+++
id = "TODO-055"
title = "Add step-by-step Level 1 drag tutorial with progress steps"
status = "done"
prio = "P5"
bucket = "Architecture"
area = "Onboarding"
agent = "Vileyy"
commit = "a1a7793"
created = "2027-01-02"
updated = "2027-01-02"
+++
# TODO-055 · Add step-by-step Level 1 drag tutorial with progress steps

## Context

Level 1 currently shows one generic first-run coach bubble ("Pick up an item, then
drag it to its matching slot") that disappears after the first snap (`TutorialCoach`,
`tutorial-placement.ts`). Players asked for a concrete step-by-step walkthrough like
other casual games: step 1/5, 2/5… pointing at the exact item to drag and the cutout
it belongs in.

Upgrade the Level 1 coach into per-item guided steps for fresh profiles: highlight the
current item with a pulsing ring, reveal/glow its matching slot silhouette, animate a
pointer from the item to the slot, and show a progress badge plus localized instruction
naming the item. Advance to the next unplaced item after each successful snap, finish
after the last item, and keep Skip and existing persisted `tutorialSeen` behaviour.

## Acceptance criteria

- [x] **AC-1 —** Fresh profile on Level 1 shows a stepped, non-blocking guide for each
      unplaced item: source item ring, matching slot silhouette/glow, pointer moving
      from item to slot, and a bubble with step progress (`1/5` … `5/5`) and localized
      instruction naming the current item. A successful snap advances to the next
      unplaced item, the last snap ends the guide, and Skip dismisses it immediately.
- [x] **AC-2 —** Step and screen-coordinate math lives in a pure tested module that
      matches `FlatBoard` projection; EN + VI copy parity holds; Reduce Motion renders a
      static ring/pointer without loops; a manual Hint still overrides the guide
      highlight for its duration and the guide resumes afterwards.
- [x] **AC-3 —** Persisted state stays backward compatible: no codec schema change,
      fresh profiles show the guide, legacy/skipped/completed profiles skip it, and
      existing `tutorialSeen` codec tests stay green with new step tests added.
- [x] **AC-4 —** Redmi 12 device QA with a fresh profile confirms the `1/5` → `5/5`
      sequence, highlight follows the right item/slot, Skip and relaunch persistence
      work; `TESTING.md` notes updated and all quality gates pass.

## Notes

- Keep it lightweight: Animated views + existing pure layout data, no new dependency
  and no modal that intercepts drags.
- Level 1 has 5 items with no twist/spares, so the step count is the item count.
- Separately approved `ws` lockfile bump (`201640d`) unblocked the pre-existing `audit`
  CI job; no app/runtime dependency change.
- Device QA evidence: `TESTING.md` · Step-by-step Level 1 tutorial QA (Redmi 12,
  2027-01-02); screenshots `/tmp/tut-*.png`.
