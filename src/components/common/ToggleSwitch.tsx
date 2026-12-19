import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';

import { Palette } from '@/constants/theme';
import { useMotionPlan } from '@/services/motion';

export interface ToggleSwitchProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  accent?: string;
  accessibilityLabel: string;
  disabled?: boolean;
}

export function ToggleSwitch({
  value,
  onValueChange,
  accent = Palette.mint,
  accessibilityLabel,
  disabled = false,
}: ToggleSwitchProps) {
  const motion = useMotionPlan();
  const anim = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    if (!motion.toggleSpring) {
      anim.setValue(value ? 1 : 0);
      return;
    }
    Animated.spring(anim, {
      toValue: value ? 1 : 0,
      useNativeDriver: true,
      speed: 20,
      bounciness: 6,
    }).start();
  }, [value, anim, motion.toggleSpring]);

  const translateX = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [2, 24],
  });
  const backgroundColor = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#E3D9EB', accent],
  });

  return (
    <Pressable
      onPress={() => onValueChange(!value)}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      hitSlop={10}
      style={disabled ? styles.disabled : undefined}
    >
      <Animated.View style={[styles.track, { backgroundColor }]}>
        <Animated.View
          style={[styles.thumb, { transform: [{ translateX }] }]}
        />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: { width: 52, height: 30, borderRadius: 15, justifyContent: 'center' },
  thumb: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    shadowColor: '#3B2A4A',
    shadowOpacity: 0.22,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  disabled: { opacity: 0.5 },
});
