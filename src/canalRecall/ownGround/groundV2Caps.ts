// Ground v2 floor caps (lane G2a #372 round 2): under a reviewed deck of the crossing register (crossings.ts, lane G3)
// the baked relief is the measured street level, not the 2 m DTM. AHN has no ground under a deck; its interpolation
// across the gap drew a saddle under every ring deck (Piet Kranenbergpad under the A10, the judgement session's
// "Radarweg south abutment": relief 1.44 scene m against the record's street 0.62 NAP = −0.75 scene, a 2.2 m wedge
// rising into the soffit). The bake reads this capped relief; its relief refinement then puts the edge of the cap
// within the refinement tolerance of the ring (the step to the embankment beside the abutment is drawn as a slope
// no wider than one refinement triangle).
//
// Pure: no DOM, no THREE. Records come from crossings.ts floorCaps (reviewed, with heights.streetUnder and decks).

import { floorCaps, insideRing, type CrossingRuntime, type LngLat } from './crossings.js';
import type { Rect } from './groundStore.js';
import type { Vec2 } from './surface.js';

export interface FloorCap { id: string; ring: Vec2[]; box: Rect; z: number }

/** Caps whose deck ring's box meets `rect` grown by `padM` (scene z = street NAP − datumNAP). */
export function floorCapsNear(records: readonly CrossingRuntime[], project: (p: LngLat) => Vec2, datumNAP: number, rect: Rect, padM = 0): FloorCap[] {
  const out: FloorCap[] = [];
  for (const c of floorCaps(records, project)) for (const ring of c.rings) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of ring) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    if (x1 < rect[0] - padM || x0 > rect[2] + padM || y1 < rect[1] - padM || y0 > rect[3] + padM) continue;
    out.push({ id: c.id, ring, box: [x0, y0, x1, y1], z: c.streetNAP - datumNAP });
  }
  return out.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : a.box[0] - b.box[0] || a.box[1] - b.box[1]));
}

/**
 * The relief with every cap applied: inside a cap's ring the relief, never above the cap (the first cap containing the
 * point wins; byte-identical where none lies). A cap only lowers: under the Radarweg / Orlyplein deck the record's
 * street level (0.80 NAP, the track bed under it) lies above the relief's p50, and lifting the ground there would leave
 * the rails and building bases (which read the worker's relief) under it.
 */
export function cappedRelief(relief: (x: number, y: number) => number, caps: readonly FloorCap[]): (x: number, y: number) => number {
  if (!caps.length) return relief;
  return (x, y) => {
    for (const c of caps) if (x >= c.box[0] && x <= c.box[2] && y >= c.box[1] && y <= c.box[3] && insideRing(c.ring, x, y)) return Math.min(c.z, relief(x, y));
    return relief(x, y);
  };
}

/** Bucket size of `reliefCapIndex`, scene metres. */
export const CAP_BUCKET_M = 64;

/**
 * cappedRelief over many caps (the whole register, for the worker's relief: lane viaduct-decks-20261217,
 * `?dryWayDecks=registered`): the same answer point for point (the first cap in `caps`' order whose ring holds the
 * point, min of its z and the relief), with each point testing only the caps whose box meets its CAP_BUCKET_M bucket.
 * A bucket keeps its caps in `caps`' order, and every cap holding a point is in that point's bucket, so the first found
 * is the first overall.
 */
export function reliefCapIndex(relief: (x: number, y: number) => number, caps: readonly FloorCap[]): (x: number, y: number) => number {
  if (!caps.length) return relief;
  const buckets = new Map<number, FloorCap[]>(), key = (bx: number, by: number) => bx * 65536 + by;
  for (const c of caps) for (let bx = Math.floor(c.box[0] / CAP_BUCKET_M); bx <= Math.floor(c.box[2] / CAP_BUCKET_M); bx++)
    for (let by = Math.floor(c.box[1] / CAP_BUCKET_M); by <= Math.floor(c.box[3] / CAP_BUCKET_M); by++) (buckets.get(key(bx, by)) ?? buckets.set(key(bx, by), []).get(key(bx, by))!).push(c);
  return (x, y) => {
    const list = buckets.get(key(Math.floor(x / CAP_BUCKET_M), Math.floor(y / CAP_BUCKET_M)));
    if (list) for (const c of list) if (x >= c.box[0] && x <= c.box[2] && y >= c.box[1] && y <= c.box[3] && insideRing(c.ring, x, y)) return Math.min(c.z, relief(x, y));
    return relief(x, y);
  };
}

/** Every cap of the register (floorCapsNear over the whole plane), in the bake's order. */
export function allFloorCaps(records: readonly CrossingRuntime[], project: (p: LngLat) => Vec2, datumNAP: number): FloorCap[] {
  return floorCapsNear(records, project, datumNAP, [-Infinity, -Infinity, Infinity, Infinity]);
}

/**
 * Does any of the points lie in a cap's ring? (lane viaduct-decks-20261217: with the floor caps on, a street dip fill
 * (streetDips.ts) under a reviewed deck is the cap's dip, not a culvert's: the fill lifted the Europaboulevard 1.7 m
 * over the record's street level under the A10 deck. The record's level holds there.) `reach`: or within this of a
 * ring (a fill's footprint: its half-width, pad and blend).
 */
export function underFloorCap(points: readonly Vec2[], caps: readonly FloorCap[], reach = 0): boolean {
  for (const c of caps) for (const [x, y] of points) {
    if (x < c.box[0] - reach || x > c.box[2] + reach || y < c.box[1] - reach || y > c.box[3] + reach) continue;
    if (pointInRingCap(c.ring, x, y)) return true;
    if (reach > 0) for (let i = 0, j = c.ring.length - 1; i < c.ring.length; j = i++) {
      const [ax, ay] = c.ring[j], [bx, by] = c.ring[i], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
      if (Math.hypot(ax + dx * t - x, ay + dy * t - y) <= reach) return true;
    }
  }
  return false;
}
function pointInRingCap(ring: readonly Vec2[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
