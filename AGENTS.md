# SNAPPIO — Engineering Guide

SNAPPIO is an Android-first casual tidy-up puzzle built with **Expo SDK 58 +
React Native 0.88 + TypeScript**. The board is flat 2D item art with drag & snap.
Package manager is **Bun**
only. The game is offline-first, has no backend, no ads and no analytics.

## Commands (Bun only — never npm / npx / yarn / pnpm)

```bash
bun install                     # install dependencies
bunx expo install <pkg>         # add an SDK-compatible native package (never bun add for Expo modules)
bun run start                   # Metro dev server
bun run android                 # dev build on connected Android device/emulator
bun run typecheck               # tsc --noEmit (must pass)
bun run lint                    # expo lint (must pass)
bun test                        # unit tests (bun:test, pure logic + model checks)
bunx expo prebuild -p android   # (re)generate android/ from app.json — never hand-edit android/
bun run android:release         # local release build + install on device/emulator
```

Native folders (`android/`, `ios/`) are Continuous Native Generation output. Change
native behaviour in `app.json` / config plugins, then re-run `expo prebuild`.

## Repository layout

```
src/
  app/                    Expo Router routes (index = home, levels, settings, game/[id])
  components/common/      Design-system primitives (buttons, stars, modal, slider, confetti…)
  features/gameplay/      FlatBoard (2D drag & snap), pause + completion modals
  game/
    constants.ts          progress/settings versions, total level count, storage keys
    engine/               PURE gameplay logic (session, scoring, hints, progression) — no RN
    levels/               Data-driven level definitions, themes, deterministic layout generator
    interaction/          Pointer → NDC, ray/plane math
    objects/              Model pack parser/loader + model builder + ResourcePool
    objects/              item-assets.ts (PNG requires) + item-ids.ts (pure keys)
  services/
    audio/                audioManager (expo-audio): music, SFX, lifecycle, settings
    persistence/          pure codec (defensive parse) + AsyncStorage adapter
    haptics.ts            expo-haptics wrapper respecting the setting
  stores/                 Zustand stores (progress, settings) — persisted on change
  types/game.ts           Shared data types
scripts/
  generate-audio.py       Synthesizes original music + SFX (stdlib + ffmpeg)
  generate-icons.py       Generates original brand icons (Pillow)
  generate-store-assets.py Builds Play listing graphics from real screenshots
  e2e-smoke.ts / stress-fast.ts  adb-driven release E2E + stress tests
.opencode/
  commands/               Slash commands: /create-task, /claim-task
  skills/                 create-task, claim-task workflow skills (loaded by the commands)
```

## Architecture rules

- **Engine stays pure.** Placement validation, state transitions, hints, scoring and
  progression live in `src/game/engine/*` and are unit tested without React. Never
  import React Native or Expo there.
- **React never re-renders per drag frame.** `FlatBoard` drags use `Animated` values in
  a `PanResponder`; React state only changes on discrete events (snap, reject, pause,
  completion).
- **Data-driven content.** New levels = new entries in `src/game/levels/levels.ts`.
  New items = drop a CC0 PNG in `assets/items/`, add it to `item-ids.ts` and
  `item-assets.ts`, then reference the id in a level. No screen code changes.
- **Board budget.** The board is plain Views + Images (one node per item/slot); keep
  it that way — no SVG/canvas/physics engines for 8 items.
- **Audio is centralized.** Only `audioManager` touches expo-audio. It reads settings,
  is muted/paused on background and never throws into gameplay.
- **Persistence is defensive.** All saved JSON goes through `codec.ts` (pure, tested):
  corrupt data, wrong versions, NaN and impossible unlock gaps fall back safely.
- **Use standard libraries before building custom UI.** Prefer maintained React Native / Expo /
  community packages for standard controls (e.g. `@react-native-community/slider` behind
  `VolumeSlider`) and install them with `bunx expo install <pkg>`; hand-roll only when no
  maintained option fits.
- **Design tokens** live in `src/constants/theme.ts`. Use `AppText`, `PrimaryButton`
  and shared components instead of ad-hoc styles.
- **React Compiler is intentionally disabled** (`app.json` experiments). The game uses
  imperative refs/Animated patterns that conflict with compiler assumptions.
  `eslint.config.js` documents the corresponding relaxed compiler-lint rules.

## Android-only MVP rules

- Do not build or configure iOS releases. Keep code portable but Android is the target.
- Do not add backend, ads, analytics or extra native dependencies without a concrete need.
- Do not ship placeholder audio/art: audio is synthesized by `scripts/generate-audio.py`
  (original), icons by `scripts/generate-icons.py`, item art is Kenney "Generic
  Items" (CC0) copied into `assets/items` (see `CREDITS.md`).
- Do not commit keystores or passwords. Local release tests use the generated debug
  signing config; see `RELEASE_CHECKLIST.md` for Play signing steps.
- Complete tasks leave changes **uncommitted** unless the user asks to commit/push, or
  the work is running through the `/claim-task` workflow (see Roadmap workflow below).

## Expo SDK 58 specifics (verified, not from memory)

- `expo-audio`: `createAudioPlayer(source)` + `player.play()/pause()/seekTo()/remove()`;
  `setAudioModeAsync({ playsInSilentMode, shouldPlayInBackground: false, interruptionMode, allowsRecording })`.
  The config plugin disables background playback and microphone/RECORD_AUDIO.
- `StyleSheet.absoluteFillObject` was removed from RN 0.88 types — use explicit
  absolute position objects or `StyleSheet.absoluteFill`.
- `expo-status-bar` no longer accepts `translucent`/`backgroundColor`; edge-to-edge is
  the default, so always respect `useSafeAreaInsets()` for HUD/menus.
- `expo prebuild` defaults: compileSdk/targetSdk 36, Gradle 9.4.1, AGP/Kotlin from the
  Expo template; release builds enable R8 minify and PNG crunching.
- ESLint must stay on `eslint@^9` (v10 breaks `eslint-plugin-react` inside
  `eslint-config-expo@58`).
- `bunfig.toml` sets `[install] peer = false`: Expo packages declare optional peers
  (Reanimated, Worklets, Gesture Handler, react-dom…), and leaving them out keeps their
  native libraries out of the APK. If a future feature genuinely needs one, add it as a
  normal dependency in `package.json` and re-run `expo prebuild`.

## New AAB build + release notes flow

When the user asks to build a new AAB ("build 1 bản AAB mới"), do the whole flow and
reply with the release notes ready to copy into Play Console:

1. **Bump version** (always `versionCode` and `versionName` together): `app.json`
   (`expo.version`, `android.versionCode`), `APP_VERSION` in `src/app/settings.tsx`,
   the `Release notes — vX.Y.Z` key in `src/game/__tests__/content-consistency.test.ts`,
   and version references in `store/STORE_LISTING.md` + `RELEASE_CHECKLIST.md`.
2. **Write release notes** (EN under `<en-US>`, VI under `<vi-VN>`) in
   `store/STORE_LISTING.md` under `## Release notes — vX.Y.Z`, summarizing only
   user-visible changes since the last release.
3. Run `bunx expo prebuild -p android --clean --no-install`, then the gates:
   `bun run typecheck`, `bun run lint`, `bun test`, `bun run todo check`.
4. Build the signed Play bundle with `~/SNAPPIO-upload/build-signed-aab.sh` (it exports
   the four `SNAPPIO_UPLOAD_*` vars from `~/SNAPPIO-upload/credentials.txt` +
   `snappio-upload.keystore` and runs `./gradlew bundleRelease`).
5. Verify `jarsigner -verify`, `zipalign -c -P 16 4`, `keytool -printcert -jarfile`
   (upload cert `CN=SNAPPIO Upload`) and the version in the bundle; copy to
   `~/SNAPPIO-upload/snappio-<version>-upload-vi.aab`, record size / SHA-256 in
   `RELEASE_CHECKLIST.md` §4, and `open -R` the AAB.
6. Reply with the exact EN + VI release-notes block for the user to paste into Play
   Console, commit and push `main` (push workflow above).

Current release built this way: **versionCode 5 / versionName 1.0.4**.

## Roadmap / TODO workflow (`tasks/`)

Ideas and known work are captured as roadmap files so nothing is forgotten and
anyone (human or agent) can pick up the next open item. Same model as Monevo.

- **Source of truth:** one file per task — `tasks/TODO-NNN.md` (TOML frontmatter
  between `+++` fences + markdown body with `## Context` and
  `## Acceptance criteria`). See `tasks/README.md`.
- **Generated:** `TODO.md` — a dashboard grouped by status. **Never hand-edit it**;
  run `bun run todo render`.
- **Statuses:** `open · wip · done · obsolete`. Priorities `P9` (highest) … `P1`.
  Buckets: `Correctness · Hardening · Prevention · Security · Performance ·
  Architecture · Docs · Migration · Cleanup`.

```bash
bun run todo new --title "<idea>" --bucket Architecture --prio P5 --area "..."
bun run todo list                 # open items, highest priority first
bun run todo claim TODO-NNN       # status=wip, agent=$AGENT_ID (fallback: git user.name)
bun run todo claim TODO-NNN --steal --reason "..."
bun run todo done TODO-NNN --commit <hash>
bun run todo render               # regenerate TODO.md
bun run todo check                # gate: TODO.md fresh + frontmatter valid
bun run test:roadmap              # roadmap tooling tests (also picked up by bun test)
```

### Slash commands (OpenCode)

- **`/create-task <idea>`** — loads `.opencode/skills/create-task/SKILL.md`:
  capture the task (`bun run todo new`), fill `## Context` + `## Acceptance criteria`,
  render/check the roadmap, **never commit or push**, then reply with a short Vietnamese
  summary (title + content). Leave files uncommitted for review.
- **`/claim-task TODO-NNN`** — loads `.opencode/skills/claim-task/SKILL.md`:
  1. `bun run todo claim TODO-NNN`, commit the wip claim and **push `main`** immediately
     so other devs/agents see it is claimed by our agent id.
  2. Create `feature/TODO-NNN-<short-slug>` off `origin/main`.
  3. Implement strictly per acceptance criteria; prefer maintained libraries/existing
     helpers, optimize code/perf, add unit tests + coverage (`bun test --coverage`), run
     `typecheck` / `lint` / tests / `todo check`, and proactively regression-test related
     flows. Use Playwright when a web surface/Playwright exists; for this RN app use
     bun tests + adb/emulator smoke.
  4. Confirm briefly in Vietnamese what is done + test results/gaps, then push the feature
     branch, wait for CI on the branch (`feature/**` is CI-enabled), fix failures until
     green.
  5. Merge into `main` (PR via `gh` when available, otherwise local `--no-ff` merge), wait
     for `main` CI, delete the feature branch locally + remotely, update local `main`.
  6. Verify every acceptance criterion against the merged code/tests; tick `- [x]` in
     `tasks/TODO-NNN.md` only for ACs fully met (never tick partial/unverified ones; stop
     and report if any AC cannot be met). Then `bun run todo done TODO-NNN --commit
     <merge-hash>`, commit the done update + ticked ACs and push `main` so others know the
     task is finished. Final concise Vietnamese report.

Rules:

- **Capture immediately** whenever you find a bug, gap or new idea during work:
  run `bun run todo new`, fill `## Context` and `## Acceptance criteria`, and leave
  `status = "open"` — **do not claim** on capture.
- One task per file, `id` always equals the filename; never reuse a number (mark
  abandoned work `obsolete` instead of deleting it).
- Claim before working; `done` only after the change is committed/merged.
- Acceptance criteria are checkboxes (`- [ ] **AC-1 —** ...`). Before marking a task
  `done`, verify each one against code/tests/QA and tick `- [x]` only for fully met items.
- After creating one or more `tasks/TODO-NNN.md` files, summarize what was captured
  in chat (id, title, priority, bucket, gist of acceptance criteria) and stop — leave
  the roadmap files **uncommitted** until the user asks to commit/push or runs `/claim-task`.
- Every push follows the repo push workflow: `git fetch origin` → `git rebase origin/main`
  → re-run gates → `git push` (never push a branch behind `origin/main`; use
  `--force-with-lease` only on a rewritten feature branch, never on `main`).

## Docs

`README.md` (run/build) · `ARCHITECTURE.md` · `GAME_DESIGN.md` · `PERFORMANCE.md` ·
`ASSET_GUIDE.md` · `AUDIO_GUIDE.md` · `TESTING.md` · `RELEASE_CHECKLIST.md` ·
`TODO.md` (generated roadmap) · `tasks/` (task source files).
