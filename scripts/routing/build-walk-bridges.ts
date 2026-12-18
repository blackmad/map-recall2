/**
 * Build the walk-the-bike footbridge links (lane r24-b, #405 q3; walkBridgeLinks.ts).
 *
 *   osmium tags-filter .cache/osm-source/Amsterdam.osm.pbf w/highway -o highways.pbf
 *   osmium export --add-unique-id=type_id highways.pbf -o highways.geojson
 *   osmium tags-filter .cache/osm-source/Amsterdam.osm.pbf a/natural=water a/waterway=riverbank,dock,canal,river \
 *     a/landuse=basin,reservoir -o water.pbf
 *   osmium export -f geojsonseq --geometry-types=polygon water.pbf -o water.geojsonseq
 *   node --import tsx scripts/routing/build-walk-bridges.ts --osm=highways.geojson --water=water.geojsonseq [--publish]
 *
 * v2 (2026-12-17): stepped bridges are carried and footbridges into a bike-free park are walked round; the parks
 * are parks.json beside streets-routing.json (`--parks=0` turns park links off).
 *
 * Writes public/data/extracts/amsterdam/staging/walk-bridges-v1/{walk-bridges-v1.json,report.json}, prints the
 * list, the exclusions by reason and the dead ends that meet a foot-only bridge before and after; --publish copies
 * the extract to public/data/extracts/amsterdam/walk-bridges-v1.json.
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { classifyDeadEnds, isCarried, routingIndex, type LatLon, type OsmWay, type RoutingFeatureLike } from '../../src/canalRecall/routing/deadEnds.ts';
import { findWalkBridgeLinks, isBridge, WaterIndex, type Polygon } from '../../src/canalRecall/routing/walkBridgeLinks.ts';
import { WALK_BRIDGES_EXTRACT, type WalkBridgeExtract } from '../../src/canalRecall/routing/walkBridges.ts';
import { parkPolygons } from './walk-links-own-ground.ts';

const args = Object.fromEntries(process.argv.slice(2).map((arg) => {
  const [key, ...rest] = arg.replace(/^--/, '').split('=');
  return [key, rest.join('=') || 'true'];
}));
if (!args.osm || !args.water) throw new Error('--osm=<highways.geojson> and --water=<water.geojsonseq> are required');
const routingDir = path.resolve(args['routing-dir'] || 'public/data/extracts/amsterdam');
const STAGING = 'public/data/extracts/amsterdam/staging/walk-bridges-v1';
const PUBLISHED = `public/data/extracts/amsterdam/${WALK_BRIDGES_EXTRACT}`;

const routing = JSON.parse(readFileSync(path.join(routingDir, 'streets-routing.json'), 'utf8')) as RoutingFeatureLike[];
const geo = JSON.parse(readFileSync(args.osm, 'utf8')) as {
  features: Array<{ id?: string; properties: Record<string, string | undefined>; geometry: { type: string; coordinates: number[][] } | null }>;
};
const osm: OsmWay[] = geo.features
  .filter((feature) => feature.geometry?.type === 'LineString' && feature.properties?.highway)
  .map((feature) => ({ id: String(feature.id ?? ''), tags: feature.properties, line: feature.geometry!.coordinates.map(([lon, lat]) => [lat, lon] as LatLon) }));

const polygons: Polygon[] = [];
for (const row of readFileSync(args.water, 'utf8').split('\n')) {
  const text = row.replace(/^\x1e/, '').trim();
  if (!text) continue;
  const g = JSON.parse(text).geometry as { type: string; coordinates: number[][][] | number[][][][] } | null;
  if (!g) continue;
  const parts = g.type === 'Polygon' ? [g.coordinates as number[][][]] : g.type === 'MultiPolygon' ? g.coordinates as number[][][][] : [];
  for (const rings of parts) polygons.push(rings.map((ring) => ring.map(([lon, lat]) => [lat, lon] as LatLon)));
}
const water = new WaterIndex(polygons);

const t0 = Date.now();
const num = (key: string) => (args[key] ? Number(args[key]) : undefined);
const parks = args.parks === '0' ? null : new WaterIndex(parkPolygons(routingDir));
const result = findWalkBridgeLinks(routing, osm, water, {
  maxApproachMetres: num('max-approach'), minDetourMetres: num('min-detour'), maxIslandMetres: num('max-island'),
  ...(parks ? { inPark: (point: LatLon) => parks.contains(point) } : {}),
});
const extract: WalkBridgeExtract = {
  version: 1, generatedAt: new Date().toISOString(),
  source: `OSM ${path.basename(args.osm)} (Amsterdam.osm.pbf), routing ${path.relative(process.cwd(), routingDir)}`,
  links: result.links.sort((a, b) => a.id.localeCompare(b.id)),
};

// Dead ends that meet a foot-only bridge, before and after (deadEnds.ts classes; a bridge way within 2 m).
const droppedOf = (features: readonly RoutingFeatureLike[]) => {
  const index = routingIndex(features);
  return osm.filter((way) => !isCarried(index, way.line));
};
const footBridgeEnds = (features: readonly RoutingFeatureLike[]) => {
  const dropped = droppedOf(features);
  const bridgeIds = new Set(dropped.filter((way) => isBridge(way.tags) && ['footway', 'path'].includes(way.tags.highway || '')).map((way) => way.id));
  const ends = classifyDeadEnds(features, dropped);
  return { all: ends.length, footBridge: ends.filter((end) => end.ways.some((id) => bridgeIds.has(id))) };
};
const before = footBridgeEnds(routing);
const withLinks: RoutingFeatureLike[] = [...routing, ...extract.links.flatMap((link) => link.paths.map((p, i) => ({ id: `${link.id}:${i}`, name: '', highway: 'footway', path: p })))];
const after = footBridgeEnds(withLinks);

const byReason: Record<string, number> = {};
for (const entry of result.excluded) byReason[entry.reason] = (byReason[entry.reason] ?? 0) + 1;
const report = {
  generatedAt: extract.generatedAt, candidates: result.candidates, links: extract.links.length,
  byKind: Object.fromEntries(['join', 'island', 'park'].map((kind) => [kind, extract.links.filter((l) => l.kind === kind).length])),
  carried: extract.links.filter((l) => l.carry).length,
  excludedByReason: byReason,
  deadEnds: { before: before.all, after: after.all, meetingFootBridgeBefore: before.footBridge.length, meetingFootBridgeAfter: after.footBridge.length },
  meetingFootBridgeAfter: after.footBridge.map((end) => ({ at: end.at, ways: end.ways })),
  excluded: result.excluded,
  seconds: (Date.now() - t0) / 1000,
};
mkdirSync(STAGING, { recursive: true });
writeFileSync(`${STAGING}/${WALK_BRIDGES_EXTRACT}`, `${JSON.stringify(extract)}\n`);
writeFileSync(`${STAGING}/report.json`, `${JSON.stringify(report, null, 1)}\n`);
console.log(`candidates (foot-only bridges over water): ${result.candidates}; links ${extract.links.length} (join ${report.byKind.join}, island ${report.byKind.island}) in ${report.seconds.toFixed(1)} s`);
for (const link of extract.links) {
  console.log(`  ${link.id} ${link.kind.padEnd(6)} ${(link.bridgeName || '(unnamed)').padEnd(28)} bridges ${link.bridges.join(',')} `
    + `walk ${link.lengthMetres} m, ride ${link.rideMetres ?? '—'} m, saves ${link.detourMetres ?? (link.kind === 'island' ? 'n/a (island)' : 'disconnected')} @ ${link.paths[0][0].join(',')}`);
}
console.log('excluded by reason:', JSON.stringify(byReason));
console.log(`dead ends ${before.all} -> ${after.all}; meeting a foot-only bridge ${before.footBridge.length} -> ${after.footBridge.length}`);
console.log(`staged ${STAGING}/${WALK_BRIDGES_EXTRACT}`);
if (args.publish === 'true') { copyFileSync(`${STAGING}/${WALK_BRIDGES_EXTRACT}`, PUBLISHED); console.log(`published ${PUBLISHED}`); }
