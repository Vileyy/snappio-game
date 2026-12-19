# SNAPPIO — Performance

SNAPPIO is a lightweight 2D board: no GPU renderer, no texture uploads, no physics.
The budget below is what the current implementation targets and what the release APK
measures on the Pixel 9 emulator (software GPU).

## What the game does per frame

- Nothing while idle: the board is static Views/Images; only the pop-in splash and an
  active drag animate.
- During a drag, one `Animated.ValueXY` (JS driver) moves a single item node; the tray,
  slots and other items are untouched. React re-renders only on drop/hint/pause.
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
- Low-end devices are bounded by RN view count (≈8 items + ≈8 slots), not by fill rate.

## Regression checks

`bun test` covers layout, session/scoring, progression and the item-art data contract.
`scripts/stress-fast.ts` drives repeated pause/restart/foreground cycles on a device.
