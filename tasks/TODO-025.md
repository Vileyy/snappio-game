+++
id = "TODO-025"
title = "Soften first time-up with a Relaxed Mode nudge"
status = "done"
prio = "P5"
bucket = "Hardening"
area = "UX"
agent = "Vileyy"
commit = "b974877"
created = "2026-12-17"
updated = "2026-12-19"
+++
# TODO-025 · Soften first time-up with a Relaxed Mode nudge

## Context

External Play reviews of timer-based tidy-up games consistently complain that running out
of time is stressful, especially for first-time players. SNAPPIO defaults to a countdown
with Relaxed Mode hidden in Settings. A gentle post-first-time-up prompt explaining
Relaxed Mode reduces early frustration without changing scoring or defaults.

## Acceptance criteria

- [x] **AC-1 —** On the first Time's Up experience, the modal (or a follow-up line) offers
      a one-tap action to retry the level in Relaxed Mode / enable Relaxed Mode, with a
      clear dismiss option; shown at most once unless the player enables/disables it in
      Settings, and state is persisted defensively.
- [x] **AC-2 —** Taking the nudge enables Relaxed Mode (persisted), retries the current
      level without countdown, and scoring/stars/hints behavior stays identical to the
      existing Relaxed Mode path; declining keeps the timed default.
- [x] **AC-3 —** Copy is translated EN + VI, respects Reduce Motion and large fonts, and
      does not shift HUD/layout or interfere with normal Time Up → Try Again / Home flow.
- [x] **AC-4 —** Pure tests cover the one-time nudge state and codec migration; device QA
      triggers Time Up once, accepts the nudge (Relaxed enabled), and verifies the prompt
      does not appear on the next Time Up after disabling.

## Notes

- Reuse existing TimeUpModal and settings store; additive settings version only if
  needed, with explicit migration and tests.
