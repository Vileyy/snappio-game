import { LinearGradient } from 'expo-linear-gradient';
import { useRef, type ReactNode } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { AppText } from '@/components/common/AppText';
import { SantaHat } from '@/components/common/SantaHat';
import {
  Gradients,
  Holiday,
  Palette,
  Radius,
  Shadows,
} from '@/constants/theme';
import { isHolidaySeason } from '@/game/seasonal';
import { useMotionPlan } from '@/services/motion';

type Variant = 'coral' | 'mint' | 'sun' | 'lavender' | 'ghost';

const GRADIENTS: Record<Variant, readonly [string, string]> = {
  coral: Gradients.coral,
  mint: Gradients.mint,
  sun: Gradients.sun,
  lavender: ['#C3ABFF', '#9070F0'],
  ghost: ['#FFFFFF', '#FFF6EE'],
};

const TEXT_COLOR: Record<Variant, string> = {
  coral: '#FFFFFF',
  mint: '#FFFFFF',
  sun: '#5A3A12',
  lavender: '#FFFFFF',
  ghost: Palette.ink,
};

export interface PrimaryButtonProps {
  title: string;
  onPress: () => void;
  variant?: Variant;
  size?: 'lg' | 'md' | 'sm';
  disabled?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function PrimaryButton({
  title,
  onPress,
  variant = 'coral',
  size = 'lg',
  disabled = false,
  icon,
  style,
  accessibilityLabel,
}: PrimaryButtonProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const motion = useMotionPlan();
  const holiday = isHolidaySeason(new Date());
  const snowEdge = variant === 'ghost' ? Holiday.iceDeep : 'transparent';
  const hatSize = size === 'lg' ? 26 : size === 'md' ? 21 : 18;

  const pressIn = () => {
    if (!motion.springs) return;
    Animated.spring(scale, {
      toValue: 0.955,
      useNativeDriver: true,
      speed: 40,
      bounciness: 0,
    }).start();
  };
  const pressOut = () => {
    if (!motion.springs) return;
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 22,
      bounciness: 10,
    }).start();
  };

  const height = size === 'lg' ? 62 : size === 'md' ? 52 : 44;
  const paddingH = size === 'lg' ? 24 : size === 'md' ? 14 : 14;
  const fontSizeStyle =
    size === 'lg'
      ? styles.textLg
      : size === 'md'
        ? styles.textMd
        : styles.textSm;

  return (
    <Animated.View
      style={[{ transform: [{ scale }] }, disabled && styles.disabled, style]}
    >
      <Pressable
        onPress={onPress}
        onPressIn={pressIn}
        onPressOut={pressOut}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? title}
        accessibilityState={{ disabled }}
        style={({ pressed }) => [styles.pressable, pressed && styles.pressed]}
      >
        <LinearGradient
          colors={GRADIENTS[variant]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={[
            styles.gradient,
            { height, paddingHorizontal: paddingH },
            variant !== 'ghost' && Shadows.button,
          ]}
        >
          {variant === 'ghost' && (
            <View style={styles.ghostBorder} pointerEvents="none" />
          )}
          {holiday && (
            <View
              pointerEvents="none"
              style={styles.snowCap}
              importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden
            >
              <View style={[styles.snowDrift, { borderColor: snowEdge }]} />
              <View
                style={[
                  styles.snowDrip,
                  styles.snowDripOne,
                  { borderColor: snowEdge },
                ]}
              />
              <View
                style={[
                  styles.snowDrip,
                  styles.snowDripTwo,
                  { borderColor: snowEdge },
                ]}
              />
            </View>
          )}
          {icon}
          <AppText
            variant="button"
            color={TEXT_COLOR[variant]}
            style={fontSizeStyle}
            numberOfLines={1}
          >
            {title}
          </AppText>
        </LinearGradient>
      </Pressable>
      {holiday && (
        <SantaHat
          size={hatSize}
          style={[
            styles.hat,
            {
              top: -Math.round(hatSize * 0.42),
              right: size === 'lg' ? 22 : size === 'md' ? 14 : 12,
            },
          ]}
        />
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pressable: {
    borderRadius: Radius.pill,
  },
  gradient: {
    minWidth: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: Radius.pill,
  },
  pressed: {
    opacity: 0.92,
  },
  disabled: {
    opacity: 0.45,
  },
  ghostBorder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: Radius.pill,
    borderWidth: 2,
    borderColor: Palette.creamDeep,
  },
  snowCap: {
    position: 'absolute',
    top: 0,
    left: 14,
    right: 14,
    height: 14,
  },
  snowDrift: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 7,
    backgroundColor: Holiday.snow,
    borderWidth: 1,
    borderTopWidth: 0,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
  },
  snowDrip: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: Holiday.snow,
    borderWidth: 1,
  },
  snowDripOne: { top: 3, left: '24%', width: 14, height: 10 },
  snowDripTwo: { top: 1, right: '20%', width: 10, height: 8 },
  hat: {
    position: 'absolute',
    transform: [{ rotate: '14deg' }],
  },
  textLg: { fontSize: 20, lineHeight: 25 },
  textMd: { fontSize: 17, lineHeight: 22 },
  textSm: { fontSize: 14, lineHeight: 18 },
});
