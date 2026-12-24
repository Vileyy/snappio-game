/**
 * Pure motion decisions driven by the OS Reduce Motion setting. Decorative
 * loops, confetti and spring bounces turn off; gameplay feedback (static
 * highlight, sound, haptics) stays untouched.
 */
export interface MotionPlan {
  reduceMotion: boolean;
  /** Confetti celebration overlay on level completion. */
  confetti: boolean;
  /** Falling snow overlay on Home and menu screens during the Christmas window. */
  snowfall: boolean;
  /** Snap ring + sparkle burst on matched drops. */
  snapBurst: boolean;
  /** Repeating decorative loops (splash halo pulse, tutorial hand glide). */
  pulseLoops: boolean;
  /** Spring/pop entrances and button press bounce. */
  springs: boolean;
  /** Board item landing, tilt straighten and return springs. */
  itemSprings: boolean;
  /** Staggered star pop-in on the completion modal. */
  starReveal: boolean;
  /** Splash screen pop-in animation. */
  splashIntro: boolean;
  /** Toggle switch thumb spring. */
  toggleSpring: boolean;
}

export function buildMotionPlan(reduceMotion: boolean): MotionPlan {
  const reduced = reduceMotion === true;
  return {
    reduceMotion: reduced,
    confetti: !reduced,
    snowfall: !reduced,
    snapBurst: !reduced,
    pulseLoops: !reduced,
    springs: !reduced,
    itemSprings: !reduced,
    starReveal: !reduced,
    splashIntro: !reduced,
    toggleSpring: !reduced,
  };
}
