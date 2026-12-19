import {
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { AppText } from '@/components/common/AppText';
import { Palette, Shadows } from '@/constants/theme';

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
});
