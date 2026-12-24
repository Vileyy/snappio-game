import { Image, StyleSheet, View } from 'react-native';

import { Holiday, Palette } from '@/constants/theme';
import { isHolidaySeason } from '@/game/seasonal';

const TREE = require('../../../assets/seasonal/christmas-tree.png') as number;
const SANTA = require('../../../assets/seasonal/santa.png') as number;
const SNOWFLAKE = require('../../../assets/seasonal/snowflake.png') as number;

/** Static Christmas backdrop accents (tree, Santa, snowflakes, ornaments). */
export function HolidayMotifs() {
  if (!isHolidaySeason(new Date())) return null;

  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      <Image source={TREE} style={styles.tree} resizeMode="contain" />
      <Image source={SANTA} style={styles.santa} resizeMode="contain" />
      <Image
        source={SNOWFLAKE}
        style={[styles.flake, styles.flakeOne]}
        resizeMode="contain"
      />
      <Image
        source={SNOWFLAKE}
        style={[styles.flake, styles.flakeTwo]}
        resizeMode="contain"
      />
      <Image
        source={SNOWFLAKE}
        style={[styles.flake, styles.flakeThree]}
        resizeMode="contain"
      />
      <View style={[styles.bauble, styles.baubleCoral]} />
      <View style={[styles.bauble, styles.baubleSun]} />
      <View style={[styles.bauble, styles.baubleRed]} />
    </View>
  );
}

const styles = StyleSheet.create({
  tree: {
    position: 'absolute',
    right: 6,
    bottom: 14,
    width: 76,
    height: 95,
    opacity: 0.88,
  },
  santa: {
    position: 'absolute',
    left: 10,
    bottom: 36,
    width: 46,
    height: 46,
    opacity: 0.9,
  },
  flake: {
    position: 'absolute',
    opacity: 0.55,
  },
  flakeOne: {
    top: 86,
    right: 26,
    width: 24,
    height: 24,
    transform: [{ rotate: '12deg' }],
  },
  flakeTwo: {
    top: 150,
    left: 22,
    width: 16,
    height: 16,
    transform: [{ rotate: '-16deg' }],
  },
  flakeThree: {
    top: 252,
    right: 18,
    width: 13,
    height: 13,
    transform: [{ rotate: '22deg' }],
  },
  bauble: {
    position: 'absolute',
    borderRadius: 999,
    opacity: 0.45,
  },
  baubleCoral: {
    width: 10,
    height: 10,
    top: 46,
    left: 58,
    backgroundColor: Palette.coral,
  },
  baubleSun: {
    width: 6,
    height: 6,
    top: 128,
    right: 34,
    backgroundColor: Palette.sun,
  },
  baubleRed: {
    width: 8,
    height: 8,
    top: 190,
    left: 50,
    backgroundColor: Holiday.red,
  },
});
