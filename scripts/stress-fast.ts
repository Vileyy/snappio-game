/**
 * Fixed-coordinate release stress test (no uiautomator, robust on slow emulators).
 * Covers 2D board session create/dispose churn, restarts, background/foreground and cold starts,
 * while printing Pss memory and checking for fatal exceptions.
 *
 * Usage: bun scripts/stress-fast.ts [cycles=10]
 * Requires standalone app installed on 1080x2424 device (tested emulator size).
 */
import { adb, screenshot, sleep, tap } from './e2e-lib';

const CYCLES = Number(process.argv[2] ?? '10');
const pkg = 'com.snappio.game';
const PAUSE = { x: 101, y: 230 };
const PLAY = { x: 540, y: 1348 };
const RESUME = { x: 540, y: 1396 };
const RESTART = { x: 250, y: 1557 };
const MODAL_HOME = { x: 760, y: 1557 };

function startApp() {
  adb('shell', 'am', 'start', '-W', '-n', `${pkg}/.MainActivity`);
}

function memInfo(): string {
  const out = adb('shell', 'dumpsys', 'meminfo', pkg).out;
  const pss = /TOTAL PSS:\s+(\d+)/.exec(out)?.[1] ?? '?';
  const native = /Native Heap\s+(\d+)/.exec(out)?.[1] ?? '?';
  return `pss=${pss}KB native=${native}KB`;
}

async function main() {
  console.log(`[stress] fixed-coordinate cycles=${CYCLES}`);
  adb('shell', 'am', 'force-stop', pkg);
  await sleep(600);
  startApp();
  await sleep(7000);
  tap(PLAY.x, PLAY.y);
  await sleep(8000);
  console.log('[stress] start', memInfo());

  for (let i = 1; i <= CYCLES; i++) {
    // Board session create/dispose: pause → Home → Play mounts a fresh 2D board.
    tap(PAUSE.x, PAUSE.y);
    await sleep(1300);
    if (i === 1) await screenshot('stress-pause');
    tap(MODAL_HOME.x, MODAL_HOME.y);
    await sleep(1600);
    tap(PLAY.x, PLAY.y);
    await sleep(7500);
    if (i % 5 === 0) console.log(`[stress] scene-churn ${i}/${CYCLES}`, memInfo());
  }
  await screenshot('stress-after-churn');

  for (let i = 1; i <= CYCLES; i++) {
    // In-level restart resets objects, animations, hint timers and progress.
    tap(PAUSE.x, PAUSE.y);
    await sleep(1300);
    tap(RESTART.x, RESTART.y);
    await sleep(2200);
    if (i % 5 === 0) console.log(`[stress] restart ${i}/${CYCLES}`, memInfo());
  }

  for (let i = 1; i <= CYCLES; i++) {
    // Background auto-pauses; foreground shows the pause modal.
    adb('shell', 'input', 'keyevent', 'KEYCODE_HOME');
    await sleep(1200);
    startApp();
    await sleep(2200);
    if (i === 1) await screenshot('stress-foreground');
    tap(RESUME.x, RESUME.y);
    await sleep(1500);
    if (i % 5 === 0) console.log(`[stress] bg-fg ${i}/${CYCLES}`, memInfo());
  }

  for (let i = 1; i <= CYCLES; i++) {
    adb('shell', 'am', 'force-stop', pkg);
    await sleep(500);
    startApp();
    await sleep(5000);
    if (i % 5 === 0) console.log(`[stress] cold-start ${i}/${CYCLES}`, memInfo());
  }

  await screenshot('stress-final');
  console.log('[stress] final', memInfo());
  const log = adb('logcat', '-d', '-s', 'AndroidRuntime:E').out;
  const fatal = log.split('\n').filter((l) => l.includes('FATAL EXCEPTION'));
  console.log(`[stress] fatal exceptions: ${fatal.length}`);
  if (fatal.length) console.log(fatal.join('\n'));
  const js = adb('logcat', '-d', '-s', 'ReactNativeJS:E').out;
  console.log(`[stress] JS error lines: ${js.split('\n').filter((l) => l.trim()).length}`);
  console.log('[stress] done');
}

main().catch((error) => {
  console.error('[stress] failed', error);
  process.exit(1);
});
