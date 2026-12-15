import { useMemo, useRef, useState } from 'react';
import { PanResponder, StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { Palette } from '@/constants/theme';

export interface VolumeSliderProps {
  value: number;
  onChange: (value: number) => void;
  color?: string;
  accessibilityLabel: string;
  disabled?: boolean;
}

const THUMB = 24;
const STEP = 0.05;

/**
 * Lightweight custom slider (no extra dependency, no native module).
 * Values snap to 5% steps so persistence and audio updates stay cheap.
 */
export function VolumeSlider({
  value,
  onChange,
  color = Palette.coral,
  accessibilityLabel,
  disabled = false,
}: VolumeSliderProps) {
  const [width, setWidth] = useState(0);
  const widthRef = useRef(0);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  const emitFromX = (x: number) => {
    const w = widthRef.current;
    if (w <= 0 || disabledRef.current) return;
    const raw = Math.max(0, Math.min(1, x / w));
    const stepped = Math.round(raw / STEP) * STEP;
    onChangeRef.current(Math.max(0, Math.min(1, Math.round(stepped * 100) / 100)));
  };

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !disabledRef.current,
        onMoveShouldSetPanResponder: () => !disabledRef.current,
        onPanResponderGrant: (evt) => emitFromX(evt.nativeEvent.locationX),
        onPanResponderMove: (evt) => emitFromX(evt.nativeEvent.locationX),
        onPanResponderTerminationRequest: () => false,
      }),
    [],
  );

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    widthRef.current = w;
    setWidth(w);
  };

  const clamped = Math.max(0, Math.min(1, value));
  const thumbLeft = Math.max(0, Math.min(Math.max(0, width - THUMB), clamped * width - THUMB / 2));

  return (
    <View
      style={[styles.root, disabled && styles.disabled]}
      onLayout={onLayout}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      {...pan.panHandlers}
    >
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${clamped * 100}%`, backgroundColor: color }]} />
      </View>
      <View style={[styles.thumb, { left: thumbLeft, borderColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { height: 40, justifyContent: 'center' },
  disabled: { opacity: 0.4 },
  track: {
    height: 10,
    borderRadius: 5,
    backgroundColor: Palette.creamDeep,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: 5 },
  thumb: {
    position: 'absolute',
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    shadowColor: '#3B2A4A',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
});
