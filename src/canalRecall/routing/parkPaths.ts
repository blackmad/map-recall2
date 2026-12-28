/**
 * Park footways as rideable paths (lane street-leftovers-20261211; feedback
 * 8ad71fbf, Vondelpark at the Reyer Anslostraat: "I should be able to bike
 * into the park").
 *
 * The cycling graph admits a footway only when OSM grants bikes on it
 * (bikeAccess.ts `isRideablePathAdmission`), so a park's untagged side paths
 * stopped the rider at its edge. Inside `leisure=park` there are no
 * kerb-parallel sidewalks to clone, so `isParkPathCandidate` admits the
 * footways and paths there unless a tag or sign forbids cycling. The choice is
 * made offline (`scripts/routing/stage-park-paths.ts`, through
 * `admitRideableWays` with its `inPark` option: carried ways skipped, only ways
 * joined to the graph, dead-end stubs pruned) and shipped as a small versioned
 * extract, appended after the streets and the walk links by osm-loader.js, as
 * the walk links are. The ways carry no name, so they are never a quiz street.
 *
 * Runtime half, exported through the road-surface bundle. On by default since
 * the 12-12 A/B round; `?parkPaths=0` turns it off and then loads nothing, so
 * the graph is byte-identical to before.
 */
export type LatLon = [number, number];

export interface ParkPathWay {
  /** `park_<osm way id>`. */
  id: string;
  /** The OSM way, `w<id>`. */
  osm: string;
  /** OSM highway: footway or path. */
  highway: string;
  path: LatLon[];
}

export interface ParkPathsExtract {
  version: 1;
  generatedAt: string;
  source: string;
  ways: ParkPathWay[];
}

/** The extract, relative to the city's extract path. */
export const PARK_PATHS_EXTRACT = 'park-paths-v1.json';
export const PARK_PATHS_FLAG = 'parkPaths';
/** The default when the page says nothing: on since the 12-12 A/B round (ride at the 8ad71fbf pose). */
export const PARK_PATHS_DEFAULT = true;

/** `?parkPaths=1|true|on` turns park paths on, `=0|false|off` off; otherwise the default. */
export function parkPathsEnabled(search: string, fallback = PARK_PATHS_DEFAULT): boolean {
  const match = new RegExp(`[?&]${PARK_PATHS_FLAG}=([^&#]*)`).exec(search || '');
  if (!match) return fallback;
  const v = match[1].toLowerCase();
  if (['1', 'true', 'on'].includes(v)) return true;
  if (['0', 'false', 'off'].includes(v)) return false;
  return fallback;
}

/** The highway the loader gives a park path (a plain footway corridor, no name). */
export const PARK_PATH_HIGHWAY = 'footway';

export interface ParkPathLoaderWay {
  id: string;
  nodes: Array<{ lat: number; lon: number }>;
  tags: { name: string; highway: string; parkPath: 'yes' };
  highway: string;
}

/** The loader's ways for an extract, in its order. */
export function parkPathWays(extract: Pick<ParkPathsExtract, 'ways'> | null | undefined): ParkPathLoaderWay[] {
  const ways: ParkPathLoaderWay[] = [];
  for (const way of extract?.ways ?? []) {
    if (!way.path || way.path.length < 2) continue;
    ways.push({
      id: `${way.id}:0`,
      nodes: way.path.map(([lat, lon]) => ({ lat, lon })),
      tags: { name: '', highway: PARK_PATH_HIGHWAY, parkPath: 'yes' },
      highway: PARK_PATH_HIGHWAY,
    });
  }
  return ways;
}

/**
 * The park paths without the foot-only bridges the rider walks over (walkBridges.ts). A bridge at a park's edge is
 * itself a park footway, and an ordinary path over it wins from the walk link (`walkLinkUnderfoot`): the Kleine Jan
 * Wilsbrug (feedback bdbf1bf2) and eight more were ridden at full speed. The approaches stay park paths.
 */
export function withoutWalkedBridges<W extends Pick<ParkPathWay, 'osm'>>(
  ways: readonly W[], walk: { links: ReadonlyArray<{ bridges: readonly string[] }> },
): W[] {
  const bridges = new Set(walk.links.flatMap((link) => link.bridges));
  return ways.filter((way) => !bridges.has(way.osm));
}
