+++
id = "TODO-012"
title = "Add localization support and Vietnamese strings"
status = "done"
prio = "P4"
bucket = "Architecture"
area = "i18n"
agent = "Vileyy"
commit = "7cc3e95"
created = "2026-12-17"
updated = "2026-12-17"
+++
# TODO-012 · Add localization support and Vietnamese strings

## Context

Every user-visible string (screens, item labels, hints, accessibility labels,
modals) is inline English and the store listing is English only. Vietnamese is the
primary team language; adding a small typed i18n layer with `en` + `vi` enables
localized UI and Play listing copy without a backend or heavy dependency.

## Acceptance criteria

- [ ] **AC-1 —** A typed translation module/dictionary covers every user-visible
      string: Home, Levels, Settings, Privacy, gameplay HUD/tips/modals, item labels,
      accessibility labels and time/completion copy — no hardcoded English left in
      screens/components.
- [ ] **AC-2 —** Language defaults to the device locale (`vi` → Vietnamese, else
      English), can be switched in Settings, persists across relaunch and applies
      without restarting the app.
- [ ] **AC-3 —** `en` and `vi` key sets match; missing/unknown locale falls back to
      English; pure tests cover key parity, fallback and item-label mapping.
- [ ] **AC-4 —** Vietnamese layout verified on the Redmi 12 at font scale 1.0 and
      1.5 (long labels fit buttons/cards/modals with no clipped primary actions);
      localized store listing copy added to docs; no new native dependency unless
      justified.

## Notes

- Prefer a tiny internal helper + typed keys over adding an i18n framework unless
  plural/date needs require one.
- Item display labels currently live in `levels.ts` (`item(id, label)`); keep level
  data pure and map ids to localized labels in the UI layer if that is cleaner.
