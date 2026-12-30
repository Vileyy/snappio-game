import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  SLIDER_THUMB_SIZE,
  sliderValueFromX,
} from '@/components/common/slider-math';

const ROOT = join(import.meta.dir, '..', '..', '..', '..');
const read = (file: string) => readFileSync(join(ROOT, file), 'utf8');
const MIN_TARGET = 44;

/** Returns the body of a top-level StyleSheet rule (single-line or multi-line). */
function styleRule(source: string, name: string): string {
  const oneLine = new RegExp(`^  ${name}: \\{([^\\n]*)\\},?$`, 'm').exec(
    source,
  );
  if (oneLine) return oneLine[1];
  const start = source.indexOf(`  ${name}: {`);
  expect(start).toBeGreaterThanOrEqual(0);
  const end = source.indexOf('\n  },', start);
  expect(end).toBeGreaterThan(start);
  return source.slice(start, end);
}

function px(rule: string, prop: string): number {
  const match = new RegExp(`\\b${prop}:\\s*(\\d+)`).exec(rule);
  expect(match).not.toBeNull();
  return Number(match?.[1]);
}

describe('interactive touch targets', () => {
  test('settings controls meet the 44dp minimum', () => {
    const settings = read('src/app/settings.tsx');
    const minHeights = [
      'trackOption',
      'cosmeticOption',
      'stickerRow',
      'languageOption',
      'privacyLink',
    ];
    for (const name of minHeights) {
      expect(px(styleRule(settings, name), 'minHeight')).toBeGreaterThanOrEqual(
        MIN_TARGET,
      );
    }
    expect(
      px(styleRule(settings, 'cosmeticOption'), 'minWidth'),
    ).toBeGreaterThanOrEqual(MIN_TARGET);
    expect(
      px(styleRule(settings, 'dangerButton'), 'height'),
    ).toBeGreaterThanOrEqual(MIN_TARGET);
  });

  test('shared controls keep a 44dp effective target', () => {
    const slider = read('src/components/common/VolumeSlider.tsx');
    expect(px(styleRule(slider, 'root'), 'height')).toBeGreaterThanOrEqual(
      MIN_TARGET,
    );
    expect(slider).toContain('PanResponder.create');

    const primary = read('src/components/common/PrimaryButton.tsx');
    expect(
      px(styleRule(primary, 'gradient'), 'minWidth'),
    ).toBeGreaterThanOrEqual(MIN_TARGET);
    const heights =
      /const height =\s*size === 'lg' \? (\d+)\s*:\s*size === 'md' \? (\d+)\s*:\s*(\d+);/.exec(
        primary,
      );
    expect(heights).not.toBeNull();
    for (const value of (heights ?? []).slice(1)) {
      expect(Number(value)).toBeGreaterThanOrEqual(MIN_TARGET);
    }

    const round = read('src/components/common/RoundButton.tsx');
    const size = Number(/size = (\d+)/.exec(round)?.[1]);
    const roundSlop = Number(/hitSlop=\{(\d+)\}/.exec(round)?.[1]);
    expect(size).toBeGreaterThanOrEqual(MIN_TARGET);
    expect(size + 2 * roundSlop).toBeGreaterThanOrEqual(MIN_TARGET);

    const toggle = read('src/components/common/ToggleSwitch.tsx');
    const track = styleRule(toggle, 'track');
    const toggleSlop = Number(/hitSlop=\{(\d+)\}/.exec(toggle)?.[1]);
    expect(px(track, 'width') + 2 * toggleSlop).toBeGreaterThanOrEqual(
      MIN_TARGET,
    );
    expect(px(track, 'height') + 2 * toggleSlop).toBeGreaterThanOrEqual(
      MIN_TARGET,
    );
  });

  test('game HUD and home nav controls meet the 44dp minimum', () => {
    const game = read('src/app/game/[id].tsx');
    const pause = styleRule(game, 'roundButton');
    expect(px(pause, 'width')).toBeGreaterThanOrEqual(MIN_TARGET);
    expect(px(pause, 'height')).toBeGreaterThanOrEqual(MIN_TARGET);

    const home = read('src/app/index.tsx');
    expect(px(styleRule(home, 'navChip'), 'minHeight')).toBeGreaterThanOrEqual(
      MIN_TARGET,
    );
    for (const name of ['modeTile', 'goalsHeader']) {
      expect(px(styleRule(home, name), 'minHeight')).toBeGreaterThanOrEqual(
        MIN_TARGET,
      );
    }
  });
});

describe('slider value mapping', () => {
  const width = 288;

  test('maps the track edges and thumb center to 0 and 1', () => {
    expect(sliderValueFromX(0, width)).toBe(0);
    expect(sliderValueFromX(SLIDER_THUMB_SIZE / 2, width)).toBe(0);
    expect(sliderValueFromX(width / 2, width)).toBe(0.5);
    expect(sliderValueFromX(width, width)).toBe(1);
  });

  test('clamps out-of-range touches and snaps to 5% steps', () => {
    expect(sliderValueFromX(-50, width)).toBe(0);
    expect(sliderValueFromX(width + 50, width)).toBe(1);
    const usable = width - SLIDER_THUMB_SIZE;
    expect(sliderValueFromX(SLIDER_THUMB_SIZE / 2 + usable * 0.33, width)).toBe(
      0.35,
    );
    expect(sliderValueFromX(SLIDER_THUMB_SIZE / 2 + usable * 0.62, width)).toBe(
      0.6,
    );
  });

  test('returns 0 before layout or with a too-small width', () => {
    expect(sliderValueFromX(10, 0)).toBe(0);
    expect(sliderValueFromX(10, SLIDER_THUMB_SIZE)).toBe(0);
  });
});
