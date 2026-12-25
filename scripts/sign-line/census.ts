// One sign line per building, measured city-wide (David 2026-12-22, De Clercqstraat 46). Builds every shop building of the
// published extract as the game does and compares, on each stretch of shop windows left beside a front, the board the
// painted window carries with the front's own (src/canalRecall/signLine.ts), and the boards of one building's fronts with
// each other.
//   node --import tsx scripts/sign-line/census.ts [--tiles=8413/5384,...] [--check]
import '../world/useBrowserMath.js';
import fs from 'node:fs';
import path from 'node:path';
import { EXTRACT, ROOT, gameChain, loadTile, type Feature } from '../world/pipeline.js';
import { shellProfiles, shellStreets } from '../world/shellBake.js';
import { buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.js';
import { frontProbe, homeGroundProbe } from '../../src/canalRecall/threeBuildingMesh.js';
import { signLineProbe, type SignLineRec } from '../../src/canalRecall/signLine.js';

/** Boards this far apart (m) read as two lines. */
const STEP_M = 0.05;
/** Two shopping tiles for the gate: De Clercqstraat and Kinkerstraat, and the Haarlemmerdijk. */
const GATE_TILES = ['8413/5384', '8414/5383'];
const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const dir = path.join(EXTRACT, 'building-tiles/14');
const tiles = arg('tiles')?.split(',') ?? (process.argv.includes('--check') ? GATE_TILES : fs.readdirSync(dir).flatMap(x => fs.readdirSync(path.join(dir, x)).map(y => `${x}/${y.replace(/\.geojson\.gz$/, '')}`)));
const recs: SignLineRec[] = [], fronts = new Map<string, Set<string>>(), shops = new Set<string>();
signLineProbe.sink = r => recs.push(r);
// A front filling its whole wall end to end is a bay a covering model leaves open (retailBays/): the model sets its height.
frontProbe.sink = r => { shops.add(r.id); if (r.s0 === 0 && Math.abs(r.s1 - r.L) < 1e-6) return; (fronts.get(r.id) ?? fronts.set(r.id, new Set()).get(r.id)!).add(r.z1.toFixed(2)); };
const homes = new Set<string>();
homeGroundProbe.sink = id => homes.add(id);
const chain = gameChain();
for (const t of tiles) {
  const features = (await loadTile(t, chain)).map(r => r.styled) as Feature[];
  if (features.length) buildFeatureChunk(features, 'photo', 'walls', shellStreets(ROOT, features), shellProfiles(ROOT), features);
}
const off = (a: SignLineRec['drawn'], b: SignLineRec['drawn']) => Math.max(Math.abs(a.top - b.top), Math.abs(a.foot - b.foot));
const by = (m: number, of: 'drawn' | 'painted') => new Set(recs.filter(r => off(r[of], r.front) > m).map(r => r.id)).size;
const twoFronts = [...fronts].filter(([, z]) => z.size > 1).map(([id, z]) => `${id} ${[...z].join('/')}`);
const uneven = new Set([...recs.filter(r => off(r.drawn, r.front) > STEP_M).map(r => r.id), ...twoFronts.map(t => t.split(' ')[0])]).size;
// One tenant, one front (src/canalRecall/wholeFront.ts): buildings with painted shop windows left on a front's own wall.
// A house a hand-made model stands in for is not drawn from its tile: its shop is the model's bays.
const modelled = new Set((JSON.parse(fs.readFileSync(path.join(ROOT, 'src/canalRecall/landmarks/manualCatalogue.json'), 'utf8')) as { suppressOsmIds?: string[] }[]).flatMap(m => m.suppressOsmIds ?? []));
const split = new Set(recs.filter(r => r.onFront && !modelled.has(r.id.replace(/^[a-z]+:|:\d+$/g, ''))).map(r => r.id));
const out = { tiles: tiles.length, shops: shops.size, windowsBesideFront: new Set(recs.map(r => r.id)).size, metresBesideFront: Math.round(recs.reduce((m, r) => m + r.lenM, 0)), paintedUneven: by(STEP_M, 'painted'), paintedOver10cm: by(0.1, 'painted'), paintedOver30cm: by(0.3, 'painted'), uneven, splitFronts: split.size, splitMetres: Math.round(recs.filter(r => r.onFront).reduce((m, r) => m + r.lenM, 0)), homesWallBuildings: homes.size };
console.log(JSON.stringify(out, null, 1));
if (process.argv.includes('--list')) for (const id of split) console.log(`  split: ${id} ${recs.filter(r => r.id === id && r.onFront).map(r => r.lenM.toFixed(1)).join(' ')}`);
for (const t of twoFronts.slice(0, 20)) console.log(`  two boards: ${t}`);
if (process.argv.includes('--check')) {
  // The gate's few tiles: the buildings showing boards at two heights may only fall (scripts/sign-line/max.json).
  const file = path.join(ROOT, 'scripts/sign-line/max.json'), max = JSON.parse(fs.readFileSync(file, 'utf8')) as { uneven: number; splitFronts: number };
  if (uneven > max.uneven) { console.error(`sign line: ${uneven} buildings show boards at two heights, at most ${max.uneven} allowed`); process.exit(1); }
  if (split.size > max.splitFronts) { console.error(`one front per shop: ${split.size} buildings leave shop windows beside a front, at most ${max.splitFronts} allowed`); process.exit(1); }
  if (split.size < max.splitFronts) console.log(`one front per shop: ${split.size} now, lower max.json from ${max.splitFronts}`);
  if (uneven < max.uneven) console.log(`sign line: ${uneven} now, lower max.json from ${max.uneven}`);
}
