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
import { tutorialBubbleBottom, tutorialStepPoints } from './tutorial-placement';

const RING_RADIUS = 42;
const HAND_OFFSET_X = -18;
const HAND_OFFSET_Y = -32;

export interface TutorialCoachProps {
  accent: string;
  layout: LevelLayout;
  /** Zero-based index of the item the player should drag next. */
  stepIndex: number;
  totalSteps: number;
  /** Localised item name for the current step. */
  itemLabel: string;
}

/**
 * Non-blocking stepped coach for Level 1: rings the next item, glides a hand
 * toward its cutout (FlatBoard reveals that slot via hintObjectId) and shows
 * step progress + instruction. Ignores touches so drags pass straight through.
 */
export function TutorialCoach({
  accent,
  layout,
  stepIndex,
  totalSteps,
  itemLabel,
}: TutorialCoachProps) {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const motion = useMotionPlan();
  const reduceMotion = motion.reduceMotion;
  const pulse = useRef(new Animated.Value(0)).current;
  const glide = useRef(new Animated.Value(0)).current;
  const bounds = {
    width,
    height,
    insetTop: insets.top,
    insetBottom: insets.bottom,
  };
  const points = tutorialStepPoints(layout, stepIndex, bounds);
  const bubbleBottom = tutorialBubbleBottom(layout, bounds);

  useEffect(() => {
    if (!motion.pulseLoops) {
      pulse.setValue(0.5);
      glide.setValue(0.5);
      return;
    }
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 750,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 750,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    const glideLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(glide, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.delay(350),
        Animated.timing(glide, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );
    pulseLoop.start();
    glideLoop.start();
    return () => {
      pulseLoop.stop();
      glideLoop.stop();
    };
  }, [glide, motion.pulseLoops, pulse]);

  if (!points) return null;

  const handX = glide.interpolate({
    inputRange: [0, 1],
    outputRange: [points.item.x + HAND_OFFSET_X, points.slot.x + HAND_OFFSET_X],
  });
  const handY = glide.interpolate({
    inputRange: [0, 1],
    outputRange: [points.item.y + HAND_OFFSET_Y, points.slot.y + HAND_OFFSET_Y],
  });
  const handOpacity = glide.interpolate({
    inputRange: [0, 0.1, 0.88, 1],
    outputRange: [0, 1, 1, 0],
  });
  const handScale = glide.interpolate({
    inputRange: [0, 0.12, 0.88, 1],
    outputRange: [0.85, 1.08, 1.08, 0.9],
  });

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View
        style={[
          styles.itemRing,
          {
            left: points.item.x - RING_RADIUS,
            top: points.item.y - RING_RADIUS,
            borderColor: accent,
            opacity: reduceMotion
              ? 1
              : pulse.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.55, 1],
                }),
            transform: [
              {
                scale: reduceMotion
                  ? 1
                  : pulse.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.92, 1.08],
                    }),
              },
            ],
          },
        ]}
      />
      <Animated.Text
        accessible={false}
        style={[
          styles.hand,
          reduceMotion
            ? {
                left: points.item.x + HAND_OFFSET_X,
                top: points.item.y + HAND_OFFSET_Y,
                opacity: 1,
              }
            : {
                left: 0,
                top: 0,
                opacity: handOpacity,
                transform: [
                  { translateX: handX },
                  { translateY: handY },
                  { scale: handScale },
                ],
              },
        ]}
      >
        ☝
      </Animated.Text>
      <View
        accessibilityLiveRegion="polite"
        style={[
          styles.bubble,
          Shadows.soft,
          { borderColor: accent, bottom: bubbleBottom },
        ]}
      >
        <View style={styles.dragRow}>
          <View style={[styles.stepBadge, { backgroundColor: accent }]}>
            <AppText style={styles.stepBadgeText}>
              {`${stepIndex + 1}/${totalSteps}`}
            </AppText>
          </View>
          <AppText variant="label" color={Palette.ink} style={styles.dragText}>
            {t('tutorial.dragItem', { item: itemLabel })}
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
    </View>
  );
}

const styles = StyleSheet.create({
  itemRing: {
    position: 'absolute',
    width: RING_RADIUS * 2,
    height: RING_RADIUS * 2,
    borderRadius: RING_RADIUS,
    borderWidth: 3,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  hand: {
    position: 'absolute',
    fontSize: 30,
    lineHeight: 34,
  },
  bubble: {
    position: 'absolute',
    left: Spacing.md,
    right: Spacing.md,
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderRadius: Radius.lg,
    borderWidth: 2,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    gap: 3,
  },
  dragRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepBadge: {
    minWidth: 42,
    height: 28,
    borderRadius: Radius.pill,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBadgeText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  dragText: { flex: 1 },
  hintText: { lineHeight: 17 },
});
