+++
id = "TODO-051"
title = "Raise interactive touch targets to at least 44dp"
status = "done"
prio = "P3"
bucket = "Hardening"
area = "src/app, src/components"
agent = "Vileyy"
commit = "777d688"
created = "2026-12-25"
updated = "2026-12-28"
+++
# TODO-051 · Raise interactive touch targets to at least 44dp

## Context

The accessibility rule is touch targets ≥ 44dp, but some controls are smaller:
e.g. Settings `trackOption` pills are `minHeight: 42` (`src/app/settings.tsx`),
and not every `Pressable`/`RoundButton`/toggle has been audited against the
44×44dp minimum. This is a quick, low-risk pass to enforce the minimum
consistently.

## Acceptance criteria

- [x] **AC-1 —** Audit every interactive control across `src/app` and
      `src/components` (buttons, pills, toggles, level cards, nav items, modal
      actions) and record the list in the task notes; bring anything under
      44×44dp effective target up to at least 44dp using `minHeight`/`minWidth`
      or `hitSlop`.
- [x] **AC-2 —** `trackOption` in Settings is fixed; visual layout/spacing keeps
      the existing design tokens and no control overlaps a neighbour's target.
- [x] **AC-3 —** Gates pass (`format:check`, `typecheck`, `lint`, `test`,
      `test:roadmap`, `test:workflow`, `todo check`,
      `bun audit --audit-level=high`).

## Audit — interactive controls (`src/app`, `src/components`)

| Control | Location | Effective target |
| --- | --- | --- |
| `PrimaryButton` lg/md/sm | `src/components/common/PrimaryButton.tsx` | 62/52/44dp high; `minWidth: 44` added |
| `RoundButton` | `src/components/common/RoundButton.tsx` | 46×46dp + `hitSlop 8` = 62×62dp |
| `ToggleSwitch` | `src/components/common/ToggleSwitch.tsx` | 52×30dp track + `hitSlop 10` = 72×50dp |
| `VolumeSlider` | `src/components/common/VolumeSlider.tsx` | root/slider 40dp → 44dp |
| `ModalCard` backdrop | `src/components/common/ModalCard.tsx` | full-screen Pressable |
| Settings `trackOption` | `src/app/settings.tsx` | `minHeight: 42` → 44dp |
| Settings `cosmeticOption` | `src/app/settings.tsx` | `minHeight: 44`, `minWidth: 132` |
| Settings `stickerRow` | `src/app/settings.tsx` | `minHeight: 58` |
| Settings `languageOption` | `src/app/settings.tsx` | `minHeight: 44`, equal flex width ≥ 44dp |
| Settings `dangerButton` | `src/app/settings.tsx` | `height: 46` |
| Settings `privacyLink` | `src/app/settings.tsx` | `minHeight: 44` |
| Settings backup `TextInput` | `src/app/settings.tsx` | `minHeight: 120` |
| Home `navChip` | `src/app/index.tsx` | `minHeight: 54` |
| Home mode buttons | `src/app/index.tsx` | `PrimaryButton` sm 44 / lg 62 |
| Level cards | `src/app/levels.tsx` | `minHeight: 146`, 3-column width ≥ 44dp |
| Back buttons | levels/album/achievements/privacy/settings | `RoundButton` 46 + `hitSlop 8` |
| Game pause button | `src/app/game/[id].tsx` | 46×46dp + `hitSlop 8` |
| Game hint/skip buttons | `src/app/game/[id].tsx` | `PrimaryButton` md 52 / sm 44 |
| Modal actions | settings + gameplay modals | `PrimaryButton` md 52 / `RoundButton` 46 |
| `_layout`, `album`, `achievements`, `privacy` | non-interactive content besides back `RoundButton` | ≥ 44dp |

Regression guard: `src/components/common/__tests__/touch-targets.test.ts` parses the
style rules and asserts the 44dp minimum for these controls.

## Notes

- Files: `src/app/*.tsx`, `src/components/common/*.tsx`, `tasks/TODO-051.md`.
- Prefer `hitSlop` where increasing min height would break a compact row.
