+++
id = "TODO-017"
title = "Group Levels screen into 20 room chapters with per-room progress"
status = "done"
prio = "P6"
bucket = "Architecture"
area = "UX"
agent = "Vileyy"
commit = "02ad788"
created = "2026-12-17"
updated = "2026-12-17"
+++
# TODO-017 · Group Levels screen into 20 room chapters with per-room progress

## Context

The 60 levels are already organized as 20 themes × 3 levels (`themes.ts`:
Study Desk, Bedroom, Kitchen … Game Night), and Home shows the current room name,
but `src/app/levels.tsx` renders one flat 60-card grid with only
"X of 60 completed" and a star total. Competing cozy organizers (Room Tidy,
Goods Sort, Perfect Tidy) structure their level map into rooms/chapters with
visible per-room completion and a sense of travel through a home. Grouping the
grid by theme makes the 20-room journey readable and gives the theme names a
purpose on the Levels screen.

## Acceptance criteria

- [x] **AC-1 —** A pure helper builds 20 chapter groups (theme name, level ids
      1–60 in order, completed count, stars earned / 9 max, locked/unlocked state);
      unit tests cover ordering, star sums, locked/unlocked boundaries and levels
      across all 20 themes.
- [x] **AC-2 —** Levels screen shows each room as a chapter header ("Study Desk",
      "Bedroom" … with progress + mini stars or 0/3) followed by its 3 level cards in
      the existing style/two-line titles, still scrolling smoothly over all 60 cards
      (virtualized, no per-frame re-renders).
- [x] **AC-3 —** Unlock rules, continue/next highlighting, locked taps, deep links
      and Reset Progress behave exactly as today; no progress data format change.
- [x] **AC-4 —** Redmi 12 QA: scroll through all 20 chapters, headers readable and
      aligned, Level 2 unlocked only, chapter progress updates after completing a
      level; screenshots + `TESTING.md` notes; docs mention chapter grouping.

## Notes

- Prefer a single sectioned virtualized list or precomputed row descriptors over
  nested virtualized lists; keep `initialNumToRender`/`windowSize` tuned.
- Keep header markup inside existing theme tokens (`AppText`, `Palette`,
  `Spacing`, `Shadows`).

## Implementation notes (2026-12-17)

- `src/game/levels/chapters.ts` builds 20 `LevelChapter`s from `THEMES`/`LEVELS` and
  progress (id, name, tagline, accent colors, levels, completedCount, stars, maxStars,
  unlocked, complete; stars clamped 0–3). 6 unit tests cover order, all 60 ids, star
  sums, unlock boundaries, corrupt/out-of-range stars and custom level sets.
- `src/app/levels.tsx` is one `FlatList` over precomputed chapter-header and 3-card row
  descriptors with `initialNumToRender={16}`, `windowSize={7}` and
  `removeClippedSubviews`. Chapter headers show glyph, room name/tagline, `n/3` and
  `★ n/9`; cards keep the existing two-line style, unlock/continue rules and silent
  locked tap guard. No persistence change.
- Redmi 12 QA: scrolled the list from Study Desk to Game Night and confirmed all 20
  chapter names; header alignment/progress readable; locked Level 3 tap stayed on
  Levels; Study Desk advanced `1/3 ★3/9` → `2/3 ★6/9` after Level 2 (unlocking Level 3,
  Level 4 still locked) and completed after Level 3. `GAME_DESIGN.md` documents
  chapters; QA details in `TESTING.md`.
