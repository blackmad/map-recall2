/**
 * The last pass over a built ground cell: one owner per point, and shared points where owners meet (rules 1 and 2 of the
 * plan to end gaps and flickering surfaces; groundValidator.ts measures them).
 *
 * The builder stacks its layers: land under parks under streets, each draped a few centimetres over the last. Here every
 * triangle is cut along the outlines of the surfaces that belong over it, and what they cover goes. Which one belongs on
 * top is the survey's order (`OWNER_RANK`), not the height the drapes came out at, so land never shows through a street.
 * Surfaces LEVEL_M or more apart are two levels and leave each other alone.
 *
 *   1  points on a 2 mm grid that a float holds exactly, so two layers and two cells name one place the same
 *   2  every triangle some owner overlaps: the owners' outlines in it as constraints, triangulated, the covered parts dropped
 *   3  where the outline passes, the lower surface takes the owner's height if they are within WELD_M: no slit
 *   4  every open edge takes in the points that lie on it, so both sides share them
 *
 * Kerb and quay stones, paint, rails and all upright faces pass through untouched. Pure.
 */
import Delaunator from 'delaunator';
import Constrainautor from '@kninnug/constrainautor';
import { DRAW_RANK, type GroundLayer, type PackedMesh } from './groundCell.js';
import { SURFACE_RANK } from './groundAudit.js';
import { GROUND_SURFACES, LEVEL_M, validateGround, type OpenStep, type ValidateOptions } from './groundValidator.js';

/** Two surfaces that meet closer in height than this meet at one height, metres: over a drape's lift, under a kerb. */
export const WELD_M = 0.05;
/** Corners closer together than this are one corner: the survey's pieces miss each other by a few millimetres, metres. */
const JOIN_M = 0.012;
/** Land goes from under anything up to this high over it, metres: nobody sees it there (a railway's ballast bed). */
const LAND_UNDER_M = 1;
/** Points per metre of the grid: a float holds them exactly up to 16 km from the origin. */
const Q = 256;
/** The bridge slab lies under whatever is laid on it, and over the greens and the land. */
const rankOf = (l: GroundLayer): number => (l === 'water' ? -1 : l === 'deckTop' ? 2.5 : SURFACE_RANK[l] ?? { turf: 2.1, clay: 2.1, pond: 2.05 }[l as string] ?? 5);
/** Who owns a point, lowest first. Water is one sheet of its own: it lies on under banks and low decks, where the shader's shore line ends it, and only water covers water. */
export const OWNER_ORDER: readonly GroundLayer[] = GROUND_SURFACES.map((l, i) => ({ l, i })).sort((a, b) => rankOf(a.l) - rankOf(b.l) || (DRAW_RANK[a.l] ?? 0) - (DRAW_RANK[b.l] ?? 0) || a.i - b.i).map(o => o.l);

export interface ResolveStats { triangles: number; dropped: number; cut: number; failed: number; welded: number; ms: number; phases: Record<string, number> }

/** Growable typed list. */
class Floats { a = new Float64Array(4096); n = 0; push(v: number): void { if (this.n === this.a.length) { const b = new Float64Array(this.n * 2); b.set(this.a); this.a = b; } this.a[this.n++] = v; } }

const G = 4, cross = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number): number => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);

/** Boxes on a grid of G metres, as one flat list per square. */
class Grid {
  private readonly start: Int32Array; private readonly items: Int32Array;
  constructor(private readonly x0: number, private readonly y0: number, private readonly w: number, private readonly h: number, n: number, box: (i: number, out: Float64Array) => boolean) {
    const b = new Float64Array(4), count = new Int32Array(w * h + 1), run = (f: (k: number, i: number) => void) => { for (let i = 0; i < n; i++) if (box(i, b)) for (let y = this.row(b[1]), y1 = this.row(b[3]); y <= y1; y++) for (let x = this.col(b[0]), x1 = this.col(b[2]); x <= x1; x++) f(y * w + x, i); };
    run(k => { count[k + 1]++; }); for (let k = 0; k < w * h; k++) count[k + 1] += count[k];
    this.start = count.slice(); this.items = new Int32Array(count[w * h]); run((k, i) => { this.items[count[k]++] = i; });
  }
  private col(x: number): number { return Math.max(0, Math.min(this.w - 1, Math.floor((x - this.x0) / G))); }
  private row(y: number): number { return Math.max(0, Math.min(this.h - 1, Math.floor((y - this.y0) / G))); }
  each(x0: number, y0: number, x1: number, y1: number, f: (i: number) => void): void { for (let y = this.row(y0), ye = this.row(y1); y <= ye; y++) for (let x = this.col(x0), xe = this.col(x1); x <= xe; x++) { const k = y * this.w + x; for (let i = this.start[k]; i < this.start[k + 1]; i++) f(this.items[i]); } }
  some(x: number, y: number, f: (i: number) => boolean): boolean { const k = this.row(y) * this.w + this.col(x); for (let i = this.start[k]; i < this.start[k + 1]; i++) if (f(this.items[i])) return true; return false; }
}

export function resolveGround(layers: Partial<Record<GroundLayer, PackedMesh>>): { layers: Partial<Record<GroundLayer, PackedMesh>>; stats: ResolveStats } {
  const t0 = Date.now(), phases: Record<string, number> = {}; let tp = t0; const phase = (n: string) => { const t = Date.now(); phases[n] = t - tp; tp = t; };
  const names = OWNER_ORDER.filter(l => layers[l]?.indices.length), out: Partial<Record<GroundLayer, PackedMesh>> = { ...layers };
  const stats: ResolveStats = { triangles: 0, dropped: 0, cut: 0, failed: 0, welded: 0, ms: 0, phases };
  if (!names.length) return { layers: out, stats };

  // 1. The flat triangles: corners on the grid. Uprights stay as they are.
  const px = new Floats(), py = new Floats(), pz = new Floats(), base: number[] = [], tri: number[] = [], own: number[] = [], prio: number[] = [], source: number[] = [], upright: number[][] = names.map(() => []);
  let X0 = Infinity, Y0 = Infinity, X1 = -Infinity, Y1 = -Infinity;
  const placed = new Map<number, number[]>(), cellOf = (v: number) => Math.floor(v / JOIN_M);
  /** The corner to use for (X, Y): one already there within JOIN_M, else itself. */
  const place = (X: number, Y: number): readonly [number, number] => {
    const i = cellOf(X), j = cellOf(Y); let bx = NaN, by = NaN, bd = JOIN_M * JOIN_M;
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) { const l = placed.get((a + 2 ** 24) * 2 ** 25 + b + 2 ** 24); if (l) for (let k = 0; k < l.length; k += 2) { const d = (l[k] - X) ** 2 + (l[k + 1] - Y) ** 2; if (d < bd) { bd = d; bx = l[k]; by = l[k + 1]; } } }
    if (bx === bx) return [bx, by];
    const k = (i + 2 ** 24) * 2 ** 25 + j + 2 ** 24, l = placed.get(k); if (l) l.push(X, Y); else placed.set(k, [X, Y]); return [X, Y];
  };
  // The owners first, so the lower surfaces come to them.
  for (let li = names.length - 1; li >= 0; li--) { const p = layers[names[li]]!.positions; for (let v = 0; v < p.length; v += 3) place(Math.round(p[v] * Q) / Q, Math.round(p[v + 1] * Q) / Q); }
  names.forEach((name, li) => {
    const { positions: p, indices: ix } = layers[name]!, b = px.n; base.push(b);
    for (let v = 0; v < p.length; v += 3) { const [X, Y] = place(Math.round(p[v] * Q) / Q, Math.round(p[v + 1] * Q) / Q); px.push(X); py.push(Y); pz.push(p[v + 2]); }
    for (let t = 0; t < ix.length; t += 3) {
      const A = ix[t] * 3, B = ix[t + 1] * 3, C = ix[t + 2] * 3, ux = p[B] - p[A], uy = p[B + 1] - p[A + 1], uz = p[B + 2] - p[A + 2], wx = p[C] - p[A], wy = p[C + 1] - p[A + 1], wz = p[C + 2] - p[A + 2], nz = ux * wy - uy * wx;
      if (Math.abs(nz) < 0.2 * Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, nz) || Math.abs(nz) < 1e-9) { upright[li].push(ix[t], ix[t + 1], ix[t + 2]); continue; }
      const a = b + ix[t], c = b + ix[t + 1], d = b + ix[t + 2], s = cross(px.a[a], py.a[a], px.a[c], py.a[c], px.a[d], py.a[d]);
      if (Math.abs(s) < 1e-9) continue;
      // Counter-clockwise always: the few that were not lie face down.
      if (s > 0) tri.push(a, c, d); else tri.push(a, d, c);
      own.push(li); source.push(t); X0 = Math.min(X0, px.a[a], px.a[c], px.a[d]); X1 = Math.max(X1, px.a[a], px.a[c], px.a[d]); Y0 = Math.min(Y0, py.a[a], py.a[c], py.a[d]); Y1 = Math.max(Y1, py.a[a], py.a[c], py.a[d]);
    }
  });
  const nT = own.length, x = px.a, y = py.a, z = pz.a, T = Int32Array.from(tri), W = Math.ceil((X1 - X0) / G) + 1, H = Math.ceil((Y1 - Y0) / G) + 1;
  stats.triangles = nT; phase('read');

  // The outlines: the edges without a triangle on their other side. Pieces of one layer that overlap have an order too: the later one owns.
  const id = new Int32Array(px.n), seen = new Map<number, number>(), key = (v: number, zq: number) => (Math.round((x[v] - X0) * Q) * 2 ** 21 + Math.round((y[v] - Y0) * Q)) * 2 ** 11 + (Math.round(zq * 100) & 2047);
  names.forEach((_, li) => { seen.clear(); const end = li + 1 < base.length ? base[li + 1] : px.n; for (let v = base[li]; v < end; v++) { const k = key(v, z[v]), w = seen.get(k); if (w === undefined) { seen.set(k, v); id[v] = v; } else id[v] = w; } });
  // A piece: triangles that lie on either side of a shared edge. (Two features that only touch are two pieces: they may overlap.)
  const half = new Map<number, number>(), N = px.n, root = Int32Array.from({ length: nT }, (_, i) => i), find = (v: number): number => { while (root[v] !== v) v = root[v] = root[root[v]]; return v; };
  for (let t = 0; t < nT; t++) for (let e = 0; e < 3; e++) { const a = id[T[t * 3 + e]], b = id[T[t * 3 + (e + 1) % 3]], k = a * N + b; half.set(k, half.has(k) ? -1 : t * 3 + e); }
  for (const [k, e] of half) { if (e < 0) continue; const o = half.get(k % N * N + Math.floor(k / N)); if (o === undefined || o < 0) continue; const p = find(e / 3 | 0), q = find(o / 3 | 0); if (p !== q) root[Math.max(p, q)] = Math.min(p, q); }
  for (let t = 0; t < nT; t++) prio.push(own[t] * 2 ** 26 + find(t));
  const rim: number[] = []; for (let t = 0; t < nT; t++) for (let e = 0; e < 3; e++) { const o = half.get(id[T[t * 3 + (e + 1) % 3]] * N + id[T[t * 3 + e]]); if (o === undefined || o < 0) rim.push(t * 3 + e); }
  phase('outlines');

  const WATER = names.indexOf('water'), levelOf = Float64Array.from(names, n => (n === 'land' ? LAND_UNDER_M : LEVEL_M));
  const triBox = (t: number, o: Float64Array): boolean => { const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2]; o[0] = Math.min(x[a], x[b], x[c]); o[1] = Math.min(y[a], y[b], y[c]); o[2] = Math.max(x[a], x[b], x[c]); o[3] = Math.max(y[a], y[b], y[c]); return true; };
  const boxes = new Float64Array(nT * 4), tmp = new Float64Array(4); for (let t = 0; t < nT; t++) { triBox(t, tmp); boxes.set(tmp, t * 4); }
  const tris = new Grid(X0, Y0, W, H, nT, triBox);
  const rims = new Grid(X0, Y0, W, H, rim.length, (i, o) => { const e = rim[i], t = (e / 3 | 0) * 3, a = T[e], b = T[t + (e + 1) % 3]; o[0] = Math.min(x[a], x[b]); o[1] = Math.min(y[a], y[b]); o[2] = Math.max(x[a], x[b]); o[3] = Math.max(y[a], y[b]); return true; });
  const zAt = (t: number, X: number, Y: number): number => { const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2], d = cross(x[a], y[a], x[b], y[b], x[c], y[c]), u = cross(X, Y, x[b], y[b], x[c], y[c]) / d, v = cross(X, Y, x[c], y[c], x[a], y[a]) / d; return u * z[a] + v * z[b] + (1 - u - v) * z[c]; };
  const holds = (t: number, X: number, Y: number): boolean => { const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2]; return cross(x[a], y[a], x[b], y[b], X, Y) >= -1e-9 && cross(x[b], y[b], x[c], y[c], X, Y) >= -1e-9 && cross(x[c], y[c], x[a], y[a], X, Y) >= -1e-9; };
  const ownerAt = (t: number, X: number, Y: number, Z: number): boolean => tris.some(X, Y, o => prio[o] > prio[t] && (own[t] !== WATER || own[o] === WATER) && X >= boxes[o * 4] && X <= boxes[o * 4 + 2] && Y >= boxes[o * 4 + 1] && Y <= boxes[o * 4 + 3] && holds(o, X, Y) && Math.abs(zAt(o, X, Y) - Z) < levelOf[own[t]]);
  phase('grid');

  // 2. Each triangle against the outlines of its owners.
  /** What is left, corner by corner: x, y, height, and the weights of the source triangle's corners. */
  const made: { li: number; t: number; v: number[] }[] = [], heights = new Map<number, { z: number; prio: number }[]>(), at = (X: number, Y: number) => Math.round((X - X0) * Q) * 2 ** 21 + Math.round((Y - Y0) * Q);
  const offer = (X: number, Y: number, Z: number, p: number): void => { const k = at(X, Y), l = heights.get(k); if (!l) heights.set(k, [{ z: Z, prio: p }]); else { const q = l.find(h => Math.abs(h.z - Z) <= WELD_M); if (!q) l.push({ z: Z, prio: p }); else if (p > q.prio) { q.z = Z; q.prio = p; } } };
  const snap = (v: number) => Math.round(v * Q) / Q, TOL = JOIN_M * 1.2;
  const near: number[] = [], stamp = new Int32Array(rim.length).fill(-1);
  for (let t = 0; t < nT; t++) {
    const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2], cx = [x[a], x[b], x[c]], cy = [y[a], y[b], y[c]], bx = boxes.subarray(t * 4, t * 4 + 4), li = own[t], P = prio[t];
    // The owners' outlines that run through it.
    near.length = 0;
    rims.each(bx[0], bx[1], bx[2], bx[3], i => { if (stamp[i] === t) return; stamp[i] = t; const e = rim[i], o = e / 3 | 0; if (prio[o] <= P || li === WATER && own[o] !== WATER) return; const p = T[e], q = T[o * 3 + (e + 1) % 3]; if (Math.max(x[p], x[q]) < bx[0] || Math.min(x[p], x[q]) > bx[2] || Math.max(y[p], y[q]) < bx[1] || Math.min(y[p], y[q]) > bx[3]) return; near.push(e); });
    const pts: number[] = [cx[0], cy[0], cx[1], cy[1], cx[2], cy[2]], add = (X0: number, Y0: number): number => { const [X, Y] = place(X0, Y0); for (let k = 0; k < pts.length; k += 2) if (pts[k] === X && pts[k + 1] === Y) return k / 2; pts.push(X, Y); return pts.length / 2 - 1; };
    const segs: [number, number][] = [];
    for (const e of near) {
      const o = e / 3 | 0, p = T[e], q = T[o * 3 + (e + 1) % 3]; let s = 0, f = 1; const dx = x[q] - x[p], dy = y[q] - y[p];
      for (let k = 0; k < 3 && s < f; k++) { const m = (k + 1) % 3, d0 = cross(cx[k], cy[k], cx[m], cy[m], x[p], y[p]), d1 = cross(cx[k], cy[k], cx[m], cy[m], x[q], y[q]); if (d0 < 0 && d1 < 0) { s = 1; f = 0; } else if (d0 < 0) s = Math.max(s, d0 / (d0 - d1)); else if (d1 < 0) f = Math.min(f, d0 / (d0 - d1)); }
      if (!(f - s > 1e-9)) continue;
      const mx = x[p] + dx * (s + f) / 2, my = y[p] + dy * (s + f) / 2; if (Math.abs(z[p] + (z[q] - z[p]) * (s + f) / 2 - zAt(t, mx, my)) >= levelOf[li]) continue;
      // The crossing is reckoned from the edge's lower end, so the triangle on the other side finds the same point.
      const i = add(snap(x[p] + dx * s), snap(y[p] + dy * s)), j = add(snap(x[p] + dx * f), snap(y[p] + dy * f)); if (i !== j) segs.push([i, j]);
    }
    const whole = !segs.length, mx = (cx[0] + cx[1] + cx[2]) / 3, my = (cy[0] + cy[1] + cy[2]) / 3;
    if (whole) {
      if (ownerAt(t, mx, my, (z[a] + z[b] + z[c]) / 3)) { stats.dropped++; continue; }
      made.push({ li, t, v: [cx[0], cy[0], z[a], 1, 0, cx[1], cy[1], z[b], 0, 1, cx[2], cy[2], z[c], 0, 0] });
      for (const v of [a, b, c]) offer(x[v], y[v], z[v], P);
      continue;
    }
    // Outlines that cross each other inside it.
    const n0 = segs.length;
    for (let i = 0; i < n0; i++) for (let j = i + 1; j < n0; j++) {
      const [p, q] = segs[i], [r, s] = segs[j]; if (p === r || p === s || q === r || q === s) continue;
      const d0 = cross(pts[p * 2], pts[p * 2 + 1], pts[q * 2], pts[q * 2 + 1], pts[r * 2], pts[r * 2 + 1]), d1 = cross(pts[p * 2], pts[p * 2 + 1], pts[q * 2], pts[q * 2 + 1], pts[s * 2], pts[s * 2 + 1]); if (d0 * d1 >= 0) continue;
      const e0 = cross(pts[r * 2], pts[r * 2 + 1], pts[s * 2], pts[s * 2 + 1], pts[p * 2], pts[p * 2 + 1]), e1 = cross(pts[r * 2], pts[r * 2 + 1], pts[s * 2], pts[s * 2 + 1], pts[q * 2], pts[q * 2 + 1]); if (e0 * e1 >= 0) continue;
      const f = d0 / (d0 - d1); add(snap(pts[r * 2] + (pts[s * 2] - pts[r * 2]) * f), snap(pts[r * 2 + 1] + (pts[s * 2 + 1] - pts[r * 2 + 1]) * f));
    }
    segs.push([0, 1], [1, 2], [2, 0]);
    // Every line through the points that lie on it.
    const lines = new Set<number>(), M = pts.length / 2; const sides: number[][] = [[], [], []];
    segs.forEach(([p, q], si) => {
      const dx = pts[q * 2] - pts[p * 2], dy = pts[q * 2 + 1] - pts[p * 2 + 1], l = Math.hypot(dx, dy), on: [number, number][] = [[0, p], [1, q]];
      for (let k = 0; k < M; k++) { if (k === p || k === q) continue; const ex = pts[k * 2] - pts[p * 2], ey = pts[k * 2 + 1] - pts[p * 2 + 1], f = (ex * dx + ey * dy) / (l * l); if (f > 0 && f < 1 && Math.abs(dx * ey - dy * ex) / l < TOL) on.push([f, k]); }
      on.sort((u, v) => u[0] - v[0]); if (si >= segs.length - 3) sides[si - segs.length + 3] = on.map(o => o[1]);
      for (let k = 1; k < on.length; k++) { const u = on[k - 1][1], v = on[k][1]; if (u !== v) lines.add(Math.min(u, v) * 4096 + Math.max(u, v)); }
    });
    let parts: ArrayLike<number> | null = null;
    try { const del = new Delaunator(Float64Array.from(pts)), con = new Constrainautor(del); for (const l of lines) con.constrainOne(Math.floor(l / 4096), l % 4096); parts = del.triangles; } catch { stats.failed++; }
    if (!parts) { made.push({ li, t, v: [cx[0], cy[0], z[a], 1, 0, cx[1], cy[1], z[b], 0, 1, cx[2], cy[2], z[c], 0, 0] }); continue; }
    const outline = [...sides[0].slice(0, -1), ...sides[1].slice(0, -1), ...sides[2].slice(0, -1)], det = cross(cx[0], cy[0], cx[1], cy[1], cx[2], cy[2]);
    let kept = 0;
    for (let k = 0; k < parts.length; k += 3) {
      const q = [parts[k], parts[k + 2], parts[k + 1]], [u, v, w] = q, area = cross(pts[u * 2], pts[u * 2 + 1], pts[v * 2], pts[v * 2 + 1], pts[w * 2], pts[w * 2 + 1]);
      if (Math.abs(area) < 1e-12) continue;
      const X = (pts[u * 2] + pts[v * 2] + pts[w * 2]) / 3, Y = (pts[u * 2 + 1] + pts[v * 2 + 1] + pts[w * 2 + 1]) / 3;
      // Outside the triangle's own outline (it bends a millimetre through the points on it).
      let inside = false; for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) { const ax = pts[outline[i] * 2], ay = pts[outline[i] * 2 + 1], ex = pts[outline[j] * 2], ey = pts[outline[j] * 2 + 1]; if (ay > Y !== ey > Y && X < (ex - ax) * (Y - ay) / (ey - ay) + ax) inside = !inside; }
      if (!inside || ownerAt(t, X, Y, zAt(t, X, Y))) continue;
      const vs: number[] = [];
      for (const i of area > 0 ? [u, v, w] : [u, w, v]) { const px1 = pts[i * 2], py1 = pts[i * 2 + 1], f = cross(px1, py1, cx[1], cy[1], cx[2], cy[2]) / det, g = cross(px1, py1, cx[2], cy[2], cx[0], cy[0]) / det, Z = f * z[a] + g * z[b] + (1 - f - g) * z[c]; vs.push(px1, py1, Z, f, g); offer(px1, py1, Z, P); }
      made.push({ li, t, v: vs }); kept++;
    }
    if (kept) stats.cut++; else stats.dropped++;
  }
  phase('cut');

  // 3. One height per place and level: the highest owner's. 4. The points on every open edge.
  // An owner's outline is offered its own height along it too, where only the lower surface has a point.
  const best2 = new Float64Array(made.length * 3);
  made.forEach((m, mi) => { for (let k = 0; k < 15; k += 5) {
    const X = m.v[k], Y = m.v[k + 1], l = heights.get(at(X, Y)); let Z = m.v[k + 2], best = prio[m.t];
    tris.some(X, Y, o => { if (prio[o] > best && m.li !== WATER && holds(o, X, Y)) { const q = zAt(o, X, Y); if (Math.abs(q - m.v[k + 2]) <= WELD_M) { best = prio[o]; Z = q; } } return false; });
    // Or it lies on the outline of one, a rounding outside it.
    if (m.li !== WATER) rims.some(X, Y, i => {
      const e = rim[i], o = e / 3 | 0; if (prio[o] <= best) return false; const p = T[e], q = T[o * 3 + (e + 1) % 3], dx = x[q] - x[p], dy = y[q] - y[p], l2 = dx * dx + dy * dy, f = ((X - x[p]) * dx + (Y - y[p]) * dy) / l2;
      if (f < 0 || f > 1 || Math.abs(dx * (Y - y[p]) - dy * (X - x[p])) > TOL * Math.sqrt(l2)) return false;
      const Z2 = z[p] + (z[q] - z[p]) * f; if (Math.abs(Z2 - m.v[k + 2]) <= WELD_M) { best = prio[o]; Z = Z2; } return false;
    });
    const h = l?.find(q => Math.abs(q.z - m.v[k + 2]) <= WELD_M); if (h && h.prio > best) Z = h.z; else if (h && best > h.prio) { h.z = Z; h.prio = best; }
    m.v[k + 2] = Z; best2[mi * 3 + k / 5] = best;
  } });
  // Again, now that every owner has spoken: the same place gets the same height whoever asked first.
  heights.clear(); made.forEach((m, mi) => { for (let k = 0; k < 15; k += 5) offer(m.v[k], m.v[k + 1], m.v[k + 2], best2[mi * 3 + k / 5]); });
  for (const m of made) for (let k = 0; k < 15; k += 5) { const h = heights.get(at(m.v[k], m.v[k + 1]))!.find(q => Math.abs(q.z - m.v[k + 2]) <= WELD_M); if (h) m.v[k + 2] = h.z; }
  phase('heights');
  const edges = new Map<string, number>(), ek = (v: number[], i: number) => `${at(v[i], v[i + 1])}:${Math.round(v[i + 2] * 200)}`;
  made.forEach((m, mi) => { for (let e = 0; e < 3; e++) { const i = ek(m.v, e * 5), j = ek(m.v, (e + 1) % 3 * 5), k = `${m.li} ${i < j ? `${i} ${j}` : `${j} ${i}`}`; edges.set(k, edges.has(k) ? -1 : mi * 3 + e); } });
  const open = new Map<number, number>(); for (const e of edges.values()) if (e >= 0) open.set(e / 3 | 0, (open.get(e / 3 | 0) ?? 0) | 1 << e % 3);
  const posts: number[] = [], known = new Map<number, number[]>(); for (const [mi] of open) for (let k = 0; k < 15; k += 5) { const v = made[mi].v, h = at(v[k], v[k + 1]), l = known.get(h); if (l?.some(q => Math.abs(q - v[k + 2]) < 1e-4)) continue; if (l) l.push(v[k + 2]); else known.set(h, [v[k + 2]]); posts.push(v[k], v[k + 1], v[k + 2]); }
  const postGrid = new Grid(X0, Y0, W, H, posts.length / 3, (i, o) => { o[0] = o[2] = posts[i * 3]; o[1] = o[3] = posts[i * 3 + 1]; return true; });
  const faces: { li: number; t: number; v: number[] }[] = [];
  made.forEach((m, mi) => {
    const mask = open.get(mi); if (!mask) { faces.push(m); return; }
    // Fans, one edge at a time: the first edge's pieces each keep one of the others whole.
    let queue: { v: number[]; mask: number }[] = [{ v: m.v, mask }];
    for (let e = 0; e < 3; e++) {
      if (!(mask >> e & 1)) continue;
      const i = e * 5, j = (e + 1) % 3 * 5, ax = m.v[i], ay = m.v[i + 1], dx = m.v[j] - ax, dy = m.v[j + 1] - ay, l = Math.hypot(dx, dy), on: [number, number[]][] = [], z0 = m.v[i + 2], z1 = m.v[j + 2];
      if (l < 2 * TOL) continue;
      postGrid.each(Math.min(ax, ax + dx) - TOL, Math.min(ay, ay + dy) - TOL, Math.max(ax, ax + dx) + TOL, Math.max(ay, ay + dy) + TOL, k => {
        const X = posts[k * 3], Y = posts[k * 3 + 1], f = ((X - ax) * dx + (Y - ay) * dy) / (l * l); if (f * l < TOL / 2 || (1 - f) * l < TOL / 2 || Math.abs(dx * (Y - ay) - dy * (X - ax)) / l > TOL) return;
        const Z = posts[k * 3 + 2], own = z0 + (z1 - z0) * f; if (Math.abs(Z - own) > WELD_M || on.some(o => o[1][0] === X && o[1][1] === Y)) return;
        on.push([f, [X, Y, Z, m.v[i + 3] + (m.v[j + 3] - m.v[i + 3]) * f, m.v[i + 4] + (m.v[j + 4] - m.v[i + 4]) * f]]);
      });
      if (!on.length) continue;
      on.sort((p, q) => p[0] - q[0]); stats.welded += on.length;
      // The piece that still has this whole edge.
      const A = m.v.slice(i, i + 5), B = m.v.slice(j, j + 5), same = (p: number[], o: number, q: number[]) => p[o] === q[0] && p[o + 1] === q[1];
      const next: typeof queue = [];
      for (const q of queue) {
        const s = [0, 5, 10].find(o => same(q.v, o, A) && same(q.v, (o + 5) % 15, B)); if (s === undefined) { next.push(q); continue; }
        const C = q.v.slice((s + 10) % 15, (s + 10) % 15 + 5), chain = [A, ...on.map(o => o[1]), B];
        for (let k = 1; k < chain.length; k++) next.push({ v: [...chain[k - 1], ...chain[k], ...C], mask: 0 });
      }
      queue = next;
    }
    for (const q of queue) faces.push({ li: m.li, t: m.t, v: q.v });
  });
  phase('weld');

  // Back into meshes, the other attributes from the source triangle.
  const per: number[][] = names.map(() => []); faces.forEach((f, i) => per[f.li].push(i));
  names.forEach((name, li) => {
    const m = layers[name]!, up = upright[li], pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], look: number[] = [], ix: number[] = [], known = new Map<string, number>();
    const attr = (src: ArrayLike<number>, n: number, dst: number[], a: number, b: number, c: number, f: number, g: number, whole: boolean) => { for (let k = 0; k < n; k++) dst.push(whole ? (f >= g && f >= 1 - f - g ? src[a * n + k] : g >= 1 - f - g ? src[b * n + k] : src[c * n + k]) : f * src[a * n + k] + g * src[b * n + k] + (1 - f - g) * src[c * n + k]); };
    const lookN = m.look ? m.look.length / (m.positions.length / 3) : 0;
    const put = (X: number, Y: number, Z: number, a: number, b: number, c: number, f: number, g: number, tag: number): number => {
      const s = pos.length, n: number[] = []; attr(m.normals, 3, n, a, b, c, f, g, false); const h = Math.hypot(n[0], n[1], n[2]) || 1, u: number[] = []; attr(m.uvs, 2, u, a, b, c, f, g, false);
      const k = `${X} ${Y} ${Z.toFixed(4)} ${u[0].toFixed(3)} ${u[1].toFixed(3)} ${(n[2] / h).toFixed(1)} ${tag}`, was = known.get(k); if (was !== undefined) return was;
      pos.push(X, Y, Z); nor.push(n[0] / h, n[1] / h, n[2] / h); uv.push(u[0], u[1]); if (m.colors) attr(m.colors, 3, col, a, b, c, f, g, false); if (lookN) attr(m.look!, lookN, look, a, b, c, f, g, true);
      known.set(k, s / 3); return s / 3;
    };
    for (const i of per[li]) {
      const { t, v } = faces[i], s = source[t], a = T[t * 3] - base[li], b = T[t * 3 + 1] - base[li], c = T[t * 3 + 2] - base[li], q = [0, 5, 10].map(o => put(v[o], v[o + 1], v[o + 2], a, b, c, v[o + 3], v[o + 4], 0));
      void s; if (q[0] !== q[1] && q[1] !== q[2] && q[2] !== q[0]) ix.push(...q);
    }
    for (let k = 0; k < up.length; k++) { const v = up[k], g = base[li] + v; ix.push(put(x[g], y[g], z[g], v, v, v, 1, 0, 1)); }
    out[name] = { positions: Float32Array.from(pos), normals: Float32Array.from(nor), uvs: Float32Array.from(uv), indices: Uint32Array.from(ix), ...(m.colors ? { colors: Float32Array.from(col) } : {}), ...(m.look ? { look: Uint8Array.from(look) } : {}) };
  });
  phase('write'); stats.ms = Date.now() - t0;
  return { layers: out, stats };
}

/** A face hangs this far below what it stands on, metres: relief between two asked places does not open its foot. */
const FACE_FOOT_M = 0.04;
/** A slit between two surfaces up to this wide is filled by its rim, metres; a wider one is a hole with a cause of its own. */
const SLIT_M = 0.6;
/** A strip runs on this far under its neighbour, so that the owner's outline cuts it, metres. */
const SLIT_LAP_M = 0.03;
/** Rules 2 and 3: a strip over every slit, and a face of the upper surface's own material under every edge that stands open over its neighbour. */
export function closeSteps(layers: Partial<Record<GroundLayer, PackedMesh>>, rect: readonly [number, number, number, number], o: Pick<ValidateOptions, 'mask'>, what: 'slits' | 'all' = 'all'): { layers: Partial<Record<GroundLayer, PackedMesh>>; faces: number } {
  const by = new Map<GroundLayer, (OpenStep & { d: number })[]>(); let faces = 0;
  /** How far past the edge the next surface starts, and its height there. */
  const across = slitFinder(layers);
  validateGround(layers, rect, { mask: o.mask, onStep: s => {
    let d = 0, below = s.below;
    if (below === below && what === 'slits') return;
    if (below !== below) { const q = across((s.ax + s.bx) / 2, (s.ay + s.by) / 2, (s.az + s.bz) / 2, s.ox, s.oy); if (!q) return; d = q.d + SLIT_LAP_M; below = q.z; }
    const l = by.get(s.layer), t = { ...s, d, below }; if (l) l.push(t); else by.set(s.layer, [t]); faces++;
  } });
  const out = { ...layers };
  for (const [name, list] of by) {
    const m = layers[name]!, n = m.positions.length / 3, add = list.length * 4, grow = <T extends Float32Array | Uint8Array>(a: T, size: number): T => { const b = new (a.constructor as new (n: number) => T)(a.length + add * size); b.set(a); return b; };
    const positions = grow(m.positions, 3), normals = grow(m.normals, 3), uvs = grow(m.uvs, 2), colors = m.colors && grow(m.colors, 3), lookN = m.look ? m.look.length / n : 0, look = m.look && grow(m.look, lookN), indices = new Uint32Array(m.indices.length + list.length * 6); indices.set(m.indices);
    list.forEach((s, i) => {
      const v = n + i * 4, foot = s.d ? s.below : s.below - FACE_FOOT_M, ux = s.ox * s.d, uy = s.oy * s.d, len = Math.hypot(s.bx - s.ax, s.by - s.ay), c = s.corner;
      positions.set([s.ax, s.ay, s.az, s.bx, s.by, s.bz, s.bx + ux, s.by + uy, foot, s.ax + ux, s.ay + uy, foot], v * 3);
      for (let k = 0; k < 4; k++) {
        normals.set(s.d ? [0, 0, 1] : [s.ox, s.oy, 0], (v + k) * 3); uvs.set([m.uvs[c * 2] + (k === 1 || k === 2 ? len : 0), m.uvs[c * 2 + 1] + (k > 1 ? s.az - foot : 0)], (v + k) * 2);
        if (colors) for (let q = 0; q < 3; q++) colors[(v + k) * 3 + q] = m.colors![c * 3 + q];
        if (look) for (let q = 0; q < lookN; q++) look[(v + k) * lookN + q] = m.look![c * lookN + q];
      }
      // Counter-clockwise as seen from outside.
      const out1 = (s.bx - s.ax) * s.oy - (s.by - s.ay) * s.ox < 0;
      indices.set(out1 ? [v, v + 3, v + 2, v, v + 2, v + 1] : [v, v + 2, v + 3, v, v + 1, v + 2], m.indices.length + i * 6);
    });
    out[name] = { positions, normals, uvs, indices, ...(colors ? { colors } : {}), ...(look ? { look } : {}) };
  }
  return { layers: out, faces };
}

function slitFinder(layers: Partial<Record<GroundLayer, PackedMesh>>): (x: number, y: number, z: number, ox: number, oy: number) => { d: number; z: number } | null {
  const S = 2, cells = new Map<number, number[]>(), T: number[] = [], key = (i: number, j: number) => (i + 2 ** 20) * 2 ** 21 + j + 2 ** 20;
  for (const l of [...GROUND_SURFACES, 'kerb', 'quay'] as GroundLayer[]) {
    const m = l === 'water' ? undefined : layers[l]; if (!m) continue; const p = m.positions, ix = m.indices;
    for (let t = 0; t < ix.length; t += 3) {
      const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, s = cross(p[a], p[a + 1], p[b], p[b + 1], p[c], p[c + 1]); if (Math.abs(s) < 1e-7) continue;
      const n = T.length; T.push(p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[c], p[c + 1], p[c + 2]);
      for (let i = Math.floor(Math.min(p[a], p[b], p[c]) / S), i1 = Math.floor(Math.max(p[a], p[b], p[c]) / S); i <= i1; i++) for (let j = Math.floor(Math.min(p[a + 1], p[b + 1], p[c + 1]) / S), j1 = Math.floor(Math.max(p[a + 1], p[b + 1], p[c + 1]) / S); j <= j1; j++) { const k = key(i, j), q = cells.get(k); if (q) q.push(n); else cells.set(k, [n]); }
    }
  }
  return (x, y, z, ox, oy) => {
    for (let d = 0.02; d <= SLIT_M; d += 0.02) {
      const X = x + ox * d, Y = y + oy * d; let best = NaN;
      for (const n of cells.get(key(Math.floor(X / S), Math.floor(Y / S))) ?? []) {
        const s = cross(T[n], T[n + 1], T[n + 3], T[n + 4], T[n + 6], T[n + 7]), u = cross(X, Y, T[n + 3], T[n + 4], T[n + 6], T[n + 7]) / s, v = cross(X, Y, T[n + 6], T[n + 7], T[n], T[n + 1]) / s; if (u < 0 || v < 0 || u + v > 1) continue;
        const q = u * T[n + 2] + v * T[n + 5] + (1 - u - v) * T[n + 8]; if (Math.abs(q - z) < LEVEL_M && !(Math.abs(q - z) >= Math.abs(best - z))) best = q;
      }
      if (best === best) return { d, z: best };
    }
    return null;
  };
}
