import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { HolidayMotifs } from '@/components/common/HolidayMotifs';
import { Snowfall } from '@/components/common/Snowfall';

export interface ScreenBackgroundProps {
  colors: readonly [string, string, ...string[]];
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Full-screen pastel gradient with soft decorative blobs behind the content. */
export function ScreenBackground({
  colors,
  children,
  style,
}: ScreenBackgroundProps) {
  return (
    <View style={[styles.root, style]}>
      {/* Gradient + blobs never change; cache them as one hardware layer instead of re-blending 4 full-screen passes per frame. */}
      {/* shortcut: keeps a full-screen GPU bitmap (~10 MB) while mounted, revisit if low-RAM devices show memory pressure. */}
      <View
        pointerEvents="none"
        renderToHardwareTextureAndroid
        style={StyleSheet.absoluteFill}
      >
        <LinearGradient
          colors={colors}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={[styles.blob, styles.blobOne]} />
        <View style={[styles.blob, styles.blobTwo]} />
        <View style={[styles.blob, styles.blobThree]} />
      </View>
      <HolidayMotifs />
      {children}
      <Snowfall />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  blob: { position: 'absolute', borderRadius: 999 },
  blobOne: {
    width: 260,
    height: 260,
    top: -90,
    right: -70,
    backgroundColor: 'rgba(255,255,255,0.42)',
  },
  blobTwo: {
    width: 200,
    height: 200,
    top: '38%',
    left: -110,
    backgroundColor: 'rgba(255,255,255,0.30)',
  },
  blobThree: {
    width: 300,
    height: 300,
    bottom: -140,
    right: -90,
    backgroundColor: 'rgba(255,201,77,0.14)',
  },
});
