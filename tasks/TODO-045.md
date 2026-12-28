+++
id = "TODO-045"
title = "Remove Expo template reset-project and dead iOS/web scripts"
status = "done"
prio = "P3"
bucket = "Cleanup"
area = "package.json, scripts/"
agent = "Vileyy"
commit = "50d12c4"
created = "2026-12-25"
updated = "2026-12-28"
+++
# TODO-045 · Remove Expo template reset-project and dead iOS/web scripts

## Context

`scripts/reset-project.js` is an Expo template leftover wired to `package.json`'s
`reset-project` script. It interactively moves/deletes `src/` and `scripts/` (the
script itself says it can be removed after setup), so keeping it is a footgun in a
finished project. `package.json` also exposes `ios` (`expo run:ios`) and `web`
(`expo start --web`), but this repo is Android-only (`AGENTS.md`), has no `ios/`
folder and no web dependencies installed (`react-native-web`/`react-dom` are absent),
so those scripts can only fail or trigger an unintended prebuild.

## Acceptance criteria

- [x] **AC-1 —** Delete `scripts/reset-project.js` and remove the `reset-project`,
      `ios` and `web` entries from `package.json`; keep the working scripts
      (`start`, `android`, `android:release`, quality/roadmap scripts).
- [x] **AC-2 —** Sweep docs/README/AGENTS command lists for references to the removed
      scripts and update them if any exist.
- [x] **AC-3 —** Gates pass (`format:check`, `typecheck`, `lint`, `test`,
      `test:roadmap`, `test:workflow`, `todo check`,
      `bun audit --audit-level=high`); no app/runtime code or test count changes.

## Notes

- Files: `package.json`, delete `scripts/reset-project.js`.
- Do not remove `ios` config blocks inside `app.json`; only the dead package scripts.
