+++
id = "TODO-013"
title = "Add progress backup export and import"
status = "done"
prio = "P4"
bucket = "Architecture"
area = "Persistence"
agent = "Vileyy"
commit = "420c99e"
created = "2026-12-17"
updated = "2026-12-17"
+++
# TODO-013 · Add progress backup export and import

## Context

Progress and settings live only in AsyncStorage; clearing app data or switching
phones loses up to 60 levels of stars. There is no backend, so a local export/import
snapshot in Settings is the offline-safe backup path.

## Acceptance criteria

- [x] **AC-1 —** Settings gains a Backup section: Export Progress produces a
      versioned JSON snapshot (progress plus settings, with app version/date) and
      shares/copies it via the system share sheet or clipboard — no network.
- [x] **AC-2 —** Import Progress accepts pasted/shared JSON, validates it through
      the existing codec (schema, version, ranges, unlock gaps), shows a summary and
      requires confirmation before replacing; cancel or invalid/corrupt input leaves
      current progress untouched.
- [x] **AC-3 —** Codec remains defensive and pure; add encode/decode, round-trip and
      corrupt/version-mismatch tests; avoid new native dependencies unless a file
      picker is truly required (`bunx expo install`, never `bun add`).
- [x] **AC-4 —** Redmi 12 QA: export → reset progress → import restores stars and
      unlocks; Cancel and corrupted paste leave progress unchanged; docs updated.

## Notes

- Back up the user's real device progress before QA and restore it afterwards.
- If only text paste/share is used, no new native module is needed (React Native
  `Share` / Clipboard via Expo if already installed — verify first).
