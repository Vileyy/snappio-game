export const SLIDER_THUMB_SIZE = 16;
export const SLIDER_STEP = 0.05;

/** Maps a touch x inside the slider to a 0–1 value snapped to 5% steps. */
export function sliderValueFromX(x: number, width: number): number {
  const usable = width - SLIDER_THUMB_SIZE;
  if (usable <= 0) return 0;
  const raw = (x - SLIDER_THUMB_SIZE / 2) / usable;
  const clamped = Math.max(0, Math.min(1, raw));
  return Math.round(clamped * 20) / 20;
}
