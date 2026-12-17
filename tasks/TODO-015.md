+++
id = "TODO-015"
title = "Remove leftover expo-gl config and 3D-era comments"
status = "done"
prio = "P5"
bucket = "Cleanup"
area = "Cleanup"
agent = "Vileyy"
commit = "c86a2ed"
created = "2026-12-17"
updated = "2026-12-17"
+++
# TODO-015 · Remove leftover expo-gl config and 3D-era comments

## Context

Since the flat-2D rewrite the project no longer uses expo-gl/Three.js, yet:

- `app.json` still registers `expo-build-properties` with R8 keep rules for
  `expo.modules.gl` (the package is not a dependency).
- `eslint.config.js` comments mention Three.js/renderer code.
- `scripts/e2e-*`, `stress-fast.ts` and some docs still mention GL scenes/3D.

## Acceptance criteria

- [x] **AC-1 —** Remove the expo-gl R8 keep rules from `app.json`; remove the
      `expo-build-properties` plugin/dependency if nothing else uses it (Bun only,
      never `bun add`); `bunx expo prebuild -p android --no-install` produces clean
      native folders.
- [x] **AC-2 —** Update `eslint.config.js` and adb script comments to 2D-board
      wording; no behavioural code changes beyond config cleanup.
- [x] **AC-3 —** Local QA release build (debug-signed test flow) builds with R8,
      installs and launches on the Redmi 12; Level 1 drag/snap/completion smoke and
      logcat show zero crashes/JS errors.
- [x] **AC-4 —** `package.json`/`bun.lock` have no unused expo-gl-era dependency
      and README/AGENTS docs remain consistent.

## Notes

- Coordinate with TODO-005 (docs sync) and TODO-001 (persisted signing plugin) so
  prebuild does not lose the signing config.
- Verify R8 release does not need any keep rule that was bundled with the old
  expo-build-properties block before deleting it.
