import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import {
  initialWindowMetrics,
  SafeAreaProvider,
} from 'react-native-safe-area-context';

import { SplashOverlay } from '@/components/common/SplashOverlay';
import { audioManager } from '@/services/audio/audio-manager';
import { DEFAULT_SETTINGS, parseProgress } from '@/services/persistence/codec';
import { parseDailyProgress } from '@/game/daily';
import {
  loadDailyProgress,
  loadProgress,
  loadSettings,
} from '@/services/persistence/storage';
import { useDailyStore } from '@/stores/daily.store';
import { useProgressStore } from '@/stores/progress.store';
import { useSettingsStore } from '@/stores/settings.store';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [splashVisible, setSplashVisible] = useState(true);

  useEffect(() => {
    let mounted = true;

    (async () => {
      let settings = { ...DEFAULT_SETTINGS };
      let progress = parseProgress(null);
      let daily = parseDailyProgress(null);
      try {
        // Never block the first frame on storage or native audio initialisation:
        // the splash must always resolve quickly, even on slow/odd devices.
        const [loadedSettings, loadedProgress, loadedDaily] = await Promise.all(
          [
            withTimeout(loadSettings(), 1500, { ...DEFAULT_SETTINGS }),
            withTimeout(loadProgress(), 1500, parseProgress(null)),
            withTimeout(loadDailyProgress(), 1500, parseDailyProgress(null)),
          ],
        );
        settings = loadedSettings;
        progress = loadedProgress;
        daily = loadedDaily;
      } catch (error) {
        console.warn('[app] bootstrap failed, continuing with defaults', error);
      }
      if (!mounted) return;
      useProgressStore.getState().hydrate(progress);
      useSettingsStore.getState().hydrate(settings);
      useDailyStore.getState().hydrate(daily);
      setReady(true);
      SplashScreen.hideAsync().catch(() => undefined);
      audioManager
        .init(settings)
        .then(() => audioManager.startMusic())
        .catch((error) => console.warn('[app] audio init failed', error));
    })();

    const subscription = AppState.addEventListener('change', (state) => {
      audioManager.handleAppState(state);
    });

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      {ready && (
        <>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShown: false,
              animation: 'fade',
              contentStyle: { backgroundColor: '#FFF3EA' },
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="levels" />
            <Stack.Screen
              name="album"
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="settings"
              options={{ animation: 'slide_from_bottom' }}
            />
            <Stack.Screen
              name="privacy"
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen
              name="game/[id]"
              options={{ animation: 'fade', gestureEnabled: false }}
            />
          </Stack>
        </>
      )}
      {splashVisible && (
        <SplashOverlay
          hide={ready}
          onFinished={() => setSplashVisible(false)}
        />
      )}
    </SafeAreaProvider>
  );
}

function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  fallback: T,
): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch(() => {
        clearTimeout(timer);
        resolve(fallback);
      });
  });
}
