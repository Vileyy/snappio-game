+++
id = "TODO-014"
title = "Expand with new themed level packs beyond 60"
status = "done"
prio = "P3"
bucket = "Architecture"
area = "Content"
agent = "Vileyy"
commit = "df36fe6"
created = "2026-12-17"
updated = "2026-12-17"
+++
# TODO-014 · Expand with new themed level packs beyond 60

## Context

60 levels is the launch content. Levels, themes and tray textures are data-driven
(`levels.ts`, `themes.ts`, `generate-trays.py`), so post-launch packs can be added
cheaply — but `TOTAL_LEVELS`, progression/codec caps, Home "Up next", Levels grid
and store copy currently assume 60.

## Acceptance criteria

- [x] **AC-1 —** Define and implement a new themed pack (e.g. 2–3 themes × 3 levels,
      9–12 new levels) with distinct items/themes and generated tray textures,
      following the existing 5–8 item and tolerance curve.
- [x] **AC-2 —** `TOTAL_LEVELS`, `levels.ts`, progress codec cap/unlock sanitization,
      Home totals/"Up next", Levels grid and completion flow handle levels beyond
      60; existing 1–60 saved progress loads unchanged (version bump only if
      needed, migration tested).
- [x] **AC-3 —** Layout tests cover every new level (non-overlap/clearance, unique
      themes, item art coverage) with no regression on levels 1–60.
- [x] **AC-4 —** Docs (`GAME_DESIGN.md`, README, store copy), credits and store
      listing updated for the new total; device QA covers first and last new level.

## Notes

- Keep the generator pure and deterministic; reuse existing 2D board and engine.
- Decide whether new packs ship as a free update or a separate unlock before
  updating store copy.
