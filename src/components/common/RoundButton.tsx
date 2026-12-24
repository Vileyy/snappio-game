import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { AppText } from '@/components/common/AppText';
import { SantaHat } from '@/components/common/SantaHat';
import { Holiday, Palette, Shadows } from '@/constants/theme';
import { isHolidaySeason } from '@/game/seasonal';

export interface RoundButtonProps {
  glyph: string;
  onPress: () => void;
  accessibilityLabel: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
}

/** Circular soft-white icon button used for back/close/pause actions. */
export function RoundButton({
  glyph,
  onPress,
  accessibilityLabel,
  size = 46,
  style,
}: RoundButtonProps) {
  const holiday = isHolidaySeason(new Date());
  const capWidth = Math.round(size * 0.56);
  const hatSize = Math.round(size * 0.52);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={8}
      style={({ pressed }) => [
        styles.button,
        { width: size, height: size, borderRadius: size / 2 },
        Shadows.soft,
        pressed && styles.pressed,
        style,
      ]}
    >
      {holiday && (
        <View
          pointerEvents="none"
          style={[
            styles.snowCap,
            {
              width: capWidth,
              height: Math.max(8, Math.round(size * 0.18)),
              left: Math.round((size - capWidth) / 2),
              borderRadius: size,
            },
          ]}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        />
      )}
      {holiday && (
        <SantaHat
          size={hatSize}
          style={[
            styles.hat,
            {
              top: -Math.round(hatSize * 0.42),
              right: -Math.round(size * 0.12),
            },
          ]}
        />
      )}
      <AppText
        allowFontScaling={false}
        style={{
          fontSize: size * 0.46,
          lineHeight: size * 0.6,
          fontWeight: '900',
          color: Palette.ink,
          marginTop: glyph === '‹' ? -3 : 0,
        }}
      >
        {glyph}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: 'rgba(255,255,255,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.75 },
  snowCap: {
    position: 'absolute',
    top: -3,
    backgroundColor: Holiday.snow,
    borderWidth: 1,
    borderColor: Holiday.iceDeep,
  },
  hat: {
    position: 'absolute',
    transform: [{ rotate: '14deg' }],
  },
});
