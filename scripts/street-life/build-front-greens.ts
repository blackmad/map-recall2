// Plants, benches and scooters along the fronts, from readings of the city panoramas (lane street-realism, 2026-12-22):
//
//   npx tsx scripts/street-life/build-front-greens.ts [--out dir]
//
// Reads every scripts/street-life/front-greens/*.json. An item is [bearing, model, options]: the compass bearing it is
// seen at from the panorama; it stands at the wall there, or `dist` metres away when it stands free. `turn` degrees off the
// wall's line, `scale`, `paint`. Walls are the game's own footprints (building-tiles). Stages to
// artifacts/street-life/staging/front-greens-v1; publishing is a copy after review.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { castWall, encodeGreens, type FrontGreen } from '../../src/canalRecall/frontGreens/extract.ts';
import { GREEN_MODEL_IDS, type GreenModelId } from '../../src/canalRecall/frontGreens/models.ts';
import type { CarPaint } from '../../src/canalRecall/parkedCars/extract.ts';
import { fromLocal, toLocal } from '../../src/canalRecall/terraces/extract.ts';

const o = process.argv.indexOf('--out'), OUT = o > 0 ? process.argv[o + 1] : 'artifacts/street-life/staging/front-greens-v1';
const DIR = 'scripts/street-life/front-greens', TILES = 'public/data/extracts/amsterdam/building-tiles/14';
const PROUD_M = 0.24;
type P2 = [number, number];
interface Reading { street: string; panos: { id: string; at: P2; items: [number, GreenModelId, { dist?: number; turn?: number; scale?: number; paint?: CarPaint }?][] }[] }

const walls = new Map<string, P2[][]>();
function wallsAt(lng: number, lat: number): P2[][] {
  const n = 2 ** 14, x = Math.floor((lng + 180) / 360 * n), y = Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n), key = `${x}/${y}`;
  let hit = walls.get(key);
  if (!hit) {
    const file = [`${TILES}/${key}.geojson.gz`, `${TILES}/${key}.geojson`].find(existsSync);
    if (!file) throw new Error(`no building tile ${key}`);
    const raw = readFileSync(file), fc = JSON.parse((raw[0] === 0x1f ? gunzipSync(raw) : raw).toString());
    hit = fc.features.flatMap((f: any) => f.geometry.type === 'Polygon' ? [f.geometry.coordinates[0]] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates.map((p: any) => p[0]) : []).map((r: P2[]) => r.map(p => toLocal(p[0], p[1]) as P2)) as P2[][];
    walls.set(key, hit);
  }
  return hit;
}

const items: FrontGreen[] = [], seen: { pano: string; model: string; at: P2 }[] = []; let missed = 0;
for (const f of readdirSync(DIR).filter(n => n.endsWith('.json')).sort()) {
  const reading = JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8')) as Reading;
  for (const p of reading.panos) for (const [bearing, model, opt = {}] of p.items) {
    if (!GREEN_MODEL_IDS.includes(model)) throw new Error(`${f}: no model ${model}`);
    const from = toLocal(p.at[0], p.at[1]) as P2, t = bearing * Math.PI / 180, dir: P2 = [Math.sin(t), Math.cos(t)], wall = castWall(from, dir, wallsAt(p.at[0], p.at[1]));
    if (!wall) { missed++; console.log(`no wall: ${p.id} ${bearing} ${model}`); continue; }
    // Models have +y off the wall, so +x is the normal turned a quarter clockwise.
    // The drawn wall stands proud of its footprint; the climber's own shape already allows for it.
    const d = opt.dist ?? wall.dist, off = opt.dist || model === 'climber' ? 0 : PROUD_M, [lng, lat] = fromLocal(from[0] + dir[0] * d + wall.normal[0] * off, from[1] + dir[1] * d + wall.normal[1] * off);
    if (opt.dist && opt.dist > wall.dist) console.log(`behind the wall: ${p.id} ${bearing} ${model} (${wall.dist.toFixed(1)} m)`);
    // One thing seen from two panoramas is written down once.
    const at: P2 = [from[0] + dir[0] * d, from[1] + dir[1] * d], twin = model === 'climber' ? null : seen.find(q => q.pano !== p.id && Math.hypot(q.at[0] - at[0], q.at[1] - at[1]) < 1.2);
    if (twin) console.log(`seen twice? ${p.id} ${bearing} ${model} and ${twin.pano} ${twin.model}`);
    if (model !== 'climber') seen.push({ pano: p.id, model, at });
    items.push({ model, paint: opt.paint ?? 'black', lng, lat, yaw: Math.atan2(wall.normal[1], wall.normal[0]) - Math.PI / 2 + (opt.turn ?? 0) * Math.PI / 180, scale: opt.scale ?? 1 });
    if (process.argv.includes('--list')) console.log(p.id.slice(-3), bearing, model, wall.dist.toFixed(1), items[items.length - 1].yaw.toFixed(2));
  }
}
mkdirSync(OUT, { recursive: true });
const tiles = encodeGreens(items);
for (const [k, t] of tiles) writeFileSync(`${OUT}/${k}.json`, JSON.stringify(t));
writeFileSync(`${OUT}/index.json`, JSON.stringify({ version: 1, tiles: [...tiles.keys()].sort(), items: items.length, attribution: 'Read from panorama images © Gemeente Amsterdam' }));
console.log(`${items.length} items, ${tiles.size} tiles, ${missed} without a wall`);
