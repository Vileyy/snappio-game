import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/common/AppText';
import { Palette, Radius, Shadows, Spacing } from '@/constants/theme';
import { useT } from '@/i18n/useTranslation';
import { useMotionPlan } from '@/services/motion';

export interface TutorialCoachProps {
  accent: string;
  onSkip: () => void;
}

/**
 * Non-blocking first-run coach cue for Level 1: decorative layer ignores all
 * touches so drags pass straight through; only the Skip pill is pressable.
 */
export function TutorialCoach({ accent, onSkip }: TutorialCoachProps) {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const motion = useMotionPlan();
  const reduceMotion = motion.reduceMotion;
  const glide = useRef(new Animated.Value(0)).current;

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
      pointerEvents="box-none"
      style={[styles.root, { bottom: insets.bottom + 78 }]}
      accessibilityLiveRegion="polite"
    >
      <View
        pointerEvents="none"
        style={[styles.bubble, Shadows.soft, { borderColor: accent }]}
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
      <Pressable
        onPress={onSkip}
        accessibilityRole="button"
        accessibilityLabel={t('tutorial.skipA11y')}
        hitSlop={8}
        style={({ pressed }) => [
          styles.skip,
          { backgroundColor: 'rgba(255,255,255,0.96)', borderColor: accent },
          pressed && { opacity: 0.75 },
        ]}
      >
        <AppText variant="caption" color={Palette.ink}>
          {t('tutorial.skip')}
        </AppText>
      </Pressable>
    </View>
  );
}

/** 15% tint of the theme accent for the drag lane background. */
function accentSoft(accent: string): string {
  return `${accent}26`;
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    left: Spacing.md,
    right: Spacing.md,
    alignItems: 'center',
    gap: 6,
    zIndex: 40,
    elevation: 8,
  },
  bubble: {
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderRadius: Radius.lg,
    borderWidth: 2,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    gap: 4,
    alignSelf: 'stretch',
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
  skip: {
    borderWidth: 1.5,
    borderRadius: Radius.pill,
    paddingHorizontal: 16,
    paddingVertical: 5,
  },
});
