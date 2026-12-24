import { describe, expect, test } from 'bun:test';

import { buildMotionPlan } from '../motion-plan';

describe('motion plan (Reduce Motion)', () => {
  test('keeps every animation enabled when Reduce Motion is off', () => {
    const plan = buildMotionPlan(false);
    expect(plan).toEqual({
      reduceMotion: false,
      confetti: true,
      snowfall: true,
      snapBurst: true,
      pulseLoops: true,
      springs: true,
      itemSprings: true,
      starReveal: true,
      splashIntro: true,
      toggleSpring: true,
    });
  });

  test('disables all decorative motion when Reduce Motion is on', () => {
    const plan = buildMotionPlan(true);
    expect(plan.reduceMotion).toBe(true);
    expect(plan.confetti).toBe(false);
    expect(plan.snowfall).toBe(false);
    expect(plan.snapBurst).toBe(false);
    expect(plan.pulseLoops).toBe(false);
    expect(plan.springs).toBe(false);
    expect(plan.itemSprings).toBe(false);
    expect(plan.starReveal).toBe(false);
    expect(plan.splashIntro).toBe(false);
    expect(plan.toggleSpring).toBe(false);
  });
});
