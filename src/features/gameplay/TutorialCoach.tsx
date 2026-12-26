import { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/common/AppText';
import { Palette, Radius, Shadows, Spacing } from '@/constants/theme';
import { useT } from '@/i18n/useTranslation';
import { useMotionPlan } from '@/services/motion';
import type { LevelLayout } from '@/types/game';
import { tutorialBubbleBottom } from './tutorial-placement';

export interface TutorialCoachProps {
  accent: string;
  layout: LevelLayout;
}

/**
 * Non-blocking first-run coach cue for Level 1: decorative layer ignores all
 * touches so drags pass straight through. Parked between the tray and the
 * scattered items so it never hides a draggable item.
 */
export function TutorialCoach({ accent, layout }: TutorialCoachProps) {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const motion = useMotionPlan();
  const reduceMotion = motion.reduceMotion;
  const glide = useRef(new Animated.Value(0)).current;
  const bubbleBottom = tutorialBubbleBottom(layout, {
    height,
    insetTop: insets.top,
    insetBottom: insets.bottom,
  });

  useEffect(() => {
    if (!motion.pulseLoops) {
      glide.setValue(0.5);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glide, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(glide, {
          toValue: 0,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [glide, motion.pulseLoops]);

  const translateX = glide.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 96],
  });
  const handOpacity = glide.interpolate({
    inputRange: [0, 0.2, 0.8, 1],
    outputRange: [0.35, 1, 1, 0.35],
  });

  return (
    <View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={[
        styles.bubble,
        Shadows.soft,
        { borderColor: accent, bottom: bubbleBottom },
      ]}
    >
      <View style={styles.dragRow}>
        <View
          style={[styles.dragLane, { backgroundColor: accentSoft(accent) }]}
        >
          <Animated.Text
            style={[
              styles.hand,
              {
                opacity: reduceMotion ? 1 : handOpacity,
                transform: [{ translateX: reduceMotion ? 44 : translateX }],
              },
            ]}
          >
            ☝
          </Animated.Text>
        </View>
        <AppText variant="label" color={Palette.ink} style={styles.dragText}>
          {t('tutorial.drag')}
        </AppText>
      </View>
      <AppText
        variant="caption"
        color={Palette.inkSoft}
        style={styles.hintText}
      >
        ✦ {t('tutorial.hint')}
      </AppText>
    </View>
  );
}

/** 15% tint of the theme accent for the drag lane background. */
function accentSoft(accent: string): string {
  return `${accent}26`;
}

const styles = StyleSheet.create({
  bubble: {
    position: 'absolute',
    left: Spacing.md,
    right: Spacing.md,
    zIndex: 40,
    elevation: 8,
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderRadius: Radius.lg,
    borderWidth: 2,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    gap: 3,
  },
  dragRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dragLane: {
    width: 104,
    height: 34,
    borderRadius: Radius.pill,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  hand: { position: 'absolute', fontSize: 22, lineHeight: 26, left: -8 },
  dragText: { flex: 1 },
  hintText: { lineHeight: 17 },
});
