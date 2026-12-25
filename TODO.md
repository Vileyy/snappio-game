<!-- GENERATED FILE - DO NOT EDIT. Source: tasks/TODO-NNN.md. Regenerate: bun run todo render -->

# Snappio roadmap

_Generated 2026-12-25 · 52 tasks: 1 in progress · 6 open · 45 done_

## In progress (1)

| ID       | Prio | Bucket      | Title                                                               | Agent  | Since      |
| -------- | ---- | ----------- | ------------------------------------------------------------------- | ------ | ---------- |
| TODO-052 | P3   | Correctness | Fix Vietnamese long strings and large font overflow on main screens | Vileyy | 2026-12-25 |

## Open (6)

| ID       | Prio | Bucket       | Area                                | Title                                                                |
| -------- | ---- | ------------ | ----------------------------------- | -------------------------------------------------------------------- |
| TODO-047 | P4   | Hardening    | scripts/, TESTING.md                | Add device E2E smoke for Daily Tidy and Zen Endless                  |
| TODO-048 | P4   | Hardening    | src/app, src/components, TESTING.md | Audit all screens on device and fix UI issues                        |
| TODO-050 | P4   | Architecture | src/features/gameplay/FlatBoard.tsx | Make board gameplay playable with TalkBack                           |
| TODO-045 | P3   | Cleanup      | package.json, scripts/              | Remove Expo template reset-project and dead iOS/web scripts          |
| TODO-046 | P3   | Cleanup      | src/game/__tests__, TESTING.md      | Retire empty item-assets test placeholder and refresh TESTING counts |
| TODO-051 | P3   | Hardening    | src/app, src/components             | Raise interactive touch targets to at least 44dp                     |

## Done (45)

| ID       | Prio | Bucket       | Title                                                                               | Commit  |
| -------- | ---- | ------------ | ----------------------------------------------------------------------------------- | ------- |
| TODO-001 | P9   | Security     | Configure Play upload signing and build the first signed AAB                        | fd8c05c |
| TODO-002 | P8   | Migration    | Complete Play Console declarations and closed testing                               | 9cc2618 |
| TODO-003 | P8   | Correctness  | Refresh Play store listing copy and screenshots for 60 levels / 20 themes           | 446d940 |
| TODO-004 | P8   | Hardening    | Verify the signed Play build on a physical device and update release checklist      | b0ad533 |
| TODO-016 | P7   | Architecture | Add optional Relaxed Mode without the countdown                                     | 02ad788 |
| TODO-005 | P6   | Docs         | Sync GAME_DESIGN, ASSET_GUIDE, TESTING and RELEASE_CHECKLIST with current board     | cb82619 |
| TODO-006 | P6   | Prevention   | Add a consistency test for level counts, level names and store copy                 | 6d4f00c |
| TODO-007 | P6   | Hardening    | Add GitHub Actions CI for typecheck, lint, tests and roadmap check                  | fd8c05c |
| TODO-017 | P6   | Architecture | Group Levels screen into 20 room chapters with per-room progress                    | 02ad788 |
| TODO-036 | P6   | Architecture | Add distractor tray items so levels can have more objects than slots                | bf7e7be |
| TODO-008 | P5   | Hardening    | Make adb E2E and stress scripts work on any device resolution                       | 6e72806 |
| TODO-009 | P5   | Hardening    | Respect system Reduce Motion and large font scale                                   | 7cc3e95 |
| TODO-010 | P5   | Architecture | Add a first-run tutorial cue for Level 1                                            | 7cc3e95 |
| TODO-015 | P5   | Cleanup      | Remove leftover expo-gl config and 3D-era comments                                  | c86a2ed |
| TODO-018 | P5   | Architecture | Add Tidy Album with room stamps and theme blurbs                                    | 02ad788 |
| TODO-019 | P5   | Cleanup      | Add per-theme snap sound and haptic variation                                       | 02ad788 |
| TODO-021 | P5   | Architecture | Add Zen Endless tray mode with random generated levels                              | 8cbdd1b |
| TODO-025 | P5   | Hardening    | Soften first time-up with a Relaxed Mode nudge                                      | b974877 |
| TODO-027 | P5   | Correctness  | Tighten star and hint rules and count empty-table drops as mistakes                 | 835bd51 |
| TODO-028 | P5   | Architecture | Add lookalike and duplicate-item difficulty levels                                  | df64e63 |
| TODO-029 | P5   | Architecture | Rebalance late-game difficulty curve levels 31–60                                   | 1069f0b |
| TODO-031 | P5   | Architecture | Refresh the soundtrack with multiple varied original tracks                         | 8d6d368 |
| TODO-032 | P5   | Architecture | Polish snap and missed-drag feel with stronger juice and feedback                   | eb96aee |
| TODO-037 | P5   | Architecture | Roll out distractor difficulty across late story levels and opt-in modes            | dbfda05 |
| TODO-038 | P5   | Architecture | Explain next-star goals on the completion modal                                     | 534ccb7 |
| TODO-041 | P5   | Architecture | Simplify Home screen around a play-first hierarchy                                  | 2b6e437 |
| TODO-042 | P5   | Performance  | Profile and reduce UI lag on Android devices                                        | 82055be |
| TODO-044 | P5   | Architecture | Add seasonal Christmas visuals with snowfall and snow-dusted buttons                | 428c5f8 |
| TODO-011 | P4   | Architecture | Add Daily Tidy seeded challenge with streak                                         | 52fd2a2 |
| TODO-012 | P4   | Architecture | Add localization support and Vietnamese strings                                     | 7cc3e95 |
| TODO-013 | P4   | Architecture | Add progress backup export and import                                               | 420c99e |
| TODO-020 | P4   | Architecture | Add special twist levels for variety within drag-snap                               | 02ad788 |
| TODO-022 | P4   | Architecture | Expand twist variety with hidden-silhouette and limited-tray twists                 | 8276a23 |
| TODO-023 | P4   | Architecture | Give stars a long-term use with unlockable tray palettes and stickers               | 4172f89 |
| TODO-026 | P4   | Architecture | Add optional Hard Challenge mode with tighter snap, shorter timer and limited hints | 86011ef |
| TODO-033 | P4   | Architecture | Add an optional limited-tray twist for Challenge, Daily and Endless                 | 4492412 |
| TODO-034 | P4   | Architecture | Add a weekly seeded challenge with a short-term goal and badge                      | 8822cbc |
| TODO-035 | P4   | Architecture | Add daily goals derived from Daily Tidy and Album progress                          | cdfe04b |
| TODO-039 | P4   | Architecture | Persist Zen Endless personal best and show it on Home                               | adc40b6 |
| TODO-040 | P4   | Architecture | Add optional Gentle Snap tolerance assist setting                                   | 4e5869c |
| TODO-043 | P4   | Docs         | Sync TESTING.md test inventory and counts with current suite                        | 67e0a2c |
| TODO-049 | P4   | Correctness  | Keep backup import modal usable with keyboard and large fonts                       | 8aa373f |
| TODO-014 | P3   | Architecture | Expand with new themed level packs beyond 60                                        | df36fe6 |
| TODO-024 | P3   | Architecture | Add achievements and play-stats derived from progress                               | 44e96f0 |
| TODO-030 | P3   | Architecture | Add time-attack speed medals and escalating Daily/Endless difficulty                | 35d79e3 |
