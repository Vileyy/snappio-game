import { describe, expect, test } from 'bun:test';

import {
  hudPoints,
  parseInsets,
  parseWmDensity,
  parseWmSize,
  projectPoint,
  type DeviceGeometry,
} from './e2e-lib';

const GEOMETRY: DeviceGeometry = {
  serial: 'test-device',
  width: 1080,
  height: 2424,
  density: 2.625,
  insetTop: 142,
  insetBottom: 63,
};

describe('device geometry parsing', () => {
  test('prefers wm size/density overrides and falls back to physical values', () => {
    expect(parseWmSize('Physical size: 1080x2424')).toEqual({
      width: 1080,
      height: 2424,
    });
    expect(
      parseWmSize('Physical size: 1080x2424\nOverride size: 720x1600'),
    ).toEqual({ width: 720, height: 1600 });
    expect(parseWmDensity('Physical density: 420')).toBe(420);
    expect(parseWmDensity('Physical density: 420\nOverride density: 320')).toBe(
      320,
    );
    expect(parseWmSize('garbage')).toBeNull();
    expect(parseWmDensity('garbage')).toBeNull();
  });

  test('reads full-width visible status/navigation bar insets and ignores other sources', () => {
    const dump = `
      InsetsSource id=c9ed0001 type=navigationBars frame=[0,2361][1080,2424] visible=true flags=SUPPRESS_SCRIM
      InsetsSource id=3f1e0005 type=mandatorySystemGestures frame=[0,0][1080,174] visible=true flags=
      InsetsSource id=3f1e0000 type=statusBars frame=[0,0][1080,142] visible=true flags=
      InsetsSource id=hidden type=statusBars frame=[0,0][0,0] visible=false flags=`;
    expect(parseInsets(dump, 1080, 2424)).toEqual({
      top: 142,
      bottom: 63,
      found: true,
    });
  });

  test('reports no insets when no visible full-width system bar is present', () => {
    expect(parseInsets('', 1080, 2424)).toEqual({
      top: 0,
      bottom: 0,
      found: false,
    });
  });
});

describe('board projection', () => {
  test('matches FlatBoard WORLD + insets math for arbitrary geometry', () => {
    const padTop = GEOMETRY.insetTop + 96 * GEOMETRY.density;
    const padBottom = GEOMETRY.insetBottom + 88 * GEOMETRY.density;
    const expected = (x: number, z: number) => ({
      x: Math.round(((x + 1.9) / 3.8) * 1080),
      y: Math.round(padTop + ((z + 3.75) / 7.05) * (2424 - padTop - padBottom)),
    });
    expect(projectPoint(GEOMETRY, 0, 0)).toEqual(expected(0, 0));
    expect(projectPoint(GEOMETRY, -0.74, -2.95)).toEqual(
      expected(-0.74, -2.95),
    );
  });

  test('scales HUD button positions with device size, density and insets', () => {
    const hidpi: DeviceGeometry = {
      ...GEOMETRY,
      width: 1440,
      height: 3200,
      density: 3.5,
      insetTop: 180,
      insetBottom: 90,
    };
    const a = hudPoints(GEOMETRY);
    const b = hudPoints(hidpi);
    expect(a.pause.x).toBe(102);
    expect(a.pause.y).toBe(229);
    expect(a.hint.x).toBe(912);
    expect(a.hint.y).toBe(2256);
    expect(b.pause.x).toBeGreaterThan(a.pause.x);
    expect(b.hint.y).toBeGreaterThan(a.hint.y);
  });
});
