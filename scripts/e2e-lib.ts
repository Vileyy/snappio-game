import { generateLevelLayout } from '../src/game/levels/layout';
import { getLevelById } from '../src/game/levels/levels';

/** Must match WORLD in src/features/gameplay/FlatBoard.tsx. */
export const WORLD = { minX: -1.9, maxX: 1.9, minZ: -3.75, maxZ: 3.3 };

/** FlatBoard reserves HUD space: safe-area insets + 96 dp top / 88 dp bottom. */
export const BOARD_INSETS_DP = {
  top: 96,
  bottom: 88,
  horizontal: 16,
  hudTopGap: 10,
  hudBottomGap: 14,
};
const FALLBACK_INSET_DP = 24;

export interface DeviceGeometry {
  serial: string;
  width: number;
  height: number;
  /** Device density in px per dp (wm density / 160). */
  density: number;
  /** Safe-area/status-bar inset in pixels. */
  insetTop: number;
  /** Navigation-bar inset in pixels. */
  insetBottom: number;
}

export const sleep = (ms: number) => Bun.sleep(ms);

let cachedSerial: string | null = null;

/** Resolves ANDROID_SERIAL or the single connected `adb` device; throws clearly otherwise. */
export function resolveSerial(): string {
  const fromEnv = process.env.ANDROID_SERIAL?.trim();
  if (fromEnv) return fromEnv;
  const result = Bun.spawnSync(['adb', 'devices'], {
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const devices = result.stdout
    .toString()
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /\tdevice$/.test(line))
    .map((line) => line.split('\t')[0]);
  if (devices.length === 1) return devices[0];
  if (devices.length === 0) {
    throw new Error(
      'No Android device/emulator connected. Start one or pass ANDROID_SERIAL=<serial>.',
    );
  }
  throw new Error(
    `Multiple Android devices connected (${devices.join(', ')}). Set ANDROID_SERIAL to choose one.`,
  );
}

export function currentSerial(): string {
  cachedSerial ??= resolveSerial();
  return cachedSerial;
}

export function adb(...args: string[]) {
  const result = Bun.spawnSync(['adb', '-s', currentSerial(), ...args], {
    stdout: 'pipe',
    stderr: 'pipe',
  });
  return {
    code: result.exitCode ?? -1,
    out: result.stdout?.toString() ?? '',
    err: result.stderr?.toString() ?? '',
  };
}

export function parseWmSize(
  output: string,
): { width: number; height: number } | null {
  const override = /Override size:\s*(\d+)x(\d+)/.exec(output);
  const physical = /Physical size:\s*(\d+)x(\d+)/.exec(output);
  const match = override ?? physical;
  return match ? { width: Number(match[1]), height: Number(match[2]) } : null;
}

export function parseWmDensity(output: string): number | null {
  const override = /Override density:\s*(\d+)/.exec(output);
  const physical = /Physical density:\s*(\d+)/.exec(output);
  const match = override ?? physical;
  return match ? Number(match[1]) : null;
}

/** Reads visible full-width status/navigation bar frames from `dumpsys window`. */
export function parseInsets(
  output: string,
  width: number,
  height: number,
): { top: number; bottom: number; found: boolean } {
  let top = 0;
  let bottom = 0;
  let found = false;
  const re =
    /InsetsSource id=\S+ type=(statusBars|navigationBars) frame=\[(\d+),(\d+)\]\[(\d+),(\d+)\] visible=true/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(output)) !== null) {
    const type = match[1];
    const [x1, y1, x2, y2] = [
      Number(match[2]),
      Number(match[3]),
      Number(match[4]),
      Number(match[5]),
    ];
    if (x1 !== 0 || x2 < width || y2 > height + 2) continue;
    found = true;
    if (type === 'statusBars') top = Math.max(top, Math.min(height, y2 - y1));
    if (type === 'navigationBars')
      bottom = Math.max(bottom, Math.max(0, height - y1));
  }
  return { top, bottom, found };
}

let cachedGeometry: DeviceGeometry | null = null;

/** Reads and caches screen size, density and system-bar insets from the connected device. */
export function getGeometry(refresh = false): DeviceGeometry {
  if (cachedGeometry && !refresh) return cachedGeometry;
  const serial = currentSerial();
  const size = parseWmSize(adb('shell', 'wm', 'size').out);
  const densityDpi = parseWmDensity(adb('shell', 'wm', 'density').out);
  if (!size || !densityDpi) {
    throw new Error(
      'Could not read device size/density via `adb shell wm size` / `wm density`.',
    );
  }
  const density = densityDpi / 160;
  const parsedInsets = parseInsets(
    adb('shell', 'dumpsys', 'window').out,
    size.width,
    size.height,
  );
  const fallback = Math.round(FALLBACK_INSET_DP * density);
  cachedGeometry = {
    serial,
    width: size.width,
    height: size.height,
    density,
    insetTop: parsedInsets.found ? parsedInsets.top : fallback,
    insetBottom: parsedInsets.found ? parsedInsets.bottom : fallback,
  };
  return cachedGeometry;
}

/** World -> device pixel projection using the same math as FlatBoard.tsx. */
export function projectPoint(geometry: DeviceGeometry, x: number, z: number) {
  const { width, height, density, insetTop, insetBottom } = geometry;
  const padTop = insetTop + BOARD_INSETS_DP.top * density;
  const padBottom = insetBottom + BOARD_INSETS_DP.bottom * density;
  const sx = width / (WORLD.maxX - WORLD.minX);
  const sy = (height - padTop - padBottom) / (WORLD.maxZ - WORLD.minZ);
  return {
    x: Math.round((x - WORLD.minX) * sx),
    y: Math.round(padTop + (z - WORLD.minZ) * sy),
  };
}

/** HUD button centers derived from device geometry + the same insets/padding as GameLevel. */
export function hudPoints(geometry: DeviceGeometry = getGeometry()) {
  const { width, height, density, insetTop, insetBottom } = geometry;
  return {
    pause: {
      x: Math.round((BOARD_INSETS_DP.horizontal + 23) * density),
      y: Math.round(insetTop + (BOARD_INSETS_DP.hudTopGap + 23) * density),
    },
    hint: {
      x: Math.round(width - (BOARD_INSETS_DP.horizontal + 48) * density),
      y: Math.round(
        height - insetBottom - (BOARD_INSETS_DP.hudBottomGap + 26) * density,
      ),
    },
  };
}

export function tap(x: number, y: number) {
  adb('shell', 'input', 'tap', String(Math.round(x)), String(Math.round(y)));
}

export function drag(
  from: { x: number; y: number },
  to: { x: number; y: number },
  durationMs = 550,
) {
  adb(
    'shell',
    'input',
    'swipe',
    String(Math.round(from.x)),
    String(Math.round(from.y)),
    String(Math.round(to.x)),
    String(Math.round(to.y)),
    String(durationMs),
  );
}

export async function screenshot(name: string) {
  const result = Bun.spawnSync(
    ['adb', '-s', currentSerial(), 'exec-out', 'screencap', '-p'],
    { stdout: 'pipe' },
  );
  await Bun.write(`/tmp/${name}.png`, result.stdout);
  return `/tmp/${name}.png`;
}

export function uiDump(): string {
  adb('shell', 'rm', '-f', '/sdcard/ui.xml');
  const result = adb('shell', 'uiautomator', 'dump', '/sdcard/ui.xml');
  if (result.code !== 0 || /ERROR/.test(result.out + result.err)) return '';
  return adb('shell', 'cat', '/sdcard/ui.xml').out;
}

export function findElementBounds(
  dump: string,
  contains: string,
): { x: number; y: number; raw: string } | null {
  const nodes = dump.split('<node ');
  for (const node of nodes) {
    const desc = /content-desc="([^"]*)"/.exec(node)?.[1] ?? '';
    const text = /text="([^"]*)"/.exec(node)?.[1] ?? '';
    if (!desc.includes(contains) && !text.includes(contains)) continue;
    const b = /bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(node);
    if (!b) continue;
    const [x1, y1, x2, y2] = [
      Number(b[1]),
      Number(b[2]),
      Number(b[3]),
      Number(b[4]),
    ];
    return { x: (x1 + x2) / 2, y: (y1 + y2) / 2, raw: b[0] };
  }
  return null;
}

export function tapElement(dump: string, contains: string): boolean {
  const bounds = findElementBounds(dump, contains);
  if (!bounds) return false;
  tap(bounds.x, bounds.y);
  return true;
}

export function levelPoints(
  levelId: number,
  geometry: DeviceGeometry = getGeometry(),
) {
  const level = getLevelById(levelId);
  if (!level) throw new Error(`Unknown level ${levelId}`);
  const layout = generateLevelLayout(level);
  return {
    level,
    geometry,
    items: level.items.map((item, i) => ({
      index: i,
      label: item.label,
      home: projectPoint(geometry, layout.scatter[i].x, layout.scatter[i].z),
      target: projectPoint(geometry, layout.targets[i].x, layout.targets[i].z),
      wrongTarget: projectPoint(
        geometry,
        layout.targets[(i + 1) % level.items.length].x,
        layout.targets[(i + 1) % level.items.length].z,
      ),
    })),
  };
}
