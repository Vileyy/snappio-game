# SNAPPIO — Testing

## 1. Quality gates

```bash
bun run format:check  # prettier --check .
bun run typecheck     # tsc --noEmit, strict
bun run lint          # eslint-config-expo flat config
bun test              # bun:test unit/integration tests (pure + procedural models)
bun run test:roadmap  # node --test scripts/roadmap.test.mjs
bun run test:workflow # node --test scripts/check-secrets.test.mjs
bun run todo check    # TODO.md fresh + valid task frontmatter
bun audit --audit-level=high
```

All gates pass in the current tree. `bun test --coverage` runs the same suite with
per-module coverage and passes; `bun run format` applies Prettier. ESLint must remain on
v9 (v10 is incompatible with `eslint-config-expo@58`'s plugin stack).

GitHub Actions CI (`.github/workflows/ci.yml`) runs on `push` to `main` / `feature/**`
and `pull_request` to `main`: Bun 1.4.0, cached `bun install --frozen-lockfile`, then
`format:check`, `typecheck`, `lint`, `bun test` (unit + plugin + roadmap + workflow test
files), `test:roadmap`, `test:workflow`, `todo check` and `node
scripts/check-secrets.mjs --all` in the `quality` job, plus `bun audit --audit-level=high`
in the `audit` job. It needs no Android SDK, device or secrets, and stays fast because it
only runs pure tests. The workflow YAML is validated by a YAML parser; run `actionlint`
locally if available.

## 2. Unit tests (bun:test, 291 tests across 31 files)

Counts below match the latest `bun test` run. The `.test.mjs` files (roadmap,
secret-guard, plugin) are discovered by `bun test` and also run through
`bun run test:roadmap` / `bun run test:workflow`.

| File | Coverage |
| --- | --- |
| `src/game/engine/__tests__/session.test.ts` (42) | own-target snapping, inclusive tolerance boundary, wrong-target + empty-table mistakes, unknown/already-placed ids ignored, moves/accuracy + exactly-once completion, hints preference/counting, duplicate/lookalike distinct targets, 1–3 star table + star tip + score floor, countdown curve (35 s floor from level 56), tolerance curve (0.32 floor from level 56), level 60 snap/scoring, `expireSession`, Relaxed parity, order/reverse/hidden twists + deterministic twist layouts |
| `src/game/engine/__tests__/progression.test.ts` (5) | sequential unlocking, continue/next logic, totals, best-record merging, 69-level completion |
| `src/game/engine/__tests__/distractors.test.ts` (11) | spare tray items are required-only for completion, distractor drops reject as mistakes (table drops ignored), hints skip spares, duplicate labels stay distinct, order/limited/hidden twist interplay, unchanged progress shape, mode trays score and complete on required items only |
| `src/game/engine/__tests__/limited.test.ts` (8) | limited-tray capacity sanitization, open-batch window accepts any order, locked slot rejects as a mistake, capacity 1, hints only in open batch, scoring/stars parity, non-limited levels unchanged, Challenge/Daily/Endless limited-tray layout clearance |
| `src/game/levels/__tests__/layout.test.ts` (18) | 69 unique levels, 23 themes × 3 with ramping sizes, tolerance floor, lookalike/duplicate labels + 5 modified rooms, every item has an art asset on disk, deterministic layout, target/scatter clearance, duplicate/twist clearance, odd-count centering, seeded PRNG, spare rollout curve + tray cap, 4-column scatter for 9–12 items, legacy layouts unchanged, hidden levels ignore spares |
| `src/game/levels/__tests__/chapters.test.ts` (6) | 23 chapters in theme order, all 69 level ids, per-room completion/stars/9 max, chapter unlock boundaries, star clamping, custom level sets |
| `src/game/levels/__tests__/themeAudio.test.ts` (4) | 23 themes ↔ profile map sync with `THEMES`, distinct snap/correct variants + haptic style per profile, asset files present on disk, unknown-theme fallback |
| `src/game/__tests__/album.test.ts` (6) | 23 album entries from progress, empty/partial/complete states, stamp requires 3/3 completed with ≥1 star, next-goal summary, corrupt progress fallback, star clamping |
| `src/game/__tests__/achievements.test.ts` (14) | 8–12 unique achievements, first-run/3-star/milestone unlocks (10/30/60 levels), perfect and no-hint rooms, all stamps, 100 snaps, time-beat records, stat accumulation, sticky `noHintClear`, first-unlock dates/notifications, defensive codec + legacy saves |
| `src/game/__tests__/audio-plan.test.ts` (6) | deterministic track selector with catalog bounds, Relaxed/Endless calm, Challenge/Weekly bright, Daily cozy, story rotation/replay, invalid replay sanitization, three m4a assets exist |
| `src/game/__tests__/challenge.test.ts` (10) | 0.7 tolerance floor, 0.75 timer floor, `levelForMode`, limited-tray cadence, 2-hint cap, late-distractor +1 capped at tray 11, clearance/scoring on required items, Normal vs Challenge drop parity, identical star/scoring math, third hint rejected without counting |
| `src/game/__tests__/content-consistency.test.ts` (5) | store listing copy quotes real level/theme counts (EN + VI), release checklist points to the single source, `GAME_DESIGN` theme table matches `LEVELS`/`THEMES`, store feature-graphic script uses `TOTAL_LEVELS`, spare tray rollout documented |
| `src/game/__tests__/daily.test.ts` (11) | local date keys, month/year/leap-day shifts + invalid keys, deterministic per-date daily levels with unique reserved ids, difficulty/item/tolerance contract, spare curve, weekday/streak/hard escalation, scatter clearance under harder rules, idempotent same-day completion, streaks/best streak, corrupt/version-mismatch codec fallback |
| `src/game/__tests__/daily-goals.test.ts` (9) | three deterministic distinct goals per date from the pool, empty progress, counter-driven completion, accumulation/stamps/idempotent Daily Tidy, date rollover reset, invalid keys ignored, additive codec round-trip, legacy saves, corrupt payloads |
| `src/game/__tests__/endless.test.ts` (12) | deterministic trays per seed + tray index, variation across seeds/indexes, 0.42 tolerance floor at tray 10, limited-tray at tray 6 cap 2, 5→8 ramp with unique translated items, spares from tray 3 cap 2, 150-tray clearance, immutable run state, bad-input normalization, personal-best seeding/improvement/ties/sanitization |
| `src/game/__tests__/feedback.test.ts` (8) | drag proximity own/wrong/none zones, spare items only report wrong zones, invalid input safety, slot silhouette reveal (hidden at rest, selected/hinted/filled), snap juice scaling with accuracy clamp |
| `src/features/gameplay/__tests__/tutorial-placement.test.ts` (5) | Level 1 tutorial bubble anchors 6 dp above the first scatter row with the FlatBoard projection; empty layout falls back to the bottom HUD inset; step points match FlatBoard projection for item + cutout; missing steps return null; step index advances to first unplaced item and ends after the last one |
| `src/game/__tests__/medals.test.ts` (4) | inclusive gold/silver/bronze ratio thresholds, untimed/invalid inputs award none, adapts to Daily/Challenge limits without changing stars, codec round-trip + old saves |
| `src/game/__tests__/seasonal.test.ts` (5) | Dec 1–31 and Jan 1–6 window, Nov 30 / Jan 7 boundaries, Dec→Jan rollover, out-of-window months, invalid date |
| `src/game/__tests__/tolerance.test.ts` (8) | Gentle Snap off unchanged / on ×1.25 rounded + capped, invalid base sanitization, applies only to story Normal/Relaxed, per-mode effective tolerance, boundary drop parity, `applyDrop` accuracy, rejection past effective tolerance, FlatBoard proximity parity |
| `src/game/__tests__/unlockables.test.ts` (10) | 4–6 unlockables with unique ids/defaults, derives stars/stamps from progress, documented unlock thresholds, stamps unlock stickers + lavender palette, locked selection rejection, palette resolution fallback, codec round-trip, legacy saves, corrupt/no-longer-unlocked fallback, reset clears cosmetics |
| `src/game/__tests__/weekly.test.ts` (10) | week keys normalise to Monday, deterministic 3 trays/week, escalation + clearance, deterministic weekly spares, idempotent completion + badge after 3, invalid writes ignored, calendar key match, codec round-trip, legacy saves, corrupt payloads, tray count 3 |
| `src/components/common/__tests__/touch-targets.test.ts` (6) | settings/shared/home/game-HUD touch targets ≥ 44dp, effective hitSlop sizes for toggles and round buttons, custom slider value mapping/clamping/5% snapping |
| `src/i18n/__tests__/i18n.test.ts` (10) | en/vi key parity + non-empty, interpolation, English fallback, device-locale detection/preference, distractor copy, default slot-tip copy, Home mode/goal/nav copy, backup modal check label length, Vietnamese item-label coverage, Vietnamese theme/level names + taglines |
| `src/services/__tests__/motion-plan.test.ts` (2) | Reduce Motion off keeps all animations; on disables confetti/snowfall/snap burst/loops/springs/star reveal/splash/toggle motion |
| `src/services/persistence/__tests__/codec.test.ts` (24) | progress round-trip/fallback/clamping/unlock gaps/endlessBest/level cap; settings round-trip/clamping, `relaxedMode` + nudge v3, v1/v2/v3 migrations, `gentleSnap` legacy/default, language validation, one-time nudge; tutorial flag; Challenge records; music track preference/fallback |
| `src/services/persistence/__tests__/backup.test.ts` (7) | versioned snapshot export + round-trip, endlessBest round-trip, star/unlock-gap/volume sanitization, v1/v2 settings migration, rejecting corrupt/wrong-format/future/incomplete backups, source immutability |
| `scripts/e2e-lib.test.ts` (5) | `wm size`/`wm density` override + physical parsing, visible system-bar insets from `dumpsys window`, no-insets case, FlatBoard WORLD/inset projection, HUD button positions scale with geometry |
| `scripts/roadmap.test.mjs` (14) | roadmap parser/renderer/idempotence/new/claim/check/stale-dashboard tests (`bun run test:roadmap`; also discovered by `bun test`) |
| `scripts/check-secrets.test.mjs` (3) | secret-like paths blocked/examples allowed, credential patterns detected/placeholders ignored, `--all` scans tracked files (`bun run test:workflow`; also discovered by `bun test`) |
| `plugins/__tests__/releaseSigningGradle.test.mjs` (3) | release signing Gradle injector: env-driven signing config + release guard injected, idempotent prebuild reruns, loud failure on missing template blocks |

Current result:

```
291 pass
0 fail
50869 expect() calls
Ran 291 tests across 31 files.
```

Run a single file with `bun test src/game/engine/__tests__/session.test.ts`.
`bun run test:roadmap` and `bun run test:workflow` exercise the Node test-runner versions
of the roadmap and secret-guard tests; `bun test` also discovers those `.test.mjs` files
and counts them in the totals above. Keep the header, per-file rows and quoted result
block in sync by hand whenever the test suite changes.

## 3. Device / integration testing (adb-driven, real APK)

The per-build QA notes in this section are historical snapshots from the build named
in each heading; older headings refer to 60-level / 20-room builds, while current content
is 69 levels / 23 themes. Non-dated paragraphs describe current tooling.

`scripts/e2e-smoke.ts` + `scripts/e2e-lib.ts` drive the **installed app** with real
`adb input` taps/swipes, computing exact board coordinates from the same 2D projection as
`FlatBoard.tsx` (`levelPoints`). This validates the parts unit tests cannot: flat-board
layout, drag/snap feel, hints, modals, audio/haptics calls and persistence.

Usage on a booted Android device/emulator. `e2e-lib.ts` resolves `ANDROID_SERIAL`
(required when more than one device is attached; otherwise the single connected device)
and reads `wm size`, `wm density` and visible status/navigation-bar insets from
`dumpsys window`; drag/tap/HUD coordinates are derived from that geometry with the same
WORLD + insets math as `FlatBoard.tsx` — no hardcoded emulator pixels. `e2e-coords.ts`
prints the resolved geometry and coordinates for a level.

```bash
# Standalone APK installed
bun scripts/e2e-smoke.ts 1

# Expo Go dev session (Metro running, adb reverse tcp:8081 tcp:8081)
E2E_EXPO=1 bun scripts/e2e-smoke.ts 1
```

Flow: Home → All Levels → requested level → wrong-target drag → hint → drag every object
to its target → completion modal → Next Level → pause → restart → background/foreground.
Screenshots are saved to `/tmp/e2e-*.png`. `uiDump()` removes the previous dump
before each call and returns an empty string when `uiautomator dump` reports it
could not reach idle, so callers never read stale XML.

Daily Tidy and Zen Endless have their own device smoke:

```bash
# Daily Tidy then Zen Endless, both entered from Home
bun scripts/e2e-modes.ts
```

`e2e-modes.ts` reads the device date, Home daily streak and Settings challenge
flag, rebuilds the exact mode layouts with the same pure functions as the app,
completes the Daily Tidy board and one Zen Endless tray with geometry-derived
drags, advances to tray 2 and returns Home. It matches EN and VI labels and
temporarily enables Android Reduce Motion (restoring the three animation scales
afterwards) so animated Home/menus do not block `uiautomator dump`; screenshots
use `/tmp/e2e-*.png` and never reuse the story smoke's names.

### Full-screen UI audit — Redmi 12 (2026-12-26, TODO-048, QA release APK 1.0.9)

- Build under test: `SNAPPIO_QA_RELEASE=1 ./gradlew assembleRelease
  -PreactNativeArchitectures=arm64-v8a` (debug-signed QA APK, versionName 1.0.9 /
  versionCode 11) installed with `adb install -r`; Redmi 12 `23053RN02A`, Android 15,
  1080×2460 @ 440 dpi (density 2.75), status-bar inset 104 px / bottom inset 0 px.
  App language VI (system) and EN, `font_scale` 1.0 and 1.5 (AppText caps at 1.25×);
  system animation scales were temporarily set to 0 for uiautomator dumps and deleted
  afterwards (restored to unset/default). Screenshots: `/tmp/qa-*.png`.
- Inspected every screen: Home (top/bottom), Levels (top/mid/bottom), Album, Achievements,
  Settings (Play, Appearance, Sound, Language, Progress, Backup, About, reset + import
  modals including keyboard at 1.5), Privacy, and gameplay HUD / Level 1 tutorial / hint /
  pause / completion / time-up with Relaxed Mode nudge. No clipping or contrast problems
  on Home, Levels, Album, Settings, Privacy, pause, completion or time-up; long VI titles
  wrap cleanly and the import modal stays usable with the keyboard open.
- Fixed two real issues found on device (see `tasks/TODO-048.md` notes for details):
  1. **Tutorial cue covered items** (VI 1.0/1.5, EN 1.5): the Level 1 coach bubble + Skip
     sat over the bottom scatter row (at 1.5 the blue folder was hidden and the red mug
     almost fully occluded). Now the bubble is parked in the gap between the tray and the
     first item row (`tutorial-placement.ts`), Skip moved into the bottom HUD row beside
     Hint, and the duplicate tip card only appears when a hint label is active. Verified
     all five items visible at VI 1.0/1.5 and EN 1.5, hint callout still shows, and Skip
     dismisses the cue; before/after: `/tmp/qa-tutorial-{vi-1.0,vi-1.5}.png` vs
     `/tmp/qa-tutorial-fixed-{vi-1.0,vi-1.5,en-1.5}.png`.
  2. **Achievements stat tiles overflowed at large font** (VI 1.5, EN 1.5): values wrapped
     as `0/20` + `7` and `3/20` + `7`, and EN labels broke mid-word (`MISTAKE` + `S`).
     The grid now switches to two columns when `fontScale > 1.1`, values stay on one line
     with `adjustsFontSizeToFit` (min 0.65), and 1.0 keeps the 4-column grid. Before/after:
     `/tmp/qa-achievements-top-{vi,en}-1.5.png` vs
     `/tmp/qa-achievements-fixed-{vi,en}-1.5.png`.
- Device QA profile was reset through app data clear for the fresh tutorial state; after
  testing it was left on the default Home state (0/69, system VI, font scale 1.0,
  animation scales unset). No copy or visual-redesign changes.

### Daily Tidy + Zen Endless device smoke (Redmi 12, 2026-12-26, QA release APK 1.0.9)

- Build under test: `SNAPPIO_QA_RELEASE=1 ./gradlew assembleRelease
  -PreactNativeArchitectures=arm64-v8a` (debug-signed QA APK, versionName 1.0.9 /
  versionCode 11), installed with `adb install -r` over the existing 1.0.8 QA
  build (data preserved); Redmi 12 `23053RN02A`, Android 15, 1080×2460 @ 440 dpi
  (density 2.75), app language VI.
- `bun scripts/e2e-modes.ts` passed twice (fresh daily and replay/streak path):
  Daily Tidy `2026-12-26` (8 required + 1 spare) completed via geometry-derived
  drags → completion modal → Home showed the done state; Zen Endless tray 1
  (5 required, 0 spares) completed → `Next Tray` advanced to tray 2 (`0/6`, no
  countdown) → pause → Home showed the saved best. Animation scales were restored
  to their pre-run values after each run. Screenshots:
  `/tmp/e2e-01-daily-start.png` … `/tmp/e2e-07-endless-home.png`.

### Touch-target QA — Redmi 12 (2026-12-28, TODO-051 / TODO-053, QA release APK 1.0.11)

- Build under test: `SNAPPIO_QA_RELEASE=1 ./gradlew assembleRelease
  -PreactNativeArchitectures=arm64-v8a` (debug-signed QA APK, versionName 1.0.11 /
  versionCode 13), installed with `adb install -r`; Redmi 12 `23053RN02A`, Android 15,
  1080×2460 @ 440 dpi (density 2.75), app language VI and EN.
- Measured via `uiautomator dump` (dp = px / 2.75): Settings back 46.2dp, cosmetic
  options 81.1dp, sticker rows 61.8dp, track options 44.0dp, language options 44.0dp,
  reset 46.2dp, export/import 52.0dp, privacy 44.0dp; Home settings 44.0dp, play
  62.2dp, mode buttons 44.0dp, nav chips 53.8dp; level cards 113.5×146.2dp; game pause
  46dp + hitSlop 8, hint 52dp. Toggle tracks are 52×30dp with `hitSlop 10` (72×50dp
  effective); tapping 8dp above the Music switch toggled it.
- Found and fixed a real gap: `@react-native-community/slider` applies `style` to its
  outer View, so the native `SeekBar` stayed 50px (18.2dp) tall and a drag starting
  25px above the node inside the 44dp wrapper did nothing. `VolumeSlider` is now a
  44dp-tall PanResponder slider with the same 4dp track / 16dp thumb visuals; the
  device node measures 121px (44.0dp) and a drag starting 6px below its top edge
  changed the volume (55% → 70%). Screenshot: `/tmp/qa-slider-custom.png`.
- `bun scripts/e2e-smoke.ts 1` and `bun scripts/e2e-modes.ts` passed on this build
  (Daily Tidy + Zen Endless; `e2e-modes` needed a rerun after the first run failed to
  find the Challenge switch in Settings — timing flake, not reproduced). Device left
  on VI, animation scales unset.

### Hidden slot silhouettes QA — Redmi 12 (2026-12-29, TODO-054, QA release APK 1.0.12)

- Build under test: `SNAPPIO_QA_RELEASE=1 ./gradlew assembleRelease
  -PreactNativeArchitectures=arm64-v8a` (debug-signed QA APK, versionName 1.0.12 /
  versionCode 14), installed with `adb install -r`; Redmi 12 `23053RN02A`, Android 15,
  1080×2460 @ 440 dpi, app language VI.
- Level 2 start: tray empty with no silhouettes in any of the 6 slots; default tip read
  "Ô bóng hiện ra khi bạn nhấc một món lên" (`/tmp/qa-level2-start.png`).
- Holding item 0 (pencil) with `input motionevent DOWN` revealed only its own top-left
  slot silhouette while the other 5 slots stayed blank (`/tmp/qa-level2-selected.png`).
- Releasing on target snapped the pencil; tapping Hint highlighted only the hinted pen
  slot in accent with tip "Tìm ô bóng đang sáng cho bút mực" (`/tmp/qa-level2-hint.png`).
- Dragging the remaining items to their targets completed the level: completion modal
  showed 6/6, 633 pts, 2★ (`/tmp/qa-level2-complete.png`); no `FATAL EXCEPTION` or
  ReactNativeJS errors in logcat. Device left on VI, animation scales unset.

### Compact Home + full functional pass — Redmi 12 (2026-12-30, QA release APK 1.0.13)

- Build under test: `SNAPPIO_QA_RELEASE=1 ./gradlew assembleRelease` (debug-signed QA APK,
  versionName 1.0.13 / versionCode 15) installed with `adb install -r`; Redmi 12
  `23053RN02A`, Android 15, 1080×2460 @ 440 dpi (density 2.75), app language VI + EN.
- UI changes verified on device: Home fits one screen with no dead gap (hero stretches
  and previews the next level's items), mode tiles for Weekly Challenge / Zen Endless,
  compact "Today's goals" collapses/expands with tap, holiday footer leaves the tree and
  Santa fully visible below the nav chips.
- Functional pass: `bun scripts/e2e-smoke.ts 1` (EN: wrong-target, hint, 3★ completion,
  Next Level, pause/restart, background/foreground pause); `bun scripts/e2e-modes.ts`
  (VI: Daily Tidy 7 items completed, done state on Home; Zen Endless tray 1 → tray 2,
  best shown on Home); Weekly Challenge trays 1–3 completed with geometry drags → Home
  shows 3/3; Daily Hard variant layout total (7) matches the pure generator; today's
  goals expand/collapse; Levels, Album, Achievements, Privacy screens open; Settings
  Relaxed/Challenge/Gentle Snap/Haptics switches toggle correctly, Challenge forces
  Relaxed off, Relaxed persists across force-stop/relaunch, Reset Progress modal cancels,
  language switches EN → system VI and Home returns in Vietnamese.
- `scripts/e2e-modes.ts` now finds the Zen Endless tile and its short best-score caption
  from the compact Home. Device left on VI, Home, animation scales unset (temporarily set
  to 0 for `uiautomator` dumps and restored). Progress left after testing: 2/69 levels,
  Daily Tidy done, Weekly 3/3, Zen best 559. Screenshots: `/tmp/qa-*.png`.

### Step-by-step Level 1 tutorial QA — Redmi 12 (2027-01-02, TODO-055, QA release APK 1.0.15)

- Build under test: `SNAPPIO_QA_RELEASE=1 ./gradlew assembleRelease
  -PreactNativeArchitectures=arm64-v8a` (debug-signed QA APK, versionName 1.0.15 /
  versionCode 17) installed with `adb install -r`; Redmi 12 `23053RN02A`, Android 15,
  1080×2460 @ 440 dpi (density 2.75), app language VI; fresh profile via `pm clear`.
- Level 1 from fresh Home showed the stepped guide: `1/5` badge + "Kéo bút chì vào ô
  bóng tương ứng", pulsing ring around the pencil, pencil slot silhouette/glow in the
  top-left cutout, and the ☝ hand gliding from item to cutout. Geometry-derived drags
  advanced the bubble, ring and target glow through `2/5` notepad, `3/5` book, `4/5`
  laptop and `5/5` mug, then the completion modal appeared at 5/5 (`/tmp/tut-step1.png`
  … `/tmp/tut-complete.png`). Out-of-order book snap placed the book normally while
  the guide stayed on `1/5` pencil (`/tmp/tut-out-of-order.png`).
- Tapping Hint showed the hint card "Tìm ô bóng đang sáng cho sổ ghi chú" and the
  guide resumed after it faded; Replay after completion hid the guide
  (`/tmp/tut-replay.png`); Skip hid bubble/ring/slot glow immediately and stayed hidden
  after force-stop/relaunch (`/tmp/tut-skip-after.png`, `/tmp/tut-skip-relaunch.png`).
- Reduce Motion (all three animation scales set to 0, then deleted): ring and hand
  rendered static at full opacity with identical frames 0.6 s apart
  (`/tmp/tut-rm2-1.png`). Device left on fresh VI Home (0/69), animation scales unset.

### Flat-2D QA release smoke (Pixel 9 emulator, 2026-12-17)

After removing the leftover expo-gl config/plugin (`TODO-015`), a clean
`bunx expo prebuild -p android --no-install` + `SNAPPIO_QA_RELEASE=1 ./gradlew
assembleRelease -PreactNativeArchitectures=arm64-v8a` (R8, debug cert, QA only)
installed and passed `bun scripts/e2e-smoke.ts 1` on the 1080×2424 / 420 dpi Pixel 9
emulator: Level 1 complete with 3★, Next Level, pause/restart, background/foreground,
zero `FATAL EXCEPTION` or `ReactNativeJS` error lines in logcat. After the TODO-008
script update, `e2e-coords.ts 1`, `e2e-smoke.ts 1` and `stress-fast.ts 2` all passed on
the same emulator using device-derived geometry (top inset 142 px, bottom 63 px).

### Redmi 12 physical-device QA (historical — 2026-12-17, Android 15, 1080×2460, release QA APK, 60-level build)

Tested with a debug-signed release APK (`app-release.apk`). Real device storage
(`/tmp/snappio-realbak/RKStorage`) was backed up before QA and restored afterwards
(final Home: `1/60`, `3/180`; Tidy Album `0/20` with Study Desk `1/3` in progress).
Test fixtures for unlocked later levels were written by briefly installing the
debug APK (`run-as`), then reinstalling the release APK with `-r` to preserve data;
the app was never run from debug/Metro.

**TODO-016 Relaxed Mode**

- Settings → Play: Relaxed mode toggle (`checked=false` by default) turned on,
  survived force-stop/relaunch (`checked=true`), turned off and again survived
  relaunch (`checked=false`). `snappio:settings:v1` stores version 2.
- Relaxed on, Level 1: HUD showed `5 to go` instead of a countdown (`1:30` absent).
  Left idle 96 s → still playable, no Time's Up modal. Hint showed
  "Look for the glowing cutout for the pencil"; completion: 3★, score 527, 5 moves,
  2:37, 1 hint (stars/score rules unchanged).
- Relaxed off, Level 1: countdown restored; left idle 95 s → Time's Up modal
  ("You organized 0 of 5 items"). Screenshots: `qa-settings-relaxed-on`,
  `qa-settings-relaxed-persisted`, `qa-relaxed-start`, `qa-relaxed-after-idle`,
  `qa-relaxed-hint`, `qa-relaxed-complete`, `qa-times-up`.

**TODO-017 Room chapters**

- Levels shows 20 chapter headers in one virtualized list; scrolled from top to Game
  Night and confirmed all 20 room names appear with aligned headers/progress.
- Top state: Study Desk `1/3` `★ 3/9`, Level 1 3★, Level 2 highlighted, Level 3
  locked, Bedroom `0/3` all locked. Tapping locked Level 3 did nothing (stayed on
  Levels; no game screen).
- Completing Level 2 (6 items, 3★) → Study Desk `2/3` `★ 6/9`, Level 3 unlocked,
  Level 4 still locked; completing Level 3 (8 items, 3★) → Home `3/60`, `9/180`,
  Study Desk complete. Screenshots: `qa-levels-top2`, `qa-levels-mid2`,
  `qa-levels-late2`, `qa-levels-bottom2`, `qa-levels-progress`.

**TODO-018 Tidy Album**

- Home button showed `Tidy Album · 1/20 stamps` after finishing all 3 Study Desk
  levels; Album showed `1 of 20 room stamps earned`, Study Desk `STAMPED · 3/3
LEVELS · ★ 9/9`, Bedroom `NEXT`, Kitchen+ dimmed `LOCKED`. Before stamping,
  the button read `0/20`.
- Empty state (0 levels): "Your stamp album is waiting — Complete all 3 levels in a
  room to earn its stamp. Start with Study Desk!"
- Partial fixture (levels 1–4): Study Desk stamped; Bedroom `1/3` `IN PROGRESS ·
1/3 LEVELS · ★ 3/9`; next-stamp hint "Tidy 2 more levels in this room".
- Font scale 1.5: title/rows/stamps wrap cleanly with no clipping; screen has no
  stamp animation (safe for Reduce Motion). Screenshots: `qa-album-top`,
  `qa-album-mid`, `qa-album-bottom`, `qa-album-font15-top`, `qa-album-inprogress`,
  `qa-album-empty`, `qa-restored-album`.

**TODO-019 Per-theme audio & haptics**

- Media3 logs on Redmi 12 show each correct snap plays two room-specific SFX
  (snap + correct) with distinct durations matching the generated assets:
  Study Desk / wood — 292 ms + 555 ms (buffered 287 / 548; files 0.24 s / 0.52 s);
  Kitchen / ceramic — 241 ms + 479 ms (0.20 s / 0.42 s);
  Beach Vacation / airy — 295 ms + 608 ms (0.26 s / 0.55 s).
- Sound effects toggled off: Kitchen snap still registered (`1/5`) and logcat had
  **0** new `ExoPlayerImpl: Init` lines. Re-enabled SFX and set Effects volume to 40%
  via the slider (`85% → 40%` shown); subsequent Kitchen/Beach snaps played.
- Backgrounding during Study Desk → Media3 session `PAUSED`, foregrounding → auto-pause
  modal shown, Resume → `PLAYING`. No `FATAL EXCEPTION`, JS error, or
  `PlaybackException` in logcat. Screenshots: `qa-settings-sfx-off`,
  `qa-settings-sfx-on-volume`, `qa-audio-study-snap`, `qa-audio-kitchen-snap`,
  `qa-audio-beach-snap`, `qa-audio-background`.
- Limitation: audio variation was verified from per-profile player creation and
  playback-duration logs plus distinct on-disk assets, not recorded/measured by ear;
  haptics style per room is unit-tested and respects the Haptics toggle, not measured
  with an accelerometer.

**TODO-020 Order-twist levels**

- Deep-linked Level 16 (Travel Packing, 5 items): numbered slot badges 1–5 and tip
  "Snap items in order 1 → 5", no overlap/clipping.
- Hint 1: "Next up: the passport goes in slot 1". Dragging Camera to its own
  slot first was rejected (`0/5` stayed; moves included the mistake). Passport → slot 1
  accepted (`1/5`); Hint 2: "Next up: the camera goes in slot 2".
- Pause modal showed `Organized 1/5`; Resume kept `1/5`; remaining items in order
  completed the level: NICE WORK, 3★, score 492, 6 moves (5 correct + 1 out-of-order
  rejection), 1:14, 2 hints. Screenshots: `qa-twist-start`, `qa-twist-hint1`,
  `qa-twist-wrong-order`, `qa-twist-snapped1`, `qa-twist-hint2`, `qa-twist-pause`,
  `qa-twist-complete`. Final logcat check: no fatal/JS errors.

### Earlier emulator verification (historical — 3D prototype era, superseded by the flat-2D board)

> These notes describe the pre-2D prototype and are kept only as a fix history; current
> behaviour is the flat-2D board documented above and in `GAME_DESIGN.md`.

> Audio note: the emulator was booted with `-no-audio`, so sounds were verified through
> Media3 session logs (music session transitions to BUFFERING → PLAYING), asset packaging,
> and toggle/volume UI state — not listened to by ear. On-device audio QA remains.

- App boots; Home, Levels, Settings and gameplay screens render.
- Real 3D scene renders (table, ghosts, 5–8 objects, lights, shadows, particles).
- Touch pick hits the intended object (`hit obj-N`); release-coordinate fix makes drops
  land under the finger (`drop ... => snap/reject`).
- Wrong-target drop returns the object and does not increase progress.
- Hint highlights the target + shows the tip.
- Five objects snapped → HUD 5/5 → completion modal with stars, score, moves, time, hints.
- Progress persisted: after Level 1, Home's Play button continued at Level 2.
- Pause modal (Resume/Restart/Home) opens and resumes.
- Backgrounding pauses music and shows pause on return (standalone flow implemented;
  Expo Go reloads the experience instead of a true foreground transition).
- No JS exceptions or native crashes in logcat after the R8/expo-gl keep-rule fix.

### Bugs found and fixed during testing

1. **Release crash at first GLView** — `java.lang.IllegalStateException: Didn't find a
correct constructor for class by2` after R8 minification. Fixed with consumer keep
   rules via `expo-build-properties` (`expo.modules.gl.**`, Expo view constructors).
2. **Splash hang** — startup awaited audio/native init without a timeout on a slow
   emulator. Bootstrap now races storage loads with 1.5 s timeouts, shows the UI, and
   initializes audio off the critical path.
3. **Drops rejected when the final move frame was coalesced** — `pointerUp` now applies
   the release coordinate before validation. E2E before: `drop z=-1.444` (reject);
   after: `drop z=-2.860` (snap).
4. **Wrong home logo asset path** / **wrong splash icon margin** — corrected relative
   asset paths, use the brand icon in the Home halo.
5. **Star row scale bug** — unearned star rendered full size next to animating earned
   stars; all stars now animate to consistent scales.
6. **Per-object shadow opacity shared** — each object now owns its blob-shadow material.
7. **Hint marker mesh not visible in expo-gl render** — removed the 3D arrow/beam helper; hints now pulse the target's ring/glow/ghost gold, emit repeating ping rings and show the named-object tip (verified visually).
8. **Lamp model read like a kettle** — rebuilt the desk lamp with raised arm, shade and bulb (seen in Level 2 store captures).
9. **ESLint v10 incompatibility** — pinned ESLint 9 for `eslint-config-expo@58`.

## 4. Stress plan / status

Historical stress baseline (3D-era QA build; kept as a record — current performance
numbers live in `PERFORMANCE.md`). Executed on the final release APK with
`bun scripts/stress-fast.ts 10`
(`scripts/stress.ts` is the slower uiautomator variant; `stress-fast.ts` uses
`hudPoints()` device-derived coordinates for the HUD and accessibility text for modal
buttons because uiautomator dumps are unreliable while the countdown runs):

```
[stress] cycles=10 (recorded before the TODO-008 geometry-derived script rename)
[stress] start pss=113508KB native=30322KB
[stress] scene-churn 5/10 pss=135380KB native=37576KB
[stress] restart 5/10 pss=145304KB native=44024KB
[stress] restart 10/10 pss=145193KB native=43960KB
[stress] bg-fg 10/10 pss=125204KB native=39704KB
[stress] cold-start 5/10 pss=107364KB native=21384KB
[stress] cold-start 10/10 pss=108263KB native=21432KB
[stress] final pss=104912KB native=21448KB
[stress] fatal exceptions: 0
[stress] JS error lines: 0
```

| Test                                                     | Result                                                                                                                                                                         |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Board session create/dispose ×10 (pause → Home → Play)   | Passed; memory rose to ~135 MB Pss then plateaued                                                                                                                              |
| In-level Restart ×10                                     | Passed; memory plateaued at 145.2 MB (restart 5 = restart 10 = 145.3/145.2)                                                                                                    |
| Background/foreground ×10 (auto-pause, render loop stop) | Passed; Pss dropped to 125 MB                                                                                                                                                  |
| Cold start ×10 (force-stop + launch)                     | Passed; fresh process 105–108 MB Pss / 21 MB native                                                                                                                            |
| Fatal exceptions / JS error lines                        | 0 / 0                                                                                                                                                                          |
| Rapid drags / multi-touch                                | Multi-touch cancel implemented in code; adb single-touch only                                                                                                                  |
| Settings during gameplay                                 | Music toggle hides/shows its slider; Reset Progress confirmation clears stars and re-locks levels (verified with UI dumps)                                                     |
| Responsive layouts                                       | 720×1280 (density 320) and 1440×3200 (density 480) via `adb shell wm size/density`: Home, HUD and the 8-object Level 3 scene render without clipping/overlap; reset afterwards |
| Level 3 8-object board layout                            | Visually verified in small & large screen tests (4 target rows, 8 scattered objects, no overlaps)                                                                              |
| Locked deep link                                         | `snappio://game/30` with an incomplete profile shows "Level locked" (route guard)                                                                                              |
| Low-memory kill/recovery                                 | Not testable on this emulator                                                                                                                                                  |

## 5. Manual test checklist (release candidate)

- [x] Fresh install launches to Home with splash → Home transition.
- [x] Play continues first incomplete level; All Levels shows locked/unlocked cards.
- [x] Level select locked cards are not playable; accessibility labels present.
- [x] Drag, snap, wrong target, hint, pause/resume/restart, completion/next/replay/home.
- [x] Progress + settings storage (relaunch preserved).
- [x] Music/SFX toggles + volumes during gameplay (Redmi 12 QA: TODO-019).
- [x] Reset progress confirmation (verified with UI dumps).
- [x] 720×1280 and 1440×3200 window sizes (`adb shell wm size`, per stress results table).
- [x] Android back on Home exits, in gameplay opens pause, in modal closes modal.
- [x] Airplane mode / no network (game is fully offline).
- [x] Seasonal Christmas layer (Redmi 12 QA, 2026-12-24): snowfall, snow caps/Santa
      hats, tree/Santa art; Reduce Motion hides flakes; off-window build shows none.
- [ ] 20+ stress loops with memory dumps.

### Daily Tidy QA (Pixel 9 emulator, QA release APK, Android 16, 2026-12-17)

- Home showed the Daily Tidy card (`Play daily`, theme Dresser Top); tapping opened the
  7-item daily level with `Daily Tidy` HUD and `0/7`.
- Snapping all 7 daily items (device-projected drag coordinates) reached the
  `Daily Tidy Complete` modal; returning Home showed `Done today · Dresser Top`,
  `Replay today` and `1 day streak`.
- Next-day rollover, streak gaps and date changes are covered by pure tests; the
  emulator clock could not be changed without root (`date` not permitted).

### Progress backup QA (Pixel 9 emulator, QA release APK, Android 16)

- Settings showed the Backup card with Export/Import actions; Export opened the system
  share sheet with the backup JSON title; Import opened the paste modal.
- Pasting `notjson` and tapping Check showed the localized invalid-JSON error and left
  current progress untouched; Cancel returned to Settings.
- Unit tests cover valid snapshot round-trip, clamping/unlock-gap sanitization, v1
  settings migration, corrupt/future/incomplete backups and source immutability.

### Localization + first-run tutorial QA (historical — Redmi 12, debug build, Android 15, 60-level build)

- Device locale `vi-VN` defaults to Vietnamese; explicit English in Settings applies
  immediately, survives relaunch even with a Vietnamese device locale, and switching
  back to "Theo hệ thống" restores Vietnamese.
- Vietnamese layout checked at font scale 1.0 and 1.5 across Home, Levels, Tidy Album,
  Settings, gameplay HUD/tips, first-run coach cue, Pause and Time-up modals. Fixed two
  clips found during QA: language chips (now wrap to two lines) and modal row buttons
  (`PrimaryButton` md/lg horizontal padding reduced so "Trang chủ" fits at 1.5).
- Fresh profile on Level 1 shows the non-blocking coach cue + Hint callout; a real drag
  passes through the cue and snaps the pencil (0/5 → 1/5), which dismisses the cue and
  persists `tutorialSeen: true`; Skip also dismisses/persists; relaunch does not show it
  again. Legacy saves with progress auto-mark the cue as seen.
- Reduce Motion is read via `AccessibilityInfo` for the coach hand; the static cue stays
  visible when motion is reduced.

### Accessibility QA (historical — TODO-009, Redmi 12, debug build, 60-level build)

- Reduce Motion driven by Android `transition_animation_scale = 0` (RN
  `AccessibilityInfo.isReduceMotionEnabled`): confetti, snap sparkle bursts, splash
  pulse, home/modal/button/item/toggle springs and the tutorial hand loop are skipped;
  drag/snap, static hint highlight, sound and haptics still work. Screenshots 1.3 s apart
  on Level 1 show the tutorial hand static; changing the scale back to 1.0 updated the
  hand animation live without restarting the app (scale restored to original 0.5 after).
- Font scale 2.0 (AppText caps at 1.25) checked on Home, Level 1 HUD/tip, relaxed pill,
  and the Completion modal: no clipped buttons or overlapping text. Star glyphs and
  round-button icons use `allowFontScaling={false}`; star rating accessibility labels
  localized. Pause/Time-up/Completion rows fit after the `PrimaryButton` md/lg padding
  fix (`Trang chủ` previously clipped at 1.5).
- On-device test data was backed up and restored afterwards (progress 2/60, 6 stars,
  settings 70%/20%, Vietnamese system language; screen font_scale 1.0 and animation
  scales 0.5 restored).

### Lag check (historical — Redmi 12, 60 Hz, `dumpsys gfxinfo`, 60-level build)

- Metro/debug dev build: median ~25–27 ms/frame (~40 fps), 7.7% janky frames on Home
  scroll and gameplay drags — Expo dev-mode JS overhead, amplified on this budget phone.
- Release build (current tree, R8, bundled JS): median 17 ms/frame (~59 fps), 3.4% janky
  frames over 292 frames / 8 gameplay drags (90th 23 ms). Use a release build for real
  feel/perf checks; dev builds are only for iteration.

### Store screenshot recapture (Pixel 9 emulator, QA release APK, 2026-12-17)

- Cleared app data, completed Level 1 via `e2e-smoke.ts 1`, then ran
  `bun scripts/store-capture.ts 2` and `python3 scripts/generate-store-assets.py` to
  recapture all five 1080×1920 Play screenshots from the current 69-level build
  (Home shows Daily Tidy, 1/69, 0/23 stamps, 69 puzzles / 23 rooms; Levels shows
  1 of 69; Gameplay shows Level 2 with 6 items).

### TODO-014 new themed pack (Cozy Library 61–63, Garden Shed 64–66, Pantry Shelf 67–69)

- Added 9 late levels (6 → 7 → 8 items, tolerance floor 0.41, order-twist none) with three
  new themes and generated tray textures (`46` files = 23 themes × 2).
- Pure tests cover all 69 levels' unique ids/theme counts/ramping, per-theme 3 levels,
  tolerance floor, deterministic layout, target separation, scatter clearance, chapters
  (23) and album (23); `content-consistency` checks the updated 69/23 docs/store copy.
- Device QA (Pixel 9 emulator, QA release APK, 2026-12-17): with a 68/69 unlocked test
  progress fixture, deep-linked Levels 61 and 69 both loaded their 6/8-item layouts and
  completed via device-projected drags (`Level 61 Complete`, `Level 69 Complete`), with
  0 fatal exceptions in logcat. Legacy Redmi 12 QA above was performed on the earlier
  60-level build.

### Signed Play build QA — Redmi 12 (2026-12-18, TODO-004)

Build under test: Play closed-testing v1.0.2 (versionCode 3, 60 levels / 20 rooms),
clean install from Play Store (`installerPackageName=com.android.vending`, 4 splits:
base + `config.arm64_v8a` + `config.vi` + `config.xxhdpi`). Source upload AAB
`~/SNAPPIO-upload/snappio-1.0.2-upload-vi.aab` (SHA-256 `5c317a1e…f2bc`, upload key
`CN=SNAPPIO Upload`, SHA-256 `65c52c73…311f`); Play re-signs it with Play App Signing:
V3.0 signer `CN=Android, OU=Android, O=Google Inc., L=Mountain View, ST=California, C=US`,
SHA-256 `8802ee1f4c7aab14c3322fa7d5fe9b71dc5504d862403ce943fe34a1ba643386`; Play source
stamp signer SHA-256 `3257d599a49d2c961a471ca9843f59d341a405884583fc087df4237b733bbd6d`.
Verified with `apksigner` 37.0.0 (`--min-sdk-version 24 --max-sdk-version 36`, rc=0;
the APK also has a v3.2 hybrid PQC block for minSdk 37+ that local build-tools/JDK
cannot parse — ML-DSA KeyFactory unavailable). Device: Redmi 12 `23053RN02A`, Android 15
(SDK 35), 1080×2460, 440 dpi, vi-VN.

- Airplane mode on: clean launch to Home; Level 1 (5 items) completed offline 3★; after
  force-stop + relaunch Home showed `1/60`, `3/180`.
- Levels 2 (6 items) and 3 (8 items) completed on the signed build: Home `3/60`, `9/180`;
  completion modal, Next Level, back to Levels and Home all worked.
- Pause → Restart → Resume; hardware back in gameplay opens pause, back while paused
  resumes, background/foreground auto-pauses with Resume; back at Home exits to launcher.
- Settings: Music/SFX/Haptics toggles off all persisted across force-stop + relaunch with
  volume rows hidden; toggled back on and moved Music 25% → 20% and SFX 95% → 35%, values
  persisted after relaunch. SFX on/off reflected in Media3 logs after a level-4 snap
  (5 vs 1 `ExoPlayerImpl: Init` lines) while the snap still registered (1/5). Audio was
  verified through UI/persisted settings + Media3 logs, not listened to by ear; haptics
  toggle state/persistence verified, vibration intensity not instrumented.
- No runtime permission prompt appeared; merged permissions remain normal/auto-granted
  only. Logcat checks showed 0 fatal exceptions / JS error lines.
- Update-over: bundletool universal APKs from upload-signed `snappio-1.0.1-upload-vi.aab`
  (code 2) and `snappio-1.0.2-upload-vi.aab` (code 3), same `CN=SNAPPIO Upload` cert:
  installed 1.0.1, completed Level 1 (`1/60`, `3/180`), then `adb install -r` 1.0.2
  kept versionCode 3 / 1.0.2 and the same progress.
- Layouts: levels 1 (5), 2 (6), 3 (8) checked on the signed Play build; levels 32 (7),
  45 (8), 60 (8) checked on the upload-signed local 1.0.2 build after importing a
  59-level fixture (levels 1–60 definitions and layout code unchanged since the 60-level
  build). Screenshots `/tmp/redmi-signed-layout-{1,2,3,32,45,60}.png` showed targets and
  items in-bounds with no overlap or clipping.
- User data: the real Redmi profile (4 levels, 11 stars, 1 stamp; music 70%, SFX 35%,
  haptics on, relaxed off, language system) was backed up before QA and restored after
  QA through Settings → Import progress: final Home `4/69`, `11/207`, `1/23 stamps`
  (equivalent `4/60`, `11/180`, `1/20` on the 60-level Play build). Backup JSON is kept
  outside the repo at `~/SNAPPIO-upload/snappio-user-backup-2026-12-18.json`.
- Device left on the upload-signed local 1.0.2 (69-level) build so the restored user
  progress stays usable; the Play-signed 1.0.2 has no backup import and a different
  signature, so migrating back to a future Play build requires export → uninstall →
  install Play build → import.

### TODO-021/025/027/028/029 device QA — Redmi 12 (2026-12-19, QA release APK 1.0.3)

Build under test: `SNAPPIO_QA_RELEASE=1` release QA APK (debug-key signed, versionName
1.0.3 / versionCode 4, 69-level build), Redmi 12 `23053RN02A`, Android 15, 1080×2460 @
440 dpi, app language EN (device locale vi-VN), `font_scale` 1.0. Fixture loaded through
the debug build's `run-as` DB (levels 1–60 completed: L1 1★, L2–60 3★ = 178★,
`tutorialSeen`; settings v2 `relaxedMode:false`, no nudge flag, `language:"en"`), then
`adb install -r` swapped to the QA release APK (same debug cert) preserving data. The
prior upload-signed 1.0.2 profile could not be updated in place (signature mismatch,
non-debuggable), so QA replaced it; afterwards the pulled upload-signed 1.0.2 APK was
reinstalled and the real profile restored via Settings → Import progress from
`~/SNAPPIO-upload/snappio-user-backup-2026-12-18.json` (Home `4/69`, `11/207`, `1/23`
stamps, settings included).

- **TODO-025 nudge**: first Normal Time's Up (Level 61, 0/6, 35 s floor) showed
  `Time's up!`, `Prefer no timer?`, the body copy and `Try Relaxed Mode` / `Try Again` /
  `Home`. Accepting retried L61 in Relaxed (`6 to go`, no countdown) and saved settings
  v3 `{relaxedMode:true, relaxedNudgeSeen:true, language:"en"}`; L61 completed 3★ clean.
  Settings showed the Relaxed switch `checked=true`; toggling it off saved
  `checked=false`. The next Normal Time's Up (Level 62) showed only `Try Again` / `Home`
  with no nudge prompt. VI copy at `font_scale 1.5` (L60 Time Up) fit the screen with
  localized title/body/buttons.
- **TODO-029 curve**: Normal countdowns captured: L1 ~1:30, L30 ~1:01, L31 ~1:00,
  L60/L61 0:35 floor. Clean 3★ completions on Normal L30 (8 items), L31 (6 items) and
  L60 (8 items); Relaxed L1 (`5 to go`), L30 (`8 to go`), L31 (`6 to go`) and L60
  (`8 to go`) showed no countdown, with L30/L31/L60 completed clean 3★. L60 tolerance
  0.32: dropping item 0 at 0.38 world units off its own target was rejected (`0/8`
  stayed) while the exact target snapped (`1/8`). Order twist L61 showed the
  `Snap items in order 1 → 6` tip and order hint.
- **TODO-027 stars/empty drops**: Relaxed L1 with one empty-table drop: item sprang
  back, `0/5` / `5 to go` stayed, completion reported Moves 6 (5 snaps + 1 miss),
  Hints 0, 2★ `NICE WORK!` (not 3★). A clean L1 run next reported Moves 5, 3★
  `PERFECT!`. DB: L1 saved stars 1★ → 2★ → 3★, and a later dirty run (2★) kept the
  saved 3★ with clean best score 558 / best moves 5 / best time 9.3 s (no downgrade).
  Relaxed L60 off-target drop: Moves 9 (8 snaps + 1 miss), 2★. Mistake SFX/haptic uses
  the existing wrong SFX + warning haptic path (code/unit tested; not listened to by
  ear).
- **TODO-028 lookalike/duplicate**: Relaxed L33 Master Mechanic (Wrench 1/2 +
  Paintbrush/Flat Brush) and L57 Snowed In (Mug 1/2 + Book/Open Book): hints resolved
  `wrench 1` / `wrench 2` and `mug 1` / `mug 2`; dragging a duplicate or lookalike onto
  its twin's cutout was rejected (progress stayed `1/8` / `0/8`); every duplicate and
  lookalike snapped to its own cutout; both levels reached completion (`Level 33
Complete` and `Level 57 Complete`, 10 moves, 2 hints each). Numbered labels EN+VI and
  all 5 modified levels are covered by layout/content tests. Store copy quotes 69
  levels / 23 rooms (the task's 60/20 note predates the 60→69 pack) and
  `content-consistency.test.ts` enforces the current counts.
- **TODO-021 Zen Endless**: Home card (`No timer · a fresh tray every time, 5 to 8
items`) → `Start a calm run` opened `Zen Endless · Tray 1` (`0/5`, `5 to go`, no
  countdown). Cleared 3 consecutive trays with `Next Tray`: Tray 1 Beach Vacation
  (5 items, 3★, 558 pts, `Run: 1 trays · 558 pts`); Tray 2 Weekend Market (6 items, 3★,
  +658 = `Run: 2 trays · 1216 pts`); Tray 3 Cozy Library (7 items, 1 hint + 1 rejected
  empty-table drop → Moves 8, Hints 1, 2★ `NICE WORK!`, 723 pts, `Run: 3 trays · 1939
pts`). Tray 4 Picnic Setup capped at `0/8` (`8 to go`). Pause/Resume showed
  `Cozy Library · Zen Endless · Tray 3` / `0/7`; backgrounding (HOME then relaunch)
  auto-paused with the same modal; Restart reset to `0/7` on the same tray; idling 42 s
  on Tray 1 never triggered a Time's Up. SQLite `catalystLocalStorage` values for
  `snappio:progress:v1` and `snappio:settings:v1` were byte-identical before/after the
  run with no new keys; Home stayed `183/207`, `61/69`; leaving and re-entering started
  a fresh Tray 1 (`0/5`). Endless reuses the same FlatBoard/audio/haptics/Reduce Motion
  path as story levels (`motion-plan.test.ts` + shared screen code).

### Seasonal Christmas visuals QA (TODO-044 — Redmi 12, 2026-12-24, QA release APK)

- QA release APK (debug-signed, versionName 1.0.7 / versionCode 9) installed over the
  existing debug-signed build with `adb install -r`; app data preserved.
- Clock inside window (device date Dec 24): Home, Levels and Settings showed the
  26-flake native-driven snowfall, snow caps + red Santa hats on `PrimaryButton` /
  `RoundButton`, the Home holiday greeting ("CHÚC MỪNG GIÁNG SINH!"), and the original
  tree/Santa/snowflake artwork; the gameplay board had no overlay or motifs and stayed
  playable; locked level cards rendered opaque with readable labels.
- Reduce Motion (`transition/window/animator_duration_scale = 0`): snowfall hidden,
  static tree/Santa/hats/snow caps/greeting stayed; scales restored to 0.5 afterwards.
- Smoothness: `dumpsys gfxinfo com.snappio.game` on Home over 5 s showed 310 frames,
  0 janky frames (0.00%) and 0 missed vsync; logcat had 0 `FATAL EXCEPTION` / RN JS
  error lines.
- Out-of-window: `adb shell date` is blocked on the non-rooted Redmi 12, so the
  off-season rendering path was checked with a temporary local build forcing
  `isHolidaySeason` to false (not committed; the final build was reinstalled afterwards):
  Home/Levels showed no snow, hats, caps, motifs or greeting. Unit tests cover the
  Dec 1 – Jan 6 boundaries.

## 6. Known limitations

- **Single physical device tested**: Redmi 12 (Android 15, 1080×2460); thermal/battery,
  other screen sizes and low-end GPU behavior remain unverified. Audio/haptics were
  verified through Media3 logs, assets and unit tests — not recorded or listened to by ear.
- **Seasonal clock**: the Redmi 12 clock cannot be changed over adb without root, so
  out-of-window rendering was verified with a temporary forced-false helper build plus
  unit tests (see the seasonal QA note).
- **No automated E2E in CI** (requires an Android device/emulator + Metro; Maestro was not
  installed/verified, so the project uses a transparent adb flow instead).
- Drag tolerance is covered by pure engine tests plus device drags on Redmi 12;
  sub-pixel pointer paths and audio/haptic intensity are not automatically measured.
- No iOS testing (Android-only MVP by design).
- Signed-build QA gaps: Play Store update-over was not tested (Play already served
  1.0.2; update-over used bundletool universal APKs from the upload-signed AABs), and
  late-level layout checks 32/45/60 used the upload-signed local 1.0.2 build with a
  fixture because the live 60-level Play build predates backup import. Full `apksigner`
  verification of the Play APK's v3.2 PQC signer is blocked on this workstation by the
  JDK lacking ML-DSA support; the V3.0 signer and Play source stamp verify with
  `--max-sdk-version 36`.
