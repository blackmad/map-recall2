import type {BuildingTools} from './cultural-builders';
import {band, face, flushFaces, geom, opening, pipe, planFrame, resetFaces, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';
import {archBand, ledgeStrip, ringSlab, poly, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {at, box} from './old-row-kit';
import {storeSign, type Decal} from './store-sign-kit';

/**
 * Weteringschans 113, Carl Denig: BAG pand 0363100012177023 (1867). A black painted house with white joinery, a white bay window on its corner,
 * another one up its garden side, and a white eight-sided wooden stair tower.
 *
 * Plan frame: (east, north) metres from the pand's vertex average, so (u, v) = (native x, -native z). y = 0 is the pavement (1.2 m NAP).
 * Measured on Gemeente Amsterdam panoramas (CC BY 4.0): the front on 3 December 2024 and 14 July 2025, the garden side on 3 December 2024 and
 * 6 March 2023, laid flat on the BAG outline; roof from 3DBAG LoD2.2 (CC BY 4.0). The scaffold of July 2025 is left out.
 * The rear and its low wings: panoramas of 18 February 2020 and 3 December 2024 from across the canal, before the scaffold.
 * INFERRED: the depth of the veranda; how the tower is joined to the wall behind the porch.
 */
const {fr, capUp} = planFrame([0, 0], [1, 0], [0, -1]);
const BLACK: Col = 'greyBrick', WHITE: Col = 'stone', FOOT: Col = 'slate', TILE: Col = 'ochre', ZINC: Col = 'concrete', FLAT: Col = 'pink', IRON: Col = 'copper';
const C: P2 = [-15.374, -7.954], E: P2 = [-5.677, -15.629], R1: P2 = [3.87, -3.78], R0: P2 = [-5.66, 4.09], RM: P2 = [2.3, -2.482], WN: P2 = [-0.706, 10.235], W1: P2 = [7.244, 3.825], W2: P2 = [8.892, 2.535];
const F = fr(C, E), N = fr(R0, C), LOW = -0.9, EAVE = 16.05, FRIEZE = 14.4;
/** Distance along the garden side as the photos were measured, from the rear corner of the low wing, turned into the main wall's own. */
const n = (t: number) => t - (23.366 - N.len);
const V = (p: P2, y: number) => [p[0], y, -p[1]];
const tri = (b: BuildingTools, c: Col, ...p: number[][]) => { for (let k = 1; k < p.length - 1; k++) b.add(geom([...p[0], ...p[k], ...p[k + 1]]), c); };

/** A sash window: white frame, one pane over two, on a white sill. */
function sash(b: BuildingTools, X: Face, t: number, y0: number, y1: number, w: number) {
  const h = y1 - y0; opening(b, X, t, y0, w, h, {depth: 0.17, edge: 0.1, frame: WHITE, bars: [h * 0.62], bar: 0.08}); ledgeStrip(b, X.f, t, y0 + 0.1, 0.07, h * 0.62 - 0.14, 0.09, WHITE, -0.17); slab(b, X.f, t, y0 - 0.1, w + 0.12, 0.1, 0.08, WHITE);
}
/** Entablature: white frieze and a crown cornice. */
function cornice(b: BuildingTools, X: FR, t0: number, t1: number, turn: [number, number]) {
  box(b, X, t0 - 0.1 * turn[0], t1 + 0.1 * turn[1], 0, 0.1, FRIEZE, 15.45, WHITE); box(b, X, t0 - 0.28 * turn[0], t1 + 0.28 * turn[1], 0, 0.28, 15.45, 15.72, WHITE); box(b, X, t0 - 0.5 * turn[0], t1 + 0.5 * turn[1], 0, 0.5, 15.72, EAVE, WHITE); box(b, X, t0 - 0.14 * turn[0], t1 + 0.14 * turn[1], 0, 0.14, FRIEZE - 0.02, FRIEZE + 0.14, WHITE);
}

function front(b: BuildingTools, decal: Decal) {
  const X = face(F, 0, FRIEZE, BLACK), cols = [1.68, 3.58, 5.5, 7.42, 9.32, 11.22];
  for (const [i, t] of cols.entries()) for (const [k, [y0, y1]] of ([[4.75, 7], [8.05, 10.1], [11.35, 13.35]] as P2[]).entries()) {
    if (!i && !k) continue; const mid = i === 2 || i === 3; if (!mid || k === 2) { sash(b, X, t, y0, y1, 1.17); archBand(b, F.f, t, y1, 1.42, 0.71, 0.12, 0.06, BLACK); continue; }
    // the two middle windows: white pilasters, a carved panel and a hood
    const a = k ? 8.1 : 4.95, z = k ? 10.2 : 6.95, h = k ? 10.85 : 7.45; sash(b, X, t, a, z, 1.1); for (const s of [-1, 1]) slab(b, F.f, t + s * 0.65, a - 0.1, 0.18, z - a + 0.1, 0.12, WHITE); slab(b, F.f, t, z, 1.48, h - z, 0.12, WHITE); poly(b, F.f, t, z + (h - z) / 2, [[-0.5, -0.12], [0.5, -0.12], [0.42, 0.1], [0.14, 0.05], [0, 0.17], [-0.14, 0.05], [-0.42, 0.1]], 0.05, WHITE, 0.12); slab(b, F.f, t, h, 1.72, 0.12, 0.34, WHITE); slab(b, F.f, t, h - 0.1, 1.58, 0.1, 0.22, WHITE);
    if (!k) balcony(b, t);
  }
  slab(b, F.f, 6.6, 3.82, 11.3, 0.17, 0.12, WHITE); for (const t of [4.32, 8.4]) slab(b, F.f, t, 4, 0.14, FRIEZE - 4, 0.06, BLACK);
  // three shop windows, one pane under one top light, on a stone foot; the door at the right
  for (const [t0, t1] of [[1.1, 4.02], [4.9, 8.06], [8.78, 10.74]] as P2[]) { const w = t1 - t0; faceRetailBay(b, X, t0, t1, [0.5, 3.2], {front: 'sportsShop', paint: '#e9e6dc', signs: {}, door: false, glass: {paneM: w, headM: 2.04, riserM: 0.06, lights: '#2c3230'}}); frame(b, t0, t1, 0.5, 3.2); }
  opening(b, X, 11.28, 0.04, 0.98, 3.16, {depth: 0.25, edge: 0.09, frame: WHITE, bars: [2.05], bar: 0.12}); frame(b, 10.79, 11.77, 0.04, 3.2);
  band(b, F, 0, 10.7, 0, 0.5, 0.06, FOOT); pipe(b, F, 12.22, 0, 15.4, ZINC);
  // the neon name in the middle top light: a ring over its I
  storeSign(decal, 'carl-denig-neon', '#fbf7e4', F.f, 6.48, 2.62, 2.0, 0.05, 0.02); ringSlab(b, F.f, 7.22, 2.97, 0.055, 0.078, 0.02, WHITE, 0.05, 14); storeSign(decal, 'since-1912', '#fbf7e4', F.f, 6.48, 2.4, 0.76, 0.05, 0.02); for (const s of [-1, 1]) slab(b, F.f, 6.48 + s * 0.72, 2.445, 0.56, 0.02, 0.02, WHITE, 0.05);
  cornice(b, F, 0, F.len, [1, 0]); box(b, F, 4.3, 8.4, 0.1, 0.2, FRIEZE + 0.1, 15.5, WHITE); storeSign(decal, 'carl-denig', '#2a2b2e', F.f, 6.45, 14.95, 2.6, 0.2, 0.05);
  // brick dormer with a pediment, over the two middle windows
  const D = sub(F, 4.4, 3.95, -0.05), W = D.len, G = face(D, EAVE, 18.3, BLACK); for (const t of [1.12, 2.83]) { sash(b, G, t, 16.22, 17.4, 0.92); archBand(b, D.f, t, 17.4, 1.14, 0.57, 0.1, 0.05, BLACK); }
  for (const s of [0, 1]) wall(b, s ? fr(at(D, W, 0), at(D, W, -4.2)) : fr(at(D, 0, -4.2), at(D, 0, 0)), EAVE, 18.3, BLACK); box(b, D, -0.2, W + 0.2, -4.2, 0.2, 18.3, 18.62, WHITE);
  const m = W / 2, p = (t: number, o: number, y: number) => V(at(D, t, o), y), ap = [19.75, 18.62]; for (const [o, c] of [[0.05, BLACK]] as [number, Col][]) tri(b, c, p(-0.05, o, ap[1]), p(W + 0.05, o, ap[1]), p(m, o, ap[0] - 0.12));
  for (const s of [-1, 1]) { const e = m + s * (W / 2 + 0.25), q = [p(e, 0.25, ap[1] + 0.02), p(m, 0.25, ap[0]), p(m, -4.2, ap[0]), p(e, -4.2, ap[1] + 0.02)]; tri(b, FLAT, ...(s > 0 ? q : q.reverse())); }
  for (const s of [-1, 1]) poly(b, D.f, m, ap[1], ([[s * (W / 2 + 0.25), 0], [s * (W / 2 - 0.35), 0], [0, 0.87], [0, 1.13]] as [number, number][]), 0.2, WHITE, 0.05); tri(b, BLACK, p(W, -4.2, ap[1]), p(0, -4.2, ap[1]), p(m, -4.2, ap[0]));
  for (const s of [-1, 1]) poly(b, D.f, m + s * (W / 2 + 0.02), EAVE, ([[0, 0], [0.62, 0], [0.6, 0.42], [0.36, 0.5], [0.3, 0.85], [0.12, 1.1], [0.2, 1.7], [0, 1.9]] as [number, number][]).map(q => [q[0] * s, q[1]]), 0.14, WHITE, -0.16);
}
/** White frame round a shop window, proud of the wall. */
function frame(b: BuildingTools, t0: number, t1: number, y0: number, y1: number) {
  slab(b, F.f, (t0 + t1) / 2, y1, t1 - t0 + 0.24, 0.14, 0.1, WHITE); for (const t of [t0 - 0.05, t1 + 0.05]) slab(b, F.f, t, y0, 0.1, y1 - y0, 0.06, WHITE);
}
/** Curled iron balcony before a window door. */
function balcony(b: BuildingTools, t: number) {
  box(b, F, t - 0.72, t + 0.72, 0, 0.42, 3.99, 4.07, IRON); const R = sub(F, t - 0.72, 1.44, 0.4), ring = (r: number) => Array.from({length: 10}, (_, i): [number, number] => [r * Math.cos(i * Math.PI / 5), r * Math.sin(i * Math.PI / 5)]);
  for (const y of [4.12, 4.86, 4.94]) ledgeStrip(b, R.f, 0.72, y, 1.44, 0.035, 0.035, IRON); for (const s of [0.02, 1.42]) ledgeStrip(b, R.f, s, 4.07, 0.04, 0.9, 0.04, IRON); for (const s of [-0.7, 0.7]) for (const y of [4.12, 4.94]) slab(b, F.f, t + s, y, 0.035, 0.035, 0.4, IRON);
  for (const [x, y, r] of [[0.25, 4.33, 0.18], [0.72, 4.36, 0.2], [1.19, 4.33, 0.18], [0.47, 4.66, 0.17], [0.97, 4.66, 0.17], [0.14, 4.68, 0.12], [1.3, 4.68, 0.12]]) { const o = ring(r), i = ring(r - 0.035).reverse(); for (let k = 0; k < 10; k++) poly(b, R.f, x, y, [o[k], o[(k + 1) % 10], i[(8 - k + 10) % 10], i[9 - k]], 0.025, IRON); }
  for (let k = 1; k < 6; k++) ledgeStrip(b, R.f, 1.44 * k / 6, 4.12, 0.02, 0.76, 0.02, IRON);
}

type Ring = {c: P2; a0: number; count: number; total: number};
const spot = (g: Ring, r: number, k: number): P2 => { const a = g.a0 + 2 * Math.PI * k / g.total; return [g.c[0] + r * Math.cos(a), g.c[1] + r * Math.sin(a)]; };
/** Eight-sided ring wall between two heights, sloping when the radii differ. */
function skirt(b: BuildingTools, g: Ring, r0: number, y0: number, r1: number, y1: number, c: Col) { for (let k = 0; k < g.count; k++) tri(b, c, V(spot(g, r0, k), y0), V(spot(g, r0, k + 1), y0), ...(r1 > 0.01 ? [V(spot(g, r1, k + 1), y1), V(spot(g, r1, k), y1)] : [V(g.c, y1)])); }

/** The bay window hung on the corner of the house, on a tapering foot. */
function oriel(b: BuildingTools) {
  const g: Ring = {c: C, a0: Math.atan2(R0[1] - C[1], R0[0] - C[0]), count: 6, total: 8}, R = 1.38;
  skirt(b, g, 0.62, 2.9, 1.2, 3.82, WHITE); skirt(b, g, 1.2, 3.82, 1.5, 3.86, WHITE); skirt(b, g, 1.5, 3.86, 1.5, 4.02, WHITE); skirt(b, g, 1.5, 4.02, R, 4.02, WHITE);
  skirt(b, g, 0.01, 2.9, 0.62, 2.9, WHITE);
  for (let k = 0; k < 6; k++) { const S = fr(spot(g, R, k), spot(g, R, k + 1)), X = face(S, 4.02, 7.4, WHITE), w = S.len; opening(b, X, w / 2, 4.95, w - 0.34, 2.15, {depth: 0.14, edge: 0.05, frame: WHITE, bars: [1.45], bar: 0.07}); slab(b, S.f, w / 2, 4.22, w - 0.36, 0.52, 0.035, WHITE); slab(b, S.f, w / 2, 4.84, w - 0.1, 0.07, 0.06, WHITE); slab(b, S.f, w / 2, 7.14, w - 0.4, 0.2, 0.035, WHITE); }
  skirt(b, g, R, 7.4, 1.62, 7.52, WHITE); skirt(b, g, 1.62, 7.52, 1.62, 7.7, WHITE); skirt(b, g, 1.62, 7.7, 0.85, 8.25, FLAT); skirt(b, g, 0.85, 8.25, 0.62, 8.95, FLAT); skirt(b, g, 0.62, 8.95, 0.01, 8.95, FLAT);
}

/** Bay of two floors up the garden side, over a wooden box with a wide window, under a bracketed hood. */
function bay(b: BuildingTools) {
  const t0 = n(13.5), t1 = n(16.35), O = 0.85, P: P2[] = [at(N, t0, 0), at(N, t0 + 0.62, O), at(N, t1 - 0.62, O), at(N, t1, 0)];
  const sides = P.slice(0, 3).map((p, i) => fr(p, P[i + 1])), grow = (o: number): P2[] => [at(N, t0 - o * 1.2, 0), at(N, t0 + 0.62 - o * 0.7, O + o), at(N, t1 - 0.62 + o * 0.7, O + o), at(N, t1 + o * 1.2, 0)];
  const lid = (o: number, y0: number, y1: number, c: Col) => { const q = grow(o); q.slice(0, 3).forEach((p, i) => wall(b, fr(p, q[i + 1]), y0, y1, c)); capUp(b, q, y1, c); const r = [...q].reverse(); tri(b, c, ...r.map(p => V(p, y0))); };
  for (const [y0, y1, w0, w1] of [[3.35, 7.1, 4.2, 6.65], [7.35, 10.7, 7.95, 10.3]]) for (const [i, S] of sides.entries()) {
    const X = face(S, y0, y1, WHITE), m = S.len / 2, h = w1 - w0; if (i === 1) opening(b, X, m, w0, S.len - 0.32, h, {depth: 0.14, edge: 0.06, frame: WHITE, cols: 2, bars: [h * 0.62], bar: 0.08}); else opening(b, X, m, w0, S.len - 0.36, h, {depth: 0.14, edge: 0.05, frame: WHITE, bars: [h * 0.62], bar: 0.07});
    for (let k = 0, c = i === 1 ? 4 : 2; k < c; k++) slab(b, S.f, S.len * (k + 0.5) / c, y0 + 0.16, S.len / c - 0.12, w0 - y0 - 0.34, 0.035, WHITE); slab(b, S.f, m, w0 - 0.1, S.len - 0.06, 0.07, 0.07, WHITE);
  }
  lid(0.1, 3.25, 3.35, WHITE); lid(0.14, 7.1, 7.35, WHITE); lid(0.18, 10.7, 10.92, WHITE); { const q = grow(0.14), a = at(N, t0 + 0.3, 0), c = at(N, t1 - 0.3, 0); tri(b, FLAT, V(q[0], 10.93), V(q[1], 10.93), V(a, 11.25)); tri(b, FLAT, V(q[1], 10.93), V(q[2], 10.93), V(c, 11.25), V(a, 11.25)); tri(b, FLAT, V(q[2], 10.93), V(q[3], 10.93), V(c, 11.25)); }
  for (let k = 0; k < 6; k++) slab(b, sub(N, 0, 1, O).f, t0 + 0.72 + (t1 - t0 - 1.44) * k / 5, 3.05, 0.09, 0.2, 0.1, WHITE, -0.12);
  // the box under it
  const B = sub(N, n(13.3), 3.15, 0.95), Z = face(B, LOW, 2.7, WHITE); opening(b, Z, B.len / 2, 0.85, B.len - 0.36, 1.4, {depth: 0.15, edge: 0.07, frame: WHITE, cols: 4, bars: [0.35, 0.7, 1.05], bar: 0.06});
  for (const s of [0, 1]) wall(b, s ? fr(at(B, B.len, 0), at(B, B.len, -0.95)) : fr(at(B, 0, -0.95), at(B, 0, 0)), LOW, 2.7, WHITE); const q = [at(B, -0.15, 0.15), at(B, B.len + 0.15, 0.15), at(B, B.len + 0.15, -0.95), at(B, -0.15, -0.95)]; wall(b, fr(q[0], q[1]), 2.62, 2.74, WHITE); tri(b, ZINC, V(q[0], 2.74), V(q[1], 2.74), V(q[2], 3.12), V(q[3], 3.12)); for (const s of [1, 3]) { const o = s === 1 ? [q[1], q[2]] : [q[3], q[0]], hi = s === 1 ? [2.74, 3.12] : [3.12, 2.74]; tri(b, WHITE, V(o[0], 2.62), V(o[1], 2.62), V(o[1], hi[1]), V(o[0], hi[0])); } tri(b, WHITE, ...[...q].reverse().map(p => V(p, 2.62)));
}

function garden(b: BuildingTools, decal: Decal) {
  const X = face(N, LOW, FRIEZE, BLACK); bay(b); opening(b, X, n(15), 11.72, 1.95, 2.1, {depth: 0.17, edge: 0.1, frame: WHITE, cols: 2, bars: [1.4], bar: 0.1}); slab(b, N.f, n(15), 11.6, 2.1, 0.12, 0.1, WHITE);
  // black bracketed hood that breaks the frieze
  for (const s of [-1, 1]) { slab(b, N.f, n(15) + s * 1.4, 11.3, 0.28, 3.4, 0.14, BLACK); slab(b, N.f, n(15) + s * 1.4, 13.7, 0.26, 1.2, 0.42, BLACK); } poly(b, N.f, n(15), 14, [[-1.27, 0.1], [-0.95, 0.1], [-0.5, 0.42], [0, 0.52], [0.5, 0.42], [0.95, 0.1], [1.27, 0.1], [1.27, 0.95], [-1.27, 0.95]], 0.34, BLACK); slab(b, N.f, n(15), 14.95, 3.3, 0.2, 0.55, BLACK);
  cornice(b, N, n(9.6), n(13.4), [0, 0]); cornice(b, N, n(16.6), N.len, [0, 1]); box(b, N, n(13.4), n(16.6), 0, 0.5, 15.72, EAVE, WHITE); box(b, N, 0, n(9.6), 0, 0.2, 15.5, EAVE, WHITE);
  storeSign(decal, 'carl-denig', '#2a2b2e', N.f, n(20.3), 14.8, 2.7, 0.1, 0.05); for (const [p, q] of [[9.9, 13.25], [16.6, 21.9]]) slab(b, N.f, n((p + q) / 2), 3.82, q - p, 0.17, 0.1, WHITE); pipe(b, N, n(12.95), LOW, FRIEZE, FLAT);
}

/** White wooden stair tower, eight-sided, with two bracketed eaves and a zinc spire, and a porch at its foot. */
function tower(b: BuildingTools) {
  const c = at(N, n(8.55), 0.98), g: Ring = {c, a0: Math.atan2(R0[1] - C[1], R0[0] - C[0]) + Math.PI / 8, count: 8, total: 8}, R = 1.08, L: [number, number, number[]][] = [[-0.35, 6.9, [1.2, 4.6]], [6.9, 10.75, [8.4]], [10.75, 13.5, [11.9]], [14.75, 16.7, [16.1]]];
  skirt(b, g, 0.85, LOW, 0.85, -0.35, FOOT); skirt(b, g, 0.85, -0.35, R, -0.35, WHITE);
  for (let k = 0; k < 8; k++) {
    const p = spot(g, R, k), q = spot(g, R, k + 1), S = fr(p, q), w = S.len, out = S.f.n[0] * N.f.n[0] + S.f.n[1] * N.f.n[1];
    for (const [i, [y0, y1, ys]] of L.entries()) {
      const X = face(S, y0, y1, WHITE), odd = k % 2 === 0; if (out > 0.2 && odd) for (const y of ys) i === 3 ? opening(b, X, w / 2, y - 0.2, 0.36, 0.42, {depth: 0.13, edge: 0, reveal: WHITE}) : opening(b, X, w / 2, y, 0.2, 1, {depth: 0.13, edge: 0, reveal: WHITE});
      if (out > -0.2) for (const s of [0.05, w - 0.05]) slab(b, S.f, s, y0, 0.09, y1 - y0, 0.035, WHITE);
      if (out > -0.2 && i < 3) for (const s of [-1, 1]) poly(b, S.f, w / 2, y1 - 1.05, [[s * (w / 2 - 0.1), 0], [s * (w / 2 - 0.19), 0], [-s * 0.045, 0.9], [s * 0.045, 0.9]], 0.035, WHITE);
    }
  }
  for (const y of [6.85, 10.7]) { skirt(b, g, R, y - 0.05, 1.22, y + 0.04, WHITE); skirt(b, g, 1.22, y + 0.04, 1.22, y + 0.14, WHITE); skirt(b, g, 1.22, y + 0.14, R, y + 0.22, WHITE); }
  for (const [y0, r1] of [[13.5, 1.62], [16.7, 1.6]]) { skirt(b, g, R, y0, r1, y0 + 0.62, WHITE); skirt(b, g, r1, y0 + 0.62, r1, y0 + 0.78, WHITE); if (y0 < 15) skirt(b, g, r1, y0 + 0.78, R, y0 + 1.27, ZINC); else skirt(b, g, r1, y0 + 0.78, 0.92, y0 + 1.2, ZINC); }
  skirt(b, g, 0.92, 17.9, 0.05, 20.8, ZINC); skirt(b, g, 0.05, 20.8, 0.02, 21.4, ZINC); skirt(b, g, 0.02, 21.4, 0, 21.41, ZINC);
  // porch: a wooden lean-to between tower and wall, its door toward the street, steps down to the garden
  const t0 = n(9.45), t1 = n(10.55), O = 1.55, Y = 0.55, P: P2[] = [at(N, t0, O), at(N, t1, O), at(N, t1, 0)]; const S = face(fr(P[0], P[1]), LOW, 3.1, WHITE); opening(b, S, S.len / 2, 1.3, 0.22, 0.95, {depth: 0.13, edge: 0, reveal: WHITE}); const D = face(fr(P[1], P[2]), LOW, 3.1, WHITE); opening(b, D, D.len / 2, Y, 0.95, 2.1, {depth: 0.15, edge: 0.08, frame: WHITE, back: IRON}); wall(b, fr(at(N, t0, 0), P[0]), LOW, 3.1, WHITE);
  const q = [at(N, t0 - 0.1, O + 0.2), at(N, t1 + 1.1, O + 0.2), at(N, t1 + 1.1, 0), at(N, t0 - 0.1, 0)]; tri(b, ZINC, V(q[0], 3.15), V(q[1], 3.15), V(q[2], 3.95), V(q[3], 3.95)); tri(b, WHITE, V(q[3], 3.89), V(q[2], 3.89), V(q[1], 3.09), V(q[0], 3.09)); tri(b, WHITE, V(q[0], 3.09), V(q[1], 3.09), V(q[1], 3.15), V(q[0], 3.15)); tri(b, WHITE, V(q[1], 3.09), V(q[2], 3.89), V(q[2], 3.95), V(q[1], 3.15)); tri(b, WHITE, V(q[3], 3.89), V(q[0], 3.09), V(q[0], 3.15), V(q[3], 3.95));
  for (let k = 0; k < 7; k++) box(b, N, t1 + 0.24 * k, t1 + 0.24 * (k + 1), 0.25, 1.3, LOW, Y - 0.06 - 0.2 * k, FOOT);
}

/** The garden ridge ends in a gable over the rear wall: apex `AP` metres along it, the flat part at its left up to `KNEE`. */
const REAR = fr(R1, R0), RIDGE = 21.2, DECK = 17.4, AP = 8.76, KNEE = 5.9;
function roof(b: BuildingTools) {
  const G = 0.5, q = (t: number, o: number): P2 => at(F, t, -o), side = fr(E, R1), g0 = q(G, G), g1 = q(F.len, G), g2 = at(N, 0, -G), p1: P2 = [-4.8, -9.4], p2: P2 = [-9.1, -5.9], p3 = at(REAR, AP, 0), j: P2 = [-4, -4.5], k = at(REAR, KNEE, 0), z = at(side, 8.6, 0);
  capUp(b, [C, E, g1, g0], EAVE - 0.01, ZINC); capUp(b, [C, g0, g2, R0], EAVE - 0.01, ZINC);
  tri(b, TILE, V(g0, EAVE), V(g1, EAVE), V(p1, RIDGE), V(p2, RIDGE)); tri(b, TILE, V(g2, EAVE), V(g0, EAVE), V(p2, RIDGE), V(p3, RIDGE)); tri(b, TILE, V(g1, EAVE), V(z, DECK), V(p1, RIDGE)); tri(b, FLAT, V(p1, RIDGE), V(z, DECK), V(j, DECK), V(p2, RIDGE)); tri(b, FLAT, V(p2, RIDGE), V(j, DECK), V(k, DECK), V(p3, RIDGE)); capUp(b, [j, z, R1, k], DECK, FLAT);
  tri(b, BLACK, V(E, 0), V(R1, 0), V(R1, DECK), V(z, DECK), V(g1, EAVE), V(E, EAVE)); rear(b);
  // strip of attic windows between two chimneys, on the garden side
  const S = sub(N, n(13.5), 5.65, -0.34), X = face(S, EAVE - 0.01, 17.5, WHITE), w = S.len / 6; for (let k = 0; k < 6; k++) opening(b, X, w * (k + 0.5), EAVE + 0.2, w - 0.22, 1.05, {depth: 0.13, edge: 0.05, frame: WHITE, cols: 2, rows: 2, bar: 0.05}); box(b, S, -0.08, S.len + 0.08, -1.2, 0.12, 17.5, 17.62, WHITE); for (const s of [0, 1]) wall(b, s ? fr(at(S, S.len, 0), at(S, S.len, -1.2)) : fr(at(S, 0, -1.2), at(S, 0, 0)), EAVE, 17.5, WHITE);
  for (const [t, w0, y] of [[12.95, 0.85, 18.05], [19.55, 0.62, 19.3]]) { box(b, N, n(t) - w0 / 2, n(t) + w0 / 2, -1.7, -0.6, EAVE - 0.01, y, BLACK); box(b, N, n(t) - w0 / 2 - 0.06, n(t) + w0 / 2 + 0.06, -1.76, -0.54, y, y + 0.16, BLACK); } for (const o of [-1, -1.35]) box(b, N, n(19.55) - 0.12, n(19.55) + 0.12, o - 0.12, o + 0.12, 19.46, 19.95, BLACK);
  // the two low wings behind: two rows of windows, a white glazed veranda on the roof
  const A = fr(W1, WN), TOP1 = 5.5, X1 = face(A, LOW, TOP1, BLACK); wall(b, fr(RM, W1), LOW, TOP1, BLACK); wall(b, fr(WN, R0), LOW, TOP1, BLACK); capUp(b, [RM, W1, WN, R0], TOP1, FLAT); slab(b, A.f, A.len / 2, TOP1 - 0.1, A.len + 0.2, 0.2, 0.12, WHITE);
  for (const t of [1.55, 3.45, 5.35, 7.2, 9.1]) for (const y of [-0.45, 2.6]) { opening(b, X1, t, y, 1.42, 1.9, {depth: 0.15, edge: 0.08, frame: WHITE, cols: 2, bars: [0.95], bar: 0.08}); slab(b, A.f, t, y - 0.08, 1.5, 0.08, 0.07, WHITE); }
  const I = sub(A, 0.6, A.len - 1.1, -0.35), d = 3.6, Y = face(I, TOP1, 7.15, WHITE); opening(b, Y, 0.36, TOP1 + 0.1, 0.6, 1.45, {depth: 0.12, edge: 0.05, frame: WHITE}); opening(b, Y, I.len - 0.36, TOP1 + 0.1, 0.6, 1.45, {depth: 0.12, edge: 0.05, frame: WHITE}); for (let k = 1; k < 9; k++) slab(b, I.f, 0.8 + k * (I.len - 1.6) / 9, TOP1, 0.06, 1.6, 0.04, WHITE);
  const a0 = at(I, 0, 0), a1 = at(I, I.len, 0), c0 = at(I, 0, -1), c1 = at(I, I.len, -1), e0 = at(I, 0, -d), e1 = at(I, I.len, -d); tri(b, 'glass', V(a0, 7.15), V(a1, 7.15), V(c1, 7.85), V(c0, 7.85)); for (let k = 0; k <= 10; k++) { const m = at(I, I.len * k / 10, 0), o = at(I, I.len * k / 10, -1), w = at(I, Math.min(I.len, I.len * k / 10 + 0.07), 0), v = at(I, Math.min(I.len, I.len * k / 10 + 0.07), -1); if (k < 10) tri(b, WHITE, V(m, 7.2), V(w, 7.2), V(v, 7.9), V(o, 7.9)); }
  tri(b, WHITE, V(e0, TOP1), V(a0, TOP1), V(a0, 7.15), V(c0, 7.85), V(e0, 7.85)); tri(b, WHITE, V(a1, TOP1), V(e1, TOP1), V(e1, 7.85), V(c1, 7.85), V(a1, 7.15)); wall(b, fr(e1, e0), TOP1, 7.85, WHITE); capUp(b, [c0, c1, e1, e0], 7.85, ZINC);
  const B = fr(W2, W1), X2 = face(B, LOW, 4.7, BLACK); wall(b, fr(R1, W2), LOW, 4.7, BLACK); capUp(b, [R1, W2, W1, RM], 4.7, FLAT); opening(b, X2, B.len / 2, 2.4, 0.42, 0.75, {depth: 0.14, edge: 0.06, frame: WHITE});
}

/** The rear above the low wing: stair windows at the left, a dormer balcony, the gable with its white boarding cut to an arch. */
function rear(b: BuildingTools) {
  const L = face(sub(REAR, 0, KNEE), 0, DECK, BLACK), M = sub(REAR, KNEE, REAR.len - KNEE), X = face(M, 0, EAVE, BLACK), p = (t: number, y: number) => V(at(REAR, t, 0), y);
  for (const y of [8, 11.5, 15]) sash(b, L, 1.11, y, y + 1.4, 0.8); sash(b, L, 4.86, 10.2, 11.5, 0.88); sash(b, L, 4.81, 13.1, 14.75, 0.88); opening(b, L, 4.75, 15.6, 2, 0.66, {depth: 0.15, edge: 0.07, frame: WHITE, cols: 4}); slab(b, REAR.f, 4.75, 15.2, 2.4, 0.28, 0.4, WHITE); slab(b, REAR.f, 4.75, 16.26, 2.3, 0.12, 0.2, WHITE); box(b, REAR, 0, KNEE, -0.2, 0.08, DECK - 0.02, DECK + 0.12, ZINC);
  sash(b, X, 7.01 - KNEE, 10.2, 11.5, 0.88); opening(b, X, 10.21 - KNEE, 10.2, 1.85, 1.3, {depth: 0.17, edge: 0.09, frame: WHITE, cols: 2, bars: [0.8], bar: 0.09}); opening(b, X, 8.66 - KNEE, 13.1, 2.35, 2.5, {depth: 0.17, edge: 0.1, frame: WHITE, cols: 3, bars: [0.8, 1.65], bar: 0.09}); slab(b, REAR.f, 8.66, 13, 2.45, 0.1, 0.08, WHITE);
  const a = 7.7, z = 9.9, up = (t: number) => t < AP ? RIDGE - (AP - t) * (RIDGE - DECK) / (AP - KNEE) : RIDGE - (t - AP) * (RIDGE - EAVE) / (REAR.len - AP), H = face(sub(REAR, a, z - a), EAVE, 18.4, BLACK); opening(b, H, 8.66 - a, 16.9, 0.95, 1.3, {depth: 0.15, edge: 0.09, frame: WHITE, cols: 2, bars: [0.8], bar: 0.07});
  tri(b, BLACK, p(KNEE, EAVE), p(a, EAVE), p(a, up(a)), p(KNEE, DECK)); tri(b, BLACK, p(a, 18.4), p(z, 18.4), p(z, up(z)), p(AP, RIDGE), p(a, up(a))); tri(b, BLACK, p(z, EAVE), p(REAR.len, EAVE), p(z, up(z)));
  const O: P2[] = [[3, 16.7], [2.06, 18.45], [1.06, 20.2], [0, 21.95]], I: P2[] = [[2.6, 16.7], [1.86, 18.1], [1.06, 18.72], [0, 18.72]];
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const r: [number, number][] = [O[k], O[k + 1], I[k + 1], I[k]].map(v => [v[0] * s, v[1]]); poly(b, REAR.f, AP, 0, r, 0.3, WHITE); }
}

export function buildWeteringschans113(b: BuildingTools, decal: Decal) { resetFaces(); front(b, decal); garden(b, decal); oriel(b); tower(b); roof(b); flushFaces(b); }
