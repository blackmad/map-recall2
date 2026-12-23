// The ground under a roads-first stand-in (roadsFirst.ts). David, 2026-12-23: "lots of broken ground here - look at all
// that blue water poking through the ground" (Prins Hendrikkade, half a minute after opening).
//
// A stand-in had streets only, at street level; the land and water under them were the overview's, which lies 12 m below
// z = 0 at street zoom (engine/overviewLayer.ts OVERVIEW_STREET_Z). Seen at a slant its shoreline slid over the quays: a
// canal ran through the street and the houses stood in it. So a stand-in brings its own ground: land and green cut on
// the shoreline of the full cell (elevation-v1), the water at its own level and a plain wall between them.
//
// The land lies on the far ring's grid (farLandAt), as the stand-in's streets do, so no street sinks into it.

import earcut from 'earcut';
import polygonClipping, { type MultiPolygon, type Polygon } from 'polygon-clipping';
import { vertex, type MeshArrays } from './drape.js';
import type { HeightFn, Vec2 } from './surface.js';
import { bandedInPolygon, type WaterGeometry } from './water.js';

type Rect = readonly [number, number, number, number];
type RGB = [number, number, number];

/** Points this near the line between their neighbours are left out of a shoreline, metres. */
export const STAND_IN_SHORE_TOL_M = 0.6;
/** A ditch narrower than this (its mean width) is left to the full cell: a polder's hundreds took half the time. */
export const STAND_IN_DITCH_M = 4;
/** The same for the edge of a park or a wood, and how far the two lie over the land (the streets lie 0.5 m over it). */
export const STAND_IN_GREEN_TOL_M = 3;
/** Smaller lawns are left to the full cell. */
export const STAND_IN_GREEN_MIN_M2 = 500;
export const STAND_IN_GREEN_LIFT = { park: 0.15, wood: 0.3 } as const;
/** The land stays this far above the water beside it, metres: the relief dips towards a canal. */
export const STAND_IN_BANK_M = 0.5;
/** Depth of the skirt along a cell's rim, metres. */
export const STAND_IN_SKIRT_M = 2.5;
/** The stand-in's water under the full cell's, metres: the one dissolves in over the other. */
export const STAND_IN_WATER_SINK_M = 0.05;

/** The canals' level (groundStore.ts WATER_Z) where a cell's water gives none. */
export const STAND_IN_WATER_Z = -1.77;
/** The wall between the land and the water: quay brick in the shade. */
export const STAND_IN_QUAY: RGB = [0.36, 0.25, 0.2];
/** How far round a grid node in the water the bank is looked for, metres. */
const BANK_REACH_M = [12, 25, 40, 60];

/**
 * The relief with the points that lie in water raised to their bank: the middle height of the dry points on the nearest
 * circle that has any. The far grid's nodes stand 50 m apart; one in the canal pulled the whole quay down to it.
 */
export function dryNodes(height: HeightFn, polygons: readonly (readonly (readonly Vec2[])[])[]): HeightFn {
  if (!polygons.length) return height;
  const boxes = polygons.map(p => { const r = p[0] ?? []; let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, y] of r) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; });
  const tests: ((x: number, y: number) => boolean)[] = [];
  const wet = (x: number, y: number) => boxes.some((b, i) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && (tests[i] ??= bandedInPolygon(polygons[i]))(x, y));
  const known = new Map<number, number>();
  return (x, y) => {
    const key = x * 67108864 + y;
    let z = known.get(key);
    if (z !== undefined) return z;
    z = height(x, y);
    if (wet(x, y)) for (const reach of BANK_REACH_M) {
      const dry: number[] = [];
      for (let k = 0; k < 8; k++) { const px = x + reach * Math.cos(k * Math.PI / 4), py = y + reach * Math.sin(k * Math.PI / 4); if (!wet(px, py)) dry.push(height(px, py)); }
      if (dry.length) { dry.sort((a, b) => a - b); z = Math.max(z, dry[dry.length >> 1]); break; }
    }
    known.set(key, z);
    return z;
  };
}

export interface StandInLandInput {
  rect: Rect;
  water: WaterGeometry | null;
  /** Parks, grass and woods as outer rings (closed or open). */
  green: readonly { ring: readonly Vec2[]; wood: boolean }[];
  /** The land's height: linear over the triangles (a, b, e) and (a, e, d) of each `grid` square of `rect` (farRing.ts farLandAt). */
  land: HeightFn;
  grid: number;
  waterZ: number;
  colours: { land: RGB; park: RGB; wood: RGB; water: RGB; quay: RGB };
  simplify: (pts: readonly Vec2[], tol: number) => Vec2[];
}

const closed = (r: readonly Vec2[]): Vec2[] => { const a = r[0], b = r[r.length - 1]; return a[0] === b[0] && a[1] === b[1] ? [...r] : [...r, a]; };
const open = (r: readonly Vec2[]): Vec2[] => { const a = r[0], b = r[r.length - 1]; return r.length > 1 && a[0] === b[0] && a[1] === b[1] ? r.slice(0, -1) : [...r]; };

/** A closed ring simplified in two halves, from its first point to the one farthest off: a line back to its own start has no direction. */
function calmer(ring: readonly Vec2[], tol: number, simplify: StandInLandInput['simplify']): Vec2[] {
  const r = closed(ring);
  let far = 0, most = 0;
  r.forEach((p, i) => { const d = Math.hypot(p[0] - r[0][0], p[1] - r[0][1]); if (d > most) { most = d; far = i; } });
  return far ? [...simplify(r.slice(0, far + 1), tol), ...simplify(r.slice(far), tol).slice(1)] : r;
}

const areaOf = (r: readonly Vec2[]): number => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return Math.abs(a) / 2; };
/** Twice the area over the length of the edge: how wide a long thin shape is. */
function meanWidth(ring: readonly Vec2[]): number {
  let l = 0;
  for (let i = 1; i < ring.length; i++) l += Math.hypot(ring[i][0] - ring[i - 1][0], ring[i][1] - ring[i - 1][1]);
  return l ? 2 * areaOf(ring) / l : 0;
}

/** The part of a convex ring where a * x + b * y + c is not negative; the ring itself when that is all of it. */
function halfPlane(ring: Vec2[], a: number, b: number, c: number): Vec2[] {
  if (ring.length < 3) return ring;
  let out: Vec2[] | null = null, p = ring[ring.length - 1], dp = a * p[0] + b * p[1] + c;
  for (let i = 0; i < ring.length; i++) if (a * ring[i][0] + b * ring[i][1] + c < 0) { out = []; break; }
  if (!out) return ring;
  for (const q of ring) {
    const dq = a * q[0] + b * q[1] + c;
    if ((dp > 0 && dq < 0) || (dp < 0 && dq > 0)) { const t = dp / (dp - dq); out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); }
    if (dq >= 0) out.push(q);
    p = q; dp = dq;
  }
  return out;
}

/** Each triangle of a polygon, cut on the grid's squares and their diagonals: flat pieces of the land's surface. */
function eachPiece(poly: Polygon, rect: Rect, grid: number, emit: (piece: Vec2[]) => void): void {
  const flat: number[] = [], holes: number[] = [];
  poly.forEach((r, i) => { if (i) holes.push(flat.length / 2); for (const p of open(r as Vec2[])) flat.push(p[0], p[1]); });
  const tris = earcut(flat, holes), at = (i: number): Vec2 => [flat[i * 2], flat[i * 2 + 1]];
  for (let t = 0; t < tris.length; t += 3) {
    let tri: Vec2[] = [at(tris[t]), at(tris[t + 1]), at(tris[t + 2])];
    const area = (tri[1][0] - tri[0][0]) * (tri[2][1] - tri[0][1]) - (tri[1][1] - tri[0][1]) * (tri[2][0] - tri[0][0]);
    if (Math.abs(area) < 1e-3) continue;
    if (area < 0) tri = [tri[0], tri[2], tri[1]];
    const xs = tri.map(p => p[0]), ys = tri.map(p => p[1]);
    const i0 = Math.floor((Math.min(...xs) - rect[0]) / grid), i1 = Math.ceil((Math.max(...xs) - rect[0]) / grid);
    const j0 = Math.floor((Math.min(...ys) - rect[1]) / grid), j1 = Math.ceil((Math.max(...ys) - rect[1]) / grid);
    for (let i = i0; i < Math.max(i1, i0 + 1); i++) {
      const x0 = rect[0] + i * grid, x1 = Math.min(rect[2], x0 + grid);
      const column = halfPlane(halfPlane(tri, 1, 0, -x0), -1, 0, x0 + grid);
      if (column.length < 3) continue;
      for (let j = j0; j < Math.max(j1, j0 + 1); j++) {
        const y0 = rect[1] + j * grid, y1 = Math.min(rect[3], y0 + grid);
        const square = halfPlane(halfPlane(column, 0, 1, -y0), 0, -1, y0 + grid);
        if (square.length < 3) continue;
        const a = y1 - y0, b = x0 - x1, c = -a * x0 - b * y0, lower = halfPlane(square, a, b, c), upper = lower === square ? null : halfPlane(square, -a, -b, -c);
        if (lower.length > 2) emit(lower);
        if (upper && upper.length > 2) emit(upper);
      }
    }
  }
}

/** Adds the land, green, water and quay walls of one cell to `m`. Returns the triangles of each. */
export function addStandInLand(m: MeshArrays, o: StandInLandInput): { land: number; green: number; water: number; quay: number } {
  const [x0, y0, x1, y1] = o.rect, n = { land: 0, green: 0, water: 0, quay: 0 };
  const whole: Polygon = [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]];
  const levels = o.water?.levels, wet: { poly: Polygon; z: number }[] = [];
  (o.water?.polygons ?? []).forEach((poly, k) => {
    const rings = poly.map(r => calmer(r, STAND_IN_SHORE_TOL_M, o.simplify)).filter((r, i) => r.length > 3 || i === 0);
    if (rings[0]?.length > 3 && meanWidth(rings[0]) >= STAND_IN_DITCH_M) wet.push({ poly: rings, z: levels?.[k] ?? o.waterZ });
  });
  const water = wet.length ? polygonClipping.intersection(whole, polygonClipping.union(wet[0].poly, ...wet.slice(1).map(w => w.poly))) : [];
  const land = water.length ? polygonClipping.difference(whole, water) : [whole];
  // Green lies a little over the land instead of being cut out of it, which took most of the time. Only what meets the
  // water or the cell's rim is cut.
  const boxOf = (r: readonly (readonly number[])[]) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, y] of r) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; };
  const waterBoxes = water.map(p => ({ poly: p, box: boxOf(p[0]), in: bandedInPolygon(p as Vec2[][]) }));
  // Most lawns only touch the water they lie beside. An edge of the lawn in the water, or a corner of the water in the lawn, is what needs the cut.
  const overlaps = (w: (typeof waterBoxes)[number], ring: Vec2[], b: number[]) => {
    for (let i = 1; i < ring.length; i++) {
      const [ax, ay] = ring[i - 1], dx = ring[i][0] - ax, dy = ring[i][1] - ay, n = Math.ceil(Math.hypot(dx, dy) / 10);
      for (let k = 0; k < n; k++) if (w.in(ax + dx * k / n, ay + dy * k / n)) return true;
    }
    const inside = bandedInPolygon([ring]);
    return w.poly.some(r => r.some(([x, y]) => x > b[0] && x < b[2] && y > b[1] && y < b[3] && inside(x, y)));
  };
  const greenOf = (wood: boolean): MultiPolygon => o.green.filter(g => g.wood === wood && g.ring.length > 2).flatMap((g): MultiPolygon => {
    const ring = calmer(g.ring, STAND_IN_GREEN_TOL_M, o.simplify);
    if (ring.length < 4 || areaOf(ring) < STAND_IN_GREEN_MIN_M2) return [];
    const b = boxOf(ring);
    if (b[0] >= x1 || b[2] <= x0 || b[1] >= y1 || b[3] <= y0) return [];
    let part: MultiPolygon = [[ring]];
    if (b[0] < x0 || b[2] > x1 || b[1] < y0 || b[3] > y1) part = polygonClipping.intersection(whole, part);
    const near = waterBoxes.filter(w => w.box[0] < b[2] && w.box[2] > b[0] && w.box[1] < b[3] && w.box[3] > b[1] && overlaps(w, ring, b)).map(w => w.poly);
    return part.length && near.length ? polygonClipping.difference(part, near) : part;
  });

  // The level of the water nearest a point of the shore: the polygons hardly ever differ inside one cell.
  const levelAt = (p: Vec2): number => {
    let best = Infinity, z = o.waterZ;
    if (wet.every(w => w.z === wet[0]?.z)) return wet[0]?.z ?? z;
    for (const w of wet) for (const r of w.poly) for (let i = 1; i < r.length; i++) {
      const [ax, ay] = r[i - 1], dx = r[i][0] - ax, dy = r[i][1] - ay, t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy || 1)));
      const d = Math.hypot(p[0] - ax - t * dx, p[1] - ay - t * dy);
      if (d < best) { best = d; z = w.z; }
    }
    return z;
  };
  const lowest = wet.length ? Math.max(...wet.map(w => w.z)) + STAND_IN_BANK_M : -Infinity;
  const rimSide = (p: Vec2, q: Vec2) => (p[0] === q[0] && (p[0] === x0 || p[0] === x1)) || (p[1] === q[1] && (p[1] === y0 || p[1] === y1));
  const shoreKeys = new Set<number>(), keyOf = (p: Vec2) => Math.round((p[0] - x0) * 100) * 1_000_003 + Math.round((p[1] - y0) * 100);
  for (const poly of water) for (const r of poly) for (const p of r) shoreKeys.add(keyOf(p as Vec2));
  // Only the shore itself is held above the water: a polder's land may lie under the canal beside its dyke.
  const top = (p: Vec2) => { const z = o.land(p[0], p[1]); return shoreKeys.has(keyOf(p)) ? Math.max(z, lowest) : z; };
  const surface = (polys: MultiPolygon, colour: RGB, kind: 'land' | 'green', lift = 0) => {
    const before = m.indices.length;
    for (const poly of polys) eachPiece(poly, o.rect, o.grid, piece => {
      const base = m.positions.length / 3;
      for (const p of piece) vertex(m, p[0], p[1], top(p) + lift, colour);
      for (let i = 2; i < piece.length; i++) m.indices.push(base, base + i - 1, base + i);
    });
    n[kind] += (m.indices.length - before) / 3;
  };
  surface(land, o.colours.land, 'land');
  // A skirt along the cell's rim: beside a neighbour that has sunk under its full cell (roadsFirst.ts STAND_IN_SINK_M) the
  // edge stood open, and the overview's water showed through the slit.
  for (const poly of land) for (const ring of poly) for (let i = 1; i < ring.length; i++) {
    const a = ring[i - 1] as Vec2, b = ring[i] as Vec2;
    if (!rimSide(a, b)) continue;
    const along = a[0] === b[0] ? 1 : 0, from = o.rect[along], step = Math.sign(b[along] - a[along]) * o.grid, cuts = [a];
    for (let v = from + (step > 0 ? Math.floor((a[along] - from) / o.grid) + 1 : Math.ceil((a[along] - from) / o.grid) - 1) * o.grid; (b[along] - v) * step > 0; v += step) cuts.push(along ? [a[0], v] : [v, a[1]]);
    cuts.push(b);
    for (let k = 1; k < cuts.length; k++) {
      const p = cuts[k - 1], q = cuts[k], base = m.positions.length / 3, zp = top(p), zq = top(q);
      vertex(m, p[0], p[1], zp, o.colours.land); vertex(m, q[0], q[1], zq, o.colours.land); vertex(m, q[0], q[1], zq - STAND_IN_SKIRT_M, o.colours.land); vertex(m, p[0], p[1], zp - STAND_IN_SKIRT_M, o.colours.land);
      m.indices.push(base, base + 2, base + 1, base, base + 3, base + 2, base, base + 1, base + 2, base, base + 2, base + 3);
      n.land += 4;
    }
  }
  surface(greenOf(false), o.colours.park, 'green', STAND_IN_GREEN_LIFT.park);
  surface(greenOf(true), o.colours.wood, 'green', STAND_IN_GREEN_LIFT.wood);

  for (const poly of water) {
    const z = levelAt(poly[0][0] as Vec2) - STAND_IN_WATER_SINK_M, flat: number[] = [], holes: number[] = [];
    poly.forEach((r, i) => { if (i) holes.push(flat.length / 2); for (const p of open(r as Vec2[])) flat.push(p[0], p[1]); });
    const base = m.positions.length / 3, tris = earcut(flat, holes);
    for (let i = 0; i < flat.length; i += 2) vertex(m, flat[i], flat[i + 1], z, o.colours.water);
    for (let t = 0; t < tris.length; t += 3) {
      const [a, b, c] = [tris[t], tris[t + 1], tris[t + 2]];
      const ccw = (flat[b * 2] - flat[a * 2]) * (flat[c * 2 + 1] - flat[a * 2 + 1]) - (flat[b * 2 + 1] - flat[a * 2 + 1]) * (flat[c * 2] - flat[a * 2]) > 0;
      m.indices.push(base + a, base + (ccw ? b : c), base + (ccw ? c : b));
    }
    n.water += tris.length / 3;
    // The wall from the land's edge down to the water; none along the cell's own rim, where the water goes on.
    for (const r of poly) for (let i = 1; i < r.length; i++) {
      const from = r[i - 1] as Vec2, to = r[i] as Vec2;
      if (rimSide(from, to)) continue;
      const parts = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / (o.grid / 2))), at = (k: number): Vec2 => (k === 0 ? from : k === parts ? to : [from[0] + (to[0] - from[0]) * k / parts, from[1] + (to[1] - from[1]) * k / parts]);
      const bank = (p: Vec2) => Math.max(o.land(p[0], p[1]), lowest);
      for (let k = 1; k <= parts; k++) {
        const a = at(k - 1), b = at(k), base = m.positions.length / 3;
        vertex(m, a[0], a[1], bank(a), o.colours.quay); vertex(m, b[0], b[1], bank(b), o.colours.quay);
        vertex(m, b[0], b[1], z, o.colours.quay); vertex(m, a[0], a[1], z, o.colours.quay);
        // Both faces: a clipped ring's direction is not the caller's to know.
        m.indices.push(base, base + 2, base + 1, base, base + 3, base + 2, base, base + 1, base + 2, base, base + 2, base + 3);
        n.quay += 4;
      }
    }
  }
  return n;
}
