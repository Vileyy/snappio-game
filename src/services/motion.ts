import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import { buildMotionPlan, type MotionPlan } from './motion-plan';

/** Tracks the OS "Remove animations" / Reduce Motion setting live. */
export function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduce(enabled);
      })
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled) => {
        if (mounted) setReduce(enabled);
      },
    );
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  return reduce;
}

/** Reactive motion decisions for the current OS setting. */
export function useMotionPlan(): MotionPlan {
  const reduce = useReduceMotion();
  return useMemo(() => buildMotionPlan(reduce), [reduce]);
}
