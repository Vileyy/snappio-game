+++
id = "TODO-016"
title = "Add optional Relaxed Mode without the countdown"
status = "done"
prio = "P7"
bucket = "Architecture"
area = "Gameplay"
agent = "Vileyy"
commit = "02ad788"
created = "2026-12-17"
updated = "2026-12-17"
+++
# TODO-016 · Add optional Relaxed Mode without the countdown

## Context

Every level currently runs a hard countdown (`timeLimitMs`: 90 s on Level 1, −1 s
per level, floored at 45 s) and `game/[id].tsx` expires the session into the
time-up modal. Cozy competitors that rank in the same Play Store searches
(A Little to the Left, Oops! Tidy Up, Room Tidy) let players organize at their
own pace with no clock; Snappio has no way to turn the timer off, which turns
away the most relaxation-seeking players.

A Settings toggle (`relaxedMode`, default off to keep current behaviour) should
disable countdown expiry while keeping scoring, hints, mistakes and stars
unchanged — score/stars never depend on time, only `bestTimeMs` is recorded.

## Acceptance criteria

- [x] **AC-1 —** Settings shows a "Relaxed mode — no countdown" toggle; it persists
      in `SettingsData` via `codec.ts` and existing saved settings keep their
      current values (old version payloads migrate/default safely, unit tested).
- [x] **AC-2 —** When on, gameplay never expires the session or shows the time-up
      modal; the HUD replaces the countdown pill with a calm elapsed/remaining-items
      indicator, and completion stars/score/hints behave exactly as before.
- [x] **AC-3 —** Pure engine tests cover relaxed session expiry (no-op vs current
      failure) and settings round-trip/migration; `typecheck`, `lint`, `bun test`
      pass.
- [x] **AC-4 —** Redmi 12 QA: Level 1 left idle past 90 s stays playable and can
      still be completed; toggling back on restores countdown + time-up modal and
      the choice survives kill/relaunch; real progress backed up/restored; results
      noted in `TESTING.md`.

## Notes

- Touch points: `src/game/engine/session.ts`, `src/app/game/[id].tsx`,
  `src/features/gameplay/CountdownPill.tsx`, settings store/screen, persistence
  codec (`SETTINGS_VERSION` handling), `TESTING.md`.
- Must not change default timed behaviour or star thresholds.

## Implementation notes (2026-12-17)

- `SettingsData.relaxedMode` defaults to `false`; `SETTINGS_VERSION` is now 2.
  `parseSettings` accepts v1 (fills `relaxedMode: false`, preserves other saved values)
  and v2, and rejects unknown versions. Settings → Play has the "Relaxed mode — no
  countdown" switch.
- Gameplay: `expireSession(state, true)` is a no-op and `handleTimeout` returns early;
  the HUD renders a `{remaining} to go` pill instead of `CountdownPill`. Scoring,
  stars, hints and mistakes are unchanged (time is only recorded as `bestTimeMs`).
- Unit coverage: `codec.test.ts` (v2 round-trip, v1→v2 migration, corrupt defaults) and
  `session.test.ts` (relaxed expiry no-op, timed expiry still fails, completion scoring
  parity).
- Redmi 12 release QA: relaxed on Level 1 showed `5 to go` (no `1:30`), stayed playable
  after 96 s idle, completed 3★ score 527 / 5 moves / 2:37 / 1 hint; toggled off persisted
  across kill/relaunch, restored the countdown and produced the Time's Up modal after
  95 s. Real progress backed up and restored; details/screenshots in `TESTING.md`.
