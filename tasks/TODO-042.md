+++
id = "TODO-042"
title = "Profile and reduce UI lag on Android devices"
status = "done"
prio = "P5"
bucket = "Performance"
area = "Device/UI"
agent = "Vileyy"
commit = "82055be"
created = "2026-12-22"
updated = "2026-12-23"
+++
# TODO-042 · Profile and reduce UI lag on Android devices

## Context

During the Redmi 12 QA pass the app felt laggy, but that session used a debug
build through Metro while a separate unrelated Expo web process also consumed
most of the host CPU. There is no clean release-build baseline yet, and no
recorded profile of Home rendering, FlatBoard drag frames, timers or modal
transitions. Before changing code we need reproducible before/after numbers on
a local QA release build on the physical device, then fix the real hotspots
without touching gameplay rules or visuals.

## Acceptance criteria

- [x] **AC-1 —** Establish a repeatable baseline on the Redmi 12 (or a documented
      equivalent device) using `SNAPPIO_QA_RELEASE=1 ./gradlew assembleRelease`
      with unrelated CPU-heavy processes closed: record cold start, Home
      scroll/tap responsiveness, drag/snap frame stats (`dumpsys gfxinfo` or
      Perfetto) and JS/UI hotspots; document the method and raw numbers in
      `PERFORMANCE.md` (debug/Metro results explicitly not used as baseline).
- [x] **AC-2 —** Fix the identified hotspots with focused changes (e.g. fewer
      per-frame React updates, avoiding needless work/re-renders/timer wakes,
      cheaper image/asset or style work) and prove on the same device/build
      that frame stats or measured interaction time improve; engine purity,
      scoring, stars, modes, accessibility, Reduce Motion and existing visuals
      stay unchanged.
- [x] **AC-3 —** Any changed pure logic gets deterministic unit coverage; full
      gates pass (`format:check`, `typecheck`, `lint`, `test`,
      `test:roadmap`, `test:workflow`, `todo check`, `bun audit --audit-level=high`);
      device QA re-checks Home, drag/snap gameplay, pause/completion modals in
      EN and VI with no functional regressions.
- [x] **AC-4 —** `PERFORMANCE.md` holds final before/after measurements, any
      `shortcut:` limit and the exact device/build used; no new runtime
      dependency or native code unless justified.

## Notes

- Do not optimize against the debug/Expo dev build; measure the local QA
  release APK (`SNAPPIO_QA_RELEASE=1`) to avoid Metro/dev-mode noise.
- Scope is perceived UI lag in Home and gameplay; do not add telemetry,
  backend or analytics.
- Keep changes small and backed by measurements, not guesses.
