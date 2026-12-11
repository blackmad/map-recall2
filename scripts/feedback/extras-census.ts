// City census for lane feedback-late-20261211: how many street walls a dice door-head part (pediment, canopy,
// entrance slab) cuts through the painted door or its surround (or floats over it), how many flower boxes hang in front of shop glass, doors or floor-length glass, and how many Amsterdam School
// corner pieces stand at a party wall mid-row, through the runtime's own
// default path (scripts/world/pipeline.ts loadTile + buildFeatureChunk 'extras', as the near tier builds them).
//
//   npx tsx scripts/feedback/extras-census.ts [--tiles=8414/5384,...] [--json=out.json]
//   FLOWER_FIT=1 DOOR_HEAD_FIT=1 CORNER_FIT=1 npx tsx scripts/feedback/extras-census.ts ...   (the same with the fixes on)
//
// Counts are walls and distinct buildings. Each tile is built alone (its own features as context).
import '../world/useBrowserMath.js';
import fs from 'node:fs';
import path from 'node:path';
import { EXTRACT, ROOT, gameChain, loadTile, type Feature } from '../world/pipeline.js';
import { shellProfiles, shellStreets } from '../world/shellBake.js';
import { buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.js';
import { extraUsage, type ExtraContext } from '../../src/canalRecall/facadeExtras.js';
import { doorSpans, windowSpans } from '../../src/canalRecall/facadeOrnaments.js';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const dir = path.join(EXTRACT, 'building-tiles/14');
const tiles = arg('tiles')?.split(',') ?? fs.readdirSync(dir).flatMap(x => fs.readdirSync(path.join(dir, x)).map(y => `${x}/${y.replace(/\.geojson\.gz$/, '')}`));

type Tally = { walls: number; ids: Set<string> };
const tally = () => ({ walls: 0, ids: new Set<string>() });
const T = {
  doorHead: tally(), doorHeadCut: tally(), doorHeadFloat: tally(),
  groundBoxes: tally(), groundBoxesShop: tally(), groundBoxesDoor: tally(), groundBoxesNoWindow: tally(),
  upperBoxes: tally(), upperBoxesOverGlass: tally(),
  cornerSculpture: tally(), cornerSculptureShop: tally(), schoolTower: tally(),
};
const hit = (t: Tally, c: ExtraContext) => { t.walls++; t.ids.add(c.id); };

extraUsage.record = (c, used) => {
  // The three door-head parts at their old fixed heights against the painted door's head (doorSpans) and its surround.
  for (const [id, z] of [['door-pediment', c.base + Math.min(2.7, c.layout.groundM - 0.2)], ['door-canopy', c.base + Math.min(2.6, c.layout.groundM - 0.25)], ['entrance-slab', c.base + 2.6]] as const) {
    if (!used.includes(id)) continue;
    hit(T.doorHead, c);
    const d = doorSpans(c)[0];
    if (d && z < d.z1 + 0.3) hit(T.doorHeadCut, c);
    else if (d && z - d.z1 > 0.6) hit(T.doorHeadFloat, c);
  }
  if (used.includes('ground-flower-boxes')) {
    hit(T.groundBoxes, c);
    const xs = windowSpans(c, 0).map(w => w.x).slice(0, 3), ground = windowSpans(c, -1), doors = doorSpans(c);
    if (c.shopfront) hit(T.groundBoxesShop, c);
    else if (xs.some(x => doors.some(d => Math.abs(x - d.x) < d.hw + 0.5))) hit(T.groundBoxesDoor, c);
    else if (xs.some(x => !ground.some(w => Math.abs(w.x - x) < w.hw))) hit(T.groundBoxesNoWindow, c);
  }
  if (used.includes('corner-sculpture')) { hit(T.cornerSculpture, c); if (c.shopfront) hit(T.cornerSculptureShop, c); }
  if (used.includes('school-tower')) hit(T.schoolTower, c);
  if (used.includes('flower-boxes')) {
    hit(T.upperBoxes, c);
    const z = c.base + c.layout.groundM + 0.85;
    if (windowSpans(c, 0).slice(0, 4).some(w => w.z0 < z - 0.5)) hit(T.upperBoxesOverGlass, c);
  }
};

const chain = gameChain();
let n = 0, buildings = 0;
for (const tile of tiles) {
  const rows = await loadTile(tile, chain);
  const features = rows.map(r => r.styled) as Feature[];
  if (!features.length) continue;
  buildings += features.length;
  buildFeatureChunk(features, 'photo', 'extras', shellStreets(ROOT, features), shellProfiles(ROOT), features);
  if (++n % 20 === 0) console.error(`${n}/${tiles.length} tiles`);
}
const out = Object.fromEntries(Object.entries(T).map(([k, t]) => [k, { walls: t.walls, buildings: t.ids.size }]));
console.log(JSON.stringify({ flags: { FLOWER_FIT: process.env.FLOWER_FIT ?? '', DOOR_HEAD_FIT: process.env.DOOR_HEAD_FIT ?? '', CORNER_FIT: process.env.CORNER_FIT ?? '' }, tiles: n, buildings, ...out }, null, 1));
const json = arg('json');
if (json) fs.writeFileSync(json, JSON.stringify(out, null, 1));
