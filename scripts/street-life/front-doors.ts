// Where the game draws the house doors near the plants at the fronts (lane street-realism, 2026-12-22):
//
//   npx tsx scripts/street-life/front-doors.ts            near the plants read by eye
//   npx tsx scripts/street-life/front-doors.ts --masks [--shard 0/3]   near those read by read-fronts.ts, a file per map
//                                                         tile in artifacts/street-life/front-doors-city; done tiles are kept (--again)
//
// A plant read beside a door in the photo can land in front of the door the game draws, because most houses' doors stand
// where a generated front puts them. This writes those doors to scripts/street-life/front-doors.json, and
// build-front-greens.ts moves a plant off a door it blocks. Run it before the builder when a street is added. Doors of
// custom models, block faces and shop fronts are not in it.
import '../world/useBrowserMath.js';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { ROOT, gameChain, loadTile, type Feature } from '../world/pipeline.js';
import { shellProfiles, shellStreets } from '../world/shellBake.js';
import { ORIGIN, buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.js';
import { extraUsage } from '../../src/canalRecall/facadeExtras.js';
import { doorSpans } from '../../src/canalRecall/facadeOrnaments.js';
import { fromLocal } from '../../src/canalRecall/terraces/extract.js';
import type { FrontMasks } from './read-fronts.ts';

const DIR = 'scripts/street-life/front-greens', NEAR_M = 30;
/** The mesher's own metres (threeBuildingMesh.ts). */
const M_PER_DEG_LAT = 110_540, mPerDegLng = (lat: number) => 111_320 * Math.cos(lat * Math.PI / 180);
const tileOf = (lng: number, lat: number) => {
  const n = 2 ** 14, r = lat * Math.PI / 180;
  return `${Math.floor((lng + 180) / 360 * n)}/${Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n)}`;
};
const kx = mPerDegLng(ORIGIN.lat), local = (lng: number, lat: number): [number, number] => [(lng - ORIGIN.lng) * kx, (lat - ORIGIN.lat) * M_PER_DEG_LAT];
const MASKS = process.argv.includes('--masks'), READ = 'artifacts/street-life/front-masks';
const panos: [number, number][] = MASKS ? readdirSync(READ).flatMap(f => (JSON.parse(readFileSync(`${READ}/${f}`, 'utf8')) as FrontMasks).fronts.map(q => fromLocal((q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2) as [number, number])) : readdirSync(DIR).flatMap(f => (JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8')) as { panos: { at: [number, number] }[] }).panos.map(p => p.at));
const bins = new Map<string, [number, number][]>();
for (const p of panos) { const q = local(p[0], p[1]), k = `${Math.floor(q[0] / 60)},${Math.floor(q[1] / 60)}`, l = bins.get(k); if (l) l.push(q); else bins.set(k, [q]); }
const isNear = (x: number, y: number, m = NEAR_M) => { for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) if (bins.get(`${Math.floor(x / 60) + u},${Math.floor(y / 60) + v}`)?.some(q => Math.hypot(q[0] - x, q[1] - y) < m)) return true; return false; };

// Tiles a panorama's surroundings touch.
const tiles = new Set<string>(), dLng = NEAR_M / kx, dLat = NEAR_M / M_PER_DEG_LAT;
for (const [lng, lat] of panos) for (const i of [-1, 1]) for (const j of [-1, 1]) tiles.add(tileOf(lng + i * dLng, lat + j * dLat));

const doors = new Map<string, [number, number, number]>();
extraUsage.record = c => {
  for (const d of doorSpans(c)) {
    const x = c.f.x0 + c.f.ux * d.x, y = c.f.y0 + c.f.uy * d.x;
    if (!MASKS && !isNear(x, y)) continue;
    const lng = +(ORIGIN.lng + x / kx).toFixed(7), lat = +(ORIGIN.lat + y / M_PER_DEG_LAT).toFixed(7);
    doors.set(`${lng},${lat}`, [lng, lat, +d.hw.toFixed(2)]);
  }
};
const CITY = 'artifacts/street-life/front-doors-city', s = process.argv.indexOf('--shard'), [mine, of] = (s > 0 ? process.argv[s + 1] : '0/1').split('/').map(Number);
const list = () => `{"doors":[\n${[...doors.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(d => JSON.stringify(d)).join(',\n')}\n]}\n`;
if (MASKS) mkdirSync(CITY, { recursive: true });
const chain = gameChain();
for (const [i, t] of [...tiles].sort().entries()) {
  const file = `${CITY}/${t.replace('/', '_')}.json`;
  if (MASKS && (i % of !== mine || (existsSync(file) && !process.argv.includes('--again')))) continue;
  if (MASKS) doors.clear();
  const features = (await loadTile(t, chain)).map(r => r.styled) as Feature[];
  if (!features.length) continue;
  const wanted = features.filter(f => {
    const g = f.geometry as { type: string; coordinates: any } | null, ring: number[][] = !g ? [] : g.type === 'Polygon' ? g.coordinates[0] : g.type === 'MultiPolygon' ? g.coordinates[0][0] : [];
    return MASKS || ring.some(p => { const [x, y] = local(p[0], p[1]); return isNear(x, y, NEAR_M * 2); });
  });
  buildFeatureChunk(wanted, 'photo', 'extras', shellStreets(ROOT, features), shellProfiles(ROOT), features);
  if (MASKS) writeFileSync(file, list());
  console.log(`${t}: ${wanted.length} of ${features.length} buildings, ${doors.size} doors so far`);
}
if (!MASKS) writeFileSync('scripts/street-life/front-doors.json', list());
