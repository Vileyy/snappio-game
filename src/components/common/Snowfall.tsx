import { useEffect, useMemo } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, View } from 'react-native';

import { isHolidaySeason } from '@/game/seasonal';
import { useMotionPlan } from '@/services/motion';

const FLAKES = 26;
const COLORS = ['#FFFFFF', '#DCEFFF', '#BFDFFF'];

interface Flake {
  value: Animated.Value;
  left: number;
  size: number;
  color: string;
  duration: number;
  delay: number;
  drift: number;
  opacity: number;
}

/** Lightweight looping snow overlay (native driver, no per-frame JS work). */
export function Snowfall() {
  const motion = useMotionPlan();
  const holiday = isHolidaySeason(new Date());
  const { width, height } = Dimensions.get('window');
  const flakes = useMemo<Flake[]>(() => {
    if (!holiday) return [];
    const arr: Flake[] = [];
    for (let i = 0; i < FLAKES; i++) {
      arr.push({
        value: new Animated.Value(0),
        left: Math.random() * width,
        size: 5 + Math.random() * 4,
        color: COLORS[i % COLORS.length],
        duration: 4500 + Math.random() * 3500,
        delay: Math.random() * 4500,
        drift: (Math.random() - 0.5) * 60,
        opacity: 0.55 + Math.random() * 0.4,
      });
    }
    return arr;
  }, [holiday, width]);

  useEffect(() => {
    if (!holiday || !motion.snowfall) return;
    const animations = flakes.map((f) =>
      Animated.loop(
        Animated.timing(f.value, {
          toValue: 1,
          duration: f.duration,
          delay: f.delay,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ),
    );
    animations.forEach((a) => a.start());
    return () => {
      animations.forEach((a) => a.stop());
    };
  }, [flakes, holiday, motion.snowfall]);

  if (!holiday || !motion.snowfall) return null;

  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      {flakes.map((f, i) => {
        const translateY = f.value.interpolate({
          inputRange: [0, 1],
          outputRange: [-24, height + 24],
        });
        const translateX = f.value.interpolate({
          inputRange: [0, 1],
          outputRange: [0, f.drift],
        });
        const opacity = f.value.interpolate({
          inputRange: [0, 0.1, 0.85, 1],
          outputRange: [0, f.opacity, f.opacity, 0],
        });
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              left: f.left,
              top: 0,
              width: f.size,
              height: f.size,
              borderRadius: f.size / 2,
              backgroundColor: f.color,
              opacity,
              transform: [{ translateY }, { translateX }],
            }}
          />
        );
      })}
    </View>
  );
}
