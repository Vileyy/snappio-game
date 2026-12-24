+++
id = "TODO-044"
title = "Add seasonal Christmas visuals with snowfall and snow-dusted buttons"
status = "wip"
prio = "P5"
bucket = "Architecture"
area = "UI / seasonal"
agent = "Vileyy"
commit = "WIP"
created = "2026-12-24"
updated = "2026-12-24"
+++
# TODO-044 · Add seasonal Christmas visuals with snowfall and snow-dusted buttons

## Context

SNAPPIO has no seasonal/holiday visuals today: all screens share the warm pastel
`ScreenBackground` (gradient + blobs), `PrimaryButton` (gradient pill) and
`RoundButton` (soft-white circle), and the only decorative animated overlay is
`Confetti` — native-driver `Animated` loops gated by `useMotionPlan()`
(`src/services/motion.ts`, `src/services/motion-plan.ts`).

Around Christmas (Dec 1 – Jan 6 local time) the UI should feel festive: gentle
falling snow over screen content, snow caps / dusted tops on buttons, and small
holiday accents on Home and the menu screens (Levels, Album, Achievements,
Settings) — Christmas tree, Santa/Noel, ornaments, snowflakes — without hurting
readability, touch targets or frame rate.

Lightweight is a hard requirement: the repo has no animation/vector library
installed (no Reanimated, `react-native-svg` or Lottie; `bunfig.toml` drops
optional peers on purpose), so the feature must reuse the existing `Confetti`
pattern (RN `Animated`, native driver) plus plain Views and a few tiny original
PNG assets (or emoji glyphs where they render reliably on Android), not a new
native dependency.

Activation should be date-driven and pure so it is unit-testable and costs
nothing outside the window; Reduce Motion must switch the snowfall animation off
while keeping static snow caps.

## Acceptance criteria

- [ ] **AC-1 —** A pure helper (e.g. `isHolidaySeason(date)` in
      `src/game/seasonal.ts` or `src/services/seasonal.ts`) returns true only for
      Dec 1 through Jan 6 in local time; unit tests cover first/last day,
      Nov 30 / Jan 7 boundaries, the Dec→Jan year rollover and an out-of-window
      month.
- [ ] **AC-2 —** Inside the window, Home and menu screens show a `Snowfall`
      overlay (native-driver `Animated` loops like `Confetti`, `pointerEvents="none"`,
      hidden from accessibility, memoized) and `PrimaryButton` / `RoundButton`
      get snow caps or winter accents, plus a few festive motifs (Christmas
      tree, Santa/Noel, ornaments/snowflakes) drawn with plain Views / tiny PNGs
      or emoji; outside the window nothing extra renders. Text contrast stays
      ≥ 4.5:1 and the gameplay board stays unobstructed.
- [ ] **AC-3 —** `buildMotionPlan` exposes a `snowfall` flag that is false under
      Reduce Motion (flakes stop/hide, static snow caps remain), with tests for
      both plans; any new user-facing string (e.g. a seasonal label or toggle)
      exists in both `en.ts` and `vi.ts` and passes the i18n test.
- [ ] **AC-4 —** Gates pass (`format:check`, `typecheck`, `lint`, `test`,
      `test:roadmap`, `test:workflow`, `todo check`, `bun audit --audit-level=high`),
      affected docs (`GAME_DESIGN.md` / `ARCHITECTURE.md`) mention the seasonal
      layer, and an Android device/emulator smoke confirms smooth snowfall on
      Home/Levels with the clock inside vs outside the window.

## Notes

- Visual-only scope: no gameplay, progression, audio or persisted-settings
  change (no `SETTINGS_VERSION` bump) unless a real off-switch is needed; the
  date window plus Reduce Motion cover it.
- No new native dependency (no Reanimated, `react-native-svg`, Lottie or similar);
  reuse `useMotionPlan()` and the `Confetti` pattern, keep the overlay budget
  small (around the 26-piece `Confetti` scale, no per-frame JS work), and keep
  board rendering as plain Views + Images.
- Store listing screenshots/copy refresh is out of scope.
