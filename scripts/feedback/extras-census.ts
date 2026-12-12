// City census for lane feedback-late-20261211: how many street walls a dice door-head part (pediment, canopy,
// entrance slab) cuts through the painted door or its surround (or floats over it), how many flower boxes hang in front of shop glass, doors or floor-length glass, and how many Amsterdam School
// corner pieces stand at a party wall mid-row, through the runtime's own
// default path (scripts/world/pipeline.ts loadTile + buildFeatureChunk 'extras', as the near tier builds them).
//
//   npx tsx scripts/feedback/extras-census.ts [--tiles=8414/5384,...] [--json=out.json]
//   FLOWER_FIT=1 DOOR_HEAD_FIT=1 CORNER_FIT=1 npx tsx scripts/feedback/extras-census.ts ...   (the same with the fixes on)
//   EXTRAS_GRID=0 ...   cause 8 of the 12-11 triage (lane shops-ride-review): the extras on the wrong grid, before
//   (`*Old` are the old placements' misses, counted whatever the flag; the rest are what the flag draws).
//   --blades   also builds the walls pass and counts the template blades kept, moved off a span's word, or dropped.
//
// Counts are walls and distinct buildings. Each tile is built alone (its own features as context).
//
// `--ground` (lane shop-interiors-20261211, feedback cause 1, frontGround.ts): for every template-front pand, what of the
// house still draws inside the store's run (its unit's frontage, else its street run up to 16 m): its ground and door
// cells (m of wall), its trim/decal triangles (walls chunk) and its ground-level extras (extras chunk). Before / after:
//   FRONT_GROUND=0 npx tsx scripts/feedback/extras-census.ts --ground ...   and the same without FRONT_GROUND=0
import '../world/useBrowserMath.js';
import fs from 'node:fs';
import path from 'node:path';
import { EXTRACT, ROOT, gameChain, loadTile, type Feature } from '../world/pipeline.js';
import { shellProfiles, shellStreets } from '../world/shellBake.js';
import { buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.js';
import { frontGroundProbe } from '../../src/canalRecall/threeBuildingMesh.js';
import { basementWellSpan, extraUsage, type ExtraContext } from '../../src/canalRecall/facadeExtras.js';
import { BLADE_STATS } from '../../src/canalRecall/retailFront.js';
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
  // Cause 8: a basement railing across a door; first-floor railings off their windows; dice grilles; an upper box across glass.
  basementWell: tally(), basementWellOverDoorOld: tally(), basementWellDropped: tally(), basementWellOverDoorNow: tally(),
  juliet: tally(), julietOffWindowOld: tally(), grilles: tally(), upperBoxesAcrossGlassOld: tally(), upperBoxesDropped: tally(),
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
  const doors = doorSpans(c), overDoor = (x: number, hw: number) => doors.some(d => x + hw > d.x - d.hw - 0.3 && x - hw < d.x + d.hw + 0.3);
  if (used.includes('basement-well')) {
    hit(T.basementWell, c);
    const xs = windowSpans(c, 0).map(w => w.x), x = xs.length ? xs[xs.length - 1] : null;
    if (x !== null && overDoor(x, 0.6)) hit(T.basementWellOverDoorOld, c);
    const now = basementWellSpan(c);
    if (!now) hit(T.basementWellDropped, c); else if (overDoor(now.x, now.hw)) hit(T.basementWellOverDoorNow, c);
  }
  if (used.includes('juliet-balcony')) {
    hit(T.juliet, c);
    // On the run's painted grid (extrasGrid: layout.gridStartM) rather than the edge's own regridded bays: the railings
    // that stood off their windows before (31ab9a46). Counted with the flag on.
    if (Math.abs(c.layout.gridStartM ?? 0) > 0.05) hit(T.julietOffWindowOld, c);
  }
  if (used.includes('window-grilles')) hit(T.grilles, c);
  if (used.includes('flower-boxes')) {
    const z = c.base + c.layout.groundM + 0.85, floor = c.base + c.layout.groundM, ws = windowSpans(c, 0).slice(0, 4);
    // The old fixed box's wooden body (z - 0.25 .. z) standing in front of a window's glass that flowerFit kept: its
    // foot more than 5 cm over the sill (b7d3702a, the box hangs mid-window).
    if (ws.some(w => w.z0 >= z - 0.5 && z - 0.25 > w.z0 + 0.05)) hit(T.upperBoxesAcrossGlassOld, c);
    if (ws.some(w => w.z0 < floor + 0.35 || w.hw < 0.25)) hit(T.upperBoxesDropped, c);
  }
  if (used.includes('flower-boxes')) {
    hit(T.upperBoxes, c);
    const z = c.base + c.layout.groundM + 0.85;
    if (windowSpans(c, 0).slice(0, 4).some(w => w.z0 < z - 0.5)) hit(T.upperBoxesOverGlass, c);
  }
};

const groundMode = process.argv.includes('--ground');
const G = { pands: new Set<string>(), storeM: 0, cellsM: 0, cellPands: new Set<string>(), decals: 0, decalPands: new Set<string>(), extras: 0, extraPands: new Set<string>() };
const W = { all: new Set<string>(), filled: new Set<string>(), chamfer: new Set<string>() };
if (groundMode) frontGroundProbe.wrap = (id, filled, chamferM) => { W.all.add(id); if (filled) W.filled.add(id); if (chamferM > 0) W.chamfer.add(id); };
if (groundMode) frontGroundProbe.sink = (id, mode, got) => {
  if (mode === 'walls') {
    G.pands.add(id); G.storeM += got.storeM;
    if (got.cellsM > 0.05) { G.cellsM += got.cellsM; G.cellPands.add(id); }
    if (got.decals) { G.decals += got.decals; G.decalPands.add(id); }
  } else if (got.extras) { G.extras += got.extras; G.extraPands.add(id); }
};
const chain = gameChain();
let n = 0, buildings = 0;
for (const tile of tiles) {
  const rows = await loadTile(tile, chain);
  const features = rows.map(r => r.styled) as Feature[];
  if (!features.length) continue;
  buildings += features.length;
  if (groundMode) buildFeatureChunk(features, 'photo', 'walls', shellStreets(ROOT, features), shellProfiles(ROOT), features);
  buildFeatureChunk(features, 'photo', 'extras', shellStreets(ROOT, features), shellProfiles(ROOT), features);
  if (process.argv.includes('--blades')) buildFeatureChunk(features, 'photo', 'walls', shellStreets(ROOT, features), shellProfiles(ROOT), features);
  if (++n % 20 === 0) console.error(`${n}/${tiles.length} tiles`);
}
if (groundMode) {
  // Template pands whose ground storey a shown model owns (models/covers.json: cityExtras hides the pand as 'signature'),
  // so no mesher front draws at all (notes c7d09365 Giant under a bespoke GLB, 3f545a9d Kinkerstraat under a block face).
  const covers = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/canal-drive/models/covers.json'), 'utf8')).models as Record<string, { p?: string[] }>;
  const coverOf = new Map<string, string>();
  for (const [m, v] of Object.entries(covers)) for (const p of v.p ?? []) coverOf.set(`NL.IMBAG.Pand.${p}`, m);
  const covered = [...G.pands].filter(id => coverOf.has(id)), face = covered.filter(id => coverOf.get(id)!.startsWith('chunk-face'));
  const ground = { frontGround: process.env.FRONT_GROUND ?? '', tiles: n, templatePands: G.pands.size, storeRunM: Math.round(G.storeM),
    houseCellsInRun: { m: Math.round(G.cellsM), pands: G.cellPands.size }, houseTrimInRun: { tris: G.decals, pands: G.decalPands.size },
    houseExtrasInRun: { tris: G.extras, pands: G.extraPands.size },
    frontUnderModel: { pands: covered.length, blockFace: face.length, bespoke: covered.length - face.length },
    // Corner wraps (pands): `filledRun` are the short runs the default front already fills, which wrap only since note 838bed6c.
    cornerWraps: { pands: W.all.size, filledRun: W.filled.size, withChamfer: W.chamfer.size, filledIds: [...W.filled] } };
  console.log(JSON.stringify(ground, null, 1));
  const json = arg('json');
  if (json) fs.writeFileSync(json, JSON.stringify(ground, null, 1));
  process.exit(0);
}
const out = Object.fromEntries(Object.entries(T).map(([k, t]) => [k, { walls: t.walls, buildings: t.ids.size }]));
console.log(JSON.stringify({ flags: { FLOWER_FIT: process.env.FLOWER_FIT ?? '', DOOR_HEAD_FIT: process.env.DOOR_HEAD_FIT ?? '', CORNER_FIT: process.env.CORNER_FIT ?? '', EXTRAS_GRID: process.env.EXTRAS_GRID ?? '', BLADE_CLEAR: process.env.BLADE_CLEAR ?? '' }, tiles: n, buildings, ...out, ...(process.argv.includes('--blades') ? { blades: BLADE_STATS } : {}) }, null, 1));
const json = arg('json');
if (json) fs.writeFileSync(json, JSON.stringify(out, null, 1));
