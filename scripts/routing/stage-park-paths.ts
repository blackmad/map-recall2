/**
 * Stage the park-paths extract (lane street-leftovers-20261211, feedback
 * 8ad71fbf): footways and paths inside `leisure=park` where cycling is not
 * forbidden (bikeAccess.ts `isParkPathCandidate`), joined to the published
 * routing graph, dead-end stubs pruned (rideablePaths.ts `admitRideableWays`
 * with `inPark`). Writes to staging only; the integrator publishes
 * `park-paths-v1.json` beside `walk-bridges-v1.json`.
 *
 *   osmium tags-filter .cache/osm-source/Amsterdam.osm.pbf w/highway -o highways.pbf
 *   osmium export --add-unique-id=type_id highways.pbf -o highways.geojson
 *   osmium tags-filter .cache/osm-source/Amsterdam.osm.pbf a/leisure=park -o parks.pbf
 *   osmium export --add-unique-id=type_id --geometry-types=polygon parks.pbf -o parks.geojson
 *   node --import tsx scripts/routing/stage-park-paths.ts --osm=highways.geojson --parks=parks.geojson \
 *     [--from=public/data/extracts/amsterdam] [--out=public/data/extracts/amsterdam/staging/park-paths]
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { admitRideableWays, type RoutingFeatureOut } from '../../src/canalRecall/routing/rideablePaths.ts';
import type { LatLon, OsmWay } from '../../src/canalRecall/routing/deadEnds.ts';
import { PARK_PATHS_EXTRACT, withoutWalkedBridges, type ParkPathsExtract } from '../../src/canalRecall/routing/parkPaths.ts';
import { WALK_BRIDGES_EXTRACT, type WalkBridgeExtract } from '../../src/canalRecall/routing/walkBridges.ts';

const args = Object.fromEntries(process.argv.slice(2).map((arg) => {
  const [key, ...rest] = arg.replace(/^--/, '').split('=');
  return [key, rest.join('=')];
}));
if (!args.osm || !args.parks) throw new Error('--osm=<highways.geojson> and --parks=<parks.geojson> are required');
const from = path.resolve(args.from || 'public/data/extracts/amsterdam');
const out = path.resolve(args.out || 'public/data/extracts/amsterdam/staging/park-paths');

const routing = JSON.parse(await readFile(path.join(from, 'streets-routing.json'), 'utf8')) as RoutingFeatureOut[];
type Geo = { features: Array<{ id?: string; properties: Record<string, string | undefined>; geometry: { type: string; coordinates: any } | null }> };
const geo = JSON.parse(await readFile(args.osm, 'utf8')) as Geo;
const osm: OsmWay[] = geo.features
  .filter((feature) => feature.geometry?.type === 'LineString' && feature.properties?.highway)
  .map((feature) => ({
    id: String(feature.id ?? ''), tags: feature.properties,
    line: (feature.geometry!.coordinates as number[][]).map(([lon, lat]) => [lat, lon] as LatLon),
  }));

// Rings as [lat, lon]; a polygon is [outer, ...holes].
const inRing = ([lat, lon]: LatLon, ring: LatLon[]) => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [yi, xi] = ring[i], [yj, xj] = ring[j];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
const inPolygon = (point: LatLon, polygon: LatLon[][]) => inRing(point, polygon[0]) && !polygon.slice(1).some((hole) => inRing(point, hole));

type Boundary = { kind: string; geometry: LatLon[][][] };
const municipality = (JSON.parse(await readFile(path.join(from, 'boundaries.json'), 'utf8')) as Boundary[])
  .find((b) => b.kind === 'municipality')!;
const inside = (point: LatLon) => municipality.geometry.some((polygon) => inPolygon(point, polygon));

const parkGeo = JSON.parse(await readFile(args.parks, 'utf8')) as Geo;
const parks = parkGeo.features.flatMap((feature) => {
  const g = feature.geometry;
  if (!g) return [];
  const polys = (g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []) as number[][][][];
  return polys.map((poly) => {
    const rings = poly.map((ring) => ring.map(([lon, lat]) => [lat, lon] as LatLon));
    let s = Infinity, w = Infinity, n = -Infinity, e = -Infinity;
    for (const [lat, lon] of rings[0]) { s = Math.min(s, lat); n = Math.max(n, lat); w = Math.min(w, lon); e = Math.max(e, lon); }
    return { rings, box: [s, w, n, e] as const, id: String(feature.id ?? '') };
  });
});
const inPark = (point: LatLon) => parks.some((p) => point[0] >= p.box[0] && point[0] <= p.box[2] && point[1] >= p.box[1] && point[1] <= p.box[3] && inPolygon(point, p.rings));

const result = admitRideableWays(routing, osm, { cityId: 'amsterdam', inside, inPark });
const byId = new Map(result.features.map((feature) => [feature.id, feature]));
const metres = (line: LatLon[]) => {
  let m = 0;
  for (let i = 1; i < line.length; i++) {
    const dy = (line[i][0] - line[i - 1][0]) * 110540, dx = (line[i][1] - line[i - 1][1]) * 111320 * Math.cos(line[i][0] * Math.PI / 180);
    m += Math.hypot(dx, dy);
  }
  return m;
};
const parkAdded = result.added.filter((entry) => entry.klass === 'park');
const otherAdded = result.added.filter((entry) => entry.klass !== 'park');
const osmById = new Map(osm.map((way) => [way.id, way]));
// Every OSM junction on a park way becomes an end of a piece: the published ways cannot take the spliced vertices
// (`junctionsSpliced` above), and the game stitches only way ends onto a centreline (JUNCTION_STITCH_RADIUS), so a
// park path crossing a street or another path at one of its interior vertices would not join there.
const key6 = ([lat, lon]: LatLon) => `${Math.round(lat * 1e6)},${Math.round(lon * 1e6)}`;
const shared = new Map<string, number>();
for (const way of osm) for (const key of new Set(way.line.map(key6))) shared.set(key, (shared.get(key) ?? 0) + 1);
const pieces = (line: LatLon[]): LatLon[][] => {
  const out: LatLon[][] = [];
  let start = 0;
  for (let i = 1; i < line.length; i++) {
    if (i < line.length - 1 && (shared.get(key6(line[i])) ?? 0) < 2) continue;
    out.push(line.slice(start, i + 1));
    start = i;
  }
  return out;
};
const walkBridges = JSON.parse(await readFile(path.join(from, WALK_BRIDGES_EXTRACT), 'utf8')) as WalkBridgeExtract;
const extract: ParkPathsExtract = {
  version: 1,
  generatedAt: new Date().toISOString(),
  source: `${path.basename(args.osm)} + ${path.basename(args.parks)} (leisure=park), joined to ${path.relative(process.cwd(), from)}/streets-routing.json`,
  ways: withoutWalkedBridges(parkAdded.flatMap((entry) => pieces(byId.get(entry.id)!.path).map((piece, n, all) => ({
    id: `park_${entry.osm.replace(/\D/g, '')}${all.length > 1 ? `_${n}` : ''}`, osm: entry.osm,
    highway: osmById.get(entry.osm)?.tags.highway ?? 'footway', path: piece,
  }))), walkBridges),
};
await mkdir(out, { recursive: true });
await writeFile(path.join(out, PARK_PATHS_EXTRACT), JSON.stringify(extract));
const report = {
  source: extract.source, generatedAt: extract.generatedAt, parks: parks.length,
  candidates: result.candidates, alreadyCarried: result.alreadyCarried, unconnected: result.unconnected,
  prunedStubs: result.pruned,
  parkOsmWays: parkAdded.length,
  parkPieces: extract.ways.length,
  parkKm: Number((extract.ways.reduce((m, w) => m + metres(w.path), 0) / 1000).toFixed(2)),
  // Splices the published ways would need for a mid-way junction; the extract relies on the loader's endpoint stitch.
  junctionsSplicedNotShipped: result.splices,
  // Non-park ways admitRideableWays would add on this OSM (the published extract predates them); not shipped here.
  otherClassesNotShipped: otherAdded.length,
};
await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 2));
