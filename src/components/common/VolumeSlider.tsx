import { useRef, useState } from 'react';
import {
  PanResponder,
  StyleSheet,
  View,
  type AccessibilityActionEvent,
} from 'react-native';

import {
  SLIDER_STEP,
  SLIDER_THUMB_SIZE,
  sliderValueFromX,
} from '@/components/common/slider-math';
import { Palette } from '@/constants/theme';

export interface VolumeSliderProps {
  value: number;
  onChange: (value: number) => void;
  color?: string;
  accessibilityLabel: string;
  disabled?: boolean;
}

const TRACK_HEIGHT = 4;

/**
 * Custom 44dp-tall slider: the native @react-native-community/slider SeekBar
 * measures only ~18dp tall on Android, so its touch target cannot reach 44dp.
 */
export function VolumeSlider({
  value,
  onChange,
  color = Palette.coral,
  accessibilityLabel,
  disabled = false,
}: VolumeSliderProps) {
  const clamped = Math.max(0, Math.min(1, value));
  const [width, setWidth] = useState(0);
  const widthRef = useRef(0);
  const valueRef = useRef(clamped);
  valueRef.current = clamped;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  const emit = (next: number) => {
    if (next === valueRef.current) return;
    valueRef.current = next;
    onChangeRef.current(next);
  };

  const panRef = useRef<ReturnType<typeof PanResponder.create> | null>(null);
  if (!panRef.current) {
    panRef.current = PanResponder.create({
      onStartShouldSetPanResponder: () => !disabledRef.current,
      onMoveShouldSetPanResponder: () => !disabledRef.current,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (event) => {
        if (widthRef.current <= 0) return;
        emit(sliderValueFromX(event.nativeEvent.locationX, widthRef.current));
      },
      onPanResponderMove: (event) => {
        if (widthRef.current <= 0) return;
        emit(sliderValueFromX(event.nativeEvent.locationX, widthRef.current));
      },
    });
  }
  const pan = panRef.current;

  const usable = Math.max(0, width - SLIDER_THUMB_SIZE);
  const thumbCenter = SLIDER_THUMB_SIZE / 2 + clamped * usable;

  const onAccessibilityAction = (event: AccessibilityActionEvent) => {
    if (disabled) return;
    const delta =
      event.nativeEvent.actionName === 'increment' ? SLIDER_STEP : -SLIDER_STEP;
    const next = Math.max(0, Math.min(1, clamped + delta));
    emit(Math.round(next * 100) / 100);
  };

  return (
    <View
      style={[styles.root, disabled && styles.disabled]}
      onLayout={(event) => {
        widthRef.current = event.nativeEvent.layout.width;
        setWidth(event.nativeEvent.layout.width);
      }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      accessibilityValue={{
        min: 0,
        max: 100,
        now: Math.round(clamped * 100),
      }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={onAccessibilityAction}
      {...pan.panHandlers}
    >
      <View style={styles.track} pointerEvents="none">
        <View
          style={[styles.fill, { width: thumbCenter, backgroundColor: color }]}
        />
      </View>
      <View
        pointerEvents="none"
        style={[
          styles.thumb,
          {
            left: thumbCenter - SLIDER_THUMB_SIZE / 2,
            backgroundColor: color,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { height: 44, justifyContent: 'center' },
  disabled: { opacity: 0.4 },
  track: {
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
    backgroundColor: Palette.creamDeep,
    overflow: 'hidden',
  },
  fill: { height: TRACK_HEIGHT },
  thumb: {
    position: 'absolute',
    top: (44 - SLIDER_THUMB_SIZE) / 2,
    width: SLIDER_THUMB_SIZE,
    height: SLIDER_THUMB_SIZE,
    borderRadius: SLIDER_THUMB_SIZE / 2,
  },
});
