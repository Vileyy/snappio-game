+++
id = "TODO-001"
title = "Configure Play upload signing and build the first signed AAB"
status = "done"
prio = "P9"
bucket = "Security"
area = "Release"
agent = "Vileyy"
commit = "fd8c05c"
created = "2026-12-17"
updated = "2026-12-17"
+++
# TODO-001 · Configure Play upload signing and build the first signed AAB

## Context

Release builds currently require the four `SNAPPIO_UPLOAD_*` environment variables,
but the signing block only exists in the local, gitignored `android/app/build.gradle`
(added to the generated project by hand). Running `bunx expo prebuild -p android`
wipes it, so a clean checkout cannot build a release correctly and the guard against
debug-signing releases is lost. There is no upload keystore yet, and the QA release
APK still uses the debug key, which Play will reject.

This needs a persisted config plugin (same idea as Monevo's `withReleaseSigning.js`)
plus a real upload key created and stored outside the repository by the user.

## Acceptance criteria

- [x] **AC-1 —** User creates a Play upload keystore and stores it with its passwords
      outside the repo (password manager / secure backup); no secret or keystore is
      committed or printed in logs.
- [x] **AC-2 —** An Expo config plugin (registered in `app.json`) injects the
      env-driven `SNAPPIO_UPLOAD_*` signing config into `android/app/build.gradle`
      on every prebuild, so `bunx expo prebuild -p android` keeps it.
- [x] **AC-3 —** Release builds fail with a clear message when upload env vars are
      missing; there is still a documented, explicit local QA path that produces a
      debug-signed APK for device testing without weakening the production guard.
- [x] **AC-4 —** `./gradlew bundleRelease` produces an AAB signed with the upload
      certificate (verified with `signingReport` / `apksigner`), version name/code
      match `app.json`, and the file is 16 KB page-size aligned.
- [x] **AC-5 —** `RELEASE_CHECKLIST.md` §3 documents the one-time keystore setup,
      build command and QA exception; local `android/` is regenerated cleanly from
      the plugin.

## Notes

- Local QA release APK today is built with `SNAPPIO_UPLOAD_*` pointing at the debug
  keystore; that must never be uploaded.
- This task is a release blocker and needs user-owned credentials.
