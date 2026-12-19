/**
 * Captures real release-build screenshots for the Play listing.
 * Usage: bun scripts/store-capture.ts [levelId=1]
 * Writes /tmp/final-*.png (feed them to scripts/generate-store-assets.py).
 */
import {
  adb,
  drag,
  findElementBounds,
  levelPoints,
  screenshot,
  sleep,
  tap,
  uiDump,
} from './e2e-lib';

const levelId = Number(process.argv[2] ?? '1');
const pkg = 'com.snappio.game';

async function waitFor(contains: string, timeoutMs = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const b = findElementBounds(uiDump(), contains);
    if (b) return b;
    await sleep(800);
  }
  throw new Error(`timeout ${contains}`);
}

async function tapFor(contains: string, timeoutMs = 60000) {
  const b = await waitFor(contains, timeoutMs);
  tap(b.x, b.y);
}

async function main() {
  adb('shell', 'am', 'force-stop', pkg);
  await sleep(800);
  adb('shell', 'am', 'start', '-n', `${pkg}/.MainActivity`);
  await waitFor('All Levels');
  await sleep(1200);
  await screenshot('final-home');

  await tapFor('All Levels');
  await waitFor('Levels');
  await sleep(900);
  await screenshot('final-levels');

  const card = await waitFor(`Level ${levelId},`);
  tap(card.x, card.y);
  // The countdown ticks every second, so uiautomator cannot go idle mid-level.
  await sleep(4500);
  await screenshot('final-game');

  const pts = levelPoints(levelId);
  for (const item of pts.items) {
    drag(item.home, item.target, 900);
    await sleep(1700);
    drag(item.home, item.target, 900);
    await sleep(1700);
  }
  await waitFor('Next Level', 45000);
  await sleep(1500);
  await screenshot('final-complete');

  // Settings from the completion modal's Home -> Settings.
  const home = findElementBounds(uiDump(), 'Home');
  if (home) tap(home.x, home.y);
  await waitFor('All Levels');
  await tapFor('Settings');
  await waitFor('Music');
  await sleep(900);
  await screenshot('final-settings');
  console.log('[capture] done');
}

main().catch((e) => {
  console.error('[capture] failed', e);
  process.exit(1);
});
