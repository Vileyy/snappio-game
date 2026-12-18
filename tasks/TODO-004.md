+++
id = "TODO-004"
title = "Verify the signed Play build on a physical device and update release checklist"
status = "done"
prio = "P8"
bucket = "Hardening"
area = "Release QA"
agent = "Vileyy"
commit = "b0ad533"
created = "2026-12-17"
updated = "2026-12-18"
+++
# TODO-004 · Verify the signed Play build on a physical device and update release checklist

## Context

Physical-device QA so far ran on the debug-signed QA release APK on the Redmi 12
(60-level layouts, hint/snap/pause/time-up/retry, settings persistence, locked-level
guard, audio focus, release perf). The signed Play build from TODO-001 has not been
installed, and `RELEASE_CHECKLIST.md` §8 still has unchecked device items while §9
still says no physical-device validation was performed.

## Acceptance criteria

- [x] **AC-1 —** Signed build installed on the Redmi 12 from Play internal/closed
      testing (or via bundletool) after a clean install; launches to Home and is
      fully playable offline.
- [x] **AC-2 —** Levels 1–3 completed on the signed build; music/SFX toggles and
      volumes, haptics, pause/restart, background/foreground auto-pause,
      kill+relaunch persistence, no permission prompt and Android back behavior all
      verified.
- [x] **AC-3 —** Representative 5/6/7/8-item layouts across early and late themes
      (e.g. levels 1, 2, 3, 32, 45, 60) show no overlap or clipping; updating over
      the previous build preserves existing user progress.
- [x] **AC-4 —** `RELEASE_CHECKLIST.md` §8/§9 and `TESTING.md` device results updated
      with build signature, device model, Android version, date and remaining gaps.

## Notes

- Back up/restore the user's real progress on the Redmi 12 or use a test profile;
  never wipe progress.
- This is the final release-readiness gate before TODO-002 production rollout.
