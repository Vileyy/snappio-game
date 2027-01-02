# SNAPPIO — Android / Google Play Release Checklist

> Status reflects this workspace. Items marked **USER ACTION** cannot be completed by
> the agent (credentials, Play Console account, irreversible publishing decisions).
> The Play AAB is signed with the upload key created locally outside the repo; the QA
> release APK remains debug-signed and must not be uploaded. See §3–§4 and §9.

## 1. Application identity

| Item                          | Value                                                                                                                        | Status                                                                                                      |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| App name                      | SNAPPIO                                                                                                                      | ✅ `app.json`                                                                                               |
| Android package               | `com.snappio.game`                                                                                                           | ✅ confirmed by the user — changing after release is impossible                                             |
| Version name                  | `1.0.17`                                                                                                                     | ✅ `app.json`                                                                                               |
| Version code                  | `19`                                                                                                                         | ✅ `app.json`                                                                                               |
| Orientation                   | portrait, locked                                                                                                             | ✅                                                                                                          |
| Min SDK                       | 24 (Android 7.0)                                                                                                             | ✅ generated                                                                                                |
| Target / compile SDK          | target 36 (Android 16) / compile 37                                                                                          | ✅ verified Play requires target ≥36 for new apps since 31 Aug 2026                                         |
| 16 KB page size               | All 64-bit `.so` LOAD segments 0x4000-aligned; `zipalign -P 16 4` passes                                                     | ✅ verified; app runs on 16 KB emulator (`getconf PAGE_SIZE` = 16384)                                       |
| Adaptive icon                 | foreground/background/monochrome + `#FFE4CC`                                                                                 | ✅ generated                                                                                                |
| Splash                        | `#FFE9DC`, brand mark 200 dp                                                                                                 | ✅                                                                                                          |
| Permissions (merged manifest) | INTERNET, ACCESS_NETWORK_STATE, MODIFY_AUDIO_SETTINGS, VIBRATE, WAKE_LOCK, custom `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` | ✅ no runtime/dangerous permissions; storage & SYSTEM_ALERT_WINDOW blocked via `android.blockedPermissions` |
| Audio plugin                  | background playback off, microphone off, `RECORD_AUDIO` off                                                                  | ✅                                                                                                          |
| App scheme                    | `snappio://`                                                                                                                 | ✅                                                                                                          |

## 2. Build configuration

- [x] `bunfig.toml` disables optional peer installs → unused Reanimated/Worklets/Gesture
      Handler native libs are not linked.
- [x] Release build uses R8 minify + resource shrink (Expo template).
- [x] Leftover expo-gl keep rules/`expo-build-properties` removed (`TODO-015`); the
      flat-2D board builds clean with R8 and passes the release smoke test.
- [x] Hermes enabled by Expo template.
- [x] `reactCompiler` experiment disabled intentionally.
- [x] Native folders are generated (CNG): `bunx expo prebuild -p android --no-install`.
- [x] Release APK built locally for testing (`android/app/build/outputs/apk/release/`).

### Local release APK (testing only)

`SNAPPIO_QA_RELEASE=1` is the explicit opt-in that lets a release build use the debug
keystore for QA; without it, release builds fail until upload env vars are present.
That build is for QA only and must never be uploaded to Play.

```bash
bunx expo prebuild -p android --no-install
cd android && SNAPPIO_QA_RELEASE=1 ./gradlew assembleRelease   # or -PreactNativeArchitectures=arm64-v8a
adb install -r app/build/outputs/apk/release/app-release.apk
```

Measured final QA APK (`-PreactNativeArchitectures=arm64-v8a`, R8, debug cert):
**27,794,251 bytes (27.79 MB / 26.51 MiB)**.
A universal APK across all ABIs would be larger; Play serves per-device splits from the AAB.
Release APK signing verified as **Android Debug certificate** (`CN=Android Debug`) → QA only.
All native libraries are 16 KB page-size aligned (verified with ELF program headers and
`zipalign -c -P 16 4`).

## 3. Signing — **USER ACTION**

No keystore, password or Play credential is committed to this repo (by design).
The signing block is injected into the generated `android/app/build.gradle` on every
prebuild by `plugins/withReleaseSigning.js` (registered in `app.json`), so a clean
`expo prebuild -p android --clean` keeps it.

**One-time upload keystore setup (outside the repo):**

```bash
keytool -genkeypair -v -storetype PKCS12 -keystore ~/snappio-upload.keystore \
  -alias snappio -keyalg RSA -keysize 2048 -validity 10000
```

- Store the keystore + passwords in a password manager / secure backup (losing it blocks
  all future updates unless Play App Signing key reset is approved). Do not commit it:
  `.gitignore` excludes `*.jks`, `*.keystore`, `*.p8`, `*.p12`, `*.key`, `*.pem`.
- Save the four env vars in a private file outside the repo (e.g.
  `~/.config/snappio/upload-signing.env`, `chmod 600`):
  `SNAPPIO_UPLOAD_STORE_FILE`, `SNAPPIO_UPLOAD_STORE_PASSWORD`,
  `SNAPPIO_UPLOAD_KEY_ALIAS`, `SNAPPIO_UPLOAD_KEY_PASSWORD`.
  Load it with `set -a; source ~/.config/snappio/upload-signing.env; set +a`.
  Never paste passwords into CI logs or commit the file.

**Build the Play AAB:**

```bash
bunx expo prebuild -p android --clean --no-install
set -a; source ~/.config/snappio/upload-signing.env; set +a
cd android && ./gradlew bundleRelease
# → app/build/outputs/bundle/release/app-release.aab
```

**Verify before upload:**

```bash
keytool -printcert -jarfile android/app/build/outputs/bundle/release/app-release.aab
jarsigner -verify android/app/build/outputs/bundle/release/app-release.aab
zipalign -c -P 16 4 android/app/build/outputs/bundle/release/app-release.aab
```

The AAB SHA-256 certificate fingerprint must match `keytool -list -v` on the upload
keystore; version name/code come from `app.json` (`1.0.17` / `19`).

**Local QA release exception:** `SNAPPIO_QA_RELEASE=1 ./gradlew assembleRelease`
produces a debug-signed APK for device testing. The production guard still refuses
`bundleRelease`/`assembleRelease` when the upload env vars are missing and the QA flag
is not set.

**Option A alternative — EAS-managed:**

```bash
bunx eas-cli login
bunx eas-cli build --platform android --profile production
bunx eas-cli submit --platform android
```

Requires an `eas.json` with a production profile (add when the account is available).

## 4. Artifacts

| Artifact                      | Status                                                                                                                                                                                                                                                                                                                                                              |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Release APK (arm64, local QA) | ✅ debug-signed QA only (`SNAPPIO_QA_RELEASE=1 ./gradlew assembleRelease`) — not for upload                                                                                                                                                                                                                                                                         |
| Universal APK                 | ⬜ optional for sideload QA                                                                                                                                                                                                                                                                                                                                         |
| Signed AAB for Play           | ✅ `android/app/build/outputs/bundle/release/app-release.aab` + copy `~/SNAPPIO-upload/snappio-1.0.4-upload-vi.aab` (56604465 bytes, v1.0.4 / code 5, 69 levels / 23 rooms, SHA-256 `a6ced1f9…b4893`) signed with upload cert `CN=SNAPPIO Upload` (SHA1 `6E:83:FE:D7:…:5D:99`), jarsigner verified, 16 KB `zipalign -P 16 4` OK — ready to upload to closed testing |
| Signed AAB for Play (v1.0.5)  | ✅ `android/app/build/outputs/bundle/release/app-release.aab` + copy `~/SNAPPIO-upload/snappio-1.0.5-upload-vi.aab` (57642279 bytes, v1.0.5 / code 6, 69 levels / 23 rooms, SHA-256 `797beb209ce1eb4763f075a96cb870e8bf62d57e7fadcc2e76a6992009d5a37f`) signed with upload cert `CN=SNAPPIO Upload` (SHA1 `6E:83:FE:D7:…:5D:99`), jarsigner verified, 16 KB `zipalign -P 16 4` OK — ready to upload to closed testing |
| Signed AAB for Play (v1.0.6)  | ✅ `android/app/build/outputs/bundle/release/app-release.aab` + copy `~/SNAPPIO-upload/snappio-1.0.6-upload-vi.aab` (57646287 bytes, v1.0.6 / code 7, 69 levels / 23 rooms, SHA-256 `245c9481076e2e483b2e3db85db3b85b640a8a69bd777d4d5941d500e994756f`) signed with upload cert `CN=SNAPPIO Upload` (SHA1 `6E:83:FE:D7:…:5D:99`), jarsigner verified, 16 KB `zipalign -P 16 4` OK — ready to upload to closed testing |
| Signed AAB for Play (v1.0.7)  | ✅ `android/app/build/outputs/bundle/release/app-release.aab` + copy `~/SNAPPIO-upload/snappio-1.0.7-upload-vi.aab` (57648588 bytes, v1.0.7 / code 8, 69 levels / 23 rooms, SHA-256 `b7cae2dfd0a4a98dcc9ffc84d31eeb3992895f3c58d8d7e249f9eab76c99bcb4`) signed with upload cert `CN=SNAPPIO Upload` (SHA1 `6E:83:FE:D7:…:5D:99`), jarsigner verified, 16 KB `zipalign -P 16 4` OK — ready to upload to closed testing |
| Signed AAB for Play (v1.0.7, code 9) | ✅ `android/app/build/outputs/bundle/release/app-release.aab` + copy `~/SNAPPIO-upload/snappio-1.0.7-upload-vi.aab` (57648816 bytes, v1.0.7 / code 9, 69 levels / 23 rooms, SHA-256 `a5e41f8de057e1a904c42bf2382320f55bd0c4b6c5cfabdcd3d0db99930c95fb`) signed with upload cert `CN=SNAPPIO Upload` (SHA1 `6E:83:FE:D7:…:5D:99`), jarsigner verified, 16 KB `zipalign -P 16 4` OK — ready to upload to closed testing (code 8 backup: `snappio-1.0.7-8-upload-vi.aab`) |
| Signed AAB for Play (v1.0.8, code 10) | ✅ `android/app/build/outputs/bundle/release/app-release.aab` + copy `~/SNAPPIO-upload/snappio-1.0.8-upload-vi.aab` (57679156 bytes, v1.0.8 / code 10, 69 levels / 23 rooms, SHA-256 `839fee30217997cf13b515f39d5d1e327914295c7ea9057457e18e63d375ea29`) signed with upload cert `CN=SNAPPIO Upload` (SHA1 `6E:83:FE:D7:…:5D:99`), jarsigner verified, 16 KB `zipalign -P 16 4` OK — ready to upload to closed testing |
| Signed AAB for Play (v1.0.9, code 11) | ✅ `android/app/build/outputs/bundle/release/app-release.aab` + copy `~/SNAPPIO-upload/snappio-1.0.9-upload-vi.aab` (57679540 bytes, v1.0.9 / code 11, 69 levels / 23 rooms, SHA-256 `3a35d67c87d05f90e7a5e80ec980101fe523537fa716a77209e332667a506d2b`) signed with upload cert `CN=SNAPPIO Upload` (SHA1 `6E:83:FE:D7:…:5D:99`), jarsigner verified, 16 KB `zipalign -P 16 4` OK — ready to upload to closed testing |
| Signed AAB for Play (v1.0.10, code 12) | ✅ `android/app/build/outputs/bundle/release/app-release.aab` + copy `~/SNAPPIO-upload/snappio-1.0.10-upload-vi.aab` (57680136 bytes, v1.0.10 / code 12, 69 levels / 23 rooms, SHA-256 `68f849d8c28d68ca0c170e42de62ec4b60f8d316a9b931ffbcf116a2461ba635`) signed with upload cert `CN=SNAPPIO Upload` (SHA1 `6E:83:FE:D7:…:5D:99`), jarsigner verified, 16 KB `zipalign -P 16 4` OK — ready to upload to closed testing |
| Signed AAB for Play (v1.0.11, code 13) | ✅ `android/app/build/outputs/bundle/release/app-release.aab` + copy `~/SNAPPIO-upload/snappio-1.0.11-upload-vi.aab` (57681299 bytes, v1.0.11 / code 13, 69 levels / 23 rooms, SHA-256 `d0877e37218e0697fca30883481b75b7d3e187380ed1fff75b2c44db7e2308fa`) signed with upload cert `CN=SNAPPIO Upload` (SHA1 `6E:83:FE:D7:…:5D:99`), jarsigner verified, 16 KB `zipalign -P 16 4` OK — ready to upload to closed testing |
| Signed AAB for Play (v1.0.12, code 14) | ✅ `android/app/build/outputs/bundle/release/app-release.aab` + copy `~/SNAPPIO-upload/snappio-1.0.12-upload-vi.aab` (57675845 bytes, v1.0.12 / code 14, 69 levels / 23 rooms, SHA-256 `022ae889b4a4b69df6f6ad183ab7c9551d29adb44ce7270bf73eaea6d3a701ef`) signed with upload cert `CN=SNAPPIO Upload` (SHA1 `6E:83:FE:D7:…:5D:99`), jarsigner verified, 16 KB `zipalign -P 16 4` OK — ready to upload to closed testing |
| Signed AAB for Play (v1.0.13, code 15) | ✅ `android/app/build/outputs/bundle/release/app-release.aab` + copy `~/SNAPPIO-upload/snappio-1.0.13-upload-vi.aab` (57675893 bytes, v1.0.13 / code 15, 69 levels / 23 rooms, SHA-256 `82827c4a021492c8bcfcffc5f953a9d0afebd38ed54c0068052baf31910f0cff`) signed with upload cert `CN=SNAPPIO Upload` (SHA1 `6E:83:FE:D7:…:5D:99`), jarsigner verified, 16 KB `zipalign -P 16 4` OK — ready to upload to closed testing |
| Signed AAB for Play (v1.0.14, code 16) | ✅ `android/app/build/outputs/bundle/release/app-release.aab` + copy `~/SNAPPIO-upload/snappio-1.0.14-upload-vi.aab` (57676959 bytes, v1.0.14 / code 16, 69 levels / 23 rooms, SHA-256 `561747c9c6113d9d4f46df40f644a8f2d6c15673026d2ebbb04eca497ee71596`) signed with upload cert `CN=SNAPPIO Upload` (SHA1 `6E:83:FE:D7:…:5D:99`), jarsigner verified, 16 KB `zipalign -P 16 4` OK — ready to upload to closed testing |
| Signed AAB for Play (v1.0.15, code 17) | ✅ `android/app/build/outputs/bundle/release/app-release.aab` + copy `~/SNAPPIO-upload/snappio-1.0.15-upload-vi.aab` (57676944 bytes, v1.0.15 / code 17, 69 levels / 23 rooms, SHA-256 `fbccf68a6a791b0f7274e2b545350e76d06b04445737e4c155f839bd00c67308`) signed with upload cert `CN=SNAPPIO Upload` (SHA1 `6E:83:FE:D7:…:5D:99`), jarsigner verified, 16 KB `zipalign -P 16 4` OK — ready to upload to production |
| Signed AAB for Play (v1.0.16, code 18) | ✅ `android/app/build/outputs/bundle/release/app-release.aab` + copy `~/SNAPPIO-upload/snappio-1.0.16-upload-vi.aab` (57678204 bytes, v1.0.16 / code 18, 69 levels / 23 rooms, SHA-256 `d3b454f5405697f134cf159e77b961dc7242cf9b77fb589dc53e9ca05b464322`) signed with upload cert `CN=SNAPPIO Upload` (SHA1 `6E:83:FE:D7:…:5D:99`), jarsigner verified, 16 KB `zipalign -P 16 4` OK — ready to upload to closed testing |
| Signed AAB for Play (v1.0.17, code 19) | ✅ `android/app/build/outputs/bundle/release/app-release.aab` + copy `~/SNAPPIO-upload/snappio-1.0.17-upload-vi.aab` (57678119 bytes, v1.0.17 / code 19, 69 levels / 23 rooms, SHA-256 `328836cd5451965363a60bcf575257427a3dc256cf219dda97efd75e13b02a40`) signed with upload cert `CN=SNAPPIO Upload` (SHA1 `6E:83:FE:D7:…:5D:99`), jarsigner verified, 16 KB `zipalign -P 16 4` OK — ready to upload to production |
| Debug APK                     | ✅ used for Metro iteration only                                                                                                                                                                                                                                                                                                                                    |

## 5. Store listing assets

| Asset                                     | Status                                                                                                                                                                                                                                                                 |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App icon 512×512                          | ✅ derive from `assets/images/icon.png` (`store/icon-512.png` generated)                                                                                                                                                                                               |
| Feature graphic 1024×500                  | ✅ `store/feature-graphic.png` regenerated from the current 69-level script                                                                                                                                                                                            |
| Phone screenshots (min 2, 1080×1920 9:16) | ✅ 5 fresh 1080×1920 captures from the current 69-level/23-room QA release build (Pixel 9 emulator, `scripts/store-capture.ts` + `generate-store-assets.py`): Gameplay (Level 2, 6 items), Complete, Home (Daily Tidy + 69 levels/23 rooms), Levels chapters, Settings |
| Short description (≤80 chars)             | ✅ in `store/STORE_LISTING.md` (EN + VI)                                                                                                                                                                                                                               |
| Full description (≤4000 chars)            | ✅ in `store/STORE_LISTING.md` (EN + VI)                                                                                                                                                                                                                               |
| Release notes (v1.0.17)                   | ✅ in `store/STORE_LISTING.md`                                                                                                                                                                                                                                         |
| Category                                  | Puzzle / Casual                                                                                                                                                                                                                                                        |
| Tags                                      | puzzle, organizing, relaxing, tidy-up, casual                                                                                                                                                                                                                          |
| Contact email / website                   | ✅ `doanquochieu2104@gmail.com`                                                                                                                                                                                                                                        |
| Privacy policy URL                        | ✅ https://vileyy.github.io/snappio-game/privacy/ (also linked in-app at Settings → Privacy Policy)                                                                                                                                                                    |

### Listing copy (source of truth: `store/STORE_LISTING.md`)

The English and Vietnamese short/full descriptions and release notes are kept verbatim
in `store/STORE_LISTING.md` (69 levels / 23 themed rooms, Relaxed Mode, Tidy Album,
order-twist levels, v1.0.17 release notes). Copy them from there into Play Console —
do not maintain a second copy in this checklist.

## 6. Declarations (verify against actual behavior)

| Declaration                         | Answer                                                                                                                                                                                                 |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Ads                                 | No ads / no ad SDKs                                                                                                                                                                                    |
| In-app purchases                    | None                                                                                                                                                                                                   |
| Data collected                      | **None** (no analytics, no accounts, no network calls by the game)                                                                                                                                     |
| Data shared                         | **None**                                                                                                                                                                                               |
| Data stored on device               | Progress + audio/haptics settings in AsyncStorage (not transmitted)                                                                                                                                    |
| Permissions                         | No dangerous/runtime permissions. Normal manifest permissions: INTERNET, ACCESS_NETWORK_STATE, WAKE_LOCK (Expo/Media3 defaults, unused by gameplay), MODIFY_AUDIO_SETTINGS (audio), VIBRATE (haptics). |
| Target audience                     | General casual audience, 13+ recommended (no child-directed tracking)                                                                                                                                  |
| Content rating                      | Everyone / PEGI 3 expected (no violence, no user content)                                                                                                                                              |
| Government app / financial / health | No                                                                                                                                                                                                     |
| App access                          | Fully playable without login; no credentials required                                                                                                                                                  |
| News app                            | No                                                                                                                                                                                                     |
| Offline                             | Fully playable offline after install                                                                                                                                                                   |

Privacy policy text: `PRIVACY.md` (also in-app at Settings → Privacy Policy). It is hosted
at <https://vileyy.github.io/snappio-game/privacy/> as a public, non-editable HTML page with
no login/regional restriction. Use the same email (`doanquochieu2104@gmail.com`) in Play
Console.

## 7. Testing tracks

1. **Internal testing** — upload signed AAB, add testers (emails), install via Play.
2. **Closed testing** — required before production for new personal Play developer
   accounts (typically 12+ testers for 14 continuous days; verify the exact current policy
   in Play Console for this account).
3. **Production** — staged rollout 10% → 50% → 100%; monitor Android vitals (ANR, crash
   rate), then expand.

## 8. Pre-upload verification

- [x] `bun run typecheck`, `bun run lint`, `bun test` green (288 tests across 31 files: unit + plugin + roadmap + workflow; full gates in `TESTING.md` §1).
- [x] Verify targetSdk 36 and 16 KB page-size support (ELF alignment + `zipalign -P 16 4`; ran on 16 KB emulator).
- [x] Check `adb logcat` for zero crashes/JS exceptions during E2E smoke + stress run.
- [x] Confirm package name `com.snappio.game` with the user.
- [x] Refresh store icon, feature graphic and screenshots to the current 69-level copy; privacy policy linked in app.
- [x] Recaptured the 5 phone screenshots from the current 69-level release build (Home/Levels/store assets now show 69 levels / 23 rooms).
- [x] Version code/name `19` / `1.0.17` matches `app.json` / `build.gradle`.
- [x] Install the **signed Play build** on a physical device (Redmi 12, Android 15, 2026-12-18);
      complete at least Level 1–3. Clean install from closed testing: v1.0.2 / code 3,
      installer `com.android.vending`, Play App Signing V3.0 cert
      `CN=Android, OU=Android, O=Google Inc.` SHA-256 `8802ee1f…3386` (Play source stamp
      SHA-256 `3257d599…bd6d`). See `TESTING.md`.
- [x] Verify audio, haptics, pause, restart, background/foreground auto-pause, back behavior
      and kill+relaunch persistence on the signed build (Redmi 12, 2026-12-18).
- [x] Verify no permissions prompt appears (none needed).
- [ ] Upload store icon, feature graphic, ≥2 phone screenshots, descriptions, privacy URL, contact email.
- [ ] Complete Data safety (no collection/sharing) and content rating questionnaire.
- [ ] Set up Play App Signing and build/upload the **signed** AAB (not the debug-signed QA file).
- [ ] Complete Play Console testing requirements if using a new personal developer account (see §9).
- [ ] **Explicit user approval** before production release.

## 9. Known release blockers (as of this workspace)

1. Upload keystore exists locally (outside the repo) and the signed AAB is built; the
   user must back up the keystore + passwords and upload the AAB in Play Console. Local
   QA APK remains **debug-signed** and must NOT be uploaded (user action).
2. Play Console declarations still to complete: privacy URL, contact email, ads = No, app
   access = fully available without login, target audience (13+ recommended to avoid Families
   requirements), content rating questionnaire, Data safety = no collection/sharing (user action).
3. Signed-build QA on the Redmi 12 (Android 15, 2026-12-18) passed for the live
   closed-testing build v1.0.2 / code 3 (`snappio-1.0.2-upload-vi.aab`, 60 levels /
   20 rooms): clean Play install, offline Level 1–3, audio/haptics settings, pause/
   restart/background/back, persistence and update-over (`1.0.1` → `1.0.2`, progress
   preserved) verified — see `TESTING.md`. The repo now has 69 levels / 23 rooms
   (TODO-014), which are not in that live AAB; the new upload-signed 1.0.4 / code 5
   AAB (`snappio-1.0.4-upload-vi.aab`, 69 levels / 23 rooms) is built and ready for
   closed-testing upload (upload is user action), and closed-testing requirements
   (12 testers × 14 days) remain in progress (TODO-002).
   Remaining gaps from signed-build QA: update-over was tested with bundletool universal
   APKs from the upload-signed 1.0.1/1.0.2 AABs rather than through Play Store (Play
   already served 1.0.2), late-level layouts 32/45/60 were checked on the upload-signed
   local 1.0.2 build with a fixture (the live 60-level Play build predates backup
   import; levels 1–60/layout code are unchanged), and local `apksigner` 37.0.0 cannot
   parse the Android 17+ v3.2 hybrid PQC signer (ML-DSA KeyFactory unavailable) — V3.0
   signer + source stamp verified with `--max-sdk-version 36`.
4. New personal Play developer accounts created after Nov 13, 2023 require a closed test with
   12 testers opted in continuously for 14 days before applying for production access; org
   accounts need their own verification/D-U-N-S setup (user action).
