import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/AppText';
import { Palette } from '@/constants/theme';

export interface StarRatingProps {
  stars: number;
  size?: number;
  /** Max stars shown. */
  max?: number;
  dimUnfilled?: boolean;
}

export function StarRating({ stars, size = 18, max = 3, dimUnfilled = true }: StarRatingProps) {
  const items = [];
  for (let i = 0; i < max; i++) {
    const filled = i < stars;
    items.push(
      <AppText
        key={i}
        style={[
          styles.star,
          { fontSize: size, lineHeight: size * 1.15 },
          filled ? styles.filled : dimUnfilled ? styles.unfilled : styles.hidden,
        ]}
      >
        ★
      </AppText>,
    );
  }
  return (
    <View style={styles.row} accessibilityLabel={`${stars} of ${max} stars`}>
      {items}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  star: { fontFamily: undefined, fontWeight: '900' },
  filled: { color: Palette.sun },
  unfilled: { color: 'rgba(122, 104, 137, 0.24)' },
  hidden: { opacity: 0 },
});
