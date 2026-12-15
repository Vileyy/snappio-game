import { generateLevelLayout } from '../src/game/levels/layout';
import { getLevelById } from '../src/game/levels/levels';

export const SCREEN = { width: 1080, height: 2424 };
/** Must match WORLD in src/features/gameplay/FlatBoard.tsx. */
const WORLD = { minX: -1.9, maxX: 1.9, minZ: -3.75, maxZ: 3.3 };

export const sleep = (ms: number) => Bun.sleep(ms);

export function adb(...args: string[]) {
  const result = Bun.spawnSync(['adb', ...args], { stdout: 'pipe', stderr: 'pipe' });
  return {
    code: result.exitCode ?? -1,
    out: result.stdout?.toString() ?? '',
    err: result.stderr?.toString() ?? '',
  };
}

export function tap(x: number, y: number) {
  adb('shell', 'input', 'tap', String(Math.round(x)), String(Math.round(y)));
}

export function drag(from: { x: number; y: number }, to: { x: number; y: number }, durationMs = 550) {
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
  const result = Bun.spawnSync(['adb', 'exec-out', 'screencap', '-p'], { stdout: 'pipe' });
  await Bun.write(`/tmp/${name}.png`, result.stdout);
  return `/tmp/${name}.png`;
}

export function uiDump(): string {
  adb('shell', 'uiautomator', 'dump', '/sdcard/ui.xml');
  return adb('shell', 'cat', '/sdcard/ui.xml').out;
}

export function findElementBounds(dump: string, contains: string): { x: number; y: number; raw: string } | null {
  const nodes = dump.split('<node ');
  for (const node of nodes) {
    const desc = /content-desc="([^"]*)"/.exec(node)?.[1] ?? '';
    const text = /text="([^"]*)"/.exec(node)?.[1] ?? '';
    if (!desc.includes(contains) && !text.includes(contains)) continue;
    const b = /bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(node);
    if (!b) continue;
    const [x1, y1, x2, y2] = [Number(b[1]), Number(b[2]), Number(b[3]), Number(b[4])];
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

export function levelPoints(levelId: number) {
  const level = getLevelById(levelId);
  if (!level) throw new Error(`Unknown level ${levelId}`);
  const layout = generateLevelLayout(level);
    // FlatBoard reserves HUD space: insets.top/bottom (24dp) + 96/88dp.
  const DENSITY = 2.625;
  const padTop = (24 + 96) * DENSITY;
  const padBottom = (24 + 88) * DENSITY;
  const sx = SCREEN.width / (WORLD.maxX - WORLD.minX);
  const sy = (SCREEN.height - padTop - padBottom) / (WORLD.maxZ - WORLD.minZ);
  const project = (x: number, z: number) => ({
    x: Math.round((x - WORLD.minX) * sx),
    y: Math.round(padTop + (z - WORLD.minZ) * sy),
  });
  return {
    level,
    items: level.items.map((item, i) => ({
      index: i,
      label: item.label,
      home: project(layout.scatter[i].x, layout.scatter[i].z),
      target: project(layout.targets[i].x, layout.targets[i].z),
      wrongTarget: project(
        layout.targets[(i + 1) % level.items.length].x,
        layout.targets[(i + 1) % level.items.length].z,
      ),
    })),
  };
}
