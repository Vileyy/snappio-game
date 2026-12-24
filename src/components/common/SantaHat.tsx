import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Holiday } from '@/constants/theme';

export interface SantaHatProps {
  size?: number;
  style?: StyleProp<ViewStyle>;
}

/** Decorative red Santa hat built from plain Views (no assets or libraries). */
export function SantaHat({ size = 26, style }: SantaHatProps) {
  const brim = Math.max(5, Math.round(size * 0.24));
  const outline = Math.max(1, Math.round(size * 0.05));

  return (
    <View
      pointerEvents="none"
      style={[{ width: size, height: Math.round(size * 0.8) }, style]}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      <View
        style={[
          styles.crown,
          {
            width: Math.round(size * 0.62),
            height: Math.round(size * 0.6),
            borderRadius: size,
            left: Math.round(size * 0.1),
            top: Math.round(size * 0.06),
          },
        ]}
      />
      <View
        style={[
          styles.brim,
          {
            width: size,
            height: brim,
            borderRadius: size,
            bottom: 0,
            borderWidth: outline,
          },
        ]}
      />
      <View
        style={[
          styles.pom,
          {
            width: Math.round(size * 0.34),
            height: Math.round(size * 0.34),
            borderRadius: size,
            right: 0,
            top: 0,
            borderWidth: outline,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  crown: {
    position: 'absolute',
    backgroundColor: Holiday.red,
    transform: [{ rotate: '20deg' }],
  },
  brim: {
    position: 'absolute',
    backgroundColor: Holiday.snow,
    borderColor: Holiday.ice,
  },
  pom: {
    position: 'absolute',
    backgroundColor: Holiday.snow,
    borderColor: Holiday.ice,
  },
});
