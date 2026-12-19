import { useEffect, useMemo } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, View } from 'react-native';

import { useMotionPlan } from '@/services/motion';

const COLORS = [
  '#FF7A5C',
  '#FFC94D',
  '#4FD1B0',
  '#6FB7FF',
  '#A98BFF',
  '#FF8FB3',
];
const PIECES = 26;

interface Piece {
  value: Animated.Value;
  left: number;
  size: number;
  color: string;
  duration: number;
  delay: number;
  drift: number;
  spin: string;
}

/** Lightweight looping confetti overlay (native driver, no per-frame JS work). */
export function Confetti() {
  const motion = useMotionPlan();
  const { width, height } = Dimensions.get('window');
  const pieces = useMemo<Piece[]>(() => {
    const arr: Piece[] = [];
    for (let i = 0; i < PIECES; i++) {
      arr.push({
        value: new Animated.Value(0),
        left: Math.random() * width,
        size: 8 + Math.random() * 8,
        color: COLORS[i % COLORS.length],
        duration: 2000 + Math.random() * 1600,
        delay: Math.random() * 1600,
        drift: (Math.random() - 0.5) * 120,
        spin: Math.random() > 0.5 ? '1' : '0',
      });
    }
    return arr;
  }, [width]);

  useEffect(() => {
    if (!motion.confetti) return;
    const animations = pieces.map((p) =>
      Animated.loop(
        Animated.timing(p.value, {
          toValue: 1,
          duration: p.duration,
          delay: p.delay,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        { iterations: 2 },
      ),
    );
    animations.forEach((a) => a.start());
    return () => {
      animations.forEach((a) => a.stop());
    };
  }, [pieces, motion.confetti]);

  if (!motion.confetti) return null;

  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      {pieces.map((p, i) => {
        const translateY = p.value.interpolate({
          inputRange: [0, 1],
          outputRange: [-40, height + 40],
        });
        const translateX = p.value.interpolate({
          inputRange: [0, 1],
          outputRange: [0, p.drift],
        });
        const rotate = p.value.interpolate({
          inputRange: [0, 1],
          outputRange: ['0deg', p.spin === '1' ? '540deg' : '-540deg'],
        });
        const opacity = p.value.interpolate({
          inputRange: [0, 0.08, 0.85, 1],
          outputRange: [0, 1, 1, 0],
        });
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              left: p.left,
              top: 0,
              width: p.size,
              height: p.size * 0.6,
              borderRadius: 3,
              backgroundColor: p.color,
              opacity,
              transform: [{ translateY }, { translateX }, { rotate }],
            }}
          />
        );
      })}
    </View>
  );
}
