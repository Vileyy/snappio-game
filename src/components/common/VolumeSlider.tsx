import Slider from '@react-native-community/slider';
import { StyleSheet, View } from 'react-native';

import { Palette } from '@/constants/theme';

export interface VolumeSliderProps {
  value: number;
  onChange: (value: number) => void;
  color?: string;
  accessibilityLabel: string;
  disabled?: boolean;
}

const STEP = 0.05;

/**
 * Thin wrapper around the maintained native slider so dragging is handled on
 * the UI thread; values snap to 5% steps to match persistence.
 */
export function VolumeSlider({
  value,
  onChange,
  color = Palette.coral,
  accessibilityLabel,
  disabled = false,
}: VolumeSliderProps) {
  const clamped = Math.max(0, Math.min(1, value));

  return (
    <View style={[styles.root, disabled && styles.disabled]}>
      <Slider
        style={styles.slider}
        value={clamped}
        minimumValue={0}
        maximumValue={1}
        step={STEP}
        onValueChange={(next) => onChange(Math.round(next * 100) / 100)}
        minimumTrackTintColor={color}
        maximumTrackTintColor={Palette.creamDeep}
        thumbTintColor={color}
        disabled={disabled}
        accessibilityLabel={accessibilityLabel}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { height: 40, justifyContent: 'center' },
  disabled: { opacity: 0.4 },
  slider: { width: '100%', height: 40 },
});
