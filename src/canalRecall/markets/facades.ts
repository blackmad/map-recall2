/**
 * Stall-to-facade clearance (lane tenkatemarkt-20261211). Pure.
 *
 * A market row leaves a walkway between the stall backs and the house fronts: shoppers reach the shop doors and the
 * terraces behind the row. Measured (lane tenkatemarkt-20261211) on market-day panoramas with a ground grid in street
 * coordinates and on the PDOK HR orthophotos (2024, 2025; canvas lean read off both rows): the Ten Katestraat walkway,
 * the narrowest of the six markets, is ~2.5 m from the stall backs to the fronts (2025-07-31 Bellamystraat end, the
 * terrace tables stand in it); the Albert Cuypstraat's is ~3-4 m (the shop footway), the Dapperstraat's ~4-5 m, the
 * median markets 8 m and more. FACADE_CLEAR_M is the narrowest measured walkway: no row stands closer.
 *
 * Facades are BGT pand polygons (PDOK OGC API, CC0), the same outline the game's buildings stand on.
 */
import { STALL } from './stallKit.js';
import type { LngLat, MarketInstance } from './placer.js';

/** Minimum gap (m) from any part of a stall (canvas, parasol, counter, crates) to a house front. */
export const FACADE_CLEAR_M = 2.5;

/** How far a stall reaches behind its front post line (m): the frame, the parasol's back edge, the roof's back lip. */
export const STALL_BACK_M = Math.max(STALL.depth + 0.05, STALL.parasolD - STALL.overhang);

const RAD = Math.PI / 180, KY = 110540;
const KX = (lat: number): number => 111320 * Math.cos(lat * RAD);

export type FacadeRing = LngLat[];
export type FacadeHit = { stall: string; distM: number };

/** Ring outlines (lng, lat) with a point within `padM` of the box [w, s, e, n]. */
export function facadesNear(rings: readonly FacadeRing[], box: readonly [number, number, number, number], padM = 30): FacadeRing[] {
  const kx = KX((box[1] + box[3]) / 2), dx = padM / kx, dy = padM / KY;
  return rings.filter(r => r.some(([x, y]) => x >= box[0] - dx && x <= box[2] + dx && y >= box[1] - dy && y <= box[3] + dy));
}

/** Whole-stall footprint (lng, lat corners): roof or parasol front edge to the back of whatever stands behind the posts. */
export function stallReach(i: Pick<MarketInstance, 'lng' | 'lat' | 'yaw'>): LngLat[] {
  const kx = KX(i.lat), c = Math.cos(i.yaw), s = Math.sin(i.yaw), L = Math.max(STALL.roofLength, STALL.parasolW) / 2;
  const local: [number, number][] = [[-L, STALL.overhang], [L, STALL.overhang], [L, -STALL_BACK_M], [-L, -STALL_BACK_M]];
  return local.map(([x, y]) => [i.lng + (x * c - y * s) / kx, i.lat + (x * s + y * c) / KY]);
}

const inside = (p: LngLat, poly: readonly LngLat[]): boolean => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
};

/** Metres between two segments in a local frame (0 when they cross). */
function segSeg(a: [number, number], b: [number, number], c: [number, number], d: [number, number]): number {
  const cross = (o: [number, number], p: [number, number], q: [number, number]) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
  const d1 = cross(a, b, c), d2 = cross(a, b, d), d3 = cross(c, d, a), d4 = cross(c, d, b);
  if (((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0))) return 0;
  const ps = (p: [number, number], u: [number, number], v: [number, number]) => {
    const dx = v[0] - u[0], dy = v[1] - u[1], l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((p[0] - u[0]) * dx + (p[1] - u[1]) * dy) / l2)) : 0;
    return Math.hypot(p[0] - u[0] - t * dx, p[1] - u[1] - t * dy);
  };
  return Math.min(ps(a, c, d), ps(b, c, d), ps(c, a, b), ps(d, a, b));
}

/** Metres from a footprint polygon (lng, lat) to the nearest facade ring; 0 when they overlap. */
export function footprintToFacades(poly: readonly LngLat[], rings: readonly FacadeRing[]): number {
  const [lng0, lat0] = poly[0], kx = KX(lat0), loc = (p: LngLat): [number, number] => [(p[0] - lng0) * kx, (p[1] - lat0) * KY];
  const P = poly.map(loc);
  let best = Infinity;
  for (const r of rings) {
    if (poly.some(p => inside(p, r)) || r.some(p => inside(p, poly))) return 0;
    const R = r.map(loc);
    for (let i = 0; i < P.length; i++) for (let j = 1; j < R.length; j++) {
      best = Math.min(best, segSeg(P[i], P[(i + 1) % P.length], R[j - 1], R[j]));
      if (best === 0) return 0;
    }
  }
  return best;
}

/** Per stall (frames, tables, bare frames; vans by their body): metres to the nearest facade. */
export function facadeClearances(instances: readonly MarketInstance[], rings: readonly FacadeRing[], vanReach?: (i: MarketInstance) => LngLat[]): FacadeHit[] {
  const out: FacadeHit[] = [];
  for (const i of instances) {
    const isVan = i.part === 'van';
    if (!isVan && i.part !== 'stall-frame' && i.part !== 'stall-table' && i.part !== 'stall-bare') continue;
    if (isVan && !vanReach) continue;
    out.push({ stall: i.stall, distM: +footprintToFacades(isVan ? vanReach!(i) : stallReach(i), rings).toFixed(2) });
  }
  return out;
}
