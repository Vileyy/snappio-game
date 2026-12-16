# SNAPPIO — Privacy Policy

Effective date: 15 December 2026

SNAPPIO is an offline puzzle game published for Android. This policy is hosted at
<https://vileyy.github.io/snappio-game/privacy/>.

## What we collect

**Nothing.** SNAPPIO has no accounts, no analytics, no advertising SDKs, no crash
reporting service and no server. The game does not transmit personal data.

## What is stored on your device

SNAPPIO stores the following locally on your device using Android's app storage:

- your level progress, stars, best scores, best moves and play time,
- your audio settings (music/SFX toggles and volumes) and haptics preference.

SNAPPIO does not transmit this information off your device, and it is not readable by
other apps. Progress is removed when you uninstall SNAPPIO or use **Settings → Reset
Progress**; audio and haptics settings are removed when you uninstall the app.

## Permissions

SNAPPIO does not request runtime permissions. The app manifest declares normal
permissions used by Android/Expo runtime components:

- `VIBRATE` — for optional haptic feedback,
- `MODIFY_AUDIO_SETTINGS` — for game audio,
- `WAKE_LOCK` — for bundled audio playback,
- `INTERNET` and `ACCESS_NETWORK_STATE` — included by the React Native/Expo runtime
  but unused by gameplay.

No camera, microphone, location, contacts, storage or advertising identifiers are used.
The app does not read files outside its own private storage.

## Children and third parties

The game contains no user-generated content, no chat, no external links and no third-party
data collection. It is suitable for a general audience.

## Changes

If this policy changes, the updated text will ship with a new app version and list a new
effective date.

## Contact

For privacy questions, contact the developer at
[doanquochieu2104@gmail.com](mailto:doanquochieu2104@gmail.com).

## In the app

The same policy is available inside the app at **Settings → Privacy Policy**
(`src/app/privacy.tsx`).
