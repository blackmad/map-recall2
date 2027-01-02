/**
 * Rows of 1880-1900 shopping-street houses (Kinkerstraat and its like), on top of masonry-front-kit: a clean shell of roof cells whose walls
 * follow from their neighbours, sash windows in cut holes, white stone bands and lintel blocks, brick heads, cornices swept round corners,
 * dormers, balconies, and shop fronts (`pui`) with open retail bays, stair doors and pilasters.
 *
 * Nothing here describes a building: a builder gives the places read off its photos. `t` runs from the viewer's left along a Front, `y` up
 * from the pavement, plan points are native metres [x east, z south].
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, openShop, outline, rect, roof, type Col, type Hole, type P2} from './masonry-front-kit';

type P3 = [number, number, number];
const lerp = (a: P2, b: P2, k: number): P2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const dist = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// ---- plan ------------------------------------------------------------------------------------------------------------------------------
/** Plan coordinates of a row: `s` along its street line from the viewer's left, `o` out of it. */
export function rowPlan(a: P2, e: P2): (s: number, o?: number) => P2 {
  const L = dist(a, e), u: P2 = [(e[0] - a[0]) / L, (e[1] - a[1]) / L];
  return (s, o = 0) => [a[0] + u[0] * s - u[1] * o, a[1] + u[1] * s + u[0] * o];
}
/** Offset of a plan line, `o` out of it (outward is the viewer's side), mitred at its bends. */
export function offset(line: P2[], o: number): P2[] {
  const n = line.slice(1).map((q, i): P2 => { const p = line[i], L = dist(p, q); return [-(q[1] - p[1]) / L, (q[0] - p[0]) / L]; });
  return line.map((p, i) => {
    const a = n[Math.max(0, i - 1)], b = n[Math.min(n.length - 1, i)], k = 1 + a[0] * b[0] + a[1] * b[1];
    return [p[0] + (a[0] + b[0]) * o / k, p[1] + (a[1] + b[1]) * o / k];
  });
}

/** One piece of roof over the plan with the wall colour of the house under it. `h` must be linear over the ring. */
export interface Cell {ring: P2[]; h: (p: P2) => number; roof: Col; wall: Col; /** no windows in its free walls */ plain?: boolean}
const inside = (r: P2[], x: number, z: number) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [d, e] = r[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };
const area = (r: P2[]) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
export const flat = (ring: P2[], y: number, roofCol: Col, wall: Col, plain = false): Cell => ({ring, h: () => y, roof: roofCol, wall, plain});

/**
 * A house under a flat deck with a steep tiled slope behind its street cornice. `street` is the street line (viewer's left to right) and
 * `rest` the other corners, going on round the plan from its last point. The slope starts at `eave` on the street line and reaches `deck`
 * `run` metres behind it.
 */
export function mansard(street: P2[], rest: P2[], eave: number, deck: number, run: number, cols: {tile: Col; deck: Col; wall: Col}): Cell[] {
  const inner = offset(street, -run), z = street.length - 1;
  const along = (from: P2, to: P2, base: P2, next: P2): P2 => {
    // the point on the side wall from -> to that lies `run` behind the street edge
    const L = dist(base, next), n: P2 = [(next[1] - base[1]) / L, -(next[0] - base[0]) / L], d = (to[0] - from[0]) * n[0] + (to[1] - from[1]) * n[1];
    return lerp(from, to, run / d);
  };
  inner[0] = along(street[0], rest[rest.length - 1], street[0], street[1]); inner[z] = along(street[z], rest[0], street[z - 1], street[z]);
  const out: Cell[] = [{ring: [...inner, ...rest], h: () => deck, roof: cols.deck, wall: cols.wall}];
  for (let i = 0; i < z; i++) {
    const [p, q] = [street[i], street[i + 1]], L = dist(p, q), n: P2 = [(q[1] - p[1]) / L, -(q[0] - p[0]) / L];
    out.push({ring: [p, q, inner[i + 1], inner[i]], h: v => eave + (deck - eave) * ((v[0] - p[0]) * n[0] + (v[1] - p[1]) * n[1]) / run, roof: cols.tile, wall: cols.wall});
  }
  return out;
}

const segGap = (p: P2, a: P2, b: P2) => { const L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, k = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / L2)); return dist(p, lerp(a, b, k)); };
/** A roof plane through its first three corners, given with their heights. */
export function slope(pts: [P2, number][], roofCol: Col, wall: Col): Cell {
  const [[a, p], [c, q], [d, r]] = pts, ux = c[0] - a[0], uz = c[1] - a[1], vx = d[0] - a[0], vz = d[1] - a[1], D = ux * vz - uz * vx;
  return {ring: pts.map(x => x[0]), h: v => { const x = v[0] - a[0], z = v[1] - a[1], k = (x * vz - z * vx) / D, m = (ux * z - uz * x) / D; return p + k * (q - p) + m * (r - p); }, roof: roofCol, wall};
}
/** Roof of one house of a row: its ridge runs back from `k` behind the street front (left `a`, right `e`), hipped to the street, to the back corners. */
export const hipped = (a: P2, e: P2, k: P2, [backA, backE, backM]: [P2, P2, P2], eave: number, ridge: number, roofCol: Col, wall: Col): Cell[] =>
  ([[[a, eave], [e, eave], [k, ridge]], [[a, eave], [k, ridge], [backM, ridge], [backA, eave]], [[e, eave], [backE, eave], [backM, ridge], [k, ridge]]] as [P2, number][][]).map(r => slope(r, roofCol, wall));

/**
 * Draws the cells: their roofs, and every wall that follows from them: down to the ground where nothing stands next door, down to the
 * neighbour's roof where that is lower, none where it is as high. Walls on a `street` line are left to the builder's Fronts. Free walls
 * two storeys high and up get plain court windows (`court`, no public view, inferred).
 */
export function drawCells(b: BuildingTools, cells: Cell[], street: [P2, P2][], court: {rows: [number, number][]; frame: Col; w?: number; pitch?: number; /** windows also in the walls that rise over a lower roof */ above?: boolean}) {
  const all = cells.flatMap(c => c.ring);
  for (const c of cells) {
    const tri = T.ShapeUtils.triangulateShape(c.ring.map(p => new T.Vector2(...p)), []);
    for (const k of tri) roof(b, k.map(i => [c.ring[i][0], c.h(c.ring[i]), c.ring[i][1]] as P3), c.roof);
    const ring = area(c.ring) < 0 ? [...c.ring].reverse() : c.ring; // interior on the +90 side: walk so that a Front sees it from outside
    ring.forEach((e, i) => {
      const a = ring[(i + 1) % ring.length], L = dist(a, e); if (L < 0.03) return;
      if (street.some(([p, q]) => segGap(a, p, q) < 0.06 && segGap(e, p, q) < 0.06)) return;
      const cuts = [0, 1, ...all.filter(p => segGap(p, a, e) < 0.05).map(p => ((p[0] - a[0]) * (e[0] - a[0]) + (p[1] - a[1]) * (e[1] - a[1])) / L / L)].filter(k => k >= 0 && k <= 1).sort((x, y) => x - y);
      for (let k = 1; k < cuts.length; k++) {
        if ((cuts[k] - cuts[k - 1]) * L < 0.03) continue;
        const p = lerp(a, e, cuts[k - 1]), q = lerp(a, e, cuts[k]), f = new Front(b, p, q), m = f.at(f.len / 2, 0.08), nb = cells.find(d => d !== c && inside(d.ring, m[0], m[1]));
        const y = (v: P2): [number, number] => [nb ? Math.max(0, nb.h(v)) : 0, c.h(v)], [p0, p1] = y(p), [q0, q1] = y(q), dp = p1 - p0, dq = q1 - q0;
        if (dp < 0.03 && dq < 0.03) continue;
        const x = dp > 0 && dq > 0 ? null : f.len * dp / (dp - dq); // where the two roofs cross
        if (x !== null) { const yx = p1 + (q1 - p1) * x / f.len; f.tris(dp > 0 ? [[0, p0, 0], [x, yx, 0], [0, p1, 0]] : [[x, yx, 0], [f.len, q0, 0], [f.len, q1, 0]], c.wall); continue; }
        const n = (nb && !court.above) || c.plain || f.len < 2.2 ? 0 : Math.floor((f.len - 0.7) / (court.pitch ?? 2.2)), top = Math.min(p1, q1), low = nb ? Math.max(p0, q0) + 0.3 : -1;
        const holes = court.rows.filter(r => r[1] < top - 0.4 && r[0] > low).flatMap(([y0, y1]) => Array.from({length: n}, (_, j): Hole => ({t: f.len * (j + 0.5) / n, w: court.w ?? 1.1, y0, y1})));
        f.wall([[0, p0], [f.len, q0], [f.len, q1], [0, p1]], holes, c.wall, 0, 0.14);
        for (const h of holes) sash(f, h, {frame: court.frame, split: 0.62});
      }
    });
  }
}

// ---- walls ------------------------------------------------------------------------------------------------------------------------------
export interface SashOpts {frame?: Col; glass?: Col; /** where the transom stands, a share of the height; 0 none */ split?: number; /** middle bars below, above the transom */ bars?: [number, number]; edge?: number; o?: number}
/** A window in a cut hole: glass well back, a white box frame near the wall face with its transom, the lights cut out of it. */
export function sash(F: Front, h: Hole, g: SashOpts = {}) {
  const {frame = 'frame', glass = 'glass', split = 0.64, bars = [0, 0], edge = 0.1, o = 0} = g, a = h.t - h.w / 2 + edge, e = h.t + h.w / 2 - edge, r = h.rise ?? 0;
  F.face(outline(h), [], o - 0.135, glass);
  const ys = split ? [h.y0 + edge * 1.1, h.y0 + (h.y1 - h.y0) * split] : [h.y0 + edge * 1.1], lights: P2[][] = [];
  ys.forEach((y, i) => {
    const last = i === ys.length - 1, top = last ? h.y1 - edge : ys[i + 1] - edge, n = bars[i] + 1, w = (e - a - bars[i] * 0.05) / n;
    for (let k = 0; k < n; k++) { const u = a + k * (w + 0.05), l: Hole = {t: u + w / 2, w, y0: y, y1: top, ...(last && r && n === 1 ? {rise: r * 0.9, seg: 6} : {})}; lights.push(outline(last && r && n > 1 ? {...l, y1: top - r * 0.6} : l)); }
  });
  F.face(outline(h), lights, o - 0.07, frame);
}
export interface Strip {y0: number; y1: number; c: Col; out?: number}
/** A stone course across a wall, broken where an opening stands in it. `grow` widens the gaps. */
export function course(F: Front, t0: number, t1: number, s: Strip, holes: Hole[], grow = 0) {
  const cuts = holes.filter(h => h.y0 < s.y1 - 1e-3 && h.y1 > s.y0 + 1e-3).map((h): P2 => [h.t - h.w / 2 - grow, h.t + h.w / 2 + grow]).sort((a, b) => a[0] - b[0]);
  let t = t0;
  for (const [a, e] of [...cuts, [t1, t1] as P2]) { if (Math.min(a, t1) - t > 0.05) F.box(t, Math.min(a, t1), s.y0, s.y1, 0, s.out ?? 0.05, s.c); t = Math.max(t, e); }
}
/** White fan of a flat brick arch: slanted foot blocks at the corners of an opening and its keystone. */
export function fan(F: Front, h: Hole, c: Col, {y = 0.08, th = 0.46, lean = 0.2, w = 0.17, key = 0.17, out = 0.055}: {y?: number; th?: number; lean?: number; w?: number; key?: number; out?: number} = {}) {
  const y0 = h.y1 + y, y1 = y0 + th, s = h.y1 + Math.max(0.02, y - (h.rise ?? 0) * 0.5);
  F.slab([[h.t - key * 0.4, y0], [h.t + key * 0.4, y0], [h.t + key * 0.65, y1], [h.t - key * 0.65, y1]], 0, out + 0.02, c);
  for (const k of [-1, 1]) { const x = h.t + k * (h.w / 2 - 0.05), p: P2[] = [[x, s], [x + k * w, s], [x + k * (w + lean), y1], [x + k * lean, y1]]; F.slab(k > 0 ? p : p.reverse(), 0, out, c); }
}
/** A flat arch of alternating brick and stone: `n` splayed white voussoirs over an opening. */
export function rays(F: Front, h: Hole, c: Col, {n = 5, y = 0.04, th = 0.46, w = 0.13, spread = 0.2, out = 0.05, over = 0.08}: {n?: number; y?: number; th?: number; w?: number; spread?: number; out?: number; over?: number} = {}) {
  const y0 = h.y1 + y, y1 = y0 + th, half = h.w / 2 + over;
  for (let i = 0; i < n; i++) { const k = 2 * i / (n - 1) - 1, a = h.t + k * (half - w), e = a + k * spread; F.slab([[a - w / 2, y0], [a + w / 2, y0], [e + w * 0.75, y1], [e - w * 0.75, y1]], 0, out + (k ? 0 : 0.02), c); }
}
/** A carved stone filling the arched head of a hole over its window: `h` the whole hole, the stone from `y0` up. */
export function tympanum(F: Front, h: Hole, y0: number, c: Col, rib: Col) {
  const r = h.w / 2, p: Hole = {...h, y0}; F.face(outline(p), [], -0.06, c); F.box(h.t - r, h.t + r, y0 - 0.06, y0 + 0.05, -0.12, -0.02, rib);
  for (let i = 1; i < 6; i++) { const g = Math.PI * i / 6, e = (h.y1 - y0) * 0.82, x = Math.cos(g) * r * 0.75, v = 0.1 + Math.sin(g) * (e - 0.1); F.face([[h.t - 0.03, y0 + 0.08], [h.t + 0.03, y0 + 0.08], [h.t + x + 0.05, y0 + v], [h.t + x - 0.05, y0 + v]], [], -0.028, rib); }
}
/** A brick front gable: its outline from the lower left round (counter-clockwise), standing on the wall, `th` thick, with openings cut in. */
export function frontGable(F: Front, ring: P2[], holes: Hole[], c: Col, th = 0.32) {
  F.slab(ring, -th, 0, c, holes.map(h => outline(h))); F.tris(T.ShapeUtils.triangulateShape(ring.map(p => new T.Vector2(...p)), []).flatMap(k => [...k].reverse().map(i => [ring[i][0], ring[i][1], -th] as P3)), c);
}
/** Coping along gable edges: a line from left to right over the top. */
export function coping(F: Front, line: P2[], c: Col, th = 0.13, out = 0.09, back = -0.38) {
  for (let i = 1; i < line.length; i++) { const [p, q] = [line[i - 1], line[i]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n: P2 = [-(q[1] - p[1]) / L * th, (q[0] - p[0]) / L * th]; F.prism([[p[0] - n[0] * 0.2, p[1] - n[1] * 0.2], [q[0] - n[0] * 0.2, q[1] - n[1] * 0.2], [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]], back, out, c); }
}
/** The little saddle roof running back from a gable into the main slope: ridge height, eave height at `half` either side, how far back. */
export function saddle(F: Front, t: number, half: number, ridge: number, eave: number, depth: number, c: Col) {
  for (const k of [-1, 1]) {
    const q: P3[] = [[t, ridge, -0.3], [t, ridge, -depth], [t + k * half, eave, -depth], [t + k * half, eave, -0.3]]; F.tris(k > 0 ? [q[0], q[3], q[2], q[0], q[2], q[1]] : [q[0], q[2], q[3], q[0], q[1], q[2]], c);
  }
}
/** Header course over an opening: a splayed flat arch, or a segmental one over an arched head, a little proud and in its own brick tone. */
export function brickHead(F: Front, h: Hole, c: Col, th = 0.36, out = 0.04) {
  if (h.rise) return F.hood({...h, seg: 6}, c, th, out);
  const w = h.w / 2; F.slab([[h.t - w, h.y1], [h.t + w, h.y1], [h.t + w + 0.14, h.y1 + th], [h.t - w - 0.14, h.y1 + th]], 0, out, c);
}
/** Window sill, on small consoles if asked. */
export function sill(F: Front, h: Hole, c: Col, {over = 0.07, th = 0.09, out = 0.1, teeth = 0}: {over?: number; th?: number; out?: number; teeth?: number} = {}) {
  const a = h.t - h.w / 2 - over, e = h.t + h.w / 2 + over; F.box(a, e, h.y0 - th, h.y0, 0, out, c);
  for (let i = 0; i < teeth; i++) { const m = teeth > 1 ? a + 0.1 + (e - a - 0.2) * i / (teeth - 1) : h.t; F.box(m - 0.06, m + 0.06, h.y0 - th - 0.12, h.y0 - th, 0, out - 0.03, c); }
}
/** A moulding along a bent plan line: profile points [o, y] from its foot at the wall, out and up, back to the wall. */
export function sweep(b: BuildingTools, line: P2[], profile: P2[], c: Col) {
  const pts = profile.map(([o]) => offset(line, o)), f: number[] = [], tri = (...v: P3[]) => v.forEach(p => f.push(...p)), at = (i: number, k: number): P3 => [pts[i][k][0], profile[i][1], pts[i][k][1]];
  for (let k = 1; k < line.length; k++) for (let i = 1; i < profile.length; i++) { const [p, q, r, s] = [at(i - 1, k - 1), at(i - 1, k), at(i, k), at(i, k - 1)]; tri(p, q, r, p, r, s); }
  const caps = T.ShapeUtils.triangulateShape(profile.map(p => new T.Vector2(...p)), []), ccw = area(profile) > 0;
  for (const [k, last] of [[0, false], [line.length - 1, true]] as const) for (const q of caps) { const v = q.map(i => at(i, k)); tri(...(last === ccw ? v.reverse() : v) as P3[]); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f, 3)); g.computeVertexNormals(); b.add(g, c);
}
/** Wooden cornice: a frieze board with a bead under it and a projecting moulded gutter, top at y1. */
export const cornice = (b: BuildingTools, line: P2[], y0: number, y1: number, c: Col, out = 0.42) => sweep(b, line, [[0, y0], [0.08, y0], [0.08, y0 + 0.1], [0.05, y0 + 0.13], [0.05, y1 - 0.5], [0.14, y1 - 0.44], [0.16, y1 - 0.32], [out - 0.08, y1 - 0.2], [out, y1 - 0.14], [out, y1], [-0.04, y1], [-0.04, y1 - 0.07]], c);
/** The white board along the top of a mansard's slope: `street` its street line, eave, deck and run as given to `mansard`. */
export const ledge = (b: BuildingTools, street: P2[], eave: number, deck: number, run: number, c: Col) => sweep(b, offset(street, -run), [[0.1, deck - 0.12 * (deck - eave) / run], [0.1, deck - 0.1], [0.2, deck - 0.03], [0.2, deck + 0.05], [-0.12, deck + 0.05], [-0.12, deck - 0.01]], c);
/** Curved bracket under a cornice, on the frieze. */
export const bracket = (F: Front, t: number, y0: number, y1: number, c: Col, w = 0.2, out = 0.32) => F.run([[0, y0], [0.1, y0], [0.12, y0 + (y1 - y0) * 0.45], [out, y1 - 0.12], [out, y1], [0, y1]], t - w / 2, t + w / 2, c);

export interface Dormer {w?: number; h?: number; crown?: 'pediment' | 'arch' | 'crest' | 'flat'; /** how far back its body runs */ depth?: number; beam?: boolean; glass?: P2; c?: Col; cap?: Col; o?: number}
/** White wooden dormer standing on the cornice: pilasters, two lights, a wide moulded head with its crown, the hoist beam. `y0` its foot. */
export function dormer(F: Front, t: number, y0: number, g: Dormer = {}) {
  const {w = 1.42, h = 1.25, crown = 'crest', depth = 1.6, beam = true, glass = [0.8, 0.95], c = 'stone', cap = 'concrete', o = 0.02} = g, y1 = y0 + h, a = t - w / 2, e = t + w / 2, back = -depth;
  const win: Hole = {t, w: glass[0], y0: y1 - 0.03 - glass[1], y1: y1 - 0.03};
  for (const k of [a, e - 0.08]) F.box(k, k + 0.08, y0, y1, back, o - 0.02, c); F.slab(rect(a, e, y0, y1), o - 0.16, o, c, [outline(win)]);
  F.patch(t - win.w / 2, t + win.w / 2, win.y0, win.y1, o - 0.15, 'glass'); F.box(t - 0.045, t + 0.045, win.y0, win.y1, o - 0.15, o - 0.05, c);
  for (const k of [-1, 1]) { const m = t + k * (w / 2 - 0.13); F.box(m - 0.1, m + 0.1, y0, y1, Math.min(0, o), o + 0.07, c); }
  // the head flares out to front and sides
  const u = w / 2 + 0.24, y2 = y1 + 0.42;
  F.box(a - 0.06, e + 0.06, y1, y1 + 0.2, back, o + 0.12, c); F.box(t - u, t + u, y1 + 0.2, y2, back, o + 0.28, c);
  const top = crown === 'pediment' ? 0.42 : crown === 'flat' ? 0 : 0.36, half = crown === 'crest' ? w * 0.33 : u;
  if (crown === 'pediment') F.prism([[t - u, y2], [t + u, y2], [t, y2 + top]], back, o + 0.26, c);
  else if (crown !== 'flat') { const r = (half * half + top * top) / (2 * top), an = Math.asin(Math.min(1, half / r)); F.prism(Array.from({length: 9}, (_, k): P2 => { const g2 = an - 2 * an * k / 8; return [t + r * Math.sin(g2), y2 + top - r + r * Math.cos(g2)]; }), crown === 'crest' ? o - 0.1 : back, o + 0.26, c); }
  if (crown === 'crest' || crown === 'flat') F.box(t - u + 0.04, t + u - 0.04, y2, y2 + 0.04, back, o + 0.24, cap);
  if (beam) F.box(t - 0.07, t + 0.07, y2 + top * 0.3 - 0.1, y2 + top * 0.3 + 0.1, o + 0.2, o + 0.95, c);
}
/** Balcony before a Front: slab on two brackets, iron railing. */
export function balcony(F: Front, t0: number, t1: number, y: number, out: number, slabCol: Col, iron: Col, h = 0.95) {
  F.box(t0, t1, y - 0.16, y, 0, out, slabCol);
  for (const t of [t0 + 0.16, t1 - 0.16]) F.run([[0, y - 0.75], [0.1, y - 0.7], [out * 0.7, y - 0.16], [0, y - 0.16]], t - 0.08, t + 0.08, slabCol);
  F.box(t0, t1, y + h - 0.05, y + h, out - 0.07, out - 0.02, iron); F.box(t0, t1, y + 0.08, y + 0.12, out - 0.065, out - 0.025, iron);
  for (const t of [t0, t1 - 0.05]) { F.box(t, t + 0.05, y + h - 0.05, y + h, 0, out - 0.07, iron); for (let k = 1; k < 4; k++) F.box(t + 0.01, t + 0.04, y, y + h - 0.05, out * k / 4 - 0.015, out * k / 4 + 0.015, iron); }
  const n = Math.round((t1 - t0) / 0.15); for (let i = 0; i <= n; i++) { const t = t0 + 0.02 + (t1 - t0 - 0.04) * i / n; F.box(t - 0.015, t + 0.015, y, y + h - 0.05, out - 0.06, out - 0.03, iron); }
}

// ---- ground floor -------------------------------------------------------------------------------------------------------------------------
export interface Door {t: number; w?: number; /** head of the leaf, head of the light over it */ y?: number; top?: number; c?: Col; frame?: Col; glass?: boolean; depth?: number}
export const doorHole = (d: Door): Hole => ({t: d.t, w: d.w ?? 0.95, y0: 0.05, y1: d.top ?? 2.9});
/** Stair door in its cut hole on a hard-stone step (`gold`): frame, panelled leaf (glazed upper half if asked), a light above it. */
export function stairDoor(F: Front, d: Door) {
  const h = doorHole(d), {c = 'dark', frame = 'frame', depth = 0.2} = d, a = h.t - h.w / 2, e = h.t + h.w / 2, y = Math.min(d.y ?? 2.25, h.y1 - 0.12), z = -depth;
  F.box(a, a + 0.07, 0.05, h.y1, z, z + 0.09, frame); F.box(e - 0.07, e, 0.05, h.y1, z, z + 0.09, frame); F.box(a + 0.07, e - 0.07, h.y1 - 0.07, h.y1, z, z + 0.09, frame); F.box(a + 0.07, e - 0.07, y, y + 0.08, z, z + 0.09, frame);
  F.patch(a, e, 0.05, y + 0.04, z, c); if (h.y1 - y > 0.25) F.patch(a, e, y + 0.04, h.y1, z, 'glass');
  const u = a + 0.17, v = e - 0.17, m = d.glass ? 1.0 : 1.12;
  F.box(u, v, 0.25, m - 0.1, z, z + 0.05, c);
  if (d.glass) { F.patch(u, v, m, y - 0.15, z + 0.04, 'glass'); for (const [p, q] of [[a + 0.07, u], [v, e - 0.07]]) F.box(p, q, 0.25, y, z, z + 0.075, c); F.box(u, v, y - 0.15, y, z, z + 0.075, c); } else F.box(u, v, m, y - 0.15, z, z + 0.05, c);
  F.box(a, e, 0, 0.15, -depth, 0.14, 'gold');
}
export interface Pui {
  t0: number; t1: number; /** top of the shop front, where the brick starts */ top: number;
  c: Col; /** open retail bays: from, to, head (default `head`) */ bays?: [number, number, number?][]; head?: number; doors?: Door[]; /** glazed openings that stay with the building */ lights?: Hole[];
  /** pilaster centres */ piers?: number[]; pierW?: number; /** the moulding on top, or false */ trim?: Col | false; /** fascia board between head and top */ board?: Col | false; bayDepth?: number; /** The tenant's name goes in letters on this front's own fascia board (photo-read fronts whose board stands over the glass); off: byte-identical. */ nameOnBoard?: boolean; plinth?: Col | false; frame?: Col; /** how a light is divided, when not by the usual transom */ divide?: (h: Hole) => SashOpts;
}
/** A wooden shop front over a house's width: its open bays, doors and lights cut in, pilasters with caps, fascia and cornice. */
export function pui(F: Front, g: Pui) {
  const {t0, t1, top, c, bays = [], head = 3.35, doors = [], lights = [], piers = [], pierW = 0.26, trim = c, board = c, bayDepth, plinth = 'gold', frame = 'frame', divide} = g, y0 = 0.1;
  const open = bays.map(([a, e, y = head]) => rect(a, e, y0, y)), cut = [...doors.map(doorHole), ...lights].map(h => outline(h)), deep = (i: number) => Math.max(0.24, (doors[i]?.depth ?? 0) + 0.02);
  F.face(rect(t0, t1, 0, top), [...open, ...cut], 0, c); cut.forEach((r, i) => F.rim(r, -deep(i), 0, c, true));
  const boarded = !!board && top - 0.36 - head > 0.3;
  bays.forEach(([a, e, y = head]) => openShop(F, a, e, [y0, y], c, bayDepth, g.nameOnBoard && boarded ? {signs: {main: {y0: head + 0.1, y1: top - 0.36, outM: 0.06, mount: 'letters', behindHex: board as string}}} : {}));
  doors.forEach(d => stairDoor(F, {...d, ...(d.depth ? {} : {depth: 0.2})})); lights.forEach(h => {
    if (divide) return sash(F, h, {frame, ...divide(h)});
    if (frame !== c) return sash(F, h, {frame, split: 0.72});
    F.face(outline(h), [], -0.135, 'glass'); F.box(h.t - h.w / 2, h.t + h.w / 2, h.y0 + (h.y1 - h.y0) * 0.72, h.y0 + (h.y1 - h.y0) * 0.72 + 0.08, -0.135, -0.04, c); // glazed straight into the front's own timber
  });
  const shut = [...bays.map(([a, e]): P2 => [a, e]), ...doors.map((d): P2 => [d.t - (d.w ?? 0.95) / 2, d.t + (d.w ?? 0.95) / 2])].sort((a, b) => a[0] - b[0]);
  if (plinth) { let t = t0; for (const [a, e] of [...shut, [t1, t1] as P2]) { if (a - t > 0.08) F.box(t, a, 0, 0.42, 0, 0.05, plinth); t = Math.max(t, e); } }
  if (trim) F.run([[0, top - 0.3], [0.1, top - 0.28], [0.13, top - 0.16], [0.3, top - 0.09], [0.32, top], [0, top + 0.05]], t0, t1, trim);
  if (boarded) F.box(t0 + 0.12, t1 - 0.12, head + 0.1, top - 0.36, 0, 0.06, board as Col);
  for (const t of piers) {
    const a = Math.max(t0, t - pierW / 2), e = Math.min(t1, t + pierW / 2), y = head + 0.05;
    F.box(a, e, 0, 0.5, 0, 0.16, c); F.box(a + 0.03, e - 0.03, 0.5, y - 0.18, 0, 0.1, c); F.box(a, e, y - 0.18, y, 0, 0.17, trim || c);
    if (top - 0.3 - y > 0.3) F.run([[0, y], [0.08, y], [0.1, y + 0.2], [0.24, top - 0.36], [0.26, top - 0.28], [0, top - 0.28]], a + 0.02, e - 0.02, trim || c);
  }
}
