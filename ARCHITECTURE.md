# SNAPPIO — Architecture

## Overview

SNAPPIO is a single-screen-per-level tidy-up puzzle. A level is a tray with one
cutout slot per item and a scatter area with the same items. Dragging an item onto
its own slot snaps it in; dropping it on another slot counts as a mistake.

```
src/app/game/[id].tsx   GameLevel: HUD, session state, audio, modals
        │
        ├── features/gameplay/FlatBoard.tsx   2D board: tray, slots, draggable items
        │        └── game/objects/item-assets.ts  PNG requires per item id
        │
        ├── game/levels/layout.ts             deterministic target + scatter layout
        ├── game/engine/session.ts            PURE placement validation / scoring
        └── stores/progress.store.ts          Zustand + AsyncStorage persistence
```

## Board and interaction

- `FlatBoard` maps world coordinates from `layout.ts` onto the screen. One shared
  `WORLD` box (x ∈ [−1.9, 1.9], z ∈ [−3.75, 3.3]) is inset by the HUD (safe-area
  top + 96 dp, bottom + 88 dp); `scripts/e2e-lib.ts` and `scripts/e2e-coords.ts`
  reproduce the same math for adb-driven tests.
- The tray is a wooden frame + pastel insert drawn with plain Views. Each slot shows
  its item silhouette by tinting the same PNG (`tintColor`, low opacity); the Hint
  button raises the slot border/opacity.
- Each item is an `Animated.View` with a `PanResponder`. Drags update a JS-driven
  `Animated.ValueXY`; releases hand the drop point to `applyDrop` (pure engine), and
  the parent marks the item placed. The item's rest position springs to its slot
  (or back to its scatter spot) when React state changes.
- The item node stays on one animation driver (JS); mixing native and JS drivers on
  the same node crashes React Native ("moved to native earlier"). Decorative layers
  are separate: the static tray/ghosts render once into an Android hardware texture
  (`renderToHardwareTextureAndroid`), and the snap sparkle `SnapBurst` uses a
  native-driven timing/ring animation so drag frames only move the dragged item.

## Game engine (pure, tested)

`src/game/engine/session.ts` owns placement validation (`evaluateDrop`), the drop
transaction (`applyDrop`), hints (`requestHint`) and final scoring (`computeResult`).
`src/game/engine/progression.ts` merges results into progress, stars, unlock rules.
Neither imports React Native/Expo, so `bun test` runs them without a device.

## Layout

`generateLevelLayout(level)` is deterministic per level id (seeded PRNG): targets in
a tidy two-column grid in the upper tray, scatters in a centered 3-column jittered
grid below (short rows centered), keeping item footprints apart on every screen size.
Pure and unit tested.

## Persistence

All saved JSON goes through `src/services/persistence/codec.ts`: defensive parsing of
version numbers, NaN, corrupt values and impossible star counts, then AsyncStorage
via `storage.ts`. Progress and settings stores hydrate once at boot (1.5 s timeout
fallback to defaults) and persist on change. Progress version 1; settings version 2
(Relaxed Mode + language preference, migrating v1 saves).

## Audio

`src/services/audio/audio-manager.ts` is the only module that touches `expo-audio`.
It starts the looping soundtrack after hydration, plays SFX for select/snap/wrong/
hint/complete, respects the settings store, pauses on background and never throws
into gameplay.

## Launch sequence

`src/app/_layout.tsx` keeps the native splash until progress/settings hydrate, shows
an animated in-app splash (`SplashOverlay`: cube pop, wordmark, pulse, fast fade for a
quick entry), preloads audio, then renders the router stack.
