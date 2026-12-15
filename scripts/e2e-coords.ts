/**
 * Prints device-pixel drag coordinates for a level, using the same layout math
 * as the 2D board. Used by the adb-driven device smoke test.
 *
 * Usage: bun scripts/e2e-coords.ts <levelId> [screenWidth=1080] [screenHeight=2424]
 * Output: JSON { items: [{ index, model, home:{x,y}, target:{x,y}, wrongTarget:{x,y} }] }
 */
import { generateLevelLayout } from '../src/game/levels/layout';
import { getLevelById } from '../src/game/levels/levels';

const levelId = Number(process.argv[2] ?? '1');
const W = Number(process.argv[3] ?? '1080');
const H = Number(process.argv[4] ?? '2424');
const level = getLevelById(levelId);
if (!level) {
  console.error('Unknown level', levelId);
  process.exit(1);
}

/** Must match WORLD in src/features/gameplay/FlatBoard.tsx. */
const WORLD = { minX: -1.9, maxX: 1.9, minZ: -3.75, maxZ: 3.3 };
/** FlatBoard reserves HUD space: insets (24dp) + 96dp top / 88dp bottom. */
const DENSITY = 2.625;
const PAD_TOP = (24 + 96) * DENSITY;
const PAD_BOTTOM = (24 + 88) * DENSITY;
const sx = W / (WORLD.maxX - WORLD.minX);
const sy = (H - PAD_TOP - PAD_BOTTOM) / (WORLD.maxZ - WORLD.minZ);

function toScreen(x: number, z: number) {
  return { x: Math.round((x - WORLD.minX) * sx), y: Math.round(PAD_TOP + (z - WORLD.minZ) * sy) };
}

const layout = generateLevelLayout(level);
const items = level.items.map((item, i) => {
  const home = layout.scatter[i];
  const target = layout.targets[i];
  const wrong = layout.targets[(i + 1) % level.items.length];
  return {
    index: i,
    model: item.model,
    home: toScreen(home.x, home.z),
    target: toScreen(target.x, target.z),
    wrongTarget: toScreen(wrong.x, wrong.z),
  };
});

console.log(JSON.stringify({ level: level.id, items }, null, 1));
