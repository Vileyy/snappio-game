/**
 * Adb-driven E2E smoke test of real 2D drag-and-snap gameplay on a connected
 * Android device/emulator. Not a unit test: it taps/drags the actual app.
 *
 * Usage:
 *   bun scripts/e2e-smoke.ts [levelId=1]                # standalone APK
 *   E2E_EXPO=1 bun scripts/e2e-smoke.ts [levelId=1]    # Expo Go dev session
 *
 * Screenshots land in /tmp/e2e-*.png. Run it against a booted device only.
 */
import {
  adb,
  drag,
  findElementBounds,
  hudPoints,
  levelPoints,
  screenshot,
  sleep,
  tap,
  uiDump,
} from './e2e-lib';

const levelId = Number(process.argv[2] ?? '1');
const useExpoGo = process.env.E2E_EXPO === '1';
const pkg = useExpoGo ? 'host.exp.exponent' : 'com.snappio.game';
// HUD controls tick every second while the countdown runs, so uiautomator dumps
// cannot go idle mid-level; hudPoints() derives coordinates from device geometry.

async function launchApp() {
  if (useExpoGo) {
    adb('shell', 'am', 'force-stop', pkg);
    await sleep(800);
    adb(
      'shell',
      'am',
      'start',
      '-a',
      'android.intent.action.VIEW',
      '-d',
      'exp://127.0.0.1:8081',
    );
  } else {
    adb('shell', 'am', 'force-stop', pkg);
    await sleep(800);
    adb('shell', 'am', 'start', '-W', '-n', `${pkg}/.MainActivity`);
  }
}

async function waitFor(contains: string, timeoutMs = 60000, tapIt = false) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const bounds = findElementBounds(uiDump(), contains);
    if (bounds) {
      if (tapIt) tap(bounds.x, bounds.y);
      return bounds;
    }
    await sleep(900);
  }
  throw new Error(`Timed out waiting for element containing "${contains}"`);
}

async function main() {
  console.log(
    `[e2e] level ${levelId} (${useExpoGo ? 'Expo Go' : 'standalone'})`,
  );
  await launchApp();
  await waitFor('All Levels', 90000);
  const levelsButton = findElementBounds(uiDump(), 'All Levels');
  if (levelsButton) tap(levelsButton.x, levelsButton.y);
  // Always enter the requested level explicitly (Play continues at the next level).
  await waitFor('Levels', 30000);
  const levelCard = await waitFor(`Level ${levelId},`, 30000);
  tap(levelCard.x, levelCard.y);
  await sleep(4500);
  await screenshot('e2e-01-level-start');

  const points = levelPoints(levelId);
  const { pause, hint } = hudPoints(points.geometry);
  console.log(
    `[e2e] ${points.items.length} objects on ${points.geometry.width}x${points.geometry.height} @ ${points.geometry.density}x`,
  );

  // Wrong target: drag object 0 onto the neighbouring target, expect no progress.
  const first = points.items[0];
  console.log('[e2e] wrong-target drag');
  drag(first.home, first.wrongTarget, 800);
  await sleep(2200);
  await screenshot('e2e-02-wrong-target');

  // Hint.
  console.log('[e2e] hint');
  tap(hint.x, hint.y);
  await sleep(1400);
  await screenshot('e2e-03-hint');

  // Complete the level with real drags.
  for (const item of points.items) {
    console.log(`[e2e] snap ${item.label}`);
    // Drag twice: if the first drag already snapped the object it is no longer
    // hittable at home, so the retry is a harmless no-op that absorbs slow frames.
    drag(item.home, item.target, 900);
    await sleep(1800);
    drag(item.home, item.target, 900);
    await sleep(1800);
  }

  const complete = await waitFor('Next Level', 45000);
  const completeDump = uiDump();
  const stars = (completeDump.match(/★/g) ?? []).length;
  console.log(
    `[e2e] complete screen reached; Next at ${complete.x},${complete.y}; star glyphs=${stars}`,
  );
  await sleep(1000);
  await screenshot('e2e-04-complete');

  tap(complete.x, complete.y);
  await sleep(3500);
  await screenshot('e2e-05-next-level');

  // Pause -> restart (timer is frozen while paused, so UI dumps work again).
  tap(pause.x, pause.y);
  await sleep(1200);
  await screenshot('e2e-06-pause');
  const pauseDump = uiDump();
  console.log(
    `[e2e] next level pause modal: ${!!findElementBounds(pauseDump, 'Restart')}`,
  );
  const restart = findElementBounds(pauseDump, 'Restart');
  if (restart) {
    tap(restart.x, restart.y);
    await sleep(1800);
    await screenshot('e2e-07-restart');
  }

  // Background and foreground (auto-pause + audio lifecycle).
  adb('shell', 'input', 'keyevent', 'KEYCODE_HOME');
  await sleep(2500);
  if (useExpoGo) {
    adb(
      'shell',
      'am',
      'start',
      '-a',
      'android.intent.action.VIEW',
      '-d',
      'exp://127.0.0.1:8081',
    );
  } else {
    adb('shell', 'am', 'start', '-n', `${pkg}/.MainActivity`);
  }
  await sleep(3500);
  await screenshot('e2e-08-foreground');

  const dump = uiDump();
  console.log(
    `[e2e] foreground pause visible: ${!!findElementBounds(dump, 'Paused')}`,
  );
  console.log('[e2e] done');
}

main().catch((error) => {
  console.error('[e2e] failed', error);
  process.exit(1);
});
