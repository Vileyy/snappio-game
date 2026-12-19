/**
 * Release stress test on a connected Android device/emulator.
 * Loops 2D board session create/dispose, pause/restart, background/foreground and cold starts,
 * printing Pss memory so leaks are visible.
 *
 * Usage: bun scripts/stress.ts [cycles=20]
 * Requires the standalone APK installed (release or debug).
 */
import {
  adb,
  findElementBounds,
  screenshot,
  sleep,
  tap,
  uiDump,
} from './e2e-lib';

const CYCLES = Number(process.argv[2] ?? '20');
const pkg = 'com.snappio.game';

async function waitFor(contains: string, timeoutMs = 45000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const b = findElementBounds(uiDump(), contains);
    if (b) return b;
    await sleep(700);
  }
  throw new Error(`timeout waiting for ${contains}`);
}

async function waitAndTap(contains: string, timeoutMs = 45000) {
  const b = await waitFor(contains, timeoutMs);
  tap(b.x, b.y);
}

function memInfo(): string {
  const out = adb('shell', 'dumpsys', 'meminfo', pkg).out;
  const total =
    /TOTAL PSS:\s+(\d+)/.exec(out)?.[1] ??
    /TOTAL\s+(\d+)/.exec(out)?.[1] ??
    '?';
  const native = /Native Heap\s+(\d+)/.exec(out)?.[1] ?? '?';
  return `pss=${total}KB native=${native}KB`;
}

async function launch() {
  adb('shell', 'am', 'force-stop', pkg);
  await sleep(600);
  adb('shell', 'am', 'start', '-n', `${pkg}/.MainActivity`);
  await waitFor('All Levels', 60000);
}

async function enterGame() {
  const play =
    findElementBounds(uiDump(), 'Play · Level') ??
    findElementBounds(uiDump(), 'Play Again');
  if (play) tap(play.x, play.y);
  await waitFor('Pause game', 60000);
  await sleep(400);
}

async function main() {
  console.log(`[stress] cycles=${CYCLES}`);
  console.log('[stress] start', memInfo());
  await launch();
  await enterGame();

  for (let i = 1; i <= CYCLES; i++) {
    // Board session create/dispose cycle: pause → home → play again.
    await waitAndTap('Pause game');
    await waitFor('Paused');
    await waitAndTap('Home');
    await waitFor('All Levels');
    await enterGame();
    if (i % 5 === 0)
      console.log(`[stress] scene-churn ${i}/${CYCLES}`, memInfo());
  }
  await screenshot('stress-after-churn');

  for (let i = 1; i <= Math.min(CYCLES, 10); i++) {
    // In-level restart: resets objects and timers while keeping the board mounted.
    await waitAndTap('Pause game');
    await waitFor('Paused');
    await waitAndTap('Restart');
    await waitFor('Pause game');
    await sleep(250);
  }
  console.log('[stress] after restarts', memInfo());

  for (let i = 1; i <= 10; i++) {
    adb('shell', 'input', 'keyevent', 'KEYCODE_HOME');
    await sleep(900);
    adb('shell', 'am', 'start', '-n', `${pkg}/.MainActivity`);
    // Coming back should show the pause modal (auto-paused) or the game HUD.
    const back = await waitFor('Paused', 15000).catch(() => null);
    if (!back) await waitFor('Pause game', 15000);
    if (back) {
      const resume = findElementBounds(uiDump(), 'Resume');
      if (resume) tap(resume.x, resume.y);
      await sleep(600);
    }
  }
  console.log('[stress] after background/foreground', memInfo());

  for (let i = 1; i <= 10; i++) {
    await launch();
    if (i % 5 === 0) console.log(`[stress] cold-start ${i}/10`, memInfo());
  }
  console.log('[stress] final', memInfo());
  await screenshot('stress-final');

  const crashes = adb('logcat', '-d', '-s', 'AndroidRuntime:E').out;
  const fatal = crashes
    .split('\n')
    .filter((l) => l.includes('FATAL EXCEPTION'));
  console.log(`[stress] fatal exceptions: ${fatal.length}`);
  if (fatal.length) console.log(fatal.join('\n'));
  console.log('[stress] done');
}

main().catch((error) => {
  console.error('[stress] failed', error);
  process.exit(1);
});
