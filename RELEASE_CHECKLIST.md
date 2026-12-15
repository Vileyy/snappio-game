# SNAPPIO — Android / Google Play Release Checklist

> Status reflects this workspace. Items marked **USER ACTION** cannot be completed by
> the agent (credentials, Play Console account, irreversible publishing decisions).
> The AAB was intentionally **not built** in this session (per user instruction).

## 1. Application identity

| Item | Value | Status |
| --- | --- | --- |
| App name | SNAPPIO | ✅ `app.json` |
| Android package | `com.snappio.game` | ⚠️ **PROPOSED** — must be confirmed by the user before first upload; changing after release is impossible |
| Version name | `1.0.0` | ✅ |
| Version code | `1` | ✅ |
| Orientation | portrait, locked | ✅ |
| Min SDK | 24 (Android 7.0) | ✅ generated |
| Target / compile SDK | target 36 (Android 16) / compile 37 | ✅ verified Play requires target ≥36 for new apps since 31 Aug 2026 |
| Adaptive icon | foreground/background/monochrome + `#FFE4CC` | ✅ generated |
| Splash | `#FFE9DC`, brand mark 200 dp | ✅ |
| Permissions (merged manifest) | INTERNET, ACCESS_NETWORK_STATE, MODIFY_AUDIO_SETTINGS, VIBRATE, WAKE_LOCK, custom `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` | ✅ no runtime/dangerous permissions; storage & SYSTEM_ALERT_WINDOW blocked via `android.blockedPermissions` |
| Audio plugin | background playback off, microphone off, `RECORD_AUDIO` off | ✅ |
| App scheme | `snappio://` | ✅ |

## 2. Build configuration

- [x] `bunfig.toml` disables optional peer installs → unused Reanimated/Worklets/Gesture
      Handler native libs are not linked.
- [x] Release build uses R8 minify + resource shrink (Expo template).
- [x] expo-gl R8 keep rules via `expo-build-properties` (`extraProguardRules`) — without
      these the release build crashed on the first GLView.
- [x] Hermes enabled by Expo template.
- [x] `reactCompiler` experiment disabled intentionally.
- [x] Native folders are generated (CNG): `bunx expo prebuild -p android --no-install`.
- [x] Release APK built locally for testing (`android/app/build/outputs/apk/release/`).

### Local release APK (testing only)

The generated `android/app/build.gradle` signs **release with the debug keystore**.
That build is for QA only and must never be uploaded to Play.

```bash
bunx expo prebuild -p android --no-install
cd android && ./gradlew assembleRelease          # or -PreactNativeArchitectures=arm64-v8a
adb install -r app/build/outputs/apk/release/app-release.apk
```


Measured final QA APK (`-PreactNativeArchitectures=arm64-v8a`, R8, debug cert):
**29,332,144 bytes (29.33 MB / 27.97 MiB)** — native libs 19.35 MB, dex 3.45 MB,
Hermes JS bundle 3.10 MB, resources 1.49 MB, resources.arsc 1.44 MB, audio ~0.55 MB.
A universal APK across all ABIs would be larger; Play serves per-device splits from the AAB.
Release APK signing verified as **Android Debug certificate** (`CN=Android Debug`) → QA only.


## 3. Signing — **USER ACTION**

No keystore, password or Play credential exists in this repo (by design).

**Option A — EAS-managed (recommended, no local secrets):**

```bash
bunx eas-cli login
bunx eas-cli build --platform android --profile production
bunx eas-cli submit --platform android
```

Requires an `eas.json` with a production profile (add when the account is available).

**Option B — local upload keystore:**

```bash
keytool -genkeypair -v -storetype PKCS12 -keystore snappio-upload.keystore \
  -alias snappio -keyalg RSA -keysize 2048 -validity 10000
```

- Store the keystore + passwords in a password manager / secure backup (losing it blocks
  all future updates unless Play App Signing key reset is approved).
- Never commit it (`.gitignore` already excludes `*.jks`, `*.keystore`? verify) and never
  paste passwords into CI logs.
- Configure `android/app/build.gradle` signing via environment variables in a **local,
  uncommitted** file, then `./gradlew bundleRelease`.

## 4. Artifacts

| Artifact | Status |
| --- | --- |
| Release APK (arm64, local QA) | ✅ 29.33 MB built, installed, E2E-tested on emulator (debug cert — not for upload) |
| Universal APK | ⬜ optional for sideload QA |
| AAB for Play | ⛔ **not built** (user instruction). Build with `./gradlew bundleRelease` after signing |
| Debug APK | ✅ used for Metro iteration only |

## 5. Store listing assets

| Asset | Status |
| --- | --- |
| App icon 512×512 | ✅ derive from `assets/images/icon.png` (`store/icon-512.png` generated) |
| Feature graphic 1024×500 | ✅ `store/feature-graphic.png` |
| Phone screenshots (min 2, 1080×2160) | ✅ 5 real release-build captures in `store/screenshots/` (Home, Levels, Gameplay, Complete, Settings) — recapture on a physical device before publishing if possible |
| Short description (≤80 chars) | ✅ see below |
| Full description (≤4000 chars) | ✅ see below |
| Release notes | ✅ see below |
| Category | Puzzle / Casual |
| Tags | puzzle, organizing, relaxing, 3D, casual |
| Contact email / website | ⚠️ **USER ACTION** required |
| Privacy policy URL | ⚠️ **USER ACTION** — not hosted; policy text available in `PRIVACY.md` to publish on any static host |

### Short description
```
Tidy cozy 3D rooms: drag, snap and relax. 30 satisfying organizing puzzles.
```

### Full description (draft)
```
SNAPPIO is a calm, colorful 3D organizing puzzle. Every level is a messy little room —
a study desk, a kitchen counter, a travel bag — filled with cute objects scattered around.
Pick one up, drag it to its matching glowing spot and watch it snap into place with a
satisfying bounce, sparkles and a gentle chime.

• 30 hand-crafted levels across 10 themed rooms
• Real interactive 3D objects you can pick up, drag and snap
• One-finger, one-hand friendly controls
• Gentle star scoring — no timers, no pressure
• Helpful hints that show you the right spot
• Calm original music and satisfying sound effects
• Save your stars and progress offline
• No ads, no accounts, no tracking, no purchases

Tidy up. Snap. Relax.
```

### Release notes (v1.0.0)
```
First release! 30 cozy puzzles across 10 rooms. Drag, snap, relax.
```

## 6. Declarations (verify against actual behavior)

| Declaration | Answer |
| --- | --- |
| Ads | No ads / no ad SDKs |
| In-app purchases | None |
| Data collected | **None** (no analytics, no accounts, no network calls by the game) |
| Data shared | **None** |
| Data stored on device | Progress + audio/haptics settings in AsyncStorage (not transmitted) |
| Permissions | No dangerous/runtime permissions. Normal manifest permissions: INTERNET, ACCESS_NETWORK_STATE, WAKE_LOCK (Expo/Media3 defaults, unused by gameplay), MODIFY_AUDIO_SETTINGS (audio), VIBRATE (haptics). |
| Target audience | General casual audience, 13+ recommended (no child-directed tracking) |
| Content rating | Everyone / PEGI 3 expected (no violence, no user content) |
| Government app / financial / health | No |
| App access | Fully playable without login; no credentials required |
| News app | No |
| Offline | Fully playable offline after install |

Privacy policy text: `PRIVACY.md` (states no data collection, local storage only). Must be
hosted at a public URL for Play submission.

## 7. Testing tracks

1. **Internal testing** — upload signed AAB, add testers (emails), install via Play.
2. **Closed testing** — required before production for new personal Play developer
   accounts (typically 12+ testers for 14 continuous days; verify the exact current policy
   in Play Console for this account).
3. **Production** — staged rollout 10% → 50% → 100%; monitor Android vitals (ANR, crash
   rate), then expand.

## 8. Pre-upload verification

- [ ] `bun run typecheck`, `bun run lint`, `bun test` green.
- [ ] Install the **signed AAB/APK** on a physical device; complete at least Level 1–3.
- [ ] Verify audio, haptics, pause, background/foreground, kill+relaunch persistence.
- [ ] Verify no permissions prompt appears (none needed).
- [ ] Check `adb logcat` for zero crashes/JS exceptions during a 10-minute session.
- [ ] Confirm package name `com.snappio.game` with the user.
- [ ] Confirm version code/name; bump versionCode for every upload.
- [ ] Upload store icon, feature graphic, ≥2 phone screenshots, descriptions, privacy URL.
- [ ] Complete Data safety (no collection/sharing) and content rating questionnaire.
- [ ] Set up Play App Signing (or upload keystore).
- [ ] **Explicit user approval** before production release.

## 9. Known release blockers (as of this workspace)

1. Package name is a proposal — needs user confirmation.
2. Upload keystore / EAS credentials not configured (user action).
3. Privacy policy is not hosted (user action).
4. No physical-device validation performed.
5. AAB intentionally not built (user instruction); signed AAB still required for upload.
