/**
 * Stage the red-paths extract (redPaths.ts): the OSM ways under cycle paths the game draws that no riding way covers.
 * Reads only published extracts (own-ground-osm-v1, roads-v1), so it runs anywhere.
 *
 *   node --import tsx scripts/routing/stage-red-paths.ts [--out=<dir>] [--publish]
 */
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { RoadIndex } from '../../src/canalRecall/ownGround/roadSurfaces.ts';
import { ALLEYS_EXTRACT } from '../../src/canalRecall/routing/alleys.ts';
import { type LatLon, type OsmWay } from '../../src/canalRecall/routing/deadEnds.ts';
import { isMotorOnlyHighway, motorOnlyNames } from '../../src/canalRecall/routing/bikeAccess.ts';
import { PARK_PATHS_EXTRACT } from '../../src/canalRecall/routing/parkPaths.ts';
import { isRedPathCandidate, RED_PATHS_EXTRACT, RED_SHARE, redShare, type RedPathsExtract } from '../../src/canalRecall/routing/redPaths.ts';
import { admitRideableWays, type RoutingFeatureOut } from '../../src/canalRecall/routing/rideablePaths.ts';
import { isClosedRing, roundaboutRingKeys } from '../../src/canalRecall/routing/roundaboutRings.ts';
import { loadRoutingFeatures } from '../lib/routingFeatures.ts';

const ROOT = 'public/data/extracts/amsterdam', out = process.argv.includes('--publish') ? ROOT : process.argv.find(a => a.startsWith('--out='))?.slice(6) ?? `${ROOT}/staging/red-paths`;
const json = <T>(p: string): T => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8')) as T;
const store = new GroundStore(async p => { const b = fs.readFileSync(path.join(ROOT, p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); }, { roads: false });
await store.init();

// Every OSM highway once: a way that crosses a cell's edge is in both cells.
const osm = new Map<string, OsmWay>();
for (const key of store.osmCells) for (const w of (await store.osmCell(key))?.ways ?? []) if (w.tags.highway && !osm.has(String(w.id))) osm.set(String(w.id), { id: `w${w.id}`, tags: w.tags, line: w.g.map(([lon, lat]) => [lat, lon] as LatLon) });

// The drawn cycle paths, on a 20 m grid.
type Ring = [number, number][];
const G = 20, grid = new Map<string, Ring[][]>(), dir = path.join(ROOT, 'roads-v1/cells-v3');
const inRing = (r: Ring, x: number, y: number) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith('.gz')) continue;
  const index = new RoadIndex([JSON.parse(gunzipSync(fs.readFileSync(path.join(dir, f))).toString())]);
  index.records.forEach((r, k) => {
    if (r.c !== 'cycle') return;
    const rings = index.ringsOf(k) as Ring[], xs = rings[0].map(p => p[0]), ys = rings[0].map(p => p[1]);
    for (let gx = Math.floor(Math.min(...xs) / G); gx <= Math.floor(Math.max(...xs) / G); gx++) for (let gy = Math.floor(Math.min(...ys) / G); gy <= Math.floor(Math.max(...ys) / G); gy++) (grid.get(`${gx},${gy}`) ?? grid.set(`${gx},${gy}`, []).get(`${gx},${gy}`)!).push(rings);
  });
}
const red = (x: number, y: number) => (grid.get(`${Math.floor(x / G)},${Math.floor(y / G)}`) ?? []).some(rs => inRing(rs[0], x, y) && !rs.slice(1).some(h => inRing(h, x, y)));

// The network as the game loads it: the streets, then the park paths and alleys (a cycleway here only so none is skipped).
const extra = [...json<{ ways: Array<{ id: string; path: LatLon[] }> }>(PARK_PATHS_EXTRACT).ways, ...json<{ ways: Array<{ id: string; path: LatLon[] }> }>(ALLEYS_EXTRACT).ways]
  .map(w => ({ id: w.id, name: '', type: 'street', cityId: 'amsterdam', center: w.path[0], highway: 'cycleway', path: w.path }) as RoutingFeatureOut);
// Without the outlines and motorways its loader drops (osm-loader.js): a bridge whose deck outline is all the extract has is not carried.
const streets = await loadRoutingFeatures() as unknown as RoutingFeatureOut[], motor = motorOnlyNames(streets), closed = (f: RoutingFeatureOut) => isMotorOnlyHighway(f.highway) || motor.has(f.name);
const rings = roundaboutRingKeys(streets, i => closed(streets[i]));
const loaded = streets.flatMap((f, i) => {
  const paths = closed(f) ? [] : (f.paths ?? [f.path]).filter((p, n) => p?.length > 1 && (!isClosedRing(p) || rings.has(`${i}:${n}`)));
  return paths.length ? [{ ...f, path: paths[0], paths }] : [];
});
const routing = [...loaded, ...extra];

const isRed = new Set([...osm.values()].filter(w => isRedPathCandidate(w.tags) && redShare(w.line.map(([lat, lon]) => toLocal(lon, lat)), red) >= RED_SHARE).map(w => w.id));
// Past the city's border too (Duivendrecht, Halfweg): the ground is drawn there, and a way comes in only where it joins the network.
// Only these: the other classes this map would add are not this extract's business.
const all = [...osm.values()].map(w => (isRed.has(w.id) ? w : { ...w, tags: { highway: 'steps' } }));
const result = admitRideableWays(routing, all, { cityId: 'amsterdam', alley: w => isRed.has(w.id), keepStubs: true });
const byId = new Map(result.features.map(f => [f.id, f]));

// A piece ends at every junction: the game joins ways at their ends (as the park paths, stage-park-paths.ts).
const key6 = ([lat, lon]: LatLon) => `${Math.round(lat * 1e6)},${Math.round(lon * 1e6)}`, shared = new Map<string, number>();
for (const w of osm.values()) for (const k of new Set(w.line.map(key6))) shared.set(k, (shared.get(k) ?? 0) + 1);
const pieces = (line: LatLon[]) => { const o: LatLon[][] = []; let s = 0; for (let i = 1; i < line.length; i++) { if (i < line.length - 1 && (shared.get(key6(line[i])) ?? 0) < 2) continue; o.push(line.slice(s, i + 1)); s = i; } return o; };
/** Drawn cycle paths that OpenStreetMap has no way for: their middle line by the survey's outlines, both ends on a node of the street they run beside. */
const SURVEYED: { id: string; path: LatLon[] }[] = [
  // Beside the Santoriniweg, in two parts: nothing is drawn between them.
  { id: 'red_santoriniweg_0', path: [[52.418318, 4.794965], [52.418248, 4.79496], [52.418144, 4.794622], [52.418098, 4.794445], [52.418087, 4.794283], [52.418085, 4.793106], [52.418083, 4.791061], [52.41808, 4.78856], [52.418076, 4.787383], [52.418084, 4.78728], [52.418114, 4.787192], [52.418162, 4.787125], [52.418226, 4.787089], [52.418859, 4.787089], [52.418919, 4.787191]] },
  { id: 'red_santoriniweg_1', path: [[52.419547, 4.787189], [52.419619, 4.787089], [52.421401, 4.787089], [52.421437, 4.787074], [52.421487, 4.78703], [52.421523, 4.786986], [52.421582, 4.787191]] },
];
const extract: RedPathsExtract = {
  version: 1, generatedAt: new Date().toISOString(), source: 'own-ground-osm-v1 (OpenStreetMap, ODbL) under roads-v1 cycle paths, joined to streets-routing.json',
  ways: result.added.flatMap(a => pieces(byId.get(a.id)!.path).map((p, n, ps) => ({ id: `red_${a.osm.slice(1)}${ps.length > 1 ? `_${n}` : ''}`, osm: a.osm, highway: osm.get(a.osm.slice(1))!.tags.highway!, path: p }))).concat(SURVEYED.map(w => ({ id: w.id, osm: '', highway: 'cycleway', path: w.path }))),
};
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, RED_PATHS_EXTRACT), JSON.stringify(extract));
let m = 0;
for (const w of extract.ways) for (let i = 1; i < w.path.length; i++) { const a = toLocal(w.path[i - 1][1], w.path[i - 1][0]), b = toLocal(w.path[i][1], w.path[i][0]); m += Math.hypot(a[0] - b[0], a[1] - b[1]); }
console.log(JSON.stringify({ osmWays: osm.size, onRed: isRed.size, alreadyCarried: result.alreadyCarried.alley, unconnected: result.unconnected.alley, prunedStubs: result.pruned, ways: result.added.length, pieces: extract.ways.length, km: +(m / 1000).toFixed(1) }));
