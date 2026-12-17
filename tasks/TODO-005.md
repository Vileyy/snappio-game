+++
id = "TODO-005"
title = "Sync GAME_DESIGN, ASSET_GUIDE, TESTING and RELEASE_CHECKLIST with current board"
status = "done"
prio = "P6"
bucket = "Docs"
area = "Docs"
agent = "Vileyy"
commit = "cb82619"
created = "2026-12-17"
updated = "2026-12-17"
+++
# TODO-005 · Sync GAME_DESIGN, ASSET_GUIDE, TESTING and RELEASE_CHECKLIST with current board

## Context

Docs drifted after the flat-2D rebuild and the 60-level expansion:

- `GAME_DESIGN.md` lists Level 2 as "Lamp & Leaves" (actual: "Notes & Nibbles"),
  describes scatter as rejection-sampled x ∈ [−1.38, 1.38], z ∈ [0.75, 2.78]
  (actual: 3-column jittered grid, x ∈ [−1.1, 1.1], z 1.1/0.5 → 2.86), and still
  references the old model pack.
- `ASSET_GUIDE.md` board geometry still says scatter x ∈ [−1.18, 1.18],
  z 0.30/0.75 → 2.78; HUD/layout constants differ from `layout.ts`/`FlatBoard.tsx`.
- `TESTING.md` still says 41 tests, describes 3D/expo-gl/raycast flow and
  emulator-only results, and has outdated manual checklist state.
- `RELEASE_CHECKLIST.md` says 34 tests and "no physical-device validation", and
  describes local release signing defaults that no longer match the env-var guard.
- `ARCHITECTURE.md`/`PERFORMANCE.md` still describe JS-driver-only animation where
  `FlatBoard` now uses a native-driver burst and hardware texture layer.

## Acceptance criteria

- [x] **AC-1 —** `GAME_DESIGN.md` level table names/themes/item lists match
      `src/game/levels/levels.ts`; layout section matches `layout.ts` (grid scatter,
      bounds, clearance); leftover model-pack references removed or marked historical.
- [x] **AC-2 —** `ASSET_GUIDE.md` geometry matches `layout.ts`/`FlatBoard.tsx`
      (scatter bounds, HUD padding, tolerance, tray textures).
- [x] **AC-3 —** `TESTING.md` reflects the current flat-board test suite and counts
      (`bun test`, `bun run test:roadmap`, `bun run todo check`), current adb flow
      and real-device results; stale current-state 3D/GL claims removed.
- [x] **AC-4 —** `RELEASE_CHECKLIST.md`, `README.md`, `ARCHITECTURE.md` and
      `PERFORMANCE.md` agree on 60 levels, test commands, signing guard and
      verified-device status.
- [x] **AC-5 —** No runtime code changes; `bun run todo check` passes and docs render
      cleanly.

## Notes

- Land after TODO-003/TODO-004 so status sections can quote the final copy and
  signed-build device evidence.
- Keep genuinely historical bug notes marked as historical.
