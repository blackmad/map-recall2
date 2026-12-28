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
import type { GroundLayer, GroundMask, PackedMesh } from './groundCell.js';
import { DRAW_RANK, SURFACE_RANK } from './layerRanks.js';
import { BoxGrid, Floats, Ints, Keys, Pairs, Singles } from './typedTables.js';
import { flipThin } from './flipThin.js';
import { GROUND_SURFACES, LEVEL_M, PAVED, TriGrid, validateGround, type OpenStep, type ValidateOptions } from './groundValidator.js';

/** Two surfaces that meet closer in height than this meet at one height, metres: over a drape's lift, under a kerb. */
export const WELD_M = 0.03;
/** Corners closer together than this are one corner: the survey's pieces miss each other by a few millimetres, metres. */
const JOIN_M = 0.012;
/** Land goes from under anything up to this high over it, metres: nobody sees it there (a railway's ballast bed). */
const LAND_UNDER_M = 1;
/** Points per metre of the grid: a float holds them exactly up to 16 km from the origin. */
const Q = 256;
/** A piece that stands this far over a better-ranked one, over TOP_SHARE of where they overlap, was laid on it: a flower bed on a square, metres. */
const TOP_M = 0.03, TOP_SHARE = 0.7;
/** The bridge slab lies under whatever is laid on it, and over the greens and the land; a quay's coping over all that ends at it. */
const rankOf = (l: GroundLayer): number => (l === 'water' ? -1 : l === 'deckTop' ? 2.5 : l === 'quay' ? 9 : SURFACE_RANK[l] ?? { turf: 2.1, clay: 2.1, pond: 2.05 }[l as string] ?? 5);
/** Who owns a point, lowest first. Water is one sheet of its own: it lies on under banks and low decks, where the shader's shore line ends it, and only water covers water. */
let ranked: readonly GroundLayer[] | undefined;
export const ownerOrder = (): readonly GroundLayer[] => ranked ??= [...GROUND_SURFACES, 'quay' as const].map((l, i) => ({ l, i })).sort((a, b) => rankOf(a.l) - rankOf(b.l) || (DRAW_RANK[a.l] ?? 0) - (DRAW_RANK[b.l] ?? 0) || a.i - b.i).map(o => o.l);

export interface ResolveStats { triangles: number; dropped: number; cut: number; failed: number; welded: number; /** Pieces that own by lying on top. */ raised: number; ms: number; phases: Record<string, number> }

const G = 2, cross = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number): number => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);

export function resolveGround(layers: Partial<Record<GroundLayer, PackedMesh>>): { layers: Partial<Record<GroundLayer, PackedMesh>>; stats: ResolveStats } {
  const t0 = Date.now(), phases: Record<string, number> = {}; let tp = t0; const phase = (n: string) => { const t = Date.now(); phases[n] = t - tp; tp = t; };
  const names = ownerOrder().filter(l => layers[l]?.indices.length), out: Partial<Record<GroundLayer, PackedMesh>> = { ...layers };
  const stats: ResolveStats = { triangles: 0, dropped: 0, cut: 0, failed: 0, welded: 0, raised: 0, ms: 0, phases };
  if (!names.length) return { layers: out, stats };

  // 1. The places of the map that corners stand on, each once, `head` the first of its heights below.
  let X0 = Infinity, Y0 = Infinity, X1 = -Infinity, Y1 = -Infinity, corners = 0;
  for (const l of names) { const p = layers[l]!.positions; corners += p.length / 3; for (let v = 0; v < p.length; v += 3) { if (p[v] < X0) X0 = p[v]; if (p[v] > X1) X1 = p[v]; if (p[v + 1] < Y0) Y0 = p[v + 1]; if (p[v + 1] > Y1) Y1 = p[v + 1]; } }
  X0 = Math.floor(X0) - 1; Y0 = Math.floor(Y0) - 1;
  const PX = new Floats(corners), PY = new Floats(corners), head = new Ints(corners), linked = new Ints(corners), exact = new Keys(corners), near = new Keys(corners), J = JOIN_M * JOIN_M;
  /** The place for (X, Y): one already there within JOIN_M, else a new one on the grid. */
  const place = (x: number, y: number): number => {
    const qx = Math.round((x - X0) * Q), qy = Math.round((y - Y0) * Q), k = qx * 2 ** 24 + qy, was = exact.get(k); if (was >= 0) return was;
    const X = X0 + qx / Q, Y = Y0 + qy / Q, i = Math.floor((X - X0) / JOIN_M) + 1, j = Math.floor((Y - Y0) / JOIN_M) + 1; let best = -1, bd = J;
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (let p = near.get(a * 2 ** 24 + b); p >= 0; p = linked.a[p]) { const d = (PX.a[p] - X) ** 2 + (PY.a[p] - Y) ** 2; if (d < bd) { bd = d; best = p; } }
    if (best < 0) { best = PX.n; PX.push(X); PY.push(Y); head.push(-1); const c = i * 2 ** 24 + j; linked.push(near.get(c)); near.set(c, best); }
    exact.set(k, best); return best;
  };
  const base: number[] = []; { let b = 0; for (const l of names) { base.push(b); b += layers[l]!.positions.length / 3; } }
  const VP = new Int32Array(corners), z = new Float64Array(corners), upright: number[][] = names.map(() => []), tri = new Ints(corners * 3), own = new Ints(corners);
  // The owners first, so the lower surfaces come to them.
  for (let li = names.length - 1; li >= 0; li--) { const p = layers[names[li]]!.positions, b = base[li]; for (let v = 0, n = p.length / 3; v < n; v++) { VP[b + v] = place(p[v * 3], p[v * 3 + 1]); z[b + v] = p[v * 3 + 2]; } }
  // The flat triangles. Uprights stay as they are.
  names.forEach((name, li) => {
    const { positions: p, indices: ix } = layers[name]!, b = base[li];
    for (let t = 0; t < ix.length; t += 3) {
      const A = ix[t] * 3, B = ix[t + 1] * 3, C = ix[t + 2] * 3, ux = p[B] - p[A], uy = p[B + 1] - p[A + 1], uz = p[B + 2] - p[A + 2], wx = p[C] - p[A], wy = p[C + 1] - p[A + 1], wz = p[C + 2] - p[A + 2], nz = ux * wy - uy * wx;
      if (Math.abs(nz) < 1e-9 || nz * nz < 0.04 * ((uy * wz - uz * wy) ** 2 + (uz * wx - ux * wz) ** 2 + nz * nz)) { upright[li].push(ix[t], ix[t + 1], ix[t + 2]); continue; }
      const a = b + ix[t], c = b + ix[t + 1], d = b + ix[t + 2], s = cross(PX.a[VP[a]], PY.a[VP[a]], PX.a[VP[c]], PY.a[VP[c]], PX.a[VP[d]], PY.a[VP[d]]);
      if (Math.abs(s) < 1e-9) continue;
      // Counter-clockwise always: the few that were not lie face down.
      tri.push(a); if (s > 0) { tri.push(c); tri.push(d); } else { tri.push(d); tri.push(c); } own.push(li);
    }
  });
  const nT = own.n, T = tri.a, O = own.a, nV = corners, x = new Float64Array(nV), y = new Float64Array(nV); for (let v = 0; v < nV; v++) { x[v] = PX.a[VP[v]]; y[v] = PY.a[VP[v]]; }
  const W = Math.ceil((X1 - X0) / G) + 2, H = Math.ceil((Y1 - Y0) / G) + 2;
  stats.triangles = nT; phase('read');

  // The outlines: the edges without a triangle on their other side. Pieces of one layer that overlap have an order too: the later one owns.
  const ids = new Keys(nV), id = new Int32Array(nV), prio = new Float64Array(nT); names.forEach((_, li) => { const end = li + 1 < base.length ? base[li + 1] : nV; for (let v = base[li]; v < end; v++) id[v] = ids.id((VP[v] * 2048 + (Math.round(z[v] * 100) & 2047)) * 64 + li); });
  // A piece: triangles that lie on either side of a shared edge. (Two features that only touch are two pieces: they may overlap.)
  const N = ids.size, half = new Pairs(N, nT * 3), root = new Int32Array(nT), other = new Int32Array(nT * 3), find = (v: number): number => { while (root[v] !== v) v = root[v] = root[root[v]]; return v; }, after = (e: number) => (e % 3 === 2 ? e - 2 : e + 1);
  for (let t = 0; t < nT; t++) root[t] = t;
  for (let e = 0; e < nT * 3; e++) { const n = half.size, i = half.at(id[T[e]], id[T[after(e)]]); half.value[i] = i === n ? e : -2; }
  // A road that dives under a deck's top at its end is on its way down: that stretch goes under the top, which else would open there.
  const DECK = names.indexOf('deckTop'), dives = new Uint8Array(nT);
  if (DECK >= 0) for (let t = 0; t < nT; t++) {
    if (rankOf(names[O[t]]) <= rankOf('deckTop')) continue;
    const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2], ux = x[b] - x[a], uy = y[b] - y[a], uz = z[b] - z[a], wx = x[c] - x[a], wy = y[c] - y[a], wz = z[c] - z[a], nz = ux * wy - uy * wx;
    if (Math.max(0, uz, wz) - Math.min(0, uz, wz) > DIVE_M && Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz) > DIVE_SLOPE * nz) dives[t] = 1;
  }
  /** Whether the lowest corner of the steep piece `t` lies under the plane of the deck piece `d`: a road that falls and stays over the top is a road. */
  const under = (t: number, d: number): boolean => {
    let v = T[t * 3]; for (const w of [T[t * 3 + 1], T[t * 3 + 2]]) if (z[w] < z[v]) v = w;
    const a = T[d * 3], b = T[d * 3 + 1], c = T[d * 3 + 2], two = cross(x[a], y[a], x[b], y[b], x[c], y[c]);
    return z[v] < (cross(x[b], y[b], x[c], y[c], x[v], y[v]) * z[a] + cross(x[c], y[c], x[a], y[a], x[v], y[v]) * z[b] + cross(x[a], y[a], x[b], y[b], x[v], y[v]) * z[c]) / two;
  };
  const owns = (o: number, t: number): boolean => (O[t] === DECK && dives[o] && under(o, t) ? false : dives[t] && O[o] === DECK && under(t, o) ? true : prio[o] > prio[t]);
  let rimN = 0;
  /** The line in a road where it starts to dive: an outline to the deck's top alone. */
  const brink = (e: number): boolean => other[e] >= 0 && !dives[e / 3 | 0] && !!dives[other[e] / 3 | 0];
  for (let e = 0; e < nT * 3; e++) {
    const a = id[T[e]], b = id[T[after(e)]], h = half.find(b, a), o = h < 0 ? -1 : half.value[h]; other[e] = o; if (o < 0) { rimN++; continue; }
    if (half.value[half.find(a, b)] !== e) continue; const p = find(e / 3 | 0), q = find(o / 3 | 0); if (p !== q) root[Math.max(p, q)] = Math.min(p, q);
  }
  for (let t = 0; t < nT; t++) prio[t] = O[t] * 2 ** 26 + find(t);
  for (let e = 0; e < nT * 3; e++) if (brink(e)) rimN++;
  const rim = new Int32Array(rimN), rimBox = new Float64Array(rimN * 4), rimP = new Int32Array(rimN), rimQ = new Int32Array(rimN); rimN = 0;
  for (let e = 0; e < nT * 3; e++) if (other[e] < 0 || brink(e)) { const p = T[e], q = T[after(e)], i = rimN++; rim[i] = e; rimP[i] = p; rimQ[i] = q; rimBox[i * 4] = Math.min(x[p], x[q]); rimBox[i * 4 + 1] = Math.min(y[p], y[q]); rimBox[i * 4 + 2] = Math.max(x[p], x[q]); rimBox[i * 4 + 3] = Math.max(y[p], y[q]); }
  phase('outlines');

  const WATER = names.indexOf('water'), levelOf = Float64Array.from(names, n => (n === 'land' ? LAND_UNDER_M : LEVEL_M)), boxes = new Float64Array(nT * 4);
  for (let t = 0; t < nT; t++) { const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2]; boxes[t * 4] = Math.min(x[a], x[b], x[c]); boxes[t * 4 + 1] = Math.min(y[a], y[b], y[c]); boxes[t * 4 + 2] = Math.max(x[a], x[b], x[c]); boxes[t * 4 + 3] = Math.max(y[a], y[b], y[c]); }
  const tris = new BoxGrid(X0, Y0, W, H, G, boxes, nT), rims = new BoxGrid(X0, Y0, W, H, G, rimBox, rimN);
  const zAt = (t: number, X: number, Y: number): number => { const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2], d = cross(x[a], y[a], x[b], y[b], x[c], y[c]), u = cross(X, Y, x[b], y[b], x[c], y[c]) / d, v = cross(X, Y, x[c], y[c], x[a], y[a]) / d; return u * z[a] + v * z[b] + (1 - u - v) * z[c]; };
  const holds = (t: number, X: number, Y: number): boolean => {
    const o = t * 4; if (X < boxes[o] || X > boxes[o + 2] || Y < boxes[o + 1] || Y > boxes[o + 3]) return false;
    const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2]; return cross(x[a], y[a], x[b], y[b], X, Y) >= -1e-9 && cross(x[b], y[b], x[c], y[c], X, Y) >= -1e-9 && cross(x[c], y[c], x[a], y[a], X, Y) >= -1e-9;
  };
  // What was laid on a better-ranked surface owns it there. Not land and bare earth: they come through a street by accident.
  {
    const over = new Map<number, { all: number; up: number; top: number }>(), low = new Set([names.indexOf('land'), names.indexOf('bare'), WATER]);
    const met = (t: number, best: number, m2: number, dz: number): void => { let s = over.get(prio[t]); if (!s) over.set(prio[t], s = { all: 0, up: 0, top: 0 }); s.all += m2; if (dz > TOP_M) { s.up += m2; s.top = Math.max(s.top, prio[best]); } };
    // Asked in the middle of every triangle, for it against the best one there and for all that lie under its rank there: a large bed's few middles miss the narrow strips it covers.
    for (let t = 0; t < nT; t++) {
      const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2], X = (x[a] + x[b] + x[c]) / 3, Y = (y[a] + y[b] + y[c]) / 3, Z = (z[a] + z[b] + z[c]) / 3, m2 = cross(x[a], y[a], x[b], y[b], x[c], y[c]) / 2, k = tris.square(X, Y); let hit = -1, hz = 0;
      for (let i = tris.start[k], e = tris.start[k + 1]; i < e; i++) {
        const o = tris.items[i]; if (prio[o] === prio[t] || !holds(o, X, Y)) continue;
        const q = zAt(o, X, Y); if (Math.abs(q - Z) >= LEVEL_M) continue;
        if (prio[o] < prio[t]) { if (!low.has(O[o]) && O[t] !== WATER) met(o, t, m2, q - Z); } else if (hit < 0 || prio[o] > prio[hit]) { hit = o; hz = q; }
      }
      if (hit >= 0 && !low.has(O[t])) met(t, hit, m2, Z - hz);
    }
    const raised = new Map<number, number>(); for (const [p, s] of over) if (s.up > TOP_SHARE * s.all) raised.set(p, s.top + 0.25 + (p % 2 ** 20) / 2 ** 21);
    if (raised.size) for (let t = 0; t < nT; t++) { const p = raised.get(prio[t]); if (p !== undefined) prio[t] = p; }
    stats.raised = raised.size;
  }
  const ownerAt = (t: number, X: number, Y: number, Z: number): boolean => {
    const k = tris.square(X, Y), P = prio[t], water = O[t] === WATER, level = levelOf[O[t]];
    for (let i = tris.start[k], e = tris.start[k + 1]; i < e; i++) { const o = tris.items[i]; if (owns(o, t) && (!water || O[o] === WATER) && holds(o, X, Y) && Math.abs(zAt(o, X, Y) - Z) < level) return true; }
    return false;
  };
  phase('grid');

  // 2. Each triangle against the outlines of its owners.
  /** What is left: per piece its triangle, per corner the place, the height, and the weights of the triangle's first two corners. */
  const mT = new Ints(nT * 2), mP = new Ints(nT * 6), mZ = new Singles(nT * 6), mF = new Singles(nT * 6), mG = new Singles(nT * 6), put = (p: number, Z: number, f: number, g: number): void => { mP.push(p); mZ.push(Z); mF.push(f); mG.push(g); };
  /** The heights offered at each place, and the owner who set each. */
  const hZ = new Singles(corners), hP = new Floats(corners), hNext = new Ints(corners);
  const heightAt = (p: number, Z: number): number => { let h = head.a[p]; while (h >= 0 && Math.abs(hZ.a[h] - Z) > WELD_M) h = hNext.a[h]; return h; };
  const offer = (p: number, Z: number, by: number): void => { const h = heightAt(p, Z); if (h < 0) { hNext.push(head.a[p]); head.a[p] = hZ.n; hZ.push(Z); hP.push(by); } else if (by > hP.a[h]) { hZ.a[h] = Z; hP.a[h] = by; } };
  const TOL = JOIN_M * 1.2, stamp = new Int32Array(rimN).fill(-1), crossing: number[] = [];
  for (let t = 0; t < nT; t++) {
    const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2], ax = x[a], ay = y[a], bx = x[b], by = y[b], cx = x[c], cy = y[c], x0 = boxes[t * 4], y0 = boxes[t * 4 + 1], x1 = boxes[t * 4 + 2], y1 = boxes[t * 4 + 3], li = O[t], P = dives[t] ? DECK * 2 ** 26 - 1 : prio[t], water = li === WATER, level = levelOf[li];
    // The owners' outlines that run through it, each from s to f of its length.
    crossing.length = 0;
    for (let r = rims.row(y0), r1 = rims.row(y1), ca = rims.col(x0), cb = rims.col(x1); r <= r1; r++) for (let i = rims.start[r * W + ca], e = rims.start[r * W + cb + 1]; i < e; i++) {
      const m = rims.items[i]; if (stamp[m] === t) continue; stamp[m] = t; const o = rim[m] / 3 | 0;
      if (!owns(o, t) || li !== DECK && brink(rim[m]) || water && O[o] !== WATER || rimBox[m * 4 + 2] < x0 || rimBox[m * 4] > x1 || rimBox[m * 4 + 3] < y0 || rimBox[m * 4 + 1] > y1) continue;
      const p = rimP[m], q = rimQ[m], xp = x[p], yp = y[p], dx = x[q] - xp, dy = y[q] - yp; let s = 0, f = 1;
      for (let k = 0; k < 3 && s < f; k++) {
        const d0 = k === 0 ? cross(ax, ay, bx, by, xp, yp) : k === 1 ? cross(bx, by, cx, cy, xp, yp) : cross(cx, cy, ax, ay, xp, yp), d1 = k === 0 ? cross(ax, ay, bx, by, x[q], y[q]) : k === 1 ? cross(bx, by, cx, cy, x[q], y[q]) : cross(cx, cy, ax, ay, x[q], y[q]);
        if (d0 < 0 && d1 < 0) { s = 1; f = 0; } else if (d0 < 0) s = Math.max(s, d0 / (d0 - d1)); else if (d1 < 0) f = Math.min(f, d0 / (d0 - d1));
      }
      if (!(f - s > 1e-9)) continue;
      const h = (s + f) / 2; if (Math.abs(z[p] + (z[q] - z[p]) * h - zAt(t, xp + dx * h, yp + dy * h)) >= level) continue;
      crossing.push(m, s, f);
    }
    const at: number[] = [VP[a], VP[b], VP[c]], pts: number[] = [ax, ay, bx, by, cx, cy], add = (X: number, Y: number): number => { const p = place(X, Y), was = at.indexOf(p); if (was >= 0) return was; at.push(p); pts.push(PX.a[p], PY.a[p]); return at.length - 1; };
    const segs: [number, number][] = [];
    // One that runs along a side of the triangle, corner to corner, cuts nothing.
    for (let k = 0; k < crossing.length; k += 3) { const p = rimP[crossing[k]], q = rimQ[crossing[k]], s = crossing[k + 1], f = crossing[k + 2], dx = x[q] - x[p], dy = y[q] - y[p], i = add(x[p] + dx * s, y[p] + dy * s), j = add(x[p] + dx * f, y[p] + dy * f); if (i !== j && (i > 2 || j > 2)) segs.push([i, j]); }
    if (!segs.length && at.length === 3) {
      if (ownerAt(t, (ax + bx + cx) / 3, (ay + by + cy) / 3, (z[a] + z[b] + z[c]) / 3)) { stats.dropped++; continue; }
      mT.push(t); put(VP[a], z[a], 1, 0); put(VP[b], z[b], 0, 1); put(VP[c], z[c], 0, 0);
      offer(VP[a], z[a], P); offer(VP[b], z[b], P); offer(VP[c], z[c], P);
      continue;
    }
    const det = cross(ax, ay, bx, by, cx, cy); let kept = 0;
    /** One piece of it, unless an owner has the place. */
    const piece = (u: number, v: number, w: number, area: number): void => {
      const X = (pts[u * 2] + pts[v * 2] + pts[w * 2]) / 3, Y = (pts[u * 2 + 1] + pts[v * 2 + 1] + pts[w * 2 + 1]) / 3; if (ownerAt(t, X, Y, zAt(t, X, Y))) return;
      mT.push(t); kept++;
      for (let q = 0; q < 3; q++) { const i = q === 0 ? u : (q === 1) === (area > 0) ? v : w, X2 = pts[i * 2], Y2 = pts[i * 2 + 1], f = cross(X2, Y2, bx, by, cx, cy) / det, g = cross(X2, Y2, cx, cy, ax, ay) / det, Z = f * z[a] + g * z[b] + (1 - f - g) * z[c]; put(at[i], Z, f, g); offer(at[i], Z, P); }
    };
    // One line from side to side, the usual case: the corners and its ends in order, a fan on either side of it.
    if (segs.length === 1) {
      const [i, j] = segs[0], loop: number[] = []; let on = 0;
      for (let e = 0; e < 3; e++) {
        const g = (e + 1) % 3, dx = pts[g * 2] - pts[e * 2], dy = pts[g * 2 + 1] - pts[e * 2 + 1], off = TOL * Math.sqrt(dx * dx + dy * dy), along = (k: number): number => { if (k < 3 || Math.abs(dx * (pts[k * 2 + 1] - pts[e * 2 + 1]) - dy * (pts[k * 2] - pts[e * 2])) >= off) return -1; const f = ((pts[k * 2] - pts[e * 2]) * dx + (pts[k * 2 + 1] - pts[e * 2 + 1]) * dy) / (dx * dx + dy * dy); return f > 0 && f < 1 ? f : -1; };
        loop.push(e); const fi = along(i), fj = along(j); if (fi >= 0 && fj >= 0) { on = -9; break; } if (fi >= 0) { loop.push(i); on++; } if (fj >= 0) { loop.push(j); on++; }
      }
      if (on === (i > 2 ? 1 : 0) + (j > 2 ? 1 : 0) && loop.length === at.length) {
        const n = loop.length, fan = (from: number, to: number): void => { const p = loop.indexOf(from), m = (loop.indexOf(to) - p + n) % n; for (let k = 1; k < m; k++) { const v = loop[(p + k) % n], w = loop[(p + k + 1) % n], area = cross(pts[from * 2], pts[from * 2 + 1], pts[v * 2], pts[v * 2 + 1], pts[w * 2], pts[w * 2 + 1]); if (Math.abs(area) >= 1e-12) piece(from, v, w, area); } };
        fan(i, j); fan(j, i); if (kept) stats.cut++; else stats.dropped++; continue;
      }
    }
    // Outlines that cross each other inside it.
    const n0 = segs.length;
    for (let i = 0; i < n0; i++) for (let j = i + 1; j < n0; j++) {
      const [p, q] = segs[i], [r, s] = segs[j]; if (p === r || p === s || q === r || q === s) continue;
      const d0 = cross(pts[p * 2], pts[p * 2 + 1], pts[q * 2], pts[q * 2 + 1], pts[r * 2], pts[r * 2 + 1]), d1 = cross(pts[p * 2], pts[p * 2 + 1], pts[q * 2], pts[q * 2 + 1], pts[s * 2], pts[s * 2 + 1]); if (d0 * d1 >= 0) continue;
      const e0 = cross(pts[r * 2], pts[r * 2 + 1], pts[s * 2], pts[s * 2 + 1], pts[p * 2], pts[p * 2 + 1]), e1 = cross(pts[r * 2], pts[r * 2 + 1], pts[s * 2], pts[s * 2 + 1], pts[q * 2], pts[q * 2 + 1]); if (e0 * e1 >= 0) continue;
      const f = d0 / (d0 - d1); add(pts[r * 2] + (pts[s * 2] - pts[r * 2]) * f, pts[r * 2 + 1] + (pts[s * 2 + 1] - pts[r * 2 + 1]) * f);
    }
    segs.push([0, 1], [1, 2], [2, 0]);
    // Every line through the points that lie on it.
    const lines = new Set<number>(), M = at.length, outline: number[] = [];
    segs.forEach(([p, q], si) => {
      const px = pts[p * 2], py = pts[p * 2 + 1], dx = pts[q * 2] - px, dy = pts[q * 2 + 1] - py, l2 = dx * dx + dy * dy, off = TOL * Math.sqrt(l2), on: number[] = [], f: number[] = [];
      for (let k = 0; k < M; k++) { if (k === p || k === q) continue; const ex = pts[k * 2] - px, ey = pts[k * 2 + 1] - py, g = (ex * dx + ey * dy) / l2; if (g > 0 && g < 1 && Math.abs(dx * ey - dy * ex) < off) { let i = on.length; while (i > 0 && f[i - 1] > g) i--; on.splice(i, 0, k); f.splice(i, 0, g); } }
      let u = p; for (let k = 0; k <= on.length; k++) { const v = k < on.length ? on[k] : q; if (u !== v) lines.add(u < v ? u * 4096 + v : v * 4096 + u); u = v; }
      if (si >= segs.length - 3) outline.push(p, ...on);
    });
    let parts: ArrayLike<number> | null = null;
    try { const del = new Delaunator(Float64Array.from(pts)), con = new Constrainautor(del); for (const l of lines) con.constrainOne(Math.floor(l / 4096), l % 4096); parts = del.triangles; } catch { stats.failed++; }
    if (!parts) { mT.push(t); put(VP[a], z[a], 1, 0); put(VP[b], z[b], 0, 1); put(VP[c], z[c], 0, 0); continue; }
    for (let k = 0; k < parts.length; k += 3) {
      const u = parts[k], v = parts[k + 2], w = parts[k + 1], area = cross(pts[u * 2], pts[u * 2 + 1], pts[v * 2], pts[v * 2 + 1], pts[w * 2], pts[w * 2 + 1]);
      if (Math.abs(area) < 1e-12) continue;
      const X = (pts[u * 2] + pts[v * 2] + pts[w * 2]) / 3, Y = (pts[u * 2 + 1] + pts[v * 2 + 1] + pts[w * 2 + 1]) / 3;
      // Outside the triangle's own outline (it bends a millimetre through the points on it).
      let inside = false; for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) { const qx = pts[outline[i] * 2], qy = pts[outline[i] * 2 + 1], ex = pts[outline[j] * 2], ey = pts[outline[j] * 2 + 1]; if (qy > Y !== ey > Y && X < (ex - qx) * (Y - qy) / (ey - qy) + qx) inside = !inside; }
      if (inside) piece(u, v, w, area);
    }
    if (kept) stats.cut++; else stats.dropped++;
  }
  phase('cut');

  // 3. One height per place and level: the highest owner's.
  // An owner's outline is offered its own height along it too, where only the lower surface has a point.
  const nM = mT.n, nC = nM * 3, best2 = new Float64Array(nC), asked = new Int32Array(PX.n).fill(-1), askedNext = new Int32Array(nC), z0s = mZ.a.slice(0, nC);
  for (let i = 0; i < nC; i++) {
    const p = mP.a[i], t = mT.a[i / 3 | 0], z0 = z0s[i], P = prio[t]; let was = asked[p]; while (was >= 0 && !(z0s[was] === z0 && prio[mT.a[was / 3 | 0]] === P)) was = askedNext[was];
    // Its neighbours in the piece ask the same.
    if (was >= 0) { best2[i] = best2[was]; mZ.a[i] = mZ.a[was]; continue; }
    const X = PX.a[p], Y = PY.a[p]; let Z = z0, best = P;
    if (O[t] !== WATER) {
      const k = tris.square(X, Y);
      for (let q = tris.start[k], e = tris.start[k + 1]; q < e; q++) { const o = tris.items[q]; if (prio[o] > best && owns(o, t) && holds(o, X, Y)) { const h = zAt(o, X, Y); if (Math.abs(h - z0) <= WELD_M) { best = prio[o]; Z = h; } } }
      // Or it lies on the outline of one, a rounding outside it.
      for (let q = rims.start[k], e = rims.start[k + 1]; q < e; q++) {
        const m = rims.items[q], o = rim[m] / 3 | 0; if (prio[o] <= best || !owns(o, t) || brink(rim[m]) || X < rimBox[m * 4] - TOL || X > rimBox[m * 4 + 2] + TOL || Y < rimBox[m * 4 + 1] - TOL || Y > rimBox[m * 4 + 3] + TOL) continue;
        const a = rimP[m], b = rimQ[m], dx = x[b] - x[a], dy = y[b] - y[a], l2 = dx * dx + dy * dy, f = ((X - x[a]) * dx + (Y - y[a]) * dy) / l2;
        if (f < 0 || f > 1 || Math.abs(dx * (Y - y[a]) - dy * (X - x[a])) > TOL * Math.sqrt(l2)) continue;
        const h = z[a] + (z[b] - z[a]) * f; if (Math.abs(h - z0) <= WELD_M) { best = prio[o]; Z = h; }
      }
    }
    const h = heightAt(p, z0); if (h >= 0 && hP.a[h] > best) Z = hZ.a[h]; else if (h >= 0 && best > hP.a[h]) { hZ.a[h] = Z; hP.a[h] = best; }
    mZ.a[i] = Z; best2[i] = best; askedNext[i] = asked[p]; asked[p] = i;
  }
  // Again, now that every owner has spoken: the same place gets the same height whoever asked first.
  head.a.fill(-1); hZ.n = hP.n = hNext.n = 0; for (let i = 0; i < nC; i++) offer(mP.a[i], mZ.a[i], best2[i]);
  for (let i = 0; i < nC; i++) { const h = heightAt(mP.a[i], mZ.a[i]); if (h >= 0) mZ.a[i] = hZ.a[h]; }
  phase('heights');

  // 4. The points on every open edge.
  const nodes = new Keys(nC), node = new Int32Array(nC); for (let i = 0; i < nC; i++) node[i] = nodes.id((mP.a[i] * 65536 + (Math.round(mZ.a[i] * 200) & 65535)) * 32 + O[mT.a[i / 3 | 0]]);
  const NN = nodes.size, edges = new Pairs(NN, nC), edgeOf = (i: number): number => { const a = node[i], b = node[after(i)]; return a < b ? edges.at(a, b) : edges.at(b, a); };
  for (let i = 0; i < nC; i++) edges.value[edgeOf(i)]++;
  const open = new Uint8Array(nM); for (let i = 0; i < nC; i++) if (edges.value[edgeOf(i)] === 1) open[i / 3 | 0] |= 1 << i % 3;
  const postOf = new Ints(), known = new Uint8Array(NN); for (let m = 0; m < nM; m++) if (open[m]) for (let i = m * 3; i < m * 3 + 3; i++) if (!known[node[i]]) { known[node[i]] = 1; postOf.push(i); }
  const postBox = new Float64Array(postOf.n * 4); for (let k = 0; k < postOf.n; k++) { const p = mP.a[postOf.a[k]]; postBox[k * 4] = postBox[k * 4 + 2] = PX.a[p]; postBox[k * 4 + 1] = postBox[k * 4 + 3] = PY.a[p]; }
  const posts = new BoxGrid(X0, Y0, W, H, G, postBox, postOf.n);
  const fT = new Ints(nM * 2), fP = new Ints(nM * 6), fZ = new Singles(nM * 6), fF = new Singles(nM * 6), fG = new Singles(nM * 6);
  type Corner = readonly [place: number, z: number, f: number, g: number];
  // A piece without width, or turned over where its points moved, lies on its neighbour and shares its edges: a real step there would pass for closed.
  const folded = (a: number, b: number, c: number): boolean => a === b || b === c || c === a || (PX.a[b] - PX.a[a]) * (PY.a[c] - PY.a[a]) - (PY.a[b] - PY.a[a]) * (PX.a[c] - PX.a[a]) <= 0;
  const face = (t: number, a: Corner, b: Corner, c: Corner): void => { if (folded(a[0], b[0], c[0])) return; fT.push(t); for (const q of [a, b, c]) { fP.push(q[0]); fZ.push(q[1]); fF.push(q[2]); fG.push(q[3]); } };
  for (let m = 0; m < nM; m++) {
    const t = mT.a[m], mask = open[m], A = m * 3;
    if (folded(mP.a[A], mP.a[A + 1], mP.a[A + 2])) continue;
    if (!mask) { fT.push(t); for (let i = A; i < A + 3; i++) { fP.push(mP.a[i]); fZ.push(mZ.a[i]); fF.push(mF.a[i]); fG.push(mG.a[i]); } continue; }
    // Fans, one edge at a time: the first edge's pieces each keep one of the others whole.
    const corner = (i: number): Corner => [mP.a[i], mZ.a[i], mF.a[i], mG.a[i]], C = [corner(A), corner(A + 1), corner(A + 2)]; let queue: [Corner, Corner, Corner][] = [[C[0], C[1], C[2]]];
    for (let e = 0; e < 3; e++) {
      if (!(mask >> e & 1)) continue;
      const p = C[e], q = C[(e + 1) % 3], px = PX.a[p[0]], py = PY.a[p[0]], dx = PX.a[q[0]] - px, dy = PY.a[q[0]] - py, l2 = dx * dx + dy * dy, l = Math.sqrt(l2); if (l < 2 * TOL) continue;
      const on: Corner[] = [], fs: number[] = [], xa = Math.min(px, px + dx) - TOL, xb = Math.max(px, px + dx) + TOL, ya = Math.min(py, py + dy) - TOL, yb = Math.max(py, py + dy) + TOL;
      for (let r = posts.row(ya), r1 = posts.row(yb), ca = posts.col(xa), cb = posts.col(xb); r <= r1; r++) for (let i = posts.start[r * W + ca], i1 = posts.start[r * W + cb + 1]; i < i1; i++) {
        const c = postOf.a[posts.items[i]], k = mP.a[c], X = PX.a[k], Y = PY.a[k]; if (X < xa || X > xb || Y < ya || Y > yb) continue;
        const f = ((X - px) * dx + (Y - py) * dy) / l2; if (f * l < TOL / 2 || (1 - f) * l < TOL / 2 || Math.abs(dx * (Y - py) - dy * (X - px)) > TOL * l) continue;
        const Z = mZ.a[c]; if (Math.abs(Z - (p[1] + (q[1] - p[1]) * f)) > WELD_M || on.some(o => o[0] === k)) continue;
        let n = on.length; while (n > 0 && fs[n - 1] > f) n--; fs.splice(n, 0, f); on.splice(n, 0, [k, Z, p[2] + (q[2] - p[2]) * f, p[3] + (q[3] - p[3]) * f]);
      }
      if (!on.length) continue;
      stats.welded += on.length;
      // The piece that still has this whole edge.
      const next: typeof queue = [], chain = [p, ...on, q];
      for (const w of queue) { const s = w[0] === p && w[1] === q ? 0 : w[1] === p && w[2] === q ? 1 : w[2] === p && w[0] === q ? 2 : -1; if (s < 0) { next.push(w); continue; } const apex = w[(s + 2) % 3]; for (let k = 1; k < chain.length; k++) next.push([chain[k - 1], chain[k], apex]); }
      queue = next;
    }
    for (const w of queue) face(t, w[0], w[1], w[2]);
  }
  phase('weld');

  // Back into meshes, the other attributes from the source triangle.
  const firstOf = new Int32Array(names.length + 1); for (let i = 0; i < fT.n; i++) firstOf[O[fT.a[i]] + 1]++; for (let k = 0; k < names.length; k++) firstOf[k + 1] += firstOf[k];
  const order = new Int32Array(fT.n), fill = firstOf.slice(); for (let i = 0; i < fT.n; i++) order[fill[O[fT.a[i]]]++] = i;
  const first = new Int32Array(PX.n).fill(-1);
  names.forEach((name, li) => {
    const m = layers[name]!, up = upright[li], b0 = base[li], lookN = m.look ? m.look.length / (m.positions.length / 3) : 0, room = (firstOf[li + 1] - firstOf[li]) * 3 + up.length;
    const pos = new Float32Array(room * 3), nor = new Float32Array(room * 3), uv = new Float32Array(room * 2), col = m.colors && new Float32Array(room * 3), look = m.look && new Uint8Array(room * lookN), ix = new Uint32Array(room), next = new Int32Array(room), at = new Int32Array(room); let n = 0, k = 0;
    const N3 = m.normals, U = m.uvs;
    /** The corner at a place with these weights of a, b and c: one already made when it says the same. */
    const corner = (p: number, X: number, Y: number, Z: number, a: number, b: number, c: number, f: number, g: number): number => {
      const h = 1 - f - g, u0 = f * U[a * 2] + g * U[b * 2] + h * U[c * 2], u1 = f * U[a * 2 + 1] + g * U[b * 2 + 1] + h * U[c * 2 + 1]; let nx = f * N3[a * 3] + g * N3[b * 3] + h * N3[c * 3], ny = f * N3[a * 3 + 1] + g * N3[b * 3 + 1] + h * N3[c * 3 + 1], nz = f * N3[a * 3 + 2] + g * N3[b * 3 + 2] + h * N3[c * 3 + 2]; const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
      if (p >= 0) for (let i = first[p]; i >= 0; i = next[i]) if (Math.abs(pos[i * 3 + 2] - Z) < 1e-4 && Math.abs(uv[i * 2] - u0) < 1e-3 && Math.abs(uv[i * 2 + 1] - u1) < 1e-3 && Math.abs(nor[i * 3 + 2] - nz) < 0.05) return i;
      pos[n * 3] = X; pos[n * 3 + 1] = Y; pos[n * 3 + 2] = Z; nor[n * 3] = nx; nor[n * 3 + 1] = ny; nor[n * 3 + 2] = nz; uv[n * 2] = u0; uv[n * 2 + 1] = u1;
      if (col) for (let q = 0; q < 3; q++) col[n * 3 + q] = f * m.colors![a * 3 + q] + g * m.colors![b * 3 + q] + h * m.colors![c * 3 + q];
      if (look) { const s = f >= g && f >= h ? a : g >= h ? b : c; for (let q = 0; q < lookN; q++) look[n * lookN + q] = m.look![s * lookN + q]; }
      at[n] = p; if (p >= 0) { next[n] = first[p]; first[p] = n; } return n++;
    };
    for (let o = firstOf[li]; o < firstOf[li + 1]; o++) {
      const i = order[o], t = fT.a[i], a = T[t * 3] - b0, b = T[t * 3 + 1] - b0, c = T[t * 3 + 2] - b0;
      const q0 = corner(fP.a[i * 3], PX.a[fP.a[i * 3]], PY.a[fP.a[i * 3]], fZ.a[i * 3], a, b, c, fF.a[i * 3], fG.a[i * 3]), q1 = corner(fP.a[i * 3 + 1], PX.a[fP.a[i * 3 + 1]], PY.a[fP.a[i * 3 + 1]], fZ.a[i * 3 + 1], a, b, c, fF.a[i * 3 + 1], fG.a[i * 3 + 1]), q2 = corner(fP.a[i * 3 + 2], PX.a[fP.a[i * 3 + 2]], PY.a[fP.a[i * 3 + 2]], fZ.a[i * 3 + 2], a, b, c, fF.a[i * 3 + 2], fG.a[i * 3 + 2]);
      if (q0 !== q1 && q1 !== q2 && q2 !== q0) { ix[k++] = q0; ix[k++] = q1; ix[k++] = q2; }
    }
    for (let i = 0; i < n; i++) if (at[i] >= 0) first[at[i]] = -1;
    // An upright's corners as they were, shared among uprights alone.
    const seen = new Map<number, number>(); for (const v of up) { let i = seen.get(v); if (i === undefined) { i = corner(-1, x[b0 + v], y[b0 + v], z[b0 + v], v, v, v, 1, 0); seen.set(v, i); } ix[k++] = i; }
    out[name] = { positions: pos.slice(0, n * 3), normals: nor.slice(0, n * 3), uvs: uv.slice(0, n * 2), indices: ix.slice(0, k), ...(col ? { colors: col.slice(0, n * 3) } : {}), ...(look ? { look: look.slice(0, n * lookN) } : {}) };
  });
  phase('write'); stats.ms = Date.now() - t0;
  return { layers: out, stats };
}

/** A face hangs this far below what it stands on, metres: relief between two asked places does not open its foot. */
const FACE_FOOT_M = 0.04;
/** How far a face hangs under its edge comes in steps, metres: faces side by side then share their feet, and the packed file (finishedCell.ts) guesses them. The rest of a face is under the ground. */
const DROPS_M = [0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.75, 1], DROP_STEP_M = 0.5;
const dropOf = (m: number): number => DROPS_M.find(d => d >= m) ?? Math.ceil(m / DROP_STEP_M) * DROP_STEP_M;
/** Stretches of one edge whose ground differs less than this get one face, metres. */
const FACE_RELIEF_M = 0.15;
/** Steeper than this (one in three), by more than a hand, a road that falls under a deck's top is no road there but the side of a step. */
const DIVE_SLOPE = 0.3, DIVE_M = 0.15;
/** A slit between two surfaces up to this wide is filled by its rim, metres; a wider one is a hole with a cause of its own. */
const SLIT_M = 0.6;
/** A strip runs on this far under its neighbour, so that the owner's outline cuts it, metres. */
const SLIT_LAP_M = 0.03, SLIT_UNDER_M = 0.002;
/** Rules 2 and 3: a strip over every slit, and a face of the upper surface's own material under every edge that stands open over its neighbour, or meets it at other points. */
export function closeSteps(layers: Partial<Record<GroundLayer, PackedMesh>>, rect: readonly [number, number, number, number], o: Pick<ValidateOptions, 'mask'>, what: 'slits' | 'all' = 'all'): { layers: Partial<Record<GroundLayer, PackedMesh>>; faces: number } {
  /** Per corner of the edge: how far out the strip reaches there, and its height. */
  interface Foot { d: number; z: number }
  const by = new Map<GroundLayer, (OpenStep & { feet?: readonly [Foot, Foot]; /** From the edge to the foot of its face. */ drop: number })[]>(), across = slitFinder(layers); let faces = 0;
  const foot = (x: number, y: number, z: number, s: OpenStep): Foot | null => { const q = across(x, y, z, s.ox, s.oy); return q && { d: q.d + SLIT_LAP_M, z: q.z - SLIT_UNDER_M }; };
  validateGround(layers, rect, { mask: o.mask, edgesOnly: what === 'slits' ? 'holes' : true, onStep: s => {
    if (s.below === s.below) { if (what === 'slits') return; push(s); return; }
    // Asked at the corners, so two strips side by side share one.
    const m = foot((s.ax + s.bx) / 2, (s.ay + s.by) / 2, (s.az + s.bz) / 2, s); if (m) push({ ...s, feet: [foot(s.ax, s.ay, s.az, s) ?? m, foot(s.bx, s.by, s.bz, s) ?? m] });
  } });
  function push(s: OpenStep & { feet?: readonly [Foot, Foot] }): void {
    faces++; const l = by.get(s.layer), drop = Math.max(s.az, s.bz) - s.below; if (!l) { by.set(s.layer, [{ ...s, drop }]); return; }
    // The next stretch of the same edge over the same ground: one face.
    const p = l[l.length - 1];
    if (!s.feet && !p.feet && p.corner === s.corner && p.ox === s.ox && p.oy === s.oy && !p.slab === !s.slab && Math.abs(p.drop - drop) < (s.slab ? FACE_FOOT_M / 2 : FACE_RELIEF_M)) {
      const on = Math.abs(p.bx - s.ax) + Math.abs(p.by - s.ay) < 1e-4, back = !on && Math.abs(p.ax - s.bx) + Math.abs(p.ay - s.by) < 1e-4;
      if (on) { p.bx = s.bx; p.by = s.by; p.bz = s.bz; } else if (back) { p.ax = s.ax; p.ay = s.ay; p.az = s.az; }
      if (on || back) { p.drop = Math.max(p.drop, drop); return; }
    }
    l.push({ ...s, drop });
  }
  const out = { ...layers };
  for (const [name, list] of by) {
    const m = layers[name]!, n = m.positions.length / 3, add = list.length * 4, grow = <T extends Float32Array | Uint8Array>(a: T, size: number): T => { const b = new (a.constructor as new (n: number) => T)(a.length + add * size); b.set(a); return b; };
    const positions = grow(m.positions, 3), normals = grow(m.normals, 3), uvs = grow(m.uvs, 2), colors = m.colors && grow(m.colors, 3), lookN = m.look ? m.look.length / n : 0, look = m.look && grow(m.look, lookN), indices = new Uint32Array(m.indices.length + list.length * 6); indices.set(m.indices);
    list.forEach((s, i) => {
      const v = n + i * 4, drop = s.slab ? s.drop : dropOf(s.drop + FACE_FOOT_M), [A, B] = s.feet ?? [{ d: 0, z: s.az - drop }, { d: 0, z: s.bz - drop }], len = Math.hypot(s.bx - s.ax, s.by - s.ay), c = s.corner;
      positions.set([s.ax, s.ay, s.az, s.bx, s.by, s.bz, s.bx + s.ox * B.d, s.by + s.oy * B.d, B.z, s.ax + s.ox * A.d, s.ay + s.oy * A.d, A.z], v * 3);
      for (let k = 0; k < 4; k++) {
        normals.set(s.feet ? [0, 0, 1] : [s.ox, s.oy, 0], (v + k) * 3); uvs.set([m.uvs[c * 2] + (k === 1 || k === 2 ? len : 0), m.uvs[c * 2 + 1] + (k > 1 ? (s.feet ? A.d : drop) : 0)], (v + k) * 2);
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
  const flat = new TriGrid(400000);
  for (const l of [...GROUND_SURFACES, 'kerb', 'quay'] as GroundLayer[]) {
    const m = l === 'water' ? undefined : layers[l]; if (!m) continue; const p = m.positions, ix = m.indices;
    for (let t = 0; t < ix.length; t += 3) { const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3; if (Math.abs(cross(p[a], p[a + 1], p[b], p[b + 1], p[c], p[c + 1])) >= 1e-7) flat.add(p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[c], p[c + 1], p[c + 2], 0); }
  }
  return (x, y, z, ox, oy) => {
    for (let d = 0.02; d <= SLIT_M; d += 0.02) {
      const X = x + ox * d, Y = y + oy * d; let best = NaN;
      for (const i of flat.at(X, Y)) { const q = flat.z(i, X, Y); if (Math.abs(q - z) < LEVEL_M && !(Math.abs(q - z) >= Math.abs(best - z))) best = q; }
      if (best === best) return { d, z: best };
    }
    return null;
  };
}

/** A street cut along its neighbours' outlines falls into fans of thin triangles: the shared edges of the layers that were cut are turned where that makes rounder ones (flipThin.ts). No point and no outline moves. */
function rounder(layers: Partial<Record<GroundLayer, PackedMesh>>, uncut: Partial<Record<GroundLayer, PackedMesh>>): Partial<Record<GroundLayer, PackedMesh>> {
  const out = { ...layers };
  for (const name of PAVED) {
    const m = layers[name]; if (!m || m.indices.length === uncut[name]?.indices.length) continue;
    const n = m.positions.length / 3, flat = new Float64Array(n * 2), z = new Map<number, number>(), at = (x: number, y: number): number => Math.round(x * Q) * 2 ** 26 + Math.round(y * Q);
    for (let v = 0; v < n; v++) { flat[v * 2] = m.positions[v * 3]; flat[v * 2 + 1] = m.positions[v * 3 + 1]; z.set(at(flat[v * 2], flat[v * 2 + 1]), m.positions[v * 3 + 2]); }
    const lying: number[] = [], rest: number[] = [];
    for (let t = 0; t < m.indices.length; t += 3) { const [a, b, c] = [m.indices[t], m.indices[t + 1], m.indices[t + 2]]; (cross(flat[a * 2], flat[a * 2 + 1], flat[b * 2], flat[b * 2 + 1], flat[c * 2], flat[c * 2 + 1]) > 1e-6 ? lying : rest).push(a, b, c); }
    out[name] = { ...m, indices: Uint32Array.from([...flipThin(flat, lying, (x, y) => z.get(at(x, y)) ?? NaN), ...rest]) };
  }
  return out;
}

/** How far past its square a cell's own pieces are followed, metres. */
const PAST_M = 500;
/** The whole pass, as the cell's build runs it: slits filled, every spot given one owner, and what still stands open closed. */
export function wholeGround(layers: Partial<Record<GroundLayer, PackedMesh>>, rect: readonly [number, number, number, number], mask: GroundMask | null): Partial<Record<GroundLayer, PackedMesh>> {
  // A cell draws its own roads and areas whole, past its square: their edges there are closed too.
  const wide = [rect[0] - PAST_M, rect[1] - PAST_M, rect[2] + PAST_M, rect[3] + PAST_M] as const;
  return closeSteps(rounder(resolveGround(closeSteps(layers, wide, { mask }, 'slits').layers).layers, layers), wide, { mask }).layers;
}
