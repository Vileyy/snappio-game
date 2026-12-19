import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/common/AppText';
import { Palette, Radius } from '@/constants/theme';

export interface CountdownPillProps {
  limitMs: number;
  resetKey: number;
  running: boolean;
  onExpire: () => void;
}

/** Isolated 1 Hz countdown so gameplay/board never re-renders on each tick. */
export function CountdownPill({
  limitMs,
  resetKey,
  running,
  onExpire,
}: CountdownPillProps) {
  const remainingRef = useRef(limitMs);
  const firedRef = useRef(false);
  const [remaining, setRemaining] = useState(limitMs);

  useEffect(() => {
    remainingRef.current = limitMs;
    firedRef.current = false;
    setRemaining(limitMs);
  }, [limitMs, resetKey]);

  useEffect(() => {
    if (!running) return;
    const base = remainingRef.current;
    if (base <= 0) return;
    const startedAt = Date.now();
    const id = setInterval(() => {
      const left = Math.max(0, base - (Date.now() - startedAt));
      remainingRef.current = left;
      if (left <= 0) {
        setRemaining(0);
        if (!firedRef.current) {
          firedRef.current = true;
          onExpire();
        }
        return;
      }
      const nextSecs = Math.ceil(left / 1000);
      setRemaining((prev) =>
        Math.ceil(prev / 1000) === nextSecs ? prev : left,
      );
    }, 200);
    return () => clearInterval(id);
  }, [running, resetKey, limitMs, onExpire]);

  const secsLeft = Math.ceil(remaining / 1000);
  const urgent = secsLeft <= 10;
  const clock = `${Math.floor(secsLeft / 60)}:${String(secsLeft % 60).padStart(2, '0')}`;

  return (
    <View style={[styles.pill, urgent && styles.urgent]}>
      <AppText
        variant="label"
        color={urgent ? Palette.danger : Palette.inkSoft}
      >
        {clock}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    minWidth: 54,
    height: 28,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 8,
  },
  urgent: { backgroundColor: Palette.coralSoft },
});
