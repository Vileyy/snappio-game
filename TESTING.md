# SNAPPIO — Testing

## 1. Quality gates

```bash
bun run typecheck   # tsc --noEmit, strict
bun run lint        # eslint-config-expo flat config
bun test            # bun:test unit/integration tests (pure + procedural models)
```

All three pass in the current tree. ESLint must remain on v9 (v10 is incompatible with
`eslint-config-expo@58`'s plugin stack).

## 2. Unit tests (bun:test, 41 tests)

| File | Coverage |
| --- | --- |
| `src/game/engine/__tests__/session.test.ts` | Own-target snapping, tolerance boundary, wrong-target mistake flag, out-of-range release, already-placed/unknown ids ignored, exactly-once state transitions, completion once, moves/mistakes accounting, hint preference/counting, 1–3 star scoring + score floor |
| `src/game/engine/__tests__/progression.test.ts` | Sequential unlocking, continue/next logic, totals, best-record merging, 30-level completion |
| `src/game/levels/__tests__/layout.test.ts` | 30 unique levels, theme counts (3/theme, 5→6/7→8 objects), deterministic layout, in-bounds poses, target separation, scatter non-overlap, odd-count centering, seeded PRNG |
| `src/game/__tests__/models.test.ts` | Every used procedural model builds, footprint ≤ 0.9, grounded, height bounds, pooled geometry/material reuse, tint support, all 36 model ids build |
| `src/game/interaction/__tests__/raycast.test.ts` | Pointer→NDC corners/center/zero-size guard, drag-plane projection, parallel-ray null, shortest-angle delta |
| `src/services/persistence/__tests__/codec.test.ts` | Progress round-trip, corrupt JSON/versions/arrays fallback, star/score clamping, impossible unlock gaps dropped, level cap, settings round-trip/clamping |

Current result:

```
41 pass
0 fail
4302 expect() calls
```

Run a single file with `bun test src/game/engine/__tests__/session.test.ts`.

## 3. Device / integration testing (adb-driven, real APK)

`scripts/e2e-smoke.ts` + `scripts/e2e-lib.ts` drive the **installed app** with real
`adb input` taps/swipes, computing exact screen coordinates from the same camera math as
the renderer (`scripts/e2e-coords.ts`). This validates the parts unit tests cannot:
expo-gl context creation, raycast picking under real touch coordinates, drag/snap
animation, audio/haptics calls, modal navigation and persistence.

Usage on a booted Android device/emulator:

```bash
# Standalone APK installed
bun scripts/e2e-smoke.ts 1

# Expo Go dev session (Metro running, adb reverse tcp:8081 tcp:8081)
E2E_EXPO=1 bun scripts/e2e-smoke.ts 1
```

Flow: Home → All Levels → requested level → wrong-target drag → hint → drag every object
to its target → completion modal → Next Level → pause → restart → background/foreground.
Screenshots are saved to `/tmp/e2e-*.png`.

### Verified on emulator (API 37 system image, Pixel 9 AVD, SwiftShader software GPU)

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

Executed on the final release APK with `bun scripts/stress-fast.ts 10`
(`scripts/stress.ts` is the slower uiautomator variant; `stress-fast.ts` uses fixed
coordinates because uiautomator dumps are slow/flaky on the software emulator):

```
[stress] fixed-coordinate cycles=10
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

| Test | Result |
| --- | --- |
| Scene create/dispose ×10 (pause → Home → Play) | Passed; memory rose to ~135 MB Pss then plateaued |
| In-level Restart ×10 | Passed; memory plateaued at 145.2 MB (restart 5 = restart 10 = 145.3/145.2) |
| Background/foreground ×10 (auto-pause, render loop stop) | Passed; Pss dropped to 125 MB |
| Cold start ×10 (force-stop + launch) | Passed; fresh process 105–108 MB Pss / 21 MB native |
| Fatal exceptions / JS error lines | 0 / 0 |
| Rapid drags / multi-touch | Multi-touch cancel implemented in code; adb single-touch only |
| Settings during gameplay | Music toggle hides/shows its slider; Reset Progress confirmation clears stars and re-locks levels (verified with UI dumps) |
| Responsive layouts | 720×1280 (density 320) and 1440×3200 (density 480) via `adb shell wm size/density`: Home, HUD and the 8-object Level 3 scene render without clipping/overlap; reset afterwards |
| Level 3 8-object layout | Visually verified in small & large screen tests (4 target rows, 8 scattered objects, no overlaps) |
| Locked deep link | `snappio://game/30` with an incomplete profile shows "Level locked" (route guard) |
| Low-memory kill/recovery | Not testable on this emulator |

## 5. Manual test checklist (release candidate)

- [x] Fresh install launches to Home with splash → Home transition.
- [x] Play continues first incomplete level; All Levels shows locked/unlocked cards.
- [x] Level select locked cards are not playable; accessibility labels present.
- [x] Drag, snap, wrong target, hint, pause/resume/restart, completion/next/replay/home.
- [x] Progress + settings storage (relaunch preserved).
- [ ] Music/SFX toggles + volumes during gameplay (release APK).
- [ ] Reset progress confirmation.
- [ ] 720×1280 and 1440×3200 window sizes (`adb shell wm size`).
- [ ] Android back on Home exits, in gameplay opens pause, in modal closes modal.
- [ ] Airplane mode / no network (game is fully offline).
- [ ] 20+ stress loops with memory dumps.

## 6. Known limitations

- **No physical Android device** was available; thermal/battery/low-end GPU behavior is
  unverified. Emulator uses SwiftShader and is much slower than real hardware.
- **No automated E2E in CI** (requires an Android device/emulator + Metro; Maestro was not
  installed/verified, so the project uses a transparent adb flow instead).
- 3D drag micro-movements under 1 world-unit are not automatically asserted; the pure
  engine tolerance tests plus device screenshots cover the logic.
- No iOS testing (Android-only MVP by design).
