import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { useSettingsStore } from '@/stores/settings.store';

function enabled(): boolean {
  return (
    Platform.OS === 'android' && useSettingsStore.getState().hapticsEnabled
  );
}

/** Thin fire-and-forget haptics wrapper that respects the user's setting. */
export const haptics = {
  select(): void {
    if (!enabled()) return;
    Haptics.selectionAsync().catch(() => undefined);
  },
  light(): void {
    if (!enabled()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
      () => undefined,
    );
  },
  medium(): void {
    if (!enabled()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
      () => undefined,
    );
  },
  rigid(): void {
    if (!enabled()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid).catch(
      () => undefined,
    );
  },
  soft(): void {
    if (!enabled()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(
      () => undefined,
    );
  },
  success(): void {
    if (!enabled()) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => undefined,
    );
  },
  warning(): void {
    if (!enabled()) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
      () => undefined,
    );
  },
};
