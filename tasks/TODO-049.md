+++
id = "TODO-049"
title = "Keep backup import modal usable with keyboard and large fonts"
status = "done"
prio = "P4"
bucket = "Correctness"
area = "src/app/settings.tsx, src/components/common/ModalCard.tsx"
agent = "Vileyy"
commit = "8aa373f"
created = "2026-12-25"
updated = "2026-12-25"
+++
# TODO-049 · Keep backup import modal usable with keyboard and large fonts

## Context

Settings → Backup import opens a `ModalCard` (centred `Modal`, fixed padding)
containing a multiline `TextInput` and the Cancel/Check buttons
(`src/app/settings.tsx`). There is no `KeyboardAvoidingView`, scroll container
or keyboard inset handling, so on small screens or with a large font scale the
soft keyboard can cover the input, error text or action buttons, and the tall
paste-JSON state can overflow the card.

## Acceptance criteria

- [x] **AC-1 —** With the import modal open and the field focused on a small
      Android screen, the cursor/input, error text and both buttons remain
      reachable while the keyboard is shown (keyboard avoidance and/or scrolling).
- [x] **AC-2 —** At maximum font scale the import modal content scrolls instead
      of clipping, keeps existing design tokens/components, and other modals
      using `ModalCard` keep their current behaviour (no regressions).
- [x] **AC-3 —** Verify on a booted device/emulator (keyboard open + large
      font) and note the result in the task; existing accessibility labels stay
      intact.
- [x] **AC-4 —** Gates pass (`format:check`, `typecheck`, `lint`, `test`,
      `test:roadmap`, `test:workflow`, `todo check`,
      `bun audit --audit-level=high`).

## Notes

- Files: `src/app/settings.tsx` (backup import modal), optionally
  `src/components/common/ModalCard.tsx` for an opt-in keyboard-safe/scroll mode.
- Avoid new dependencies; use React Native built-ins (`KeyboardAvoidingView`,
  `ScrollView`, `useSafeAreaInsets`).
- Device QA (Redmi 12, Android 15, QA release APK debug-signed, 2026-12-25):
  at 1080×2460 / 440 dpi with the keyboard open, the import card shifts above the IME,
  keeping the focused input, the invalid-JSON error and both Cancel/Check buttons
  visible. On a 720×1280 / 320 dpi small-screen override at 2.0 font scale, the card
  stays above the keyboard and scrolls: title, hint, input, error text and both
  buttons remain reachable by scrolling, nothing clips. The default (non-keyboardAware)
  `ModalCard` path was checked via the Reset progress modal, still centered and
  unchanged. Accessibility labels unchanged; device settings restored after QA.
