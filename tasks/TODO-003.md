+++
id = "TODO-003"
title = "Refresh Play store listing copy and screenshots for 60 levels / 20 themes"
status = "done"
prio = "P8"
bucket = "Correctness"
area = "Store"
agent = "Vileyy"
commit = "446d940"
created = "2026-12-17"
updated = "2026-12-17"
+++
# TODO-003 · Refresh Play store listing copy and screenshots for 60 levels / 20 themes

## Context

Store assets still describe the old 30-level / 10-theme build:

- `store/STORE_LISTING.md` says "30 satisfying organizing puzzles" and "30 hand-crafted
  levels across 10 themed rooms", and lists screenshot filenames
  `01-home.png … 05-settings.png`, while the working tree has
  `01-gameplay.png`, `02-complete.png`, `03-home.png`, `04-levels.png`,
  `05-settings.png`.
- `scripts/generate-store-assets.py` still renders "30 cozy organizing puzzles" on
  the feature graphic.
- `store/screenshots/` and `store/feature-graphic.png` were captured before the
  60-level expansion, tray textures, grid scatter layout and 2-line Levels cards.

## Acceptance criteria

- [x] **AC-1 —** `store/STORE_LISTING.md` title/short/full/release-notes copy says 60
      levels / 20 rooms, stays within Play character limits, and the screenshot names
      and order match the actual files.
- [x] **AC-2 —** `scripts/generate-store-assets.py` renders "60 cozy organizing
      puzzles"; rerunning it updates `store/feature-graphic.png` (1024×500) and
      `store/icon-512.png` from the current brand art.
- [x] **AC-3 —** All five screenshots are recaptured from the current release build
      on the Redmi 12 (Gameplay with 6+ items, Complete, Home showing 60 levels,
      Levels with two-line names, Settings) and converted to 1080×1920 outputs.
- [x] **AC-4 —** `RELEASE_CHECKLIST.md` copy snippets match `store/STORE_LISTING.md`
      and no "30 levels" / "10 rooms" wording remains in store copy, script text or
      rendered assets.

## Notes

- `scripts/store-capture.ts` still hardcodes emulator geometry; coordinate with
  TODO-008 or use manual adb drags for the recapture.
- Real progress on the Redmi 12 must be backed up/restored after capture.
