import { describe, expect, test } from 'bun:test';

import { MARKER, injectReleaseSigning } from '../releaseSigningGradle.js';

const TEMPLATE = `apply plugin: "com.android.application"
apply plugin: "org.jetbrains.kotlin.android"
apply plugin: "com.facebook.react"

def projectRoot = rootDir.getAbsoluteFile().getParentFile().getAbsolutePath()

android {
    namespace 'com.snappio.game'

    defaultConfig {
        applicationId 'com.snappio.game'
        versionCode 2
        versionName "1.0.1"
    }

    signingConfigs {
        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
    }

    buildTypes {
        debug {
            signingConfig signingConfigs.debug
        }
        release {
            signingConfig signingConfigs.debug
            minifyEnabled true
        }
    }
}

dependencies {
    implementation("com.facebook.react:react-android")
}
`;

describe('release signing gradle injector', () => {
  test('injects env-driven signing config, release selection and production guard', () => {
    const { contents, applied } = injectReleaseSigning(TEMPLATE);
    expect(applied).toBe(true);
    expect(contents).toContain(`// ${MARKER}`);
    expect(contents).toContain('SNAPPIO_UPLOAD_STORE_FILE');
    expect(contents).toContain('SNAPPIO_QA_RELEASE');
    expect(contents).toContain(
      'if (hasSnappioUploadSigning && !snappioQaRelease)',
    );
    expect(contents).toContain('signingConfig signingConfigs.release');
    expect(contents).toContain('gradle.taskGraph.whenReady');
    expect(contents).toContain(
      'Refusing to build a release without SNAPPIO_UPLOAD_*',
    );
    // Debug buildType stays on the debug key.
    expect(contents).toContain(
      'debug {\n            signingConfig signingConfigs.debug\n        }',
    );
    // Guard sits at top level before dependencies.
    expect(contents.indexOf(MARKER)).toBeLessThan(
      contents.indexOf('android {'),
    );
    expect(contents.indexOf('gradle.taskGraph.whenReady')).toBeLessThan(
      contents.indexOf('dependencies {'),
    );
  });

  test('is idempotent when run twice (prebuild reruns)', () => {
    const once = injectReleaseSigning(TEMPLATE);
    const twice = injectReleaseSigning(once.contents);
    expect(twice.applied).toBe(false);
    expect(twice.contents).toBe(once.contents);
  });

  test('fails loudly if the expected Gradle blocks are missing', () => {
    expect(() => injectReleaseSigning('android {}\n')).toThrow();
    expect(() =>
      injectReleaseSigning('android {\n    signingConfigs {\n    }\n}\n'),
    ).toThrow();
    expect(() =>
      injectReleaseSigning(
        'android {\n    signingConfigs {\n    }\n    buildTypes {\n        release {\n        }\n    }\n}\ndependencies {\n}\n',
      ),
    ).toThrow();
  });
});
