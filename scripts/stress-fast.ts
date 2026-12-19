/**
 * Fixed-coordinate release stress test (no uiautomator, robust on slow emulators).
 * Covers 2D board session create/dispose churn, restarts, background/foreground and cold starts,
 * while printing Pss memory and checking for fatal exceptions.
 *
 * Usage: bun scripts/stress-fast.ts [cycles=10]
 * Requires standalone app installed on any connected device/emulator; coordinates come
 * from `hudPoints()` (device size/density/insets) and modal buttons from UI text.
 */
import {
  adb,
  findElementBounds,
  hudPoints,
  screenshot,
  sleep,
  tap,
  uiDump,
} from './e2e-lib';

const CYCLES = Number(process.argv[2] ?? '10');
const pkg = 'com.snappio.game';
function startApp() {
  adb('shell', 'am', 'start', '-W', '-n', `${pkg}/.MainActivity`);
}

/** Waits for visible accessibility text and taps its center (safe while paused/home). */
async function tapText(contains: string, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const bounds = findElementBounds(uiDump(), contains);
    if (bounds) {
      tap(bounds.x, bounds.y);
      return;
    }
    await sleep(350);
  }
  throw new Error(`timed out waiting for "${contains}"`);
}

async function tapPlay() {
  const start = Date.now();
  while (Date.now() - start < 15000) {
    const dump = uiDump();
    const play =
      findElementBounds(dump, 'Play ·') ??
      findElementBounds(dump, 'Play Again');
    if (play) {
      tap(play.x, play.y);
      return;
    }
    await sleep(350);
  }
  throw new Error('timed out waiting for Play button on Home');
}

function memInfo(): string {
  const out = adb('shell', 'dumpsys', 'meminfo', pkg).out;
  const pss = /TOTAL PSS:\s+(\d+)/.exec(out)?.[1] ?? '?';
  const native = /Native Heap\s+(\d+)/.exec(out)?.[1] ?? '?';
  return `pss=${pss}KB native=${native}KB`;
}

async function main() {
  const { pause } = hudPoints();
  console.log(`[stress] geometry-derived cycles=${CYCLES}`);
  adb('shell', 'am', 'force-stop', pkg);
  await sleep(600);
  startApp();
  await sleep(7000);
  await tapPlay();
  await sleep(8000);
  console.log('[stress] start', memInfo());

  for (let i = 1; i <= CYCLES; i++) {
    // Board session create/dispose: pause → Home → Play mounts a fresh 2D board.
    tap(pause.x, pause.y);
    await sleep(1300);
    if (i === 1) await screenshot('stress-pause');
    await tapText('Home');
    await sleep(1600);
    await tapPlay();
    await sleep(7500);
    if (i % 5 === 0)
      console.log(`[stress] scene-churn ${i}/${CYCLES}`, memInfo());
  }
  await screenshot('stress-after-churn');

  for (let i = 1; i <= CYCLES; i++) {
    // In-level restart resets objects, animations, hint timers and progress.
    tap(pause.x, pause.y);
    await sleep(1300);
    await tapText('Restart');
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
    await tapText('Resume');
    await sleep(1500);
    if (i % 5 === 0) console.log(`[stress] bg-fg ${i}/${CYCLES}`, memInfo());
  }

  for (let i = 1; i <= CYCLES; i++) {
    adb('shell', 'am', 'force-stop', pkg);
    await sleep(500);
    startApp();
    await sleep(5000);
    if (i % 5 === 0)
      console.log(`[stress] cold-start ${i}/${CYCLES}`, memInfo());
  }

  await screenshot('stress-final');
  console.log('[stress] final', memInfo());
  const log = adb('logcat', '-d', '-s', 'AndroidRuntime:E').out;
  const fatal = log.split('\n').filter((l) => l.includes('FATAL EXCEPTION'));
  console.log(`[stress] fatal exceptions: ${fatal.length}`);
  if (fatal.length) console.log(fatal.join('\n'));
  const js = adb('logcat', '-d', '-s', 'ReactNativeJS:E').out;
  console.log(
    `[stress] JS error lines: ${js.split('\n').filter((l) => l.trim()).length}`,
  );
  console.log('[stress] done');
}

main().catch((error) => {
  console.error('[stress] failed', error);
  process.exit(1);
});
