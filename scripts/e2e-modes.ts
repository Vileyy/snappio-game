/**
 * Adb-driven E2E smoke for Daily Tidy and Zen Endless on a booted Android
 * device/emulator. Enters both modes from Home, completes the boards with
 * geometry-derived drag coordinates and returns Home.
 *
 * Usage:
 *   bun scripts/e2e-modes.ts
 *
 * Screenshots land in /tmp/e2e-*.png. Temporarily turns on system Reduce Motion
 * (restored afterwards) so animated Home/menus do not block uiautomator dumps.
 */
import {
  adb,
  drag,
  findElementBounds,
  getGeometry,
  hudPoints,
  projectPoint,
  screenshot,
  sleep,
  tap,
  uiDump,
} from './e2e-lib';
import { levelForMode } from '../src/game/challenge';
import { generateDailyLevel } from '../src/game/daily';
import { generateEndlessTray } from '../src/game/endless';
import {
  generateLevelLayout,
  levelDistractors,
} from '../src/game/levels/layout';

const pkg = 'com.snappio.game';
const ANIMATION_SCALES = [
  'window_animation_scale',
  'transition_animation_scale',
  'animator_duration_scale',
];

const HOME_MARKERS = ['All Levels', 'Tất cả màn'];
const SETTINGS = ['Settings', 'Cài đặt'];
const CHALLENGE_SWITCH = ['Challenge mode', 'Chế độ thử thách'];
const DAILY_TITLE = ['Daily Tidy', 'Dọn mỗi ngày'];
const DAILY_PLAY = [
  'Play daily',
  'Replay today',
  'Chơi hôm nay',
  'Chơi lại hôm nay',
];
const DAILY_COMPLETE = ['Daily Tidy Complete', 'Hoàn thành thử thách hôm nay'];
const DAILY_DONE_HOME = ['Done today', 'Hôm nay đã xong'];
const PAUSED = ['Paused', 'Đã tạm dừng'];
const RESUME = ['Resume', 'Tiếp tục'];
const HOME_BUTTON = ['Home', 'Trang chủ'];
const ENDLESS_PLAY = ['Start a calm run', 'Bắt đầu lượt thư giãn'];
const ENDLESS_TRAY1 = ['Zen Endless · Tray 1', 'Zen Endless · Mâm 1'];
const ENDLESS_TRAY2 = ['Zen Endless · Tray 2', 'Zen Endless · Mâm 2'];
const ENDLESS_COMPLETE = ['Tray 1 Complete', 'Hoàn thành mâm 1'];
const ENDLESS_NEXT = ['Next Tray', 'Mâm tiếp theo'];
const ENDLESS_BEST_HOME = ['Best ·', 'Tốt nhất ·'];

interface UiNode {
  text: string;
  desc: string;
  raw: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

function parseNodes(dump: string): UiNode[] {
  const out: UiNode[] = [];
  for (const raw of dump.split('<node ').slice(1)) {
    const b = /bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(raw);
    if (!b) continue;
    out.push({
      text: /text="([^"]*)"/.exec(raw)?.[1] ?? '',
      desc: /content-desc="([^"]*)"/.exec(raw)?.[1] ?? '',
      raw,
      x1: Number(b[1]),
      y1: Number(b[2]),
      x2: Number(b[3]),
      y2: Number(b[4]),
    });
  }
  return out;
}

function findAny(dump: string, labels: string[]) {
  for (const label of labels) {
    const bounds = findElementBounds(dump, label);
    if (bounds) return { ...bounds, label };
  }
  return null;
}

function findSwitch(dump: string, labels: string[]): boolean | null {
  for (const node of parseNodes(dump)) {
    if (!labels.some((label) => node.desc.includes(label))) continue;
    if (!/checked="(true|false)"/.test(node.raw)) continue;
    return /checked="true"/.test(node.raw);
  }
  return null;
}

function readStreak(dump: string, density: number): number {
  const nodes = parseNodes(dump);
  const title = nodes.find((n) =>
    DAILY_TITLE.some(
      (label) => n.text.includes(label) || n.desc.includes(label),
    ),
  );
  if (!title) return 0;
  const titleMid = (title.y1 + title.y2) / 2;
  const tolerance = 40 * density;
  const pill = nodes.find(
    (n) =>
      /^\d+$/.test(n.text) &&
      Math.abs((n.y1 + n.y2) / 2 - titleMid) <= tolerance,
  );
  return pill ? Number(pill.text) : 0;
}

function parseHud(dump: string): {
  placed: number;
  total: number;
  spares: number;
} | null {
  const match =
    /(\d+) of (\d+) items placed(?:, (\d+) spares)?/.exec(dump) ??
    /Đã xếp (\d+)\/(\d+) món(?:, (\d+) món thừa)?/.exec(dump);
  if (!match) return null;
  return {
    placed: Number(match[1]),
    total: Number(match[2]),
    spares: Number(match[3] ?? 0),
  };
}

function readDeviceDate(): string {
  const out = adb('shell', 'date', '+%Y-%m-%d').out.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(out)) return out;
  const now = new Date();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${m}-${d}`;
}

function disableAnimations(): () => void {
  const saved = ANIMATION_SCALES.map((name) => ({
    name,
    value: adb('shell', 'settings', 'get', 'global', name).out.trim(),
  }));
  for (const { name } of saved) {
    adb('shell', 'settings', 'put', 'global', name, '0');
  }
  console.log('[e2e-modes] Reduce Motion enabled temporarily for UI dumps');
  return () => {
    for (const { name, value } of saved) {
      if (!value || value === 'null') {
        adb('shell', 'settings', 'delete', 'global', name);
      } else {
        adb('shell', 'settings', 'put', 'global', name, value);
      }
    }
  };
}

async function launchApp() {
  adb('shell', 'am', 'force-stop', pkg);
  await sleep(800);
  adb('shell', 'am', 'start', '-W', '-n', `${pkg}/.MainActivity`);
}

async function waitForAny(labels: string[], timeoutMs = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const dump = uiDump();
    const found = findAny(dump, labels);
    if (found) return { ...found, dump };
    await sleep(600);
  }
  throw new Error(`Timed out waiting for ${labels.join(' / ')}`);
}

async function readChallengeMode(geometry: { width: number; height: number }) {
  const dump = uiDump();
  const settings = findAny(dump, SETTINGS);
  if (!settings) throw new Error('Settings button not found on Home');
  tap(settings.x, settings.y);
  for (let i = 0; i < 5; i++) {
    await sleep(800);
    const settingsDump = uiDump();
    const checked = findSwitch(settingsDump, CHALLENGE_SWITCH);
    if (checked !== null) {
      adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');
      await sleep(1000);
      return checked;
    }
    // The Play section is at the top of Settings; scroll up if it opened lower.
    if (i === 2) {
      drag(
        { x: geometry.width / 2, y: geometry.height * 0.35 },
        { x: geometry.width / 2, y: geometry.height * 0.7 },
        400,
      );
    }
  }
  throw new Error('Challenge mode switch not found in Settings');
}

async function pauseAndReadTotal(): Promise<number> {
  const geometry = getGeometry();
  const { pause } = hudPoints(geometry);
  for (let attempt = 0; attempt < 5; attempt++) {
    tap(pause.x, pause.y);
    await sleep(1000);
    const dump = uiDump();
    if (findAny(dump, PAUSED)) {
      const row = parseNodes(dump).find((n) => /^\d+\s*\/\s*\d+$/.test(n.text));
      if (!row) throw new Error('Pause modal progress row not found');
      const [, placed, total] = /^(\d+)\s*\/\s*(\d+)$/.exec(row.text) ?? [];
      if (placed !== '0')
        throw new Error(`Daily started with ${placed} placed`);
      const resume = findAny(dump, RESUME);
      if (!resume) throw new Error('Resume button not found in pause modal');
      tap(resume.x, resume.y);
      return Number(total);
    }
    await sleep(700);
  }
  throw new Error('Could not open pause modal during Daily Tidy');
}

async function completeBoard(
  layout: ReturnType<typeof generateLevelLayout>,
  required: number,
  label: string,
) {
  const geometry = getGeometry();
  for (let i = 0; i < required; i++) {
    const from = projectPoint(
      geometry,
      layout.scatter[i].x,
      layout.scatter[i].z,
    );
    const to = projectPoint(geometry, layout.targets[i].x, layout.targets[i].z);
    console.log(`[e2e-modes] ${label} snap ${i + 1}/${required}`);
    drag(from, to, 900);
    await sleep(1100);
    drag(from, to, 900);
    await sleep(1100);
  }
}

async function findHomeAction(labels: string[]) {
  const geometry = getGeometry();
  for (let i = 0; i < 4; i++) {
    const dump = uiDump();
    const found = findAny(dump, labels);
    if (found) return found;
    drag(
      { x: geometry.width / 2, y: geometry.height * 0.68 },
      { x: geometry.width / 2, y: geometry.height * 0.38 },
      400,
    );
    await sleep(600);
  }
  throw new Error(`Home action not found: ${labels.join(' / ')}`);
}

async function main() {
  const geometry = getGeometry();
  const restore = disableAnimations();
  try {
    console.log(
      `[e2e-modes] ${geometry.width}x${geometry.height} @ ${geometry.density}x serial=${geometry.serial}`,
    );
    await launchApp();
    const home = await waitForAny(HOME_MARKERS, 60000);
    const streak = readStreak(home.dump, geometry.density);
    const challengeMode = await readChallengeMode(geometry);
    await waitForAny(HOME_MARKERS, 20000);
    console.log(
      `[e2e-modes] home ready; daily streak=${streak}, challenge=${challengeMode}`,
    );

    // Daily Tidy: derive the same level + layout the app builds from Home state.
    const dateKey = readDeviceDate();
    const dailyLevel = levelForMode(
      generateDailyLevel(dateKey, { streak, hard: false }),
      challengeMode,
    );
    const dailyLayout = generateLevelLayout(dailyLevel);
    const dailyRequired = dailyLevel.items.length;
    const dailySpares = levelDistractors(dailyLevel).length;
    console.log(
      `[e2e-modes] daily ${dateKey}: ${dailyRequired} required + ${dailySpares} spares`,
    );

    const dailyButton = await findHomeAction(DAILY_PLAY);
    tap(dailyButton.x, dailyButton.y);
    await sleep(2200);
    await screenshot('e2e-01-daily-start');
    const pausedTotal = await pauseAndReadTotal();
    if (pausedTotal !== dailyRequired) {
      throw new Error(
        `Daily layout mismatch: computed ${dailyRequired} items, pause modal showed ${pausedTotal}`,
      );
    }
    await sleep(700);
    await completeBoard(dailyLayout, dailyRequired, 'daily');
    await sleep(1500);
    const complete = await waitForAny(DAILY_COMPLETE, 45000);
    console.log(`[e2e-modes] daily complete: ${complete.label}`);
    await screenshot('e2e-02-daily-complete');
    const homeButton = findAny(complete.dump, HOME_BUTTON);
    if (!homeButton)
      throw new Error('Home button not found on daily completion');
    tap(homeButton.x, homeButton.y);
    const dailyHome = await waitForAny(HOME_MARKERS, 20000);
    if (!findAny(dailyHome.dump, DAILY_DONE_HOME)) {
      throw new Error('Home did not show Daily Tidy done state');
    }
    await screenshot('e2e-03-daily-home');
    console.log('[e2e-modes] daily done state visible on Home');

    // Zen Endless: tray 1 layout depends on id 20000 + item count, not the seed.
    const endlessLevel = levelForMode(generateEndlessTray(0, 0), challengeMode);
    const endlessLayout = generateLevelLayout(endlessLevel);
    const endlessRequired = endlessLevel.items.length;
    const endlessSpares = levelDistractors(endlessLevel).length;

    const endlessButton = await findHomeAction(ENDLESS_PLAY);
    tap(endlessButton.x, endlessButton.y);
    const tray1 = await waitForAny(ENDLESS_TRAY1, 15000);
    const hud1 = parseHud(tray1.dump);
    if (
      !hud1 ||
      hud1.total !== endlessRequired ||
      hud1.spares !== endlessSpares
    ) {
      throw new Error(
        `Endless tray 1 HUD mismatch: ${JSON.stringify(hud1)} vs ${endlessRequired} required + ${endlessSpares} spares`,
      );
    }
    await screenshot('e2e-04-endless-start');
    console.log(
      `[e2e-modes] endless tray 1: ${hud1.total} required + ${hud1.spares} spares`,
    );
    await completeBoard(endlessLayout, endlessRequired, 'endless');
    await sleep(1500);
    const trayComplete = await waitForAny(ENDLESS_COMPLETE, 30000);
    console.log(`[e2e-modes] endless complete: ${trayComplete.label}`);
    await screenshot('e2e-05-endless-complete');
    const nextTray = findAny(trayComplete.dump, ENDLESS_NEXT);
    if (!nextTray) throw new Error('Next Tray button not found on completion');
    tap(nextTray.x, nextTray.y);
    const tray2 = await waitForAny(ENDLESS_TRAY2, 15000);
    const hud2 = parseHud(tray2.dump);
    if (!hud2 || hud2.total !== 6) {
      throw new Error(`Endless tray 2 HUD mismatch: ${JSON.stringify(hud2)}`);
    }
    await screenshot('e2e-06-endless-tray2');
    console.log('[e2e-modes] advanced to Zen Endless tray 2');

    const { pause } = hudPoints(geometry);
    tap(pause.x, pause.y);
    const paused = await waitForAny(PAUSED, 10000);
    const pauseHome = findAny(paused.dump, HOME_BUTTON);
    if (!pauseHome) throw new Error('Home button not found in pause modal');
    tap(pauseHome.x, pauseHome.y);
    const endlessHome = await waitForAny(HOME_MARKERS, 20000);
    const bestVisible = findAny(endlessHome.dump, ENDLESS_BEST_HOME);
    await screenshot('e2e-07-endless-home');
    console.log(
      `[e2e-modes] returned Home; endless best visible=${!!bestVisible}`,
    );
    console.log('[e2e-modes] done');
  } finally {
    restore();
  }
}

main().catch((error) => {
  console.error('[e2e-modes] failed', error);
  process.exit(1);
});
