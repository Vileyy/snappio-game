+++
id = "TODO-037"
title = "Roll out distractor difficulty across late story levels and opt-in modes"
status = "done"
prio = "P5"
bucket = "Architecture"
area = "Content"
agent = "Vileyy"
commit = "dbfda05"
created = "2026-12-20"
updated = "2026-12-21"
+++
# TODO-037 · Roll out distractor difficulty across late story levels and opt-in modes

## Context

After TODO-036 only a few pilot levels have more tray items than slots. The
current difficulty curve is: levels 1–30 use 5, 6–7 or 8 items; levels 31–69 use
6, 7 or 8 items with tighter tolerance (`lateTolerance`/`toleranceForLevel` in
`levels.ts`). Opt-in modes build their own trays: Daily Tidy (`src/game/daily.ts`,
7 items, tiers 0–4), Zen Endless (`src/game/endless.ts`, `trayItemCount` 5→8),
Weekly (`src/game/weekly.ts`, 6→7→8) and Challenge (`src/game/challenge.ts`,
modifies story levels).

Missing: a documented deterministic distractor curve across story levels and
opt-in modes, mode-specific caps that still fit the layout, copy/tips, docs and
QA.

## Acceptance criteria

- [x] **AC-1 —** Story rollout rule is documented and applied via data in
      `levels.ts` (e.g. level 31+ adds 1 extra, 49+ adds 2, 61+ adds 3, total tray
      ≤ 11 for 8-slot levels; levels 1–30 stay 1:1 except at most one gentle
      intro level if it tests well); themes, chapters, `difficulty` and level
      names stay coherent; every level passes layout non-overlap/clearance tests.
- [x] **AC-2 —** Opt-in modes derive distractors deterministically from existing
      seed/date/tray/tier state: Daily Tidy adds extras on harder tiers/weekend,
      Zen Endless adds extras from a documented tray onward capped to fit layout,
      Weekly adds them per tray, Challenge adds them per documented late-level
      rule. Same date/seed/tray reproduces identical trays; pure tests cover
      generation, caps, determinism and default no-extra trays.
- [x] **AC-3 —** HUD/tip copy explains the spare-item rule in every mode where it
      appears (EN + VI strings), scoring/stars/medals/tolerance/time stay coherent
      per mode, and Normal/Relaxed story records and existing completions load
      and remain valid without format changes.
- [x] **AC-4 —** Docs and store copy follow: `GAME_DESIGN.md` rules/level table,
      `STORE_LISTING.md`/`README.md` claims if they mention item counts, and
      content-consistency tests are updated; gates `bun run format:check`,
      `typecheck`, `lint`, `test` (coverage on touched modules),
      `test:roadmap`, `test:workflow`, `todo check` pass; device QA plays one
      story, one Daily, one Endless and one Challenge tray with distractors and
      reports item counts/layout sanity.

## Notes

- Depends on TODO-036 (distractor model, engine rules and board support).
- Keep tray ≤ 11 items on a phone layout and the plain Views + Images board
  budget; no new assets, backend or native dependency.
- Which twists may combine with distractors follows the rule documented in
  TODO-036.
