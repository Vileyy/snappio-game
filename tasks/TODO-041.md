+++
id = "TODO-041"
title = "Simplify Home screen around a play-first hierarchy"
status = "done"
prio = "P5"
bucket = "Architecture"
area = "Home"
agent = "Vileyy"
commit = "2b6e437"
created = "2026-12-22"
updated = "2026-12-22"
+++
# TODO-041 · Simplify Home screen around a play-first hierarchy

## Context

`src/app/index.tsx` stacks every feature on Home at similar visual weight: the
brand/star/settings top row, a progress card with the Continue CTA, a Daily
Goals list, Daily + Weekly cards (the Daily card also embeds the Hard toggle),
an Endless row, a three-chip nav row (Levels / Album / Achievements) and a
footer. Four separate Play buttons compete for attention, so a user who just
wants to start playing has to scan past goals, stats and secondary modes to
find the right tap.

Apply the minimal/Swiss direction from the UI/UX review to Android: one clear
primary action, essential elements only, a single accent/primary style and
generous spacing. Keep every existing mode, state, toggle and destination
reachable; this is an information-hierarchy and layout cleanup, not a feature
removal.

## Acceptance criteria

- [x] **AC-1 —** Home has one visually dominant primary CTA that continues the
      story run ("Play level N" / "Play again") above the fold; Daily, Weekly
      and Endless stay reachable from Home as compact secondary entries with
      clear labels and play actions, without competing primary-weight buttons.
- [x] **AC-2 —** Secondary content (star total/progress, Daily Goals, Daily
      Hard toggle, streak/badge state, challenge progress, Levels/Album/
      Achievements navigation, footer) is consolidated into quieter bounded
      surfaces; no existing destination, toggle, state or accessibility label
      is dropped. Obsolete `home.*`/`goals.*` keys are removed or updated in
      both `src/i18n/en.ts` and `src/i18n/vi.ts` with matching keys.
- [x] **AC-3 —** Behaviour and platform rules are preserved: every Home
      handler still navigates with its current params (continue, daily + hard
      flag, weekly next tray, endless, levels, album, achievements, settings);
      existing design tokens/components are reused; touch targets ≥44dp,
      screen-reader order matches visual order, Reduce Motion and large font
      scale stay safe; no new dependency, backend or analytics.
- [x] **AC-4 —** `GAME_DESIGN.md` Home flow copy matches the simplified
      layout; tests cover changed pure/i18n logic (key parity, any extracted
      view-state helper); gates pass (`bun run format:check`, `typecheck`,
      `lint`, `test`, `test:roadmap`, `test:workflow`, `todo check`); device
      QA checks Home on a small phone with large font in EN and VI, confirming
      Continue, each mode, the Hard toggle and all nav destinations work with
      no text overflow.

## Notes

- UI/UX reference: ui-ux-pro-max minimalism/Swiss guidance — clear type
  hierarchy, essential elements only, single primary accent, generous spacing;
  pair it with `src/constants/theme.ts` tokens instead of a new palette.
- Overlaps conceptually with TODO-039 (Endless personal best on Home); keep
  that row able to show the best without re-cluttering, whichever lands first.
- Scope is Home presentation only; gameplay logic, stores and other screens
  stay unchanged.
