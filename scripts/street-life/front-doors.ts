// Where the game draws the house doors near the plants at the fronts (lane street-realism, 2026-12-22):
//
//   npx tsx scripts/street-life/front-doors.ts
//
// A plant read beside a door in the photo can land in front of the door the game draws, because most houses' doors stand
// where a generated front puts them. This writes those doors to scripts/street-life/front-doors.json, and
// build-front-greens.ts moves a plant off a door it blocks. Run it before the builder when a street is added. Doors of
// custom models, block faces and shop fronts are not in it.
import '../world/useBrowserMath.js';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { ROOT, gameChain, loadTile, type Feature } from '../world/pipeline.js';
import { shellProfiles, shellStreets } from '../world/shellBake.js';
import { ORIGIN, buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.js';
import { extraUsage } from '../../src/canalRecall/facadeExtras.js';
import { doorSpans } from '../../src/canalRecall/facadeOrnaments.js';

const DIR = 'scripts/street-life/front-greens', NEAR_M = 30;
/** The mesher's own metres (threeBuildingMesh.ts). */
const M_PER_DEG_LAT = 110_540, mPerDegLng = (lat: number) => 111_320 * Math.cos(lat * Math.PI / 180);
const tileOf = (lng: number, lat: number) => {
  const n = 2 ** 14, r = lat * Math.PI / 180;
  return `${Math.floor((lng + 180) / 360 * n)}/${Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n)}`;
};
const kx = mPerDegLng(ORIGIN.lat), local = (lng: number, lat: number): [number, number] => [(lng - ORIGIN.lng) * kx, (lat - ORIGIN.lat) * M_PER_DEG_LAT];
const panos = readdirSync(DIR).flatMap(f => (JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8')) as { panos: { at: [number, number] }[] }).panos.map(p => p.at));
const near = panos.map(p => local(p[0], p[1])), isNear = (x: number, y: number) => near.some(q => Math.hypot(q[0] - x, q[1] - y) < NEAR_M);

// Tiles a panorama's surroundings touch.
const tiles = new Set<string>(), dLng = NEAR_M / kx, dLat = NEAR_M / M_PER_DEG_LAT;
for (const [lng, lat] of panos) for (const i of [-1, 1]) for (const j of [-1, 1]) tiles.add(tileOf(lng + i * dLng, lat + j * dLat));

const doors = new Map<string, [number, number, number]>();
extraUsage.record = c => {
  for (const d of doorSpans(c)) {
    const x = c.f.x0 + c.f.ux * d.x, y = c.f.y0 + c.f.uy * d.x;
    if (!isNear(x, y)) continue;
    const lng = +(ORIGIN.lng + x / kx).toFixed(7), lat = +(ORIGIN.lat + y / M_PER_DEG_LAT).toFixed(7);
    doors.set(`${lng},${lat}`, [lng, lat, +d.hw.toFixed(2)]);
  }
};
const chain = gameChain();
for (const t of [...tiles].sort()) {
  const features = (await loadTile(t, chain)).map(r => r.styled) as Feature[];
  if (!features.length) continue;
  const wanted = features.filter(f => {
    const g = f.geometry as { type: string; coordinates: any } | null, ring: number[][] = !g ? [] : g.type === 'Polygon' ? g.coordinates[0] : g.type === 'MultiPolygon' ? g.coordinates[0][0] : [];
    return ring.some(p => { const [x, y] = local(p[0], p[1]); return near.some(q => Math.hypot(q[0] - x, q[1] - y) < NEAR_M * 2); });
  });
  buildFeatureChunk(wanted, 'photo', 'extras', shellStreets(ROOT, features), shellProfiles(ROOT), features);
  console.log(`${t}: ${wanted.length} of ${features.length} buildings, ${doors.size} doors so far`);
}
const out = [...doors.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
writeFileSync('scripts/street-life/front-doors.json', `{"doors":[\n${out.map(d => JSON.stringify(d)).join(',\n')}\n]}\n`);
console.log(`${out.length} doors`);
