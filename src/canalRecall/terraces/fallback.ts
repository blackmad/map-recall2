// A small terrace for a café that says it has one but holds no permit terrace (lane street-leftovers-20261211; feedback
// f0863d66, Lunchroom Wilhelmina, Eerste Helmersstraat 83-A: "why doesn't it have outdoor seating?").
//
// The terraces layer draws the permitted terrace polygons (terraces-v1, horeca exploitatievergunningen). Of the 866 OSM
// POIs tagged `outdoor_seating=yes`, 282 have no permit terrace within FALLBACK_PERMIT_NEAR_M, so they drew none. A
// fallback terrace is two or three wall-bench sets (`set-wall`, the strip terrace's own unit) against the premises'
// front on the pavement: the front is the first BGT pavement (foot / pedestrian / square polygon) on a ray from the POI,
// the sets stand WALL_GAP_M + half a set out from it, along the front, and only where FALLBACK_WALKWAY_M of pavement
// stays free between them and the kerb (the walkway). A front with no room keeps no terrace (counted, not guessed).
// On by default since 12-12 (`?terraceFallback=0` / TERRACE_FALLBACK=0 off): the layer also reads
// terraces-v1/fallback.json; off, nothing is fetched.
import { UNIT_SIZE, type TerraceModelId } from './kit.js';
import type { PlacedUnit } from './placement.js';
import type { Vec2 } from './extract.js';

/** A permit terrace this close to the POI is its terrace (no fallback), metres. */
export const FALLBACK_PERMIT_NEAR_M = 25;
/** The front is searched this far from the POI, metres, in FRONT_RAYS directions at FRONT_STEP_M. */
export const FRONT_SEARCH_M = 20, FRONT_RAYS = 48, FRONT_STEP_M = 0.25;
/** The set's back off the wall, metres. */
export const WALL_GAP_M = 0.15;
/** Free pavement kept between the terrace and the pavement's outer edge, metres (the walkway). */
export const FALLBACK_WALKWAY_M = 1.8;
export const FALLBACK_MODEL: TerraceModelId = 'set-wall';
/** Sets per fallback terrace: three where the front has room, else two. */
export const FALLBACK_SETS = [3, 2] as const;

export type FallbackResult =
  | { ok: true; units: PlacedUnit[]; front: Vec2; normal: Vec2; frontM: number }
  | { ok: false; reason: 'no-front' | 'no-room' };

/**
 * `paved(p)`: inside a BGT pavement polygon (foot, pedestrian, square); `open(p)`: the ground there is not a building
 * (paved, road, parking or water: the survey has a polygon), used to tell a POI inside its premises from one mapped on
 * the pavement. Local metres.
 */
export function placeFallbackTerrace(at: Vec2, paved: (p: Vec2) => boolean, open: (p: Vec2) => boolean): FallbackResult {
  // The front: the nearest pavement on a ray out of the premises.
  let best: { d: number; a: number } | null = null;
  const start = open(at) ? 0 : FRONT_STEP_M;
  for (let r = 0; r < FRONT_RAYS; r++) {
    const a = (r / FRONT_RAYS) * 2 * Math.PI, ux = Math.cos(a), uy = Math.sin(a);
    for (let d = start; d <= FRONT_SEARCH_M; d += FRONT_STEP_M) {
      const p: Vec2 = [at[0] + ux * d, at[1] + uy * d];
      if (paved(p)) { if (!best || d < best.d) best = { d, a }; break; }
      if (open(p)) break; // a road or water before any pavement: not this way
    }
  }
  if (!best) return { ok: false, reason: 'no-front' };
  // The facade line: the hits of the rays within ±35° of the best, fitted as the chord between the outermost two.
  const hits: Vec2[] = [];
  for (let r = 0; r < FRONT_RAYS; r++) {
    const a = (r / FRONT_RAYS) * 2 * Math.PI, da = Math.atan2(Math.sin(a - best.a), Math.cos(a - best.a));
    if (Math.abs(da) > 35 * Math.PI / 180) continue;
    for (let d = start; d <= FRONT_SEARCH_M; d += FRONT_STEP_M) {
      const p: Vec2 = [at[0] + Math.cos(a) * d, at[1] + Math.sin(a) * d];
      if (paved(p)) { hits.push(p); break; }
      if (open(p)) break;
    }
  }
  const front: Vec2 = [at[0] + Math.cos(best.a) * best.d, at[1] + Math.sin(best.a) * best.d];
  let tx = -Math.sin(best.a), ty = Math.cos(best.a);
  if (hits.length >= 3) {
    const proj = hits.map(h => (h[0] - front[0]) * tx + (h[1] - front[1]) * ty);
    const lo = hits[proj.indexOf(Math.min(...proj))], hi = hits[proj.indexOf(Math.max(...proj))];
    const l = Math.hypot(hi[0] - lo[0], hi[1] - lo[1]);
    if (l > 1.5) { tx = (hi[0] - lo[0]) / l; ty = (hi[1] - lo[1]) / l; }
  }
  // The normal out of the premises (toward the street side of the front).
  let nx = -ty, ny = tx;
  if (nx * Math.cos(best.a) + ny * Math.sin(best.a) < 0) { nx = -nx; ny = -ny; }
  const size = UNIT_SIZE[FALLBACK_MODEL as keyof typeof UNIT_SIZE], out = WALL_GAP_M + size.halfY;
  const along = (c: Vec2, k: number): Vec2 => [c[0] + tx * k, c[1] + ty * k];
  const centreOf = (p: Vec2): Vec2 => [p[0] + nx * out, p[1] + ny * out];
  // A set fits where its footprint is pavement and the walkway beyond it stays pavement.
  const fits = (c: Vec2) => {
    for (const [du, dv] of [[-size.halfX, -size.halfY], [size.halfX, -size.halfY], [-size.halfX, size.halfY], [size.halfX, size.halfY], [0, 0]] as const)
      if (!paved([c[0] + tx * du + nx * dv, c[1] + ty * du + ny * dv])) return false;
    for (let w = 0.25; w <= FALLBACK_WALKWAY_M; w += 0.25) if (!paved([c[0] + nx * (size.halfY + w), c[1] + ny * (size.halfY + w)])) return false;
    return true;
  };
  const yawDeg = Math.atan2(ty, tx) * 180 / Math.PI;
  for (const n of FALLBACK_SETS) {
    const cs = Array.from({ length: n }, (_, k) => centreOf(along(front, (k - (n - 1) / 2) * size.pitchX)));
    if (cs.every(fits)) return { ok: true, units: cs.map(c => ({ model: FALLBACK_MODEL, x: c[0], y: c[1], yawDeg, level: 0 })), front, normal: [nx, ny], frontM: best.d };
  }
  return { ok: false, reason: 'no-room' };
}

/** The fallback file beside terraces-v1/index.json. */
export const FALLBACK_FILE = 'fallback.json';

/** On by default since the 12-12 A/B round: `?terraceFallback=0` (TERRACE_FALLBACK=0) turns it off;
 *  `globalThis.__canalRecallTerraceFallback` forces either way. */
export function terraceFallbackFlag(): boolean {
  const g = globalThis as { __canalRecallTerraceFallback?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallTerraceFallback === 'boolean') return g.__canalRecallTerraceFallback;
  return !(/[?&]terraceFallback=0\b/.test(g.location?.search ?? '') || g.process?.env?.TERRACE_FALLBACK === '0');
}
