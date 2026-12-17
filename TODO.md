<!-- GENERATED FILE - DO NOT EDIT. Source: tasks/TODO-NNN.md. Regenerate: bun run todo render -->

# SNAPPIO roadmap

_Generated 2026-12-17 · 30 tasks: 1 in progress · 17 open · 12 done_

## In progress (1)

| ID       | Prio | Bucket      | Title                                                                     | Agent  | Since      |
| -------- | ---- | ----------- | ------------------------------------------------------------------------- | ------ | ---------- |
| TODO-003 | P8   | Correctness | Refresh Play store listing copy and screenshots for 60 levels / 20 themes | Vileyy | 2026-12-17 |

## Open (17)

| ID       | Prio | Bucket       | Area        | Title                                                                               |
| -------- | ---- | ------------ | ----------- | ----------------------------------------------------------------------------------- |
| TODO-002 | P8   | Migration    | Release     | Complete Play Console declarations and closed testing                               |
| TODO-004 | P8   | Hardening    | Release QA  | Verify the signed Play build on a physical device and update release checklist      |
| TODO-006 | P6   | Prevention   | Tests       | Add a consistency test for level counts, level names and store copy                 |
| TODO-008 | P5   | Hardening    | QA tooling  | Make adb E2E and stress scripts work on any device resolution                       |
| TODO-021 | P5   | Architecture | Gameplay    | Add Zen Endless tray mode with random generated levels                              |
| TODO-025 | P5   | Hardening    | UX          | Soften first time-up with a Relaxed Mode nudge                                      |
| TODO-027 | P5   | Correctness  | Scoring     | Tighten star and hint rules and count empty-table drops as mistakes                 |
| TODO-028 | P5   | Architecture | Content     | Add lookalike and duplicate-item difficulty levels                                  |
| TODO-029 | P5   | Architecture | Content     | Rebalance late-game difficulty curve levels 31–60                                   |
| TODO-011 | P4   | Architecture | Gameplay    | Add Daily Tidy seeded challenge with streak                                         |
| TODO-013 | P4   | Architecture | Persistence | Add progress backup export and import                                               |
| TODO-022 | P4   | Architecture | Gameplay    | Expand twist variety with hidden-silhouette and limited-tray twists                 |
| TODO-023 | P4   | Architecture | Progression | Give stars a long-term use with unlockable tray palettes and stickers               |
| TODO-026 | P4   | Architecture | Gameplay    | Add optional Hard Challenge mode with tighter snap, shorter timer and limited hints |
| TODO-014 | P3   | Architecture | Content     | Expand with new themed level packs beyond 60                                        |
| TODO-024 | P3   | Architecture | Progression | Add achievements and play-stats derived from progress                               |
| TODO-030 | P3   | Architecture | Gameplay    | Add time-attack speed medals and escalating Daily/Endless difficulty                |

## Done (12)

| ID       | Prio | Bucket       | Title                                                                           | Commit  |
| -------- | ---- | ------------ | ------------------------------------------------------------------------------- | ------- |
| TODO-001 | P9   | Security     | Configure Play upload signing and build the first signed AAB                    | fd8c05c |
| TODO-016 | P7   | Architecture | Add optional Relaxed Mode without the countdown                                 | 02ad788 |
| TODO-005 | P6   | Docs         | Sync GAME_DESIGN, ASSET_GUIDE, TESTING and RELEASE_CHECKLIST with current board | cb82619 |
| TODO-007 | P6   | Hardening    | Add GitHub Actions CI for typecheck, lint, tests and roadmap check              | fd8c05c |
| TODO-017 | P6   | Architecture | Group Levels screen into 20 room chapters with per-room progress                | 02ad788 |
| TODO-009 | P5   | Hardening    | Respect system Reduce Motion and large font scale                               | 7cc3e95 |
| TODO-010 | P5   | Architecture | Add a first-run tutorial cue for Level 1                                        | 7cc3e95 |
| TODO-015 | P5   | Cleanup      | Remove leftover expo-gl config and 3D-era comments                              | c86a2ed |
| TODO-018 | P5   | Architecture | Add Tidy Album with room stamps and theme blurbs                                | 02ad788 |
| TODO-019 | P5   | Cleanup      | Add per-theme snap sound and haptic variation                                   | 02ad788 |
| TODO-012 | P4   | Architecture | Add localization support and Vietnamese strings                                 | 7cc3e95 |
| TODO-020 | P4   | Architecture | Add special twist levels for variety within drag-snap                           | 02ad788 |
