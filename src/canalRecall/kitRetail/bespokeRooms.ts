/**
 * Bespoke rooms (lane 2d-m, owner 2026-12-18: "get rid of all the 2d storefront looks"; `?bespokeRooms=0` off). A block
 * face keeps some shopfronts baked on purpose (blockFace/bespokeSlot.ts `keep`: a measured luxury display, a drawn brand
 * logo, an arched head, a historic ground front). Their frame (posts, arch, fascia, logo) is architecture and stays in the
 * GLB; their glass drew the kit dress's parallax picture of a room (kitDress.ts), or the measured display colour flat.
 *
 * This is the aperture-style answer, at load time, on the chunk the game draws: each bespoke pand's ground shop glass
 * (the kit dress's runs, one per facade plane) becomes a real opening. The glass triangles are dropped, the wall behind
 * them is cut to the glass's own outline (an arch stays an arch), and a furnished 3D room stands in the hole: the shop
 * room the baked P.C. Hooftstraat rooms draw (blockFace/shopRoomTris.ts, the gallery's archetypes, the near rooms' tone),
 * furnished from the pand's record in `bespoke-rooms.json` (scripts/block-face/bespoke-rooms.ts: the live tenant, else
 * the brand's or the ground floor's type; never an invented name). In front of it the glass is what the chunk can draw of
 * glass by day (no blending): the two slanted street reflections, clipped to the opening.
 *
 * Guards: an opening whose glass stands in front of an opaque panel (a door leaf, a backdrop) is left as it is, and so is
 * glass that already fronts a baked display room (P.C. Hooftstraat: there only the door lights open); a logo mounted on
 * the glass keeps a pane of the glass's own colour behind it, never letters floating in the room. The house's centre
 * says which way is out (glass winding does not); the opening grows over its pane's arch fan or transom. Dropped
 * triangles keep their vertices owned (dropTriangles), and the rooms and wall pieces are lifted with their house but never
 * measured, so the per-pand ground lift places every house where it stands with the flag off.
 *
 * Pure (positions in the GLB scene root's frame, metres, +Y up); the browser adapter is bespokeRoomsThree.ts. With the
 * flag off nothing here runs and every frame is byte-identical.
 */
import { planKitRooms, type KitGlass, type PandRange, type ShopFacing } from './kitDress.ts';
import { ROOM_GLASS } from '../retailFront.ts';

// ---- flag ----

/** Default on: the frames (2026-12-18, retail-bays/frames-v6 `m-*`) read better than the parallax dress. */
export const BESPOKE_ROOMS_DEFAULT = true;
export function bespokeRoomsEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]bespokeRooms=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? BESPOKE_ROOMS_DEFAULT : v === '1';
}
let cached: boolean | undefined;
/** `?bespokeRooms=0` (BESPOKE_ROOMS=0 in Node, `__canalRecallBespokeRooms = false` in tests) turns it off. */
export function bespokeRoomsOn(): boolean {
  const g = globalThis as { __canalRecallBespokeRooms?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallBespokeRooms === 'boolean') return g.__canalRecallBespokeRooms;
  return (cached ??= bespokeRoomsEnabled(g.location?.search ?? null, g.process?.env?.BESPOKE_ROOMS ?? null));
}

// ---- data ----

/** How a room's furnishing was chosen (bespoke-rooms.ts). */
export type BespokeRoomSource = 'live' | 'alias' | 'baked' | 'brand' | 'category';
/** One bespoke pand's room: the archetype (shopProps/archetypes names), the business only where a record names it. */
export interface BespokeRoomShop {
  arch: string;
  /** The live tenant's or the drawn logo's name (for the archetype's own signature props); absent when none is on record. */
  name?: string;
  /** The front's measured lit display colour (`shopfront.display`): the room's walls lean toward it, the lamps take it. */
  display?: string;
  source: BespokeRoomSource;
}
/** `public/data/extracts/amsterdam/bespoke-rooms.json`. */
export interface BespokeRoomsExtract { version: 1; generated: string; about?: string; pands: Record<string, BespokeRoomShop> }

let table: Map<string, BespokeRoomShop> | null = null;
export function installBespokeRooms(data: BespokeRoomsExtract | null | undefined): void {
  table = data?.version === 1 && data.pands ? new Map(Object.entries(data.pands)) : null;
}
/** A pand's room record (BAG id with or without the `NL.IMBAG.Pand.` prefix), or null. */
export function bespokeRoomOf(id: string | undefined | null): BespokeRoomShop | null {
  return id && table ? table.get(String(id).split('.').pop()!) ?? null : null;
}

// ---- geometry ----

export const BESPOKE_ROOM = {
  /** The room's depth behind its open face (the baked rooms' SHOP_ROOM.depthM). */
  depthM: 2.4,
  /** The room's shell reaches this far past the glass on every side, under the frame and the uncut wall. */
  tuckM: 0.05,
  /** Wall triangles this far in front of the glass plane and back to the room's back are cut where the glass is. */
  wallFrontM: 0.06,
  /** Parallel within this cosine: a wall or panel faces the opening's plane. */
  parallelCos: 0.9,
  /** An opaque panel this far behind the glass that covers more than `leafShare` of it is a door leaf / backdrop. */
  leafBackM: 0.6,
  leafShare: 0.5,
  /** A sign triangle this far behind or in front of the glass plane, mostly over the glass, is mounted on the glass. */
  logoBackM: 0.05,
  logoFrontM: 0.3,
  logoPadM: 0.04,
  /** Cut pieces smaller than this (m2) are dropped. */
  minPieceM2: 1e-5,
  /** An opening grows over its pane's connected glass (an arch's fan, a transom) at most this far above the kit run. */
  growM: 1.5,
  /** A wider opening is furnished in parts about this wide (bespokeRoomFurnish.ts). */
  segmentM: 4,
  /** The runtime dress yields (its `pace`) once furnishing has held the main thread this long. */
  sliceMs: 12,
} as const;

export type P2 = [number, number];
export type V3 = [number, number, number];

/** A horizontal facade frame: outward normal n = (nx, nz); s along the viewer's right (nz, -nx), t = n . p out, y up. */
export interface Facade { nx: number; nz: number }
export const toFacade = (f: Facade, x: number, y: number, z: number): V3 => [f.nz * x - f.nx * z, f.nx * x + f.nz * z, y];
export const fromFacade = (f: Facade, s: number, t: number, y: number): V3 => [f.nz * s + f.nx * t, y, -f.nx * s + f.nz * t];

/** One bespoke opening: a front glass run (and the back faces of a double-sided pane) of one pand on one plane. */
export interface BespokeOpening {
  pand: number;
  /** Glass primitive index (into the caller's list) and its triangles: the front run's, then any back-face partner's. */
  glass: number;
  tris: number[];
  facade: Facade;
  /** The glass's frontmost plane offset (n . p) and its extent in facade coordinates. */
  t: number;
  s0: number; s1: number; y0: number; y1: number;
  /** The front run's triangles in (s, y), counter-clockwise: the opening's outline. */
  outline: [P2, P2, P2][];
}

interface Soup { positions: ArrayLike<number>; index?: ArrayLike<number> | null }
const vtx = (g: Soup, t: number, k: number) => (g.index ? g.index[t * 3 + k] : t * 3 + k);
const ccw = (a: P2, b: P2, c: P2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

/**
 * The openings of a chunk's glass primitives: the kit dress's runs (planKitRooms: a bespoke pand's ground-storey glass on
 * the planes its shopfront faces) as triangles, with each run's back-face partner (a double-sided pane: the same glass
 * facing in, a few cm behind) folded into the front run. `isBespoke(pand)` picks the pands.
 */
export function planBespokeOpenings(glasses: readonly (KitGlass & { ranges: readonly PandRange[] })[], isBespoke: (pand: number) => boolean, facings?: ReadonlyMap<number, readonly ShopFacing[]>, centre?: (pand: number) => readonly [number, number] | null | undefined): BespokeOpening[] {
  const out: BespokeOpening[] = [];
  glasses.forEach((g, gi) => {
    const plan = planKitRooms(g, g.ranges, p => (isBespoke(p) ? { template: 'clothes' } : null), {}, facings);
    type Run = { pand: number; tris: number[]; f: Facade; t: number; tMin: number; s0: number; s1: number; y0: number; y1: number };
    const runs: Run[] = [];
    for (const r of plan.runs) {
      const vs = new Set(r.vertices), tris: number[] = [];
      let ax = 0, az = 0;
      for (const [pand, first, count] of g.ranges) {
        if (pand !== r.pand) continue;
        for (let t = first; t < first + count; t++) {
          const a = vtx(g, t, 0), b = vtx(g, t, 1), c = vtx(g, t, 2);
          if (!vs.has(a) || !vs.has(b) || !vs.has(c)) continue;
          const P = g.positions;
          const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
          const wx = P[c * 3] - P[a * 3], wy = P[c * 3 + 1] - P[a * 3 + 1], wz = P[c * 3 + 2] - P[a * 3 + 2];
          ax += uy * wz - uz * wy; az += ux * wy - uy * wx;
          tris.push(t);
        }
      }
      const l = Math.hypot(ax, az);
      if (!tris.length || l < 1e-9) continue;
      const f: Facade = { nx: ax / l, nz: az / l };
      let t = -Infinity, tMin = Infinity, s0 = Infinity, s1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const v of vs) {
        const [s, tt, y] = toFacade(f, g.positions[v * 3], g.positions[v * 3 + 1], g.positions[v * 3 + 2]);
        t = Math.max(t, tt); tMin = Math.min(tMin, tt); s0 = Math.min(s0, s); s1 = Math.max(s1, s); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      runs.push({ pand: r.pand, tris, f, t, tMin, s0, s1, y0, y1 });
    }
    // Pair a run with its back faces: same pand, opposite normals, the same rectangle within a few cm.
    const used = new Set<Run>(), claimed = new Set<number>();
    for (const a of runs) {
      if (used.has(a)) continue;
      const partner = runs.find(b => b !== a && !used.has(b) && b.pand === a.pand && a.f.nx * b.f.nx + a.f.nz * b.f.nz < -0.9
        && overlap1(-b.s1, -b.s0, a.s0, a.s1) > 0.5 * (a.s1 - a.s0) && overlap1(b.y0, b.y1, a.y0, a.y1) > 0.5 * (a.y1 - a.y0));
      let front = a, back = partner;
      // Glass winding does not say which way is out (a double-sided pane's two runs both face away from each other; a
      // single run may be wound inward, Nieuwendijk 15): the house stands behind its front, so the pand's centre (all its
      // triangles, model x/z) lies behind the outward plane. No centre: the winding stands.
      const c = centre?.(a.pand);
      if (c && a.f.nx * c[0] + a.f.nz * c[1] > a.t) {
        if (partner) { front = partner; back = a; }
        else front = { ...a, f: { nx: -a.f.nx, nz: -a.f.nz }, t: -a.tMin, tMin: -a.t, s0: -a.s1, s1: -a.s0 };
      }
      used.add(a); if (partner) used.add(partner);
      const P = g.positions, f = front.f;
      const fac = (v: number) => toFacade(f, P[v * 3], P[v * 3 + 1], P[v * 3 + 2]);
      // Grow over the pane: the kit run keeps to the shop's rectangle, so an arched light's fan (Nieuwendijk 15) or a
      // transom stayed glass above the room. Every glass triangle of the pand within the slab (both faces and the edges
      // between), at most BESPOKE_ROOM.growM above the run (not a curtain wall's upper storeys) and over its width (not the
      // next light), that shares a corner with the opening joins it.
      const tris = new Set([...front.tris, ...(back?.tris ?? [])]);
      let lo = Infinity, hi = -Infinity;
      for (const t of tris) for (let k = 0; k < 3; k++) { const tt = fac(vtx(g, t, k))[1]; lo = Math.min(lo, tt); hi = Math.max(hi, tt); }
      const key = (v: number) => `${Math.round(P[v * 3] * 200)},${Math.round(P[v * 3 + 1] * 200)},${Math.round(P[v * 3 + 2] * 200)}`;
      const keys = new Set<string>();
      for (const t of tris) for (let k = 0; k < 3; k++) keys.add(key(vtx(g, t, k)));
      const cand: number[] = [];
      for (const [pand, first, count] of g.ranges) if (pand === a.pand) for (let t = first; t < first + count; t++) {
        if (tris.has(t) || claimed.has(t)) continue;
        let inSlab = true;
        for (let k = 0; k < 3 && inSlab; k++) { const q = fac(vtx(g, t, k)); inSlab = q[1] >= lo - 0.01 && q[1] <= hi + 0.01 && q[2] <= front.y1 + BESPOKE_ROOM.growM && q[0] >= front.s0 - 0.05 && q[0] <= front.s1 + 0.05; }
        if (inSlab) cand.push(t);
      }
      for (let grew = true; grew;) {
        grew = false;
        for (let i = cand.length - 1; i >= 0; i--) {
          const t = cand[i];
          if (![0, 1, 2].some(k => keys.has(key(vtx(g, t, k))))) continue;
          tris.add(t); for (let k = 0; k < 3; k++) keys.add(key(vtx(g, t, k)));
          cand.splice(i, 1); grew = true;
        }
      }
      let { s0, s1, y0, y1 } = front;
      const frontTris = new Set(front.tris);
      const outline: [P2, P2, P2][] = [];
      for (const t of tris) {
        claimed.add(t);
        const q = [0, 1, 2].map(k => fac(vtx(g, t, k)));
        for (const [s, , y] of q) { s0 = Math.min(s0, s); s1 = Math.max(s1, s); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        // The opening's outline: the front run's triangles and the grown ones on its plane (counter-clockwise in s, y).
        if (!frontTris.has(t) && q.some(x => Math.abs(x[1] - front.t) > 0.01)) continue;
        const p2 = q.map(x => [x[0], x[2]] as P2);
        if (Math.abs(ccw(p2[0], p2[1], p2[2])) <= 1e-8) continue;
        outline.push((ccw(p2[0], p2[1], p2[2]) < 0 ? [p2[0], p2[2], p2[1]] : p2) as [P2, P2, P2]);
      }
      out.push({ pand: front.pand, glass: gi, tris: [...tris].sort((x, y) => x - y), facade: f, t: front.t, s0, s1, y0, y1, outline });
    }
  });
  return out;
}
const overlap1 = (a0: number, a1: number, b0: number, b1: number) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));

/** Clip a convex polygon to the half-plane left of a -> b (inside a counter-clockwise polygon). */
function clipHalf(poly: P2[], a: P2, b: P2, keepLeft: boolean): P2[] {
  const out: P2[] = [];
  const side = (p: P2) => (keepLeft ? 1 : -1) * ccw(a, b, p);
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], sp = side(p), sq = side(q);
    if (sp >= 0) out.push(p);
    if ((sp >= 0) !== (sq >= 0)) { const k = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); }
  }
  return out;
}
const polyArea = (p: readonly P2[]) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; } return a / 2; };

/** A convex polygon less one convex (counter-clockwise) polygon: the convex pieces outside it. */
export function subtractConvex(poly: P2[], cut: readonly P2[], minArea: number = BESPOKE_ROOM.minPieceM2): P2[][] {
  const pieces: P2[][] = [];
  let rest = poly;
  for (let i = 0; i < cut.length && rest.length >= 3; i++) {
    const a = cut[i], b = cut[(i + 1) % cut.length];
    const outside = clipHalf(rest, a, b, false);
    if (outside.length >= 3 && Math.abs(polyArea(outside)) > minArea) pieces.push(outside);
    rest = clipHalf(rest, a, b, true);
  }
  return pieces;
}

/** A convex polygon cut by every outline triangle: the pieces outside all of them. */
export function subtractOutline(poly: P2[], outline: readonly (readonly P2[])[], minArea: number = BESPOKE_ROOM.minPieceM2): P2[][] {
  let pieces: P2[][] = [poly];
  for (const tri of outline) {
    const next: P2[][] = [];
    for (const p of pieces) next.push(...subtractConvex(p, tri, minArea));
    pieces = next;
    if (!pieces.length) break;
  }
  return pieces;
}

/** A convex polygon clipped to one convex (counter-clockwise) polygon. */
export function clipConvex(poly: P2[], to: readonly P2[]): P2[] {
  let rest = poly;
  for (let i = 0; i < to.length && rest.length >= 3; i++) rest = clipHalf(rest, to[i], to[(i + 1) % to.length], true);
  return rest;
}

const insideTri = (p: P2, t: readonly P2[]) => ccw(t[0], t[1], p) >= -1e-9 && ccw(t[1], t[2], p) >= -1e-9 && ccw(t[2], t[0], p) >= -1e-9;
const in2 = (p: P2, t: readonly P2[]) => insideTri(p, t) || insideTri(p, [t[0], t[2], t[1]]);

/** Sample points inside the opening's outline (a grid over its box, `n` per side). */
export function outlineSamples(o: Pick<BespokeOpening, 's0' | 's1' | 'y0' | 'y1' | 'outline'>, n = 9): P2[] {
  const out: P2[] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const p: P2 = [o.s0 + (o.s1 - o.s0) * (i + 0.5) / n, o.y0 + (o.y1 - o.y0) * (j + 0.5) / n];
    if (o.outline.some(t => insideTri(p, t))) out.push(p);
  }
  return out;
}

/** A triangle of another primitive, in the opening's facade frame. */
/**
 * Whether a baked display room (blockFace/shopRooms.ts, `shopRoom` surface) already stands behind the opening: one of its
 * triangles wholly behind the glass, within the room depth, its centre over the opening. Such glass is the baked room's
 * front (P.C. Hooftstraat); a second room behind it would double the shop.
 */
export function bakedRoomBehind(o: Pick<BespokeOpening, 't' | 's0' | 's1' | 'y0' | 'y1'>, rooms: readonly FacadeTri[], depthM: number = BESPOKE_ROOM.depthM + 1): boolean {
  return rooms.some(r => {
    if (r.t.some(t => t > o.t + 0.02 || t < o.t - depthM)) return false;
    const s = (r.s[0][0] + r.s[1][0] + r.s[2][0]) / 3, y = (r.s[0][1] + r.s[1][1] + r.s[2][1]) / 3;
    return s > o.s0 && s < o.s1 && y > o.y0 && y < o.y1;
  });
}

/**
 * An index with some triangles dropped but every vertex still owned as before: each dropped triangle (a, b, c) becomes
 * the points (a, a, a), (b, b, b), (c, c, c) in its pand's range. The street chunk's per-pand ground lift
 * (ownGround/chunkBases.ts separatePands, groundVertices) reads ownership and order from the index, and samples at most
 * a few ground vertices per pand: a vertex that lost its last triangle would leave the sample and move the house
 * (P.C. Hooftstraat 100 sank half a metre). A degenerate triangle draws nothing. Ranges are re-based on the longer index.
 */
export function dropTriangles(index: ArrayLike<number>, ranges: readonly PandRange[], drop: ReadonlySet<number>): { index: number[]; ranges: PandRange[] } {
  const count = index.length / 3, pandOf = new Int32Array(count).fill(-1);
  for (const [p, f, c] of ranges) for (let t = f; t < f + c && t < count; t++) pandOf[t] = p;
  const out: number[] = [], next: [number, number, number][] = [];
  for (let t = 0; t < count; t++) {
    const n0 = out.length / 3;
    if (drop.has(t)) for (let k = 0; k < 3; k++) { const v = index[t * 3 + k]; out.push(v, v, v); }
    else out.push(index[t * 3], index[t * 3 + 1], index[t * 3 + 2]);
    const p = pandOf[t], n = out.length / 3 - n0, last = next[next.length - 1];
    if (p < 0) continue;
    if (last && last[0] === p && last[1] + last[2] === n0) last[2] += n; else next.push([p, n0, n]);
  }
  return { index: out, ranges: next };
}

export interface FacadeTri { s: P2[]; t: [number, number, number]; /** |n . facade normal| */ facing: number }
export function facadeTri(o: Pick<BespokeOpening, 'facade'>, a: V3, b: V3, c: V3): FacadeTri {
  const q = [a, b, c].map(p => toFacade(o.facade, p[0], p[1], p[2]));
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
  const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, l = Math.hypot(nx, ny, nz) || 1;
  return { s: q.map(p => [p[0], p[2]] as P2), t: [q[0][1], q[1][1], q[2][1]], facing: Math.abs((nx * o.facade.nx + nz * o.facade.nz) / l) };
}

/** The share of the opening's glass that opaque panels stand behind (a door leaf, a backdrop): such an opening stays glass. */
export function leafShare(o: BespokeOpening, panels: readonly FacadeTri[]): number {
  const behind = panels.filter(p => p.facing >= BESPOKE_ROOM.parallelCos && p.t.every(t => t <= o.t - 0.005 && t >= o.t - BESPOKE_ROOM.leafBackM));
  if (!behind.length) return 0;
  const pts = outlineSamples(o);
  return pts.length ? pts.filter(p => behind.some(b => in2(p, b.s))).length / pts.length : 0;
}

/** Whether a wall triangle is cut for the opening: facing its plane, between just in front of the glass and the room's back, over the glass. */
export function wallCutCandidate(o: BespokeOpening, w: FacadeTri, depthM: number = BESPOKE_ROOM.depthM): boolean {
  if (w.facing < BESPOKE_ROOM.parallelCos) return false;
  if (!w.t.every(t => t <= o.t + BESPOKE_ROOM.wallFrontM && t >= o.t - depthM)) return false;
  const xs = w.s.map(p => p[0]), ys = w.s.map(p => p[1]);
  return Math.max(...xs) > o.s0 + 1e-6 && Math.min(...xs) < o.s1 - 1e-6 && Math.max(...ys) > o.y0 + 1e-6 && Math.min(...ys) < o.y1 - 1e-6;
}

/**
 * A wall triangle (scene-root corners a, b, c) less the openings' outlines, each opening in its own facade frame, as
 * sub-triangles in the source triangle's barycentric coordinates (so the caller can interpolate every attribute), wound
 * as the source. Null when nothing of it lies inside an outline (keep it as it is).
 */
export function cutWallTriangle(src: readonly [V3, V3, V3], openings: readonly BespokeOpening[], minArea: number = BESPOKE_ROOM.minPieceM2): V3[][] | null {
  // Pieces are convex polygons in barycentric coordinates of the source.
  let pieces: V3[][] = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]]];
  let hit = false;
  const P = (w: V3): V3 => [0, 1, 2].map(k => w[0] * src[0][k] + w[1] * src[1][k] + w[2] * src[2][k]) as V3;
  for (const o of openings) {
    const q = src.map(p => { const f = toFacade(o.facade, p[0], p[1], p[2]); return [f[0], f[2]] as P2; });
    const [A, B, C] = q, det = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
    if (Math.abs(det) < 1e-12) continue;
    const bary = (p: P2): V3 => {
      const l1 = ((p[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (p[1] - A[1])) / det, l2 = ((B[0] - A[0]) * (p[1] - A[1]) - (p[0] - A[0]) * (B[1] - A[1])) / det;
      return [1 - l1 - l2, l1, l2];
    };
    const next: V3[][] = [];
    for (const piece of pieces) {
      let poly = piece.map(w => { const f = P(w), g = toFacade(o.facade, f[0], f[1], f[2]); return [g[0], g[2]] as P2; });
      if (polyArea(poly) < 0) poly = poly.reverse();
      const cut = subtractOutline(poly, o.outline, minArea);
      // Clear of the outline (the pieces add up to the whole, however the edges' lines split it): keep the piece whole.
      if (Math.abs(cut.reduce((a, c) => a + Math.abs(polyArea(c)), 0) - Math.abs(polyArea(poly))) <= minArea * Math.max(1, cut.length)) { next.push(piece); continue; }
      hit = true;
      for (const c of cut) next.push(c.map(bary));
    }
    pieces = next;
  }
  if (!hit) return null;
  // Fan each convex piece, keeping the source's winding (bary orientation: the source is (1,0,0) (0,1,0) (0,0,1)).
  const out: V3[][] = [];
  const area2 = (a: V3, b: V3, c: V3) => (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
  for (const p of pieces) for (let i = 1; i + 1 < p.length; i++) {
    let t = [p[0], p[i], p[i + 1]];
    const s2 = area2(t[0], t[1], t[2]);
    if (Math.abs(s2) < 1e-9) continue;
    if (s2 < 0) t = [t[0], t[2], t[1]];
    out.push(t);
  }
  return out;
}

/** Rectangles (s0, s1, y0, y1) of glass to keep behind logos mounted on the glass, padded. */
export function logoBackings(o: BespokeOpening, signs: readonly FacadeTri[]): Array<[number, number, number, number]> {
  const on = signs.filter(p => p.facing >= BESPOKE_ROOM.parallelCos && p.t.every(t => t >= o.t - BESPOKE_ROOM.logoBackM && t <= o.t + BESPOKE_ROOM.logoFrontM));
  if (!on.length) return [];
  // Group overlapping sign triangles into boxes; keep the boxes that lie mostly over the glass.
  const boxes: [number, number, number, number][] = [];
  for (const p of on) {
    const xs = p.s.map(q => q[0]), ys = p.s.map(q => q[1]);
    const b: [number, number, number, number] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const hit = boxes.find(q => q[0] <= b[1] + 0.05 && b[0] <= q[1] + 0.05 && q[2] <= b[3] + 0.05 && b[2] <= q[3] + 0.05);
    if (hit) { hit[0] = Math.min(hit[0], b[0]); hit[1] = Math.max(hit[1], b[1]); hit[2] = Math.min(hit[2], b[2]); hit[3] = Math.max(hit[3], b[3]); } else boxes.push(b);
  }
  const pad = BESPOKE_ROOM.logoPadM;
  return boxes.filter(b => {
    const pts: P2[] = [];
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) pts.push([b[0] + (b[1] - b[0]) * (i + 0.5) / 5, b[2] + (b[3] - b[2]) * (j + 0.5) / 3]);
    return pts.filter(p => o.outline.some(t => insideTri(p, t))).length > pts.length / 2;
  }).map(b => [b[0] - pad, b[1] + pad, b[2] - pad, b[3] + pad]);
}

/** A flat-colour triangle in the facade frame (s, t, y), wound to face +t (the street). */
export interface FacadeColourTri { p: [V3, V3, V3]; hex: string }

/** Pieces of a convex polygon (s, y) inside the outline, at plane t, as facade triangles of one colour. */
function inOutline(poly: P2[], o: BespokeOpening, t: number, hex: string, out: FacadeColourTri[]): void {
  for (const tri of o.outline) {
    const p = clipConvex(poly, tri);
    for (let i = 1; i + 1 < p.length; i++) {
      if (Math.abs(ccw(p[0], p[i], p[i + 1])) / 2 < BESPOKE_ROOM.minPieceM2) continue;
      out.push({ p: [[p[0][0], t, p[0][1]], [p[i][0], t, p[i][1]], [p[i + 1][0], t, p[i + 1][1]]], hex });
    }
  }
}

/**
 * The glass in front of the room: the two slanted street reflections of the near rooms (retailFront.ts roomGlazing,
 * shopRoomTris's streaks), clipped to the opening's outline, on the glass plane; and a pane in the glass's colour behind
 * each logo mounted on it.
 */
export function glassStreaks(o: BespokeOpening, seed: string, glassHex: string, backings: readonly (readonly [number, number, number, number])[] = []): FacadeColourTri[] {
  const out: FacadeColourTri[] = [];
  const w = o.s1 - o.s0, h = o.y1 - o.y0;
  const lean = Math.min(h * ROOM_GLASS.lean, w * 0.35), w1 = Math.max(0.05, w * 0.075), w2 = Math.max(0.025, w * 0.03), gap = Math.max(0.04, w * 0.05);
  const room = w - lean - w1 - gap - w2;
  if (room > 0.02) {
    const s = o.s0 + room * (0.15 + 0.7 * hash01(`${seed}:streak`));
    const quad = (a: number, wd: number): P2[] => [[a, o.y0], [a + wd, o.y0], [a + wd + lean, o.y1], [a + lean, o.y1]];
    inOutline(quad(s, w1), o, o.t - 0.002, ROOM_GLASS.streakHex, out);
    inOutline(quad(s + w1 + gap, w2), o, o.t - 0.002, ROOM_GLASS.streak2Hex, out);
  }
  for (const b of backings) inOutline([[b[0], b[2]], [b[1], b[2]], [b[1], b[3]], [b[0], b[3]]], o, o.t - 0.006, glassHex, out);
  return out;
}

/** The room's open face: just behind the glass and behind every wall it cut (a kit's glass may stand a few cm proud of its wall). */
export function roomFront(o: BespokeOpening, cutWalls: readonly FacadeTri[]): number {
  let t = o.t - ROOM_GLASS.beadM / 2;
  for (const w of cutWalls) for (const v of w.t) t = Math.min(t, v - 0.01);
  return Math.max(t, o.t - 0.4);
}

function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

/** One part of a wide opening's room: its index (0 keeps the opening's own seed) and the sides it shares with a neighbour. */
export interface BespokeRoomPart { index: number; openLeft: boolean; openRight: boolean }

/** The parts of an opening from s0 to s1, each at most about BESPOKE_ROOM.segmentM wide. */
export function roomParts(s0: number, s1: number, segmentM: number = BESPOKE_ROOM.segmentM): { s0: number; s1: number; part: BespokeRoomPart }[] {
  const n = Math.max(1, Math.ceil((s1 - s0) / segmentM - 1e-6)), w = (s1 - s0) / n;
  return Array.from({ length: n }, (_, i) => ({ s0: s0 + i * w, s1: i === n - 1 ? s1 : s0 + (i + 1) * w, part: { index: i, openLeft: i > 0, openRight: i < n - 1 } }));
}

/** A room triangle in the shop-props frame (x along, y out of the wall, z up) with its stated normal. */
export interface LocalTri { p: [V3, V3, V3]; n: V3; hex: string }

/**
 * Room triangles (shop-props frame, the open face at y = 0) placed in the scene root frame for an opening whose open face
 * stands at `tFront`, each wound to its stated normal. Grouped by colour.
 */
export function placeRoom(o: Pick<BespokeOpening, 'facade'>, tFront: number, tris: readonly LocalTri[]): Map<string, { pos: number[]; nrm: number[] }> {
  const f = o.facade, by = new Map<string, { pos: number[]; nrm: number[] }>();
  for (const t of tris) {
    let [a, b, c] = t.p.map(q => fromFacade(f, q[0], tFront + q[1], q[2]));
    const n: V3 = [f.nz * t.n[0] + f.nx * t.n[1], t.n[2], -f.nx * t.n[0] + f.nz * t.n[1]];
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    const cx = uy * wz - uz * wy, cy = uz * wx - ux * wz, cz = ux * wy - uy * wx;
    if (Math.hypot(cx, cy, cz) < 1e-10) continue;
    if (cx * n[0] + cy * n[1] + cz * n[2] < 0) [b, c] = [c, b];
    let e = by.get(t.hex);
    if (!e) by.set(t.hex, e = { pos: [], nrm: [] });
    for (const q of [a, b, c]) { e.pos.push(q[0], q[1], q[2]); e.nrm.push(n[0], n[1], n[2]); }
  }
  return by;
}

/** Facade colour triangles (glassStreaks) as local triangles facing the street, for placeRoom with tFront 0. */
export const facadeColourToLocal = (tris: readonly FacadeColourTri[]): LocalTri[] => tris.map(t => ({ p: t.p.map(q => [q[0], q[1], q[2]] as V3) as [V3, V3, V3], n: [0, 1, 0], hex: t.hex }));
