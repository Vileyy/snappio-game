# SNAPPIO — Performance

SNAPPIO is a lightweight 2D board: no GPU renderer, no texture uploads, no physics.
The numbers below are measured on a physical Redmi 12 with a local QA release APK
(`SNAPPIO_QA_RELEASE=1`), not on a debug/Metro build or emulator.

## Device & build

| Item        | Value                                                                     |
| ----------- | ------------------------------------------------------------------------- |
| Device      | Xiaomi Redmi 12 (`23053RN02A` / `fire`), Android 15 (SDK 35), ~7.9 GB RAM |
| Display     | 1080×2460 @ 440 dpi, 90 Hz active mode (frame deadline ≈ 11 ms)           |
| Build       | `cd android && SNAPPIO_QA_RELEASE=1 ./gradlew assembleRelease`            |
| Version     | 1.0.7 / versionCode 8, debug-signed local release APK, installed via adb  |
| Environment | Device awake, host CPU-heavy processes closed, no Metro/dev menu          |

Overdraw debug (`adb shell setprop debug.hwui.overdraw true`) is only for
screenshots: it adds a full-screen debug pass and invalidates frame stats. Always
set it back to `false` and restart the app before measuring.

## Method

An ad-hoc adb harness (not committed) drove the app and captured
`dumpsys gfxinfo com.snappio.game reset` before each interaction, then the
`dumpsys gfxinfo com.snappio.game` summary and `framestats` afterwards.

- Jank is Android FrameTimeline `Janky frames %` (`janky_pct`). On a 90 Hz display
  the legacy jank metric counts normal ~17 ms pipelined frames as janky, so it is
  ignored; a total latency p50 of ~17 ms is normal pipeline depth, not jank.
- Framestats phases per frame: UI (`PerformTraversalsStart→DrawStart`), record
  (`DrawStart→IssueDrawCommandsStart`), render (`IssueDrawCommandsStart→SwapBuffers`),
  GPU wait (`SwapBuffers→FrameCompleted`).
- Scenarios (progress reset between runs with `pm clear`):
  - Cold start ×5: `am start -W` TotalTime + ActivityTaskManager `Displayed`.
  - Home toggle tap (Daily hard switch) ×3.
  - Home→Settings open ×3 and Settings→Home back ×3.
  - Levels scroll ×3 (three up + three down swipes, 300 ms each).
  - Gameplay ×3 force-stop runs: 2.5 s idle during countdown, 1 s drag without
    snapping, 1 s drag onto target slot + snap, pause modal open.

Baseline was captured on the unmodified tree; final was captured with the same
device and release build flow after the changes below.

## Baseline (before)

- **Cold start:** TotalTime median **915 ms** (888–950 ms), WaitTime median 929 ms.
- **Home toggle tap:** 53–54 frames, ~90 fps, janky **1.85–1.89 %**, p50 17 ms /
  p90 22–23 ms / p99 30–31 ms; record p90 1.08–3.43 ms (max 12.13 ms), GPU wait
  p90 15.6–17.6 ms; 1 slow draw frame per run.
- **Home→Settings open:** janky **7.0–12.2 %**, p99 53–113 ms, record max
  69–76 ms on 3 of 3 opens; back janky 5.3–11.1 %. The spike is the Settings
  screen's first mount (record phase), not the background.
- **Levels scroll:** 272–326 frames, 72–79 fps, janky **5.2–13.6 %** (median
  7.2 %), p50 22–29 ms / p90 34–40 ms / p99 61–101 ms, slow UI 13–28, slow draw
  17–37, missed vsync 2–8; GPU wait p90 16.4–21.3 ms, total p90 23.5–50.0 ms.
  UI phase was only ~0.3 ms p50: the JS thread was idle and the bottleneck was GPU
  fill rate.
- **Gameplay (per force-stop run):**
  - Idle 2.5 s: 3 frames (~1.1 fps), total ~20–22 ms — no continuous render loop;
    the countdown only draws when the visible second changes.
  - Drag no-snap: 88–100 frames, 83–91 fps, janky **1.1–2.1 %**, p50 16–17 ms /
    p90 19–21 ms; UI 0.27–0.32 ms, record 0.74–0.75 ms, GPU wait p50 10.4 ms.
  - Drag+snap: 197–201 frames, ~83 fps, janky **1.0–1.5 %**, p50 15–23 ms /
    p90 18–25 ms; GPU wait p50 10.4–10.6 ms (one noisy run at 19 ms).
  - Pause modal open: 52 frames, janky **7.7–9.6 %**, p99 81–89 ms, slow UI 3–4,
    slow draw 4; first frame shows UI 34–39 ms and total ~71 ms (JS mount of the
    modal + RN Modal window creation), then native-driver spring frames.
- **Overdraw screenshot:** background 2×, cards 3–4×, buttons 4×+.
- **Reference:** system Settings scroll on the same device: 120 frames, 87 fps,
  total p50 13.9 ms / p90 15.1 ms, GPU p50 11.8 ms.

## Hotspots

1. **Full-screen background re-blended every frame.** `ScreenBackground` drew a
   full-screen `LinearGradient` plus three full-screen blobs, and every translucent
   card on Home/Levels composited over them. UI/record work was tiny (~0.3 ms), but
   GPU wait dominated, so scroll and tap frames dropped on the 90 Hz budget.
2. **Game level background gradient** was the same full-screen gradient redrawn on
   every drag frame (GPU wait p50 ~10.4 ms during drag).
3. **Settings first mount** and **pause modal open** are JS/record spikes on the
   first frame (heavy screen tree / RN `Modal` window + card + 3 buttons). Left
   unchanged; see residuals.

## Changes

- `src/components/common/ScreenBackground.tsx`: wrap the static gradient + three
  blobs in one `renderToHardwareTextureAndroid` view, so the background is cached
  as a single hardware layer instead of re-blending four full-screen passes per
  frame. Applies to Home, Levels, Settings and other screens using it.
- `src/app/game/[id].tsx`: wrap the level's full-screen `LinearGradient` in the
  same hardware-layer cache so the theme background is not re-blended per drag
  frame.

### Drag-follow fix (`FlatBoard.tsx`)

- `BoardItem`'s `PanResponder` was recreated on every `FlatBoard` re-render because
  `handleItemDrop` was not memoized. Any mid-drag re-render (e.g. the 750 ms snap-burst
  cleanup timer or hint timer) replaced the responder and reset `gestureState.dx/dy`, so
  the dragged item jumped back toward its home spot and dropped at the wrong position.
- `handleItemDrop` is now `useCallback`-stable, `BoardItem` is `memo`-wrapped (stable
  props skip re-render), item animations (pan/rest/pop/tilt/shake) use the native driver,
  proximity ring values update only when the zone changes, and the drag refuses responder
  termination.
- Device check on the 750 ms snap-then-drag scenario: before, the item jumped ~250 px off
  the finger and the drop was rejected; after, it stayed under the finger and snapped.
  Rapid 4-drag `gfxinfo`: janky **0.75 %** (3 slow UI frames, down from 1.73 % / 7);
  no-snap drag median janky **1.06 %** (slow UI 1 vs 2).

No engine, scoring, star, mode, motion/Reduce Motion, accessibility or visual
changes; both wrappers only change rasterization.

## After (final)

- **Cold start:** TotalTime median **943 ms** (880–957 ms) — unchanged within noise
  (no startup code touched).
- **Home toggle tap:** janky **0.0 %** (0.0 / 0.0 / 1.89 %), p50 16–17 ms /
  p90 17–18 ms / p99 19–21 ms; record p90 ~1.0 ms (was up to 3.4 ms), GPU wait
  p90 10.8–11.0 ms (was 15.6–17.6 ms), 0 slow frames.
- **Levels scroll:** janky **3.5–5.2 %** (median 4.1 % vs 7.2 %), 82–85 fps (was
  72–79), p50 17 ms (was 22–29 ms), p90 24–26 ms (was 34–40 ms), p99 44–61 ms
  (was 61–101 ms), slow UI 8–13 (was 13–28), slow draw 12–18 (was 17–37), GPU wait
  p90 12.0–13.6 ms (was 16.4–21.3 ms), total p90 20.4–22.0 ms (was 23.5–50.0 ms).
- **Gameplay (clean final run, 3 force-stop runs):**
  - Idle: 2–3 frames per 2.5 s (~1 fps), no continuous loop.
  - Drag no-snap: 91–97 frames, 85–90 fps, janky **1.03–2.06 %** (median 1.10 %
    vs 2.00 %), p50 15 ms / p90 17–19 ms, GPU wait p50 9.04–9.07 ms (was 10.4 ms),
    total p50 15.8–16.0 ms (was 16.9–17.4 ms).
  - Drag+snap: 200–205 frames, 82–84 fps, janky **0.98–1.50 %** (median 1.46 % vs
    1.52 %), p50 14 ms / p90 16–17 ms, GPU wait p50 9.28–9.33 ms (was 10.4–10.6 ms),
    total p50 15.5–15.8 ms (was 16.7–16.9 ms).
- **Visual parity:** before/after screenshots differ only in the status-bar clock
  (mean pixel diff 0.13–0.18 of 255). Device QA re-checked Home, drag/snap
  completion (Level 2, 3 stars), pause/resume, completion modal, Settings language
  switch and Levels scroll in EN and VI.

### Residuals (measured, not fixed in this pass)

- **Home→Settings open:** janky 5.1–10.4 %, record max 106–109 ms on first mount
  (heavy Settings screen tree); back janky 2.6–5.1 %.
- **Pause modal open:** janky 7.3–9.3 %, p99 81–93 ms; first-frame JS mount of the
  modal card/buttons plus RN `Modal` window creation. A safe fix means reworking
  `ModalCard`/overlay or pre-mounting the modal, which is a larger behavior change.

## Shortcut limits

- `renderToHardwareTextureAndroid` on the two backgrounds keeps a full-screen GPU
  bitmap (~1080×2460×4 ≈ 10.6 MB) per mounted screen. Acceptable for one or two
  screens; revisit if low-RAM devices show memory pressure. Marked with `shortcut:`
  comments in `ScreenBackground.tsx` and `game/[id].tsx`.

## What the game does per frame

- Nothing while idle: the board is static Views/Images; only the pop-in splash and an
  active drag animate.
- During a drag, one `Animated.ValueXY` moves a single item node; the tray,
  slots and other items are untouched. Item animations run on the native driver
  (JS `setValue` per touch move), and `BoardItem`/`PanResponder` stay stable across
  parent re-renders; React re-renders only on lift/drop/hint/pause.
- The static tray/ghost layer is rasterized once into an Android hardware texture
  (`renderToHardwareTextureAndroid`); `SnapBurst` ring/sparkles animate on the native
  driver. Snaps animate the one item node with a spring; completion shows a modal and
  no longer runs a render loop.

## Launch

- Native splash → hydrate AsyncStorage (1.5 s timeout fallback) → animated overlay
  (≈0.9 s, skippable by readiness) → home. No model parsing or GL context creation.
- Audio preloads in the background after the first screen.

## APK size (release, arm64)

| Part               | Approx                                    |
| ------------------ | ----------------------------------------- |
| Native libraries   | ~19 MB (React Native/Hermes/Expo modules) |
| JS bundle          | ~2 MB                                     |
| Item art (55 PNGs) | ~250 KB                                   |
| Audio              | ~0.55 MB                                  |
| Icons / splash     | ~180 KB                                   |

Removing `expo-gl` and Three.js dropped the GL native library and shader code from the
APK; the board needs no WebGL context.

## Result

- Level load is immediate (no "setting the table" wait, no 3D scene build).
- Steady-state CPU is near idle; dragging updates one animated view.
- Low-end devices are bounded by GPU fill rate on full-screen backgrounds (now
  cached) and by RN view count (≈8 items + ≈8 slots), not by 3D scene work.

## Regression checks

`bun test` covers layout, session/scoring, progression and the item-art data contract.
`scripts/stress-fast.ts` drives repeated pause/restart/foreground cycles on a device.
