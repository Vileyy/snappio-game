/**
 * Prints device-pixel drag coordinates for a level, using the same layout math
 * as the 2D board and the connected device's real size/density/insets.
 *
 * Usage: bun scripts/e2e-coords.ts <levelId>
 * Output: JSON { level, geometry, items: [{ index, model, home:{x,y}, target:{x,y}, wrongTarget:{x,y} }] }
 */
import { getGeometry, levelPoints } from './e2e-lib';

const levelId = Number(process.argv[2] ?? '1');
const geometry = getGeometry();
const points = levelPoints(levelId, geometry);

console.log(
  JSON.stringify(
    {
      level: points.level.id,
      geometry,
      items: points.items.map((item) => ({
        index: item.index,
        model: points.level.items[item.index].model,
        home: item.home,
        target: item.target,
        wrongTarget: item.wrongTarget,
      })),
    },
    null,
    1,
  ),
);
