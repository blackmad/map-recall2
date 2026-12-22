/**
 * Stage the alleys extract (alleys.ts; ride note 9f736f75, the Zwartehandsteeg): named public -steeg and -gang footways
 * joined to the published routing graph at both ends. A piece that runs through a drawn building is dropped before the
 * stubs are pruned, so the rider is never led into a wall.
 *
 *   osmium tags-filter .cache/osm-source/Amsterdam.osm.pbf w/highway -o highways.pbf
 *   osmium export --add-unique-id=type_id highways.pbf -o highways.geojson
 *   node --import tsx scripts/routing/stage-alleys.ts --osm=highways.geojson [--out=<dir>] [--publish]
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { ALLEY_MIN_M, ALLEY_MOUTH_M, ALLEYS_BY_NOTE, ALLEYS_EXTRACT, alleyBicycle, isAlleyCandidate, type AlleysExtract } from '../../src/canalRecall/routing/alleys.ts';
import { featureLines, routingIndex, STITCH_METERS, toXY, type LatLon, type OsmWay } from '../../src/canalRecall/routing/deadEnds.ts';
import { admitRideableWays, type RoutingFeatureOut } from '../../src/canalRecall/routing/rideablePaths.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
if (!arg('osm')) throw new Error('--osm=<highways.geojson> is required');
const from = 'public/data/extracts/amsterdam', out = process.argv.includes('--publish') ? from : arg('out') ?? `${from}/staging/alleys`;
const routing = JSON.parse(await readFile(path.join(from, 'streets-routing.json'), 'utf8')) as RoutingFeatureOut[];
type Geo = { features: Array<{ id?: string; properties: Record<string, string | undefined>; geometry: { type: string; coordinates: number[][] } | null }> };
const osm: OsmWay[] = (JSON.parse(await readFile(arg('osm')!, 'utf8')) as Geo).features
  .filter(f => f.geometry?.type === 'LineString' && f.properties?.highway)
  .map(f => ({ id: String(f.id ?? ''), tags: f.properties, line: f.geometry!.coordinates.map(([lon, lat]) => [lat, lon] as LatLon) }));
const inRing = (y: number, x: number, ring: readonly (readonly [number, number])[]) => {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if ((ring[i][0] > y) !== (ring[j][0] > y) && x < (ring[j][1] - ring[i][1]) * (y - ring[i][0]) / (ring[j][0] - ring[i][0]) + ring[i][1]) c = !c;
  return c;
};
const municipality = (JSON.parse(await readFile(path.join(from, 'boundaries.json'), 'utf8')) as Array<{ kind: string; geometry: LatLon[][][] }>).find(b => b.kind === 'municipality')!;
const inside = (p: LatLon) => municipality.geometry.some(poly => inRing(p[0], p[1], poly[0]) && !poly.slice(1).some(h => inRing(p[0], p[1], h)));

// The drawn buildings at street level, on a 40 m grid.
const G = 40, grid = new Map<string, [number, number][][]>(), root = path.join(from, 'building-tiles/14');
for (const x of fs.readdirSync(root)) for (const f of fs.readdirSync(path.join(root, x))) {
  const bytes = fs.readFileSync(path.join(root, x, f));
  for (const ft of JSON.parse((bytes[0] === 0x1f ? zlib.gunzipSync(bytes) : bytes).toString()).features) {
    if (Number(ft.properties.minHeight) > 2) continue;
    for (const poly of ft.geometry.type === 'Polygon' ? [ft.geometry.coordinates] : ft.geometry.type === 'MultiPolygon' ? ft.geometry.coordinates : []) {
      const ring = poly[0].map(([lng, lat]: number[]) => toXY([lat, lng])) as [number, number][];
      const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
      for (let gx = Math.floor(Math.min(...xs) / G); gx <= Math.floor(Math.max(...xs) / G); gx++) for (let gy = Math.floor(Math.min(...ys) / G); gy <= Math.floor(Math.max(...ys) / G); gy++) (grid.get(`${gx},${gy}`) ?? grid.set(`${gx},${gy}`, []).get(`${gx},${gy}`)!).push(ring);
    }
  }
}
/** The metres of a line inside a drawn building. */
const builtM = (line: readonly LatLon[]) => {
  let m = 0;
  for (let i = 1; i < line.length; i++) {
    const a = toXY(line[i - 1]), b = toXY(line[i]), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / 0.5));
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; if ((grid.get(`${Math.floor(x / G)},${Math.floor(y / G)}`) ?? []).some(r => inRing(x, y, r))) m += l / n; }
  }
  return m;
};
const lengthM = (line: readonly LatLon[]) => { let m = 0; for (let i = 1; i < line.length; i++) { const a = toXY(line[i - 1]), b = toXY(line[i]); m += Math.hypot(b[0] - a[0], b[1] - a[1]); } return m; };
/** The nearest point of the routing graph within the mouth's reach, when the end is not on the graph already. */
const carried = routingIndex(routing), lines = routing.flatMap(f => featureLines(f));
const mouth = (p: LatLon): LatLon | null => {
  if (carried.near(p, STITCH_METERS).length) return null;
  const [x, y] = toXY(p); let best: LatLon | null = null, bestD = ALLEY_MOUTH_M;
  for (const line of lines) for (let i = 1; i < line.length; i++) {
    if (Math.min(Math.abs(line[i][0] - p[0]), Math.abs(line[i - 1][0] - p[0])) > 0.01) continue;
    const a = toXY(line[i - 1]), b = toXY(line[i]), dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)) : 0;
    const d = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t);
    if (d < bestD) { bestD = d; best = [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t]; }
  }
  return best;
};
const built: string[] = [], mouths: string[] = [];
const alley = (way: OsmWay) => {
  if (!isAlleyCandidate(way)) return false;
  if (lengthM(way.line) < ALLEY_MIN_M && !ALLEYS_BY_NOTE.has(way.id.replace(/\D/g, ''))) return false;
  const m = builtM(way.line);
  if (m > 1.5) { built.push(`${way.tags.name} ${way.id} ${m.toFixed(1)} m`); return false; }
  return true;
};
// Only the alleys: the other classes the graph would take from this OSM copy are not this extract's business.
const candidates = new Set(osm.filter(w => w.line.some(inside) && alley(w)).map(w => w.id)), ends = new Map<string, number>();
const endKey = (p: LatLon) => `${p[0]},${p[1]}`;
for (const w of osm) if (candidates.has(w.id)) for (const p of [w.line[0], w.line.at(-1)!]) ends.set(endKey(p), (ends.get(endKey(p)) ?? 0) + 1);
const osmAlleys = osm.map(w => {
  if (!candidates.has(w.id)) return { ...w, tags: { highway: 'steps' } };
  const reach = (p: LatLon) => (ends.get(endKey(p))! > 1 ? null : mouth(p)), a = reach(w.line[0]), b = reach(w.line.at(-1)!);
  const line = [...(a ? [a] : []), ...w.line, ...(b ? [b] : [])];
  if (!(a || b) || builtM(line) > 1.5) return w;
  mouths.push(w.tags.name!);
  return { ...w, line };
});
const isAlley = new Set(osmAlleys.filter(w => w.tags.highway === 'footway').map(w => w.id));
const result = admitRideableWays(routing, osmAlleys, { inside, alley: w => isAlley.has(w.id) });
const byId = new Map(result.features.map(f => [f.id, f])), osmById = new Map(osm.map(w => [w.id, w]));
// The loader joins way ends only, so a way is split where another OSM way meets it (as stage-park-paths.ts does).
const key6 = ([lat, lon]: LatLon) => `${Math.round(lat * 1e6)},${Math.round(lon * 1e6)}`, shared = new Map<string, number>();
for (const w of osmAlleys) for (const k of new Set(w.line.map(key6))) shared.set(k, (shared.get(k) ?? 0) + 1);
const pieces = (line: LatLon[]) => { const o: LatLon[][] = []; let s = 0; for (let i = 1; i < line.length; i++) { if (i < line.length - 1 && (shared.get(key6(line[i])) ?? 0) < 2) continue; o.push(line.slice(s, i + 1)); s = i; } return o; };
const added = result.added.filter(a => a.klass === 'alley');
const extract: AlleysExtract = {
  version: 1, generatedAt: new Date().toISOString(), source: 'OpenStreetMap highway=footway (ODbL), joined to streets-routing.json',
  ways: added.flatMap(a => {
    const w = osmById.get(a.osm)!, bicycle = alleyBicycle(w.tags);
    return pieces(byId.get(a.id)!.path).map((p, n, all) => ({ id: `alley_${a.osm.replace(/\D/g, '')}${all.length > 1 ? `_${n}` : ''}`, osm: a.osm, name: a.name, path: p, ...(bicycle ? { bicycle } : {}) }));
  }),
};
await mkdir(out, { recursive: true });
await writeFile(path.join(out, ALLEYS_EXTRACT), JSON.stringify(extract));
const names = [...new Set(added.map(a => a.name))].sort();
console.log(JSON.stringify({ candidates: result.candidates.alley, alreadyCarried: result.alreadyCarried.alley, unconnected: result.unconnected.alley, prunedStubs: result.pruned, throughBuildings: built.length, carriedToTheRoad: mouths.length, ways: added.length, names: names.length, pieces: extract.ways.length }));
console.log(names.join(', ')); console.log('through buildings:', built.join('; '));
for (const id of ALLEYS_BY_NOTE.keys()) if (!added.some(a => a.osm.replace(/\D/g, '') === id)) { console.error(`the note's way ${id} did not come in`); process.exitCode = 1; }
