/**
 * Roundabouts mapped as closed rings stay rideable (lane feedback-older-20261211).
 *
 * `osm-loader.js` drops every closed street ring longer than three points: in the extract a ring is usually an
 * area outline (a bridge deck such as Raampoort, a square mapped as `area=yes`), and riding onto one traps the bike
 * in a loop with no through connection. The routing extract carries no `junction` tag, so a roundabout
 * (`junction=roundabout`, always a closed way in OSM) went too. Its approaches end on the ring, the guard's corridor
 * caps (half-widths of 5-10 m) reach part-way across the island, and a rider who goes straight on stops on the
 * island with nothing ahead (feedback 607c81d9, 2026-11-30, the Derkinderenstraat / Johan Jongkindstraat roundabout:
 * a ring of radius 11 m, the north and south Derkinderenstraat ends 23 m apart, 6 m of island blocked between their
 * caps).
 *
 * A ring is kept as a roundabout when it looks like one and is joined like one: a carriageway class (never a
 * pedestrian area, footway or path), not a bridge deck, small (mean radius at most {@link MAX_RADIUS_M}) and round
 * (radius spread at most {@link MAX_ROUNDNESS} of the mean, compactness at least {@link MIN_COMPACTNESS}), with at least
 * {@link MIN_JOINS} other street paths ending on it (44 distinct rings, 113 extract paths, kept city-wide on 2026-12-11). Everything else stays dropped, as before. `?roundabouts=0` restores the old drop for every ring.
 */

/** A street feature as the routing extract ships it: `[lat, lon]` paths. */
export interface RingStreet {
  highway?: string;
  bridge?: boolean;
  path?: Array<[number, number]>;
  paths?: Array<Array<[number, number]>>;
}

export const ROUNDABOUT_RINGS_FLAG = 'roundabouts';
/** Largest mean radius of a kept ring, metres. Amsterdam's large traffic circles (Ecuplein) are ~20 m. */
export const MAX_RADIUS_M = 40;
/** Largest radius standard deviation over the mean radius. */
export const MAX_ROUNDNESS = 0.15;
/**
 * Smallest isoperimetric ratio 4πA/P² (1 for a circle, 0.95 an octagon, 0.79 a square): a vertex-radius spread alone
 * passes any rectangle, whose four corners sit at one radius.
 */
export const MIN_COMPACTNESS = 0.8;
/** Other street paths that must end on the ring. */
export const MIN_JOINS = 2;
/** How close a joining path's end must be to a ring vertex, metres. */
export const JOIN_TOLERANCE_M = 1.5;

/** Ring highways that are never a roundabout carriageway: squares and paths mapped as areas. */
const AREA_HIGHWAYS = new Set(['pedestrian', 'footway', 'path', 'steps', 'track']);

const pathsOf = (street: RingStreet): Array<Array<[number, number]>> => street.paths ?? (street.path ? [street.path] : []);

/** A closed ring as osm-loader.js drops it: more than three points, first equal to last. */
export function isClosedRing(path: ReadonlyArray<readonly [number, number]>): boolean {
  if (path.length <= 3) return false;
  const first = path[0], last = path[path.length - 1];
  return first[0] === last[0] && first[1] === last[1];
}

/** Mean radius (metres) and radius spread / mean of a closed ring about its vertex centroid. */
export function ringShape(path: ReadonlyArray<readonly [number, number]>): { radius: number; roundness: number; compactness: number; lat: number; lon: number } {
  const ring = path.slice(1);
  const ky = 111_320, kx = ky * Math.cos(path[0][0] * Math.PI / 180);
  const lat = ring.reduce((t, q) => t + q[0], 0) / ring.length;
  const lon = ring.reduce((t, q) => t + q[1], 0) / ring.length;
  const radii = ring.map(q => Math.hypot((q[0] - lat) * ky, (q[1] - lon) * kx));
  const radius = radii.reduce((t, r) => t + r, 0) / radii.length;
  const spread = Math.sqrt(radii.reduce((t, r) => t + (r - radius) ** 2, 0) / radii.length);
  let area = 0, perimeter = 0;
  for (let i = 1; i < path.length; i++) {
    const ax = path[i - 1][1] * kx, ay = path[i - 1][0] * ky, bx = path[i][1] * kx, by = path[i][0] * ky;
    area += (ax - bx) * (ay + by) / 2;
    perimeter += Math.hypot(bx - ax, by - ay);
  }
  const compactness = perimeter > 0 ? 4 * Math.PI * Math.abs(area) / perimeter ** 2 : 0;
  return { radius, roundness: radius > 0 ? spread / radius : Infinity, compactness, lat, lon };
}

/** The ring's shape and class pass, before its joins are counted. */
export function looksLikeRoundabout(street: RingStreet, path: ReadonlyArray<readonly [number, number]>): boolean {
  if (street.bridge) return false;
  if (AREA_HIGHWAYS.has(street.highway || '')) return false;
  if (!isClosedRing(path)) return false;
  const { radius, roundness, compactness } = ringShape(path);
  return radius > 2 && radius <= MAX_RADIUS_M && roundness <= MAX_ROUNDNESS && compactness >= MIN_COMPACTNESS;
}

/**
 * Keys `featureIndex:pathIndex` of the closed rings to keep as roundabouts. `skip(featureIndex)` leaves a feature
 * out of both the candidates and the joins (osm-loader.js passes its closed-to-bikes test, so a motorway slip ending
 * on a ring does not count as a join a bike can use).
 */
export function roundaboutRingKeys(features: readonly RingStreet[], skip: (featureIndex: number) => boolean = () => false): Set<string> {
  const candidates: Array<{ key: string; feature: number; path: Array<[number, number]> }> = [];
  features.forEach((street, f) => {
    if (skip(f)) return;
    pathsOf(street).forEach((path, p) => {
      if (path && looksLikeRoundabout(street, path)) candidates.push({ key: `${f}:${p}`, feature: f, path });
    });
  });
  const kept = new Set<string>();
  if (!candidates.length) return kept;
  // Grid of open path ends, ~1e-4 degree cells (~11 m by ~7 m).
  const cell = (lat: number, lon: number) => `${Math.floor(lat * 1e4)},${Math.floor(lon * 1e4)}`;
  const ends = new Map<string, Array<{ lat: number; lon: number; id: string }>>();
  features.forEach((street, f) => {
    if (skip(f)) return;
    pathsOf(street).forEach((path, p) => {
      if (!path || path.length < 2 || isClosedRing(path)) return;
      for (const q of [path[0], path[path.length - 1]]) {
        const k = cell(q[0], q[1]);
        if (!ends.has(k)) ends.set(k, []);
        ends.get(k)!.push({ lat: q[0], lon: q[1], id: `${f}:${p}` });
      }
    });
  });
  for (const candidate of candidates) {
    const ky = 111_320, kx = ky * Math.cos(candidate.path[0][0] * Math.PI / 180);
    const joined = new Set<string>();
    for (const [lat, lon] of candidate.path) {
      const la = Math.floor(lat * 1e4), lo = Math.floor(lon * 1e4);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        for (const end of ends.get(`${la + i},${lo + j}`) ?? []) {
          if (Math.hypot((end.lat - lat) * ky, (end.lon - lon) * kx) <= JOIN_TOLERANCE_M) joined.add(end.id);
        }
      }
    }
    if (joined.size >= MIN_JOINS) kept.add(candidate.key);
  }
  return kept;
}

/** `?roundabouts=0` drops every closed ring again (the pre-2026-12-11 behaviour). */
export function roundaboutRingsEnabled(search: string | null | undefined): boolean {
  const value = new URLSearchParams(search || '').get(ROUNDABOUT_RINGS_FLAG);
  return value !== '0' && value !== 'false' && value !== 'off';
}
