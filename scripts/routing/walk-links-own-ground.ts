/**
 * Inputs for the walk-link builder (walkBridgeLinks.ts) from extracts already in the repo, for machines without
 * the OSM pbf: highways from own-ground-osm-v1 cells (OSM base 2026-10-10, tags trimmed: no access/foot/indoor),
 * water polygons from own-map-v1/overview.json.gz (elevation-v1 shoreline). See build-walk-bridges.ts for the pbf path.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import type { LatLon, OsmWay } from '../../src/canalRecall/routing/deadEnds.ts';
import type { Polygon } from '../../src/canalRecall/routing/walkBridgeLinks.ts';
import { decodeOverview, type OverviewFile } from '../../src/canalRecall/ownMap/overviewFormat.ts';
import { fromLocal } from '../../src/canalRecall/ownMap/frame.ts';

const BASE = 'public/data/extracts/amsterdam';
const jsonGz = (file: string) => JSON.parse(gunzipSync(readFileSync(file)).toString('utf8'));

export function ownGroundHighways(base = BASE): OsmWay[] {
  const byId = new Map<string, OsmWay>();
  for (const file of readdirSync(`${base}/own-ground-osm-v1/cells`)) {
    const cell = jsonGz(`${base}/own-ground-osm-v1/cells/${file}`) as { ways?: Array<{ id: number; tags: Record<string, string>; g: number[][] }> };
    for (const way of cell.ways ?? []) {
      const id = `w${way.id}`;
      if (byId.has(id) || !way.tags?.highway || !way.g || way.g.length < 2) continue;
      byId.set(id, { id, tags: way.tags, line: way.g.map(([lon, lat]) => [lat, lon] as LatLon) });
    }
  }
  return [...byId.values()];
}

export function ownMapWater(base = BASE): Polygon[] {
  const overview = decodeOverview(jsonGz(`${base}/own-map-v1/overview.json.gz`) as OverviewFile);
  return overview.water.map((rings) => rings.map((ring) => ring.map(([x, y]) => {
    const [lon, lat] = fromLocal(x, y);
    return [lat, lon] as LatLon;
  })));
}

/** `leisure=park` outlines from parks.json (each path a closed ring), for the walk-link builder's `inPark`. */
export function parkPolygons(base = BASE): Polygon[] {
  const parks = JSON.parse(readFileSync(`${base}/parks.json`, 'utf8')) as Array<{ path?: LatLon[]; paths?: LatLon[][] }>;
  const rings: Polygon[] = [];
  for (const park of parks) {
    for (const ring of park.paths ?? (park.path ? [park.path] : [])) if (ring.length >= 4) rings.push([ring]);
  }
  return rings;
}
