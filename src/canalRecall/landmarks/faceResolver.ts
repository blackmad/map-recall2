/**
 * Rule 6 of the gaps-and-flicker plan (docs/reports/face-resolver.md): no two faces of a model on one plane.
 *
 * Where two same-facing faces of different materials overlap and lie less than `gap` apart, the depth buffer cannot order them and they
 * flicker. The face that ends up behind is cut away there; the one in front is never moved or changed. Offsets are no answer: a slab pushed out
 * of one plane lands on the next one.
 *
 * Which face stays: the one in front (by more than `tie`). Two faces that cross at a slight angle each keep the side where they are in front.
 * On one plane, on average over the two surfaces: an opaque face over a see-through one, then an opening (glass, frame, door) over anything else, then the smaller surface
 * (trim on a wall), then the material name.
 *
 * No holes: faces are cut one at a time against what is left of their rivals at that moment, so a spot can only lose a face while another one
 * still covers it. The cut edge runs `lip` metres under the face that stays, so rounding never opens a line of light between them.
 * Where the staying face is a bare sheet a few centimetres in front, a strip closes the slot between the two, so nobody looks in behind it.
 * See-through faces (blend or cut-out alpha) never cut what is behind them.
 */
import polygonClipping, {type MultiPolygon, type Polygon, type Ring} from 'polygon-clipping';
import earcut from 'earcut';
import Delaunator from 'delaunator';
import Constrainautor from '@kninnug/constrainautor';
import {CELL_M, PatchOrder, PlaneCells, cross, dot, frame, labelPatches, pickOnTie, readTriangles, ringArea, sub, type ResolverOptions, type ResolverSoup, type Tri, type V3, RESOLVER_DEFAULTS} from './faceGeometry';

/** A corner of a replacement triangle: weights on the three corners of the original triangle it lies in (a 1: that very corner). */
export interface Corner {tri: number; w: [number, number, number]; /** Moved off the face by this much (m), with this normal: a corner of a closing strip. */ lift?: V3; normal?: V3}
export interface FaceCut {/** The original triangles of one flat face. */ tris: number[]; /** Triangles that replace them (none: the face is fully covered). */ pieces: [Corner, Corner, Corner][]}
export interface ResolveResult {
  cuts: FaceCut[];
  /** Area cut away (m2), and overlaps left because the face in front is see-through (triangle pairs). */
  removedArea: number; seeThroughPairs: number;
  /** Faces the clipper could not handle; they are left whole. */
  failed: number;
}

export const multiArea = (m: MultiPolygon): number => m.reduce((t, p) => t + p.reduce((s, r, i) => s + (i ? -1 : 1) * Math.abs(ringArea(r)), 0), 0);

/** Moves every edge of a polygon outward by `d` (holes shrink). Sharp corners are cut short at 2 d. */
export function growPolygon(poly: Polygon, d: number): Polygon {
  const out: Polygon = [];
  poly.forEach((ring, ri) => {
    let r = ring.slice();
    if (r.length > 1 && r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1]) r = r.slice(0, -1);
    if (r.length < 3) return;
    // Outer rings run counter-clockwise and holes clockwise, so the outside is always on the right of an edge.
    if ((ringArea(r) > 0) !== (ri === 0)) r.reverse();
    const g: Ring = [];
    for (let i = 0; i < r.length; i++) {
      const a = r[(i + r.length - 1) % r.length], b = r[i], c = r[(i + 1) % r.length];
      const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, l2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
      const n1 = [(b[1] - a[1]) / l1, -(b[0] - a[0]) / l1], n2 = [(c[1] - b[1]) / l2, -(c[0] - b[0]) / l2];
      const mx = n1[0] + n2[0], my = n1[1] + n2[1], mm = mx * mx + my * my;
      if (mm < 0.25) { g.push([b[0] + n1[0] * d, b[1] + n1[1] * d], [b[0] + n2[0] * d, b[1] + n2[1] * d]); continue; }
      const k = Math.min(2 * d / mm, 2 * d / Math.sqrt(mm));
      g.push([b[0] + mx * k, b[1] + my * k]);
    }
    if (ri > 0 && ringArea(g) >= 0) return; // the hole closed
    out.push(g);
  });
  return out;
}

/** Whether every sampled spot that was cut away lies under a cover: the clipper sometimes returns a wrong shape without an error. */
function onlyCoveredGone(own: Polygon[], kept: MultiPolygon, covers: Polygon[]): boolean {
  const boxes = covers.map(p => [Math.min(...p[0].map(q => q[0])), Math.min(...p[0].map(q => q[1])), Math.max(...p[0].map(q => q[0])), Math.max(...p[0].map(q => q[1]))]);
  const within = (x: number, y: number, p: Polygon) => p.reduce((odd, r) => odd !== insideRing(x, y, r), false);
  let bad = 0;
  for (const [[a, b, c]] of own) {
    const n = Math.max(3, Math.min(24, Math.ceil(Math.sqrt(Math.abs(ringArea([a, b, c]))) * 4)));
    for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) {
      const u = (i + 0.37) / (n + 0.1), v = (j + 0.29) / (n + 0.1), w = 1 - u - v, x = a[0] * w + b[0] * u + c[0] * v, y = a[1] * w + b[1] * u + c[1] * v;
      if (kept.some(p => within(x, y, p))) continue;
      if (!covers.some((p, k) => x >= boxes[k][0] - 1e-4 && y >= boxes[k][1] - 1e-4 && x <= boxes[k][2] + 1e-4 && y <= boxes[k][3] + 1e-4 && within(x, y, p)) && ++bad > 1) return false;
    }
  }
  return true;
}

/** A slot smaller than this (m2 of opening) is under a pixel from 10 m and gets no closing strip. */
const STRIP_MIN_M2 = 0.002;

export function resolveFaces(s: ResolverSoup, options: Partial<ResolverOptions> = {}): ResolveResult {
  const o = {...RESOLVER_DEFAULTS, ...options}, cosTol = Math.cos((o.angle * Math.PI) / 180);
  const tris = readTriangles(s), patchArea = labelPatches(tris, cosTol), cells = new PlaneCells(tris, o.tilt), C = CELL_M;

  let seeThroughPairs = 0, removedArea = 0, failed = 0;
  // rivals[a]: triangles that win over a, where they stand between `from` and `tilt` in front of it
  const rivals = new Map<number, {w: number; from: number}[]>();
  const beats = (w: number, l: number, from: number) => {
    if (s.materials[tris[w].m].seeThrough) { seeThroughPairs++; return; }
    const list = rivals.get(l);
    if (list) list.push({w, from}); else rivals.set(l, [{w, from}]);
  };
  const skip = (a: number, b: number) => !o.same && tris[a].m === tris[b].m, order = new PatchOrder(tris, cells, s.positions, o.tilt, cosTol, skip);
  cells.overlaps(o.tilt, cosTol, skip, (q, r, lo, hi) => {
    if (lo > o.gap || hi < -o.gap) return;
    if (lo < -o.tie && hi > o.tie) { beats(q, r, 0); beats(r, q, 0); return; }
    const front = hi > o.tie ? q : lo < -o.tie ? r : pickOnTie(tris[q], tris[r], s.materials, patchArea, order) === tris[q] ? q : r;
    beats(front, front === q ? r : q, -o.tie);
  });

  const faces = flatFaces(tris, rivals, s.triGroup ?? s.triMaterial, o.flat);
  // What is left of the face a triangle belongs to, in 3D rings; absent: whole.
  const left = new Map<number, V3[][][]>(), cuts: FaceCut[] = [];
  /** Whether something already stands between the two faces just behind the edge of the front one. */
  const closed = (from: V3, dir: V3, length: number): boolean => {
    const mid = from.map((x, k) => Math.floor((x + dir[k] * length / 2) / C));
    return cells.at(mid[0], mid[1], mid[2]).some(i => hits(from, dir, length, tris[i]));
  };
  const closingStrips = (gone: MultiPolygon, face: number[], corners: FlatCorner[]): [Corner, Corner, Corner][] => {
    const A = tris[face[0]], origin = A.p[0], [u, v] = frame(A.n), out: [Corner, Corner, Corner][] = [];
    const flat = (q: V3): [number, number] => [dot(u, q) - dot(u, origin), dot(v, q) - dot(v, origin)], at = ([x, y]: number[]): V3 => [0, 1, 2].map(k => origin[k] + u[k] * x + v[k] * y) as V3;
    const own = face.map(t => ({i: tris[t].i, q: tris[t].p.map(flat)})), winners = [...new Set(face.flatMap(t => (rivals.get(t) ?? []).map(x => x.w)))].map(w => ({W: tris[w], q: tris[w].p.map(flat)}));
    for (const p of gone) p.forEach((ring, ri) => {
      // Rings come counter-clockwise outside, clockwise around holes: what was cut away is on the left.
      const loop = (ringArea(ring) > 0) === (ri === 0) ? ring : [...ring].reverse();
      for (let i = 0; i + 1 < loop.length; i++) {
        const a = loop[i], b = loop[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l < 0.02) continue;
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], side = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
        const probe = [m[0] + side[0] * 0.002, m[1] + side[1] * 0.002];
        let front: Tri | undefined, h = Infinity;
        const height = (W: Tri, q: number[]) => (W.d - dot(W.n, at(q))) / dot(W.n, A.n);
        for (const {W, q} of winners) { if (!insideRing(probe[0], probe[1], q)) continue; const x = height(W, probe); if (x > o.tie && x < h) { h = x; front = W; } }
        if (!front || h * l < STRIP_MIN_M2) continue;
        // The front face runs on past this edge: the slot does too, and is closed where the front face ends.
        const past = [m[0] - side[0] * (o.lip + 0.002), m[1] - side[1] * (o.lip + 0.002)];
        if (!o.seal && winners.some(({W, q}) => insideRing(past[0], past[1], q) && height(W, past) > o.tie)) continue;
        const dir: V3 = [0, 1, 2].map(k => u[k] * side[0] + v[k] * side[1]) as V3, start = at([m[0] - side[0] * 0.01, m[1] - side[1] * 0.01]).map((x, k) => x + A.n[k] * h / 2) as V3;
        if (closed(start, dir, 0.03 + o.lip)) continue;
        const normal = dir.map(x => -x) as V3, corner = (q: number[], up: boolean): Corner => {
          const c = locate(q as [number, number], own, corners), rise = Math.max(0, height(front!, q));
          return {tri: c.tri, w: c.w, normal, lift: up ? A.n.map(x => x * rise) as V3 : [0, 0, 0]};
        };
        const [p0, p1, q0, q1] = [corner(a, false), corner(b, false), corner(a, true), corner(b, true)];
        // Wound so that it faces the open side.
        out.push([p0, p1, q1], [p0, q1, q0]);
      }
    });
    return out;
  };
  const slipped = (face: number[]) => { if (face.length > 1) for (const t of face) { if (rivals.has(t)) faces.push([t]); } else failed++; };
  for (let fi = 0; fi < faces.length; fi++) { // a face the clipper slips on comes back triangle by triangle
    const face = faces[fi];
    const A = tris[face[0]], origin = A.p[0], [u, v] = frame(A.n);
    const flat = (q: V3): [number, number] => [round(dot(u, q) - dot(u, origin)), round(dot(v, q) - dot(v, origin))];
    try {
      const own = face.map(t => [tris[t].p.map(flat)] as Polygon), whole = own.length > 1 ? clip('union', own[0], ...own.slice(1)) : [own[0]], covers: Polygon[] = [];
      const over = new Map<number, number>();
      for (const t of face) for (const {w, from} of rivals.get(t) ?? []) over.set(w, Math.max(from, over.get(w) ?? -Infinity));
      for (const [w, from] of over) {
        const shape = [tris[w].p.map(flat)] as Polygon, rest = left.get(w);
        let parts: MultiPolygon = [shape];
        if (rest) parts = rest.length ? clip('intersection', rest.map(rings => rings.map(x => x.map(flat))), [shape]) : [];
        // A tilted winner covers only where it is close in front, wherever on the face that is.
        const tilted = tris[w].p.some(q => { const h = dot(A.n, q) - A.d; return h < from || h > o.tilt; });
        if (tilted && parts.length) { const front = inFrontOf(A, tris[w], u, v, from, o.tilt); parts = front.length ? clip('intersection', parts, [front]) : []; }
        covers.push(...parts);
      }
      if (!covers.length) continue;
      const open = clip('difference', whole, covers.length > 1 ? clip('union', covers[0], ...covers.slice(1)) : covers[0]).filter(p => multiArea([p]) > 1e-6);
      const all = multiArea(whole), openArea = multiArea(open);
      if (all - openArea < 1e-5) continue;
      const kept = open.length ? clip('intersection', whole, clip('union', growPolygon(open[0], o.lip), ...open.slice(1).map(p => growPolygon(p, o.lip)))) : [];
      // What stays may only be more than what was open (the lip): less means the clipper slipped.
      const area = multiArea(kept);
      if (area < openArea - 1e-4) { slipped(face); continue; }
      if (all - area < 1e-5) continue;
      if (!onlyCoveredGone(own, kept, covers)) { slipped(face); continue; }
      const corners = face.flatMap(t => [0, 1, 2].map(k => ({at: flat(tris[t].p[k]), c: {tri: tris[t].i, w: [0, 1, 2].map(j => +(j === k)) as [number, number, number]}})));
      const pieces = kept.flatMap(p => triangulate(p, face, tris, flat, corners));
      pieces.push(...closingStrips(kept.length ? clip('difference', whole, kept) : whole, face, corners));
      const rest3 = kept.map(p => p.map(ring => ring.slice(0, -1).map(([x, y]) => [origin[0] + u[0] * x + v[0] * y, origin[1] + u[1] * x + v[1] * y, origin[2] + u[2] * x + v[2] * y] as V3)));
      for (const t of face) left.set(t, rest3);
      cuts.push({tris: face.map(t => tris[t].i), pieces});
      removedArea += all - area;
    } catch { slipped(face); }
  }
  return {cuts, removedArea, seeThroughPairs, failed};
}

/** The strip of triangle a's plane (2D, origin at its first corner) where b's plane lies between `from` and `to` in front of it. */
function inFrontOf(a: Tri, b: Tri, u: V3, v: V3, from: number, to: number): Polygon {
  const bn = dot(b.n, a.n), h = (b.d - dot(b.n, a.p[0])) / bn, hu = -dot(b.n, u) / bn, hv = -dot(b.n, v) / bn, L = 2 * Math.max(...[0, 1, 2].map(k => a.max[k] - a.min[k])) + 1;
  let ring: Ring = [[-L, -L], [L, -L], [L, L], [-L, L]];
  for (const inside of [([x, y]: number[]) => h - from + hu * x + hv * y, ([x, y]: number[]) => to - h - hu * x - hv * y]) {
    const out: Ring = [];
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length], s = inside(p), t = inside(q);
      if (s >= 0) out.push(p);
      if ((s >= 0) !== (t >= 0)) { const k = s / (s - t); out.push([round(p[0] + (q[0] - p[0]) * k), round(p[1] + (q[1] - p[1]) * k)]); }
    });
    ring = out;
  }
  return ring.length >= 3 ? [ring] : [];
}

/**
 * polygon-clipping on corners rounded to 0.01 mm: it loses its way on corners a hair apart, which chained operations produce. When it still
 * slips, 0.1 mm settles it.
 */
function clip(op: 'union' | 'intersection' | 'difference', first: Polygon | MultiPolygon, ...rest: (Polygon | MultiPolygon)[]): MultiPolygon {
  const snap = (g: Polygon | MultiPolygon, k: number): Polygon | MultiPolygon => (g as unknown[]).map(x => (typeof (x as number[])[0] === 'number' ? [Math.round((x as number[])[0] * k) / k, Math.round((x as number[])[1] * k) / k] : snap(x as Polygon, k))) as unknown as Polygon;
  try { return polygonClipping[op](snap(first, 1e5), ...rest.map(g => snap(g, 1e5))); } catch { return polygonClipping[op](snap(first, 1e4), ...rest.map(g => snap(g, 1e4))); }
}

const round = (x: number) => Math.round(x * 1e5) / 1e5;

/**
 * The flat faces that need cutting: every triangle with a rival, joined with all neighbours across a shared edge that lie on its plane. Cutting the
 * whole face at once needs fewer triangles than cutting each one, and leaves no corner in the middle of a neighbour's edge.
 */
function flatFaces(tris: Tri[], rivals: Map<number, unknown>, group: ArrayLike<number>, tol: number): number[][] {
  const key = (q: V3) => `${Math.round(q[0] * 1e4)},${Math.round(q[1] * 1e4)},${Math.round(q[2] * 1e4)}`, groups = new Set([...rivals.keys()].map(t => group[tris[t].i]));
  const edges = new Map<string, number[]>(), sides = new Map<number, string[]>();
  tris.forEach((t, i) => {
    if (!groups.has(group[t.i])) return;
    const k = t.p.map(key), l = [0, 1, 2].map(e => { const a = k[e], b = k[(e + 1) % 3]; return `${group[t.i]}|${a < b ? a + '|' + b : b + '|' + a}`; });
    sides.set(i, l);
    for (const e of l) { const x = edges.get(e); if (x) x.push(i); else edges.set(e, [i]); }
  });
  const used = new Set<number>(), out: number[][] = [];
  for (const seed of [...rivals.keys()].sort((a, b) => tris[b].area - tris[a].area || a - b)) {
    if (used.has(seed)) continue;
    const S = tris[seed], face = [seed], queue = [seed];
    used.add(seed);
    // Two triangles on one spot (a doubled face) must not end up in one face: an edge joins triangles on its two sides only.
    while (queue.length) {
      const t = queue.pop()!;
      for (const e of sides.get(t)!) {
        const pair = edges.get(e)!;
        if (pair.length !== 2) continue;
        const n = pair[0] === t ? pair[1] : pair[0], N = tris[n];
        if (used.has(n) || dot(N.n, S.n) < 0.999 || N.p.some(q => Math.abs(dot(S.n, q) - S.d) > tol) || foldsBack(tris[t], N)) continue;
        used.add(n); face.push(n); queue.push(n);
      }
    }
    out.push(face);
  }
  return out.sort((a, b) => a[0] - b[0]);
}

/** Whether two triangles with a common edge lie on the same side of it. */
function foldsBack(a: Tri, b: Tri): boolean {
  const near = (p: V3, q: V3) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) < 3e-4;
  const shared = a.p.filter(p => b.p.some(q => near(p, q))), pa = a.p.find(p => !shared.includes(p)), pb = b.p.find(q => !a.p.some(p => near(p, q)));
  if (shared.length !== 2 || !pa || !pb) return true;
  const side = cross(a.n, sub(shared[1], shared[0]));
  return dot(side, sub(pa, shared[0])) * dot(side, sub(pb, shared[0])) >= 0;
}

/** Constrainautor flips the same edges for ever when points lie a hair off one line (Lekstraat synagogue); here it gives up, and earcut takes over. */
class BoundedConstrainautor extends Constrainautor {
  private budget = 10_000 + 200 * this.del.triangles.length;
  intersectSegments(...args: Parameters<Constrainautor['intersectSegments']>): boolean {
    if (--this.budget < 0) throw new Error('constraining does not end');
    return super.intersectSegments(...args);
  }
}

type FlatCorner = {at: [number, number]; c: Corner};

/** Triangulates one polygon of what is left of a face. */
function triangulate(poly: Polygon, face: number[], tris: Tri[], flat: (q: V3) => [number, number], corners: FlatCorner[]): [Corner, Corner, Corner][] {
  const pts: [number, number][] = [], ids = new Map<string, number>(), edges: [number, number][] = [];
  const id = (p: number[]): number => { const k = `${Math.round(p[0] * 1e5)},${Math.round(p[1] * 1e5)}`; let i = ids.get(k); if (i === undefined) { i = pts.length; ids.set(k, i); pts.push([p[0], p[1]]); } return i; };
  // The clipper drops corners in the middle of a straight edge; the neighbour behind that edge still has them, so they are put back.
  const rings = poly.map(ring => {
    const out: [number, number][] = [];
    for (let i = 0; i + 1 < ring.length; i++) {
      const a = ring[i], b = ring[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
      out.push(a as [number, number]);
      if (l < 1e-4) continue;
      const on = corners.map(c => ({p: c.at, t: ((c.at[0] - a[0]) * dx + (c.at[1] - a[1]) * dy) / l, d: Math.abs((c.at[0] - a[0]) * dy - (c.at[1] - a[1]) * dx) / l})).filter(c => c.d < 3e-5 && c.t > 1e-4 && c.t < l - 1e-4).sort((x, y) => x.t - y.t);
      for (const c of on) if (Math.hypot(c.p[0] - out[out.length - 1][0], c.p[1] - out[out.length - 1][1]) > 5e-5) out.push(c.p);
    }
    return out;
  });
  for (const r of rings) { const l = r.map(id); l.forEach((a, i) => { const b = l[(i + 1) % l.length]; if (a !== b) edges.push([a, b]); }); }
  const want = multiArea([poly]), area2 = (a: number, b: number, c: number) => (pts[b][0] - pts[a][0]) * (pts[c][1] - pts[a][1]) - (pts[c][0] - pts[a][0]) * (pts[b][1] - pts[a][1]);
  const total = (l: number[]) => { let t = 0; for (let i = 0; i < l.length; i += 3) t += Math.abs(area2(l[i], l[i + 1], l[i + 2])) / 2; return t; };
  let list: number[] = [];
  try {
    const del = new Delaunator(Float64Array.from(pts.flat())), con = new BoundedConstrainautor(del);
    con.constrainAll(edges);
    const T = del.triangles;
    for (let i = 0; i < T.length; i += 3) {
      if (Math.abs(area2(T[i], T[i + 1], T[i + 2])) < 1e-8) continue;
      const x = (pts[T[i]][0] + pts[T[i + 1]][0] + pts[T[i + 2]][0]) / 3, y = (pts[T[i]][1] + pts[T[i + 1]][1] + pts[T[i + 2]][1]) / 3;
      if (rings.reduce((odd, r) => odd !== insideRing(x, y, r), false)) list.push(T[i], T[i + 1], T[i + 2]);
    }
  } catch { list = []; }
  if (Math.abs(total(list) - want) > 1e-4 + want * 1e-5) {
    const coords: number[] = [], holes: number[] = [], back: number[] = [];
    rings.forEach((r, i) => { if (i) holes.push(coords.length / 2); for (const p of r) { coords.push(p[0], p[1]); back.push(id(p)); } });
    list = earcut(coords, holes.length ? holes : undefined).map(i => back[i]);
    if (Math.abs(total(list) - want) > 1e-3 + want * 1e-4) throw new Error('triangulation does not cover the face');
  }
  const own = face.map(t => ({i: tris[t].i, q: tris[t].p.map(flat)})), made = pts.map(p => locate(p, own, corners));
  // The frame looks along the face's normal, so counter-clockwise here is the winding of the original.
  const [a0, b0, c0] = own[0].q, ccw = (b0[0] - a0[0]) * (c0[1] - a0[1]) - (c0[0] - a0[0]) * (b0[1] - a0[1]) > 0, out: [Corner, Corner, Corner][] = [];
  for (let i = 0; i < list.length; i += 3) {
    const s = area2(list[i], list[i + 1], list[i + 2]);
    if (Math.abs(s) < 1e-8) continue;
    out.push(s > 0 === ccw ? [made[list[i]], made[list[i + 1]], made[list[i + 2]]] : [made[list[i]], made[list[i + 2]], made[list[i + 1]]]);
  }
  return out;
}

/** Whether a segment crosses a triangle. */
function hits(from: V3, dir: V3, length: number, t: Tri): boolean {
  const slope = dot(t.n, dir);
  if (Math.abs(slope) < 0.05) return false;
  const k = (t.d - dot(t.n, from)) / slope;
  if (k < 0 || k > length) return false;
  const q = from.map((x, i) => x + dir[i] * k) as V3;
  return [0, 1, 2].every(i => dot(cross(sub(t.p[(i + 1) % 3], t.p[i]), sub(q, t.p[i])), t.n) >= -1e-6);
}

function insideRing(x: number, y: number, r: number[][]): boolean {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
}

/** The original corner at a point, or the original triangle around it with the point's weights. */
function locate(p: [number, number], own: {i: number; q: [number, number][]}[], corners: FlatCorner[]): Corner {
  const c = corners.find(k => Math.abs(k.at[0] - p[0]) < 3e-5 && Math.abs(k.at[1] - p[1]) < 3e-5);
  if (c) return c.c;
  let best: Corner = {tri: own[0].i, w: [1, 0, 0]}, score = -Infinity;
  for (const {i, q: [a, b, d]} of own) {
    const den = (b[1] - d[1]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[1] - d[1]);
    const w0 = ((b[1] - d[1]) * (p[0] - d[0]) + (d[0] - b[0]) * (p[1] - d[1])) / den, w1 = ((d[1] - a[1]) * (p[0] - d[0]) + (a[0] - d[0]) * (p[1] - d[1])) / den, m = Math.min(w0, w1, 1 - w0 - w1);
    if (m > score) { score = m; best = {tri: i, w: [w0, w1, 1 - w0 - w1]}; }
  }
  return best;
}
