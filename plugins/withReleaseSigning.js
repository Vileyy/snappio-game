/**
 * Expo config plugin: injects the env-driven `SNAPPIO_UPLOAD_*` signing config
 * into the generated `android/app/build.gradle` on every `expo prebuild`.
 *
 * `android/` is gitignored (Continuous Native Generation), so the signing
 * block must live here rather than be edited by hand. Production release
 * builds require the four upload env vars; local QA releases opt in explicitly
 * with `SNAPPIO_QA_RELEASE=1` (debug-signed). See RELEASE_CHECKLIST.md §3.
 */
const { withAppBuildGradle } = require('expo/config-plugins');

const { injectReleaseSigning } = require('./releaseSigningGradle');

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (gradleConfig) => {
    const { contents } = injectReleaseSigning(gradleConfig.modResults.contents);
    gradleConfig.modResults.contents = contents;
    return gradleConfig;
  });
};
