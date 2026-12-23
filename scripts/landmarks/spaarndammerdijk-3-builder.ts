import type {BuildingTools} from './cultural-builders';
import {addPolys, band, face, flushFaces, opening, planFrame, resetFaces, strut, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';
import {ledgeStrip, poly, segBand, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {storeSign, type Decal} from './store-sign-kit';

/**
 * Spaarndammerdijk 3, at the corner of the Spaarndammerstraat: BAG pand 0363100012095236, 2005, 28 addresses. Flats behind a screen of
 * purple-brown brick fins that stand closer together towards the bend, open galleries between them and the sky through the top row;
 * under a white band an Albert Heijn between round walls of white ribbed concrete. The two brick houses of about 1900 beside it on the
 * Spaarndammerstraat belong to the same pand and carry the shop on.
 *
 * Plan frame: (east, north) metres from the pand's vertex average, so (u, v) = (native x, -native z). y = 0 is the pavement (2.6 m NAP,
 * the old dike); the courtyard behind lies about 2.6 m lower.
 * Measured on Gemeente Amsterdam panoramas (CC BY 4.0) of 11 September and 16 October 2024, each stretch laid flat on the BAG outline.
 * Rear outline and low parts from 3DBAG LoD2.2 (CC BY 4.0).
 * INFERRED: the courtyard side, the doors in the galleries, how deep the round walls stand back (from the panoramas of 29 January 2020).
 */
const {fr, capUp, capDown} = planFrame([0, 0], [1, 0], [0, -1]);
const H0: P2 = [10.286, -18.427], A0: P2 = [8.49, -8.26], A1: P2 = [1.07, 12.66], B0: P2 = [1.35, 15.27], B1: P2 = [-6.67, 25.5];
const A = fr(A0, A1), B = fr(B0, B1), BEND = fr(A1, B0), HOUSE = fr(H0, A0), S = 0.35, ROOF = 16.6;
const at = (F: FR, t: number, o: number): P2 => [F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * o, -(F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * o)];
/** The front line of the flats, `o` metres out of the brick. */
const front = (o: number): P2[] => {
  const p = [at(A, S, 0), A1, B0, B1], n = p.slice(1).map((q, i): P2 => { const l = Math.hypot(q[0] - p[i][0], q[1] - p[i][1]); return [(q[1] - p[i][1]) / l, -(q[0] - p[i][0]) / l]; });
  return p.map((q, i): P2 => { const a = n[Math.max(0, i - 1)], c = n[Math.min(2, i)], k = o / (1 + a[0] * c[0] + a[1] * c[1]); return [q[0] + (a[0] + c[0]) * k, q[1] + (a[1] + c[1]) * k]; });
};
/** A closed beam along the front between `o` and `i` metres out. */
function beam(b: BuildingTools, o: number, i: number, y0: number, y1: number, c: Col) {
  const p = front(o), q = front(i);
  for (let k = 0; k < 3; k++) { const r: P2[] = [p[k], p[k + 1], q[k + 1], q[k]]; wall(b, fr(p[k], p[k + 1]), y0, y1, c); wall(b, fr(q[k + 1], q[k]), y0, y1, c); capUp(b, r, y1, c); capDown(b, r, y0, c); }
  wall(b, fr(q[0], p[0]), y0, y1, c); wall(b, fr(p[3], q[3]), y0, y1, c);
}
const PIERS_A = [[0.35, 1.42], [2.35, 3.38], [4.3, 5.4], [6.35, 7.42], [8.35, 9.4], [10.2, 11.1], [11.9, 12.8], [13.45, 14.45], [15.05, 15.95], [16.55, 17.45], [18.05, 18.9], [19.35, 20.05], [20.4, 21.1], [21.45, 22.15]];
const PIERS_B = [[0.3, 1.02], [1.35, 1.98], [2.4, 3.05], [3.6, 4.25], [4.95, 5.7], [6.45, 7.3], [8.15, 9], [9.9, 10.9], [11.95, 13]];
const PIERS_BEND = [[0.3, 0.86], [1.16, 1.72], [2.04, 2.58]];
const D = 0.8;

/** The upper floors: fins, the galleries behind them, and flats right behind the fins at both ends. */
function fins(b: BuildingTools) {
  for (const [F, ps] of [[A, PIERS_A], [BEND, PIERS_BEND], [B, PIERS_B]] as [FR, number[][]][]) {
    for (const [a, c] of ps) for (const [y0, y1] of [[4.65, 13.05], [13.4, 15.95]]) slab(b, F.f, (a + c) / 2, y0, c - a, y1 - y0, D, 'brick', -D);
    for (let i = 0; i + 1 < ps.length; i++) {
      const a = ps[i][1], c = ps[i + 1][0], flat = F === A ? i < 2 : F === B && i > 3;
      if (flat) continue;
      for (const [y0, h] of [[4.65, 0.55], [6.85, 1.25], [9.75, 1.25], [13.4, 0.6]]) slab(b, F.f, (a + c) / 2, y0, c - a, h, 0.07, 'concrete', -0.42);
      for (const y of [5.36, 8.26, 11.16, 14.2]) ledgeStrip(b, F.f, (a + c) / 2, y, c - a, 0.04, 0.04, 'copper', -0.4);
    }
  }
  beam(b, 0.1, -2.4, 3.65, 4.65, 'stone'); beam(b, 0.12, -D, 13.05, 13.4, 'stone'); beam(b, 0.14, -D, 15.95, ROOF, 'stone');
  for (const y of [6.85, 9.75]) beam(b, -0.5, -2.4, y, y + 0.22, 'copper'); beam(b, -D, -2.4, 13.1, 13.35, 'copper');
  // flats at the ends
  for (const [F, t0, t1, ps] of [[A, S, 5.34, PIERS_A.slice(0, 3)], [B, 5.02, 13, PIERS_B.slice(4)]] as [FR, number, number, number[][]][]) {
    const X = face(sub(F, t0, t1 - t0, -0.45), 4.65, 15.98, 'brick');
    for (let i = 0; i + 1 < ps.length; i++) {
      const a = ps[i][1] - t0, c = ps[i + 1][0] - t0, t = (a + c) / 2, w = c - a - 0.02;
      for (const [y, h] of [[5.2, 1.65], [8.1, 1.65], [11, 1.75], [14, 1.75]]) { opening(b, X, t, y, w, h, {depth: 0.16, edge: 0.06}); ledgeStrip(b, X.f, t, y + 0.2, w, 0.04, 0.05, 'copper', 0.07); }
      for (const [y, h] of [[4.65, 0.5], [6.87, 1.2], [9.77, 1.2], [13.42, 0.55]]) slab(b, X.f, t, y, w, h, 0.06, 'concrete');
    }
    capUp(b, [at(F, t0, -0.3), at(F, t1, -0.3), at(F, t1, -2.5), at(F, t0, -2.5)], 16.1, 'slate');
    const e = F === A ? t1 : t0; wall(b, F === A ? fr(at(F, e, -0.45), at(F, e, -2.4)) : fr(at(F, e, -2.4), at(F, e, -0.45)), 4.65, 16.1, 'sandstone');
  }
  // the cream wall at the back of the galleries
  const q = front(-2.4);
  for (let k = 0; k < 3; k++) {
    const X = face(fr(q[k], q[k + 1]), 4.65, 16.4, 'sandstone'), n = Math.floor(X.len / 3.9);
    if (X.len > 4) for (let j = 0; j < n; j++) for (const y of [4.7, 7.12, 10.02, 13.42]) { const t = X.len / n * (j + 0.5); opening(b, X, t - 0.8, y, 0.95, 2.15, {depth: 0.14, edge: 0.08, back: 'copper'}); opening(b, X, t + 0.7, y + 0.85, 1.2, 1.25, {depth: 0.16, edge: 0.07}); }
  }
  // the slanting steel over the open top row
  for (let i = 2; i < PIERS_A.length; i++) { const t = (PIERS_A[i][0] + PIERS_A[i][1]) / 2 - 0.6, p = at(A, t, -D + 0.05), r = at(A, t - 0.5, -2.35); if (t > 5.6) strut(b, [p[0], 16.35, -p[1]], [r[0], 14.6, -r[1]], 0.06, 'copper', 4); }
}

/** White concrete with upright ribs from p to q. */
function ribbed(b: BuildingTools, p: P2, q: P2, gaps: number[][] = []): Face {
  const X = face(fr(p, q), -0.3, 3.65, 'stone'), n = Math.max(1, Math.round(X.len / 0.34));
const w = X.len / n, D0 = 0.004, D1 = 0.08, Y0 = -0.2, Y1 = 3.64, up: {pts: [number, number, number][]}[] = [], down: typeof up = [];
  for (let k = 0; k < n; k++) {
    const t = w * k, m = t + w * 0.7, e = t + w; if (gaps.some(([a, c]) => e > a - 0.03 && t < c + 0.03)) continue;
    up.push({pts: [[t, Y0, D0], [m, Y0, D1], [m, Y1, D1], [t, Y1, D0]]}); down.push({pts: [[m, Y0, D1], [e, Y0, D0], [e, Y1, D0], [m, Y1, D1]]});
  }
  if (up.length) { addPolys(b, X.f, up, 'stone'); addPolys(b, X.f, down, 'pink'); }
  return X;
}
function ground(b: BuildingTools, decal: Decal) {
  const ah = {front: 'ah', paint: '#d9dad6', signs: {}}, R = 1.5, run = (F: FR, ps: number[][]) => ps.slice(1).forEach((p, i) => ribbed(b, at(F, ps[i][0], -ps[i][1]), at(F, p[0], -p[1])));
  // the shop window, a door and the first round corner
  wall(b, fr(at(A, -0.1, -0.26), at(A, S + 0.02, -0.26)), -0.3, 3.65, 'stone');
  let X = ribbed(b, at(A, S, -0.2), at(A, 7.1, -0.2), [[1, 3.98], [5.1, 6.2]]);
  faceRetailBay(b, X, 1, 3.98, [0.35, 2.98], {...ah, door: false}); opening(b, X, 5.65, 0.1, 0.92, 2.8, {depth: 0.25, edge: 0.1, frame: 'concrete', back: 'copper'});
  run(A, [[7.1, 0.2], [7.55, 0.55], [7.8, 1], [7.9, R]]);
  // the entrance behind two white columns
  X = face(fr(at(A, 7.9, -R), at(A, 16, -R)), -0.3, 3.65, 'stone');
  faceRetailBay(b, X, 0.1, 3.75, [0.05, 3.5], ah); faceRetailBay(b, X, 3.85, 8, [0.05, 3.5], {...ah, door: false});
  const col = (p: P2) => strut(b, [p[0], -0.1, -p[1]], [p[0], 3.66, -p[1]], 0.17, 'stone', 12);
  col(at(A, 11.8, -0.35)); col(at(BEND, 2.05, -0.4));
  run(A, [[16, R], [16.15, 0.95], [16.6, 0.5], [17.3, 0.25], [18.4, 0.2], [19.6, 0.25], [20.4, 0.55], [20.85, 1], [21, R]]);
  slab(b, sub(A, 0, 22, -0.21).f, 17.35, 1.45, 0.55, 0.7, 0.06, 'stone', 0.06);
  // the flats' glass hall round the bend
  const c = front(-R), g = at(B, 3.1, -0.85);
  for (const [p, q] of [[at(A, 21, -R), c[1]], [c[1], c[2]], [c[2], g]] as P2[][]) { X = face(fr(p, q), -0.3, 3.65, 'stone'); wall(b, sub(X, 0, X.len, -0.6), -0.3, 3.65, 'stone'); const n = Math.max(1, Math.round(X.len / 1.3)); for (let j = 0; X.len > 0.9 && j < n; j++) opening(b, X, X.len / n * (j + 0.5), 0.15, X.len / n - 0.12, 3.35, {depth: 0.14, edge: 0.06, bars: [1.25]}); }
  // the coffeeshop's door and the garage gate
  ribbed(b, g, at(B, 5.6, -0.2)); X = ribbed(b, at(B, 5.6, -0.2), at(B, 13, -0.2), [[0.65, 1.8], [3, 5.85]]);
  opening(b, X, 1.22, 0.1, 0.95, 2.75, {depth: 0.35, edge: 0.1, frame: 'concrete', bars: [2.2]});
  opening(b, X, 4.42, 0.05, 2.65, 2.8, {depth: 0.35, edge: 0, back: 'concrete'}); for (const y of [0.6, 1.15, 1.7, 2.25]) ledgeStrip(b, X.f, 4.42, y, 2.6, 0.03, 0.04, 'copper', -0.35);
  // signs on the white band
  storeSign(decal, 'albert-heijn', '#1f9fdc', A.f, 10.35, 3.86, 3.95, 0.13, 0.09); slab(b, A.f, 10.35, 3.5, 4.25, 0.15, 0.1, 'blue', 0.11);
  storeSign(decal, 'coffeeshop', '#2fae3e', B.f, 7.3, 3.83, 2.75, 0.13, 0.08);
  for (const [F, t] of [[A, 0.62], [B, 0.62]] as [FR, number][]) {
    slab(b, F.f, t, 3.85, 0.1, 0.55, 0.6, 'blue', 0.2); slab(b, F.f, t, 4.1, 0.06, 0.06, 0.12, 'copper', 0.1);
    for (const s of [-1, 1]) { const p = at(F, t + s * 0.05, s < 0 ? 0.24 : 0.76), q = at(F, t + s * 0.05, s < 0 ? 0.76 : 0.24); storeSign(decal, 'ah', '#ffffff', fr(p, q).f, 0.26, 3.95, 0.34, 0.012, 0.01); }
  }
}

/** The two brick houses on the Spaarndammerstraat. */
function houses(b: BuildingTools, decal: Decal) {
  const F = face(HOUSE, 3.55, 13.1, 'gold'), white = {depth: 0.2, edge: 0.09, frame: 'stone' as Col}, ts = [1, 2.62, 4.32, 6.1, 7.75, 9.35], W = 1.02;
  for (const [f, y] of [4, 6.9, 9.8].entries()) for (const [i, t] of ts.entries()) {
    const french = f < 2 && i % 3 === 1, y0 = french ? y - 0.35 : y;
    opening(b, F, t, y, W, 1.98, {...white, bars: [1.36], ...(french ? {cols: 2} : {})}); if (french) slab(b, F.f, t, y0, W, 0.35, 0.05, 'stone'); slab(b, F.f, t, y0 - 0.1, W + 0.16, 0.1, 0.1, 'concrete');
    slab(b, F.f, t, y + 2.02, W, 0.2, 0.05, 'red'); segBand(b, F.f, t, y + 2.12, W + 0.3, 0.2, 0.2, 0.1, 'ochre');
    if (french) { for (const r of [0.05, 0.5, 0.95]) ledgeStrip(b, F.f, t, y0 + r, 1.2, 0.04, 0.04, 'copper', 0.2); for (let k = 0; k < 9; k++) ledgeStrip(b, F.f, t - 0.58 + k * 0.145, y0 + 0.05, 0.025, 0.92, 0.025, 'copper', 0.2); for (const s of [-0.6, 0.6]) slab(b, F.f, t + s, y0 + 0.5, 0.04, 0.05, 0.2, 'copper'); }
  }
  const edge = [0, ...ts.flatMap(t => [t - W / 2 - 0.12, t + W / 2 + 0.12]), F.len];
  for (const y of [4.95, 7.85, 10.75]) for (const dy of [0, 1.05]) for (let i = 0; i < edge.length; i += 2) if (edge[i + 1] - edge[i] > 0.1) slab(b, F.f, (edge[i] + edge[i + 1]) / 2, y + dy, edge[i + 1] - edge[i], 0.12, 0.05, 'ochre');
  for (const y of [6.35, 9.25, 12.1]) for (const t of [0.2, 1.82, 3.47, 5.05, 6.92, 8.55]) { ledgeStrip(b, F.f, t, y, 0.07, 0.34, 0.06, 'copper'); ledgeStrip(b, F.f, t, y + 0.18, 0.2, 0.06, 0.06, 'copper'); }
  slab(b, F.f, 5.22, 3.55, 0.1, 9.1, 0.1, 'concrete', 0.06);
  band(b, F, 0, F.len, 12.62, 13.05, 0.06, 'ochre'); band(b, F, 0, F.len + 0.2, 13.05, 13.25, 0.25, 'stone'); band(b, F, 0, F.len + 0.2, 13.25, 13.55, 0.45, 'stone');
  // mansard, dormers with their hoists
  const L = F.len, m = (t: number, k: number, o = 0): [number, number, number] => [t, 13.5 + 1.5 * k + o, -k + o];
  const side = (p: P2, r: P2): P2 => { const c = [r[0] - p[0], r[1] - p[1]], d = -(c[0] * F.f.n[0] - c[1] * F.f.n[1]); return [p[0] + c[0] / d, p[1] + c[1] / d]; }, k0 = side(H0, [0.04, -23.65]), k1 = side(A0, [-1.7, -13.6]);
  const tOf = (p: P2) => (p[0] - F.f.origin[0]) * F.f.tangent[0] + (-p[1] - F.f.origin[1]) * F.f.tangent[1];
  addPolys(b, F.f, [{pts: [m(0, 0), m(L, 0), [tOf(k1), 15, -1], [tOf(k0), 15, -1]]}], 'slate');
  for (const t of [1.05, 6.1, 9.45]) for (const [g, o, c] of [[0.5, 0.05, 'copper'], [0.42, 0.09, 'concrete']] as [number, number, Col][]) addPolys(b, F.f, [{pts: [m(t - g, 0.3, o), m(t + g, 0.3, o), m(t + g, 0.72, o), m(t - g, 0.72, o)]}], c);
  for (const t of [2.65, 7.75]) {
    slab(b, F.f, t, 13.5, 1.5, 1.72, 1.5, 'stone', -1.4); poly(b, F.f, t, 15.2, [[-0.98, 0], [0.98, 0], [0.98, 0.12], [0, 0.72], [-0.98, 0.12]], 1.7, 'stone', -1.45);
    slab(b, F.f, t, 13.62, 0.9, 1.45, 0.05, 'concrete', 0.1); slab(b, F.f, t, 13.62, 0.07, 1.45, 0.05, 'stone', 0.15); slab(b, F.f, t, 15.75, 0.1, 0.12, 1.1, 'stone', 0.2);
  }
  // ground floor: garage door, flats' door, the shop's folding doors
  const G = face(HOUSE, -0.3, 3.55, 'stone'); band(b, F, 0, L, 3.05, 3.5, 0.16, 'stone');
  opening(b, G, 1.85, 0.03, 2.55, 2.55, {depth: 0.5, edge: 0, back: 'concrete'}); for (const y of [0.5, 0.95, 1.4, 1.85]) ledgeStrip(b, G.f, 1.85, y, 2.5, 0.03, 0.04, 'copper', -0.5);
  opening(b, G, 4.2, 0.25, 0.85, 2.45, {...white, bars: [0.6]});
  faceRetailBay(b, G, 5.5, 9.75, [0.3, 2.75], {front: 'spaarndammer', paint: '#e4e2db', door: false, signs: {}});
  storeSign(decal, 'ah', '#1f9fdc', G.f, 7.05, 1.25, 0.6, 0.03, 0.03);
  // sides and back
  const q: P2[] = [A0, [-1.7, -13.6], [0.04, -23.65], H0]; for (let i = 0; i < 3; i++) wall(b, fr(q[i], q[i + 1]), i ? -0.3 : 3.55, 13.5, 'gold');
  capUp(b, [k0, k1, q[1], q[2]], 15, 'slate'); wall(b, fr(q[1], q[2]), 13.5, 15, 'slate');
  const l1 = fr(A0, q[1]), l2 = fr(q[2], H0), d = Math.hypot(k1[0] - A0[0], k1[1] - A0[1]), e = l2.len - Math.hypot(k0[0] - H0[0], k0[1] - H0[1]);
  addPolys(b, l1.f, [{pts: [[0, 13.5, 0], [l1.len, 13.5, 0], [l1.len, 15, 0], [d, 15, 0]]}], 'slate'); addPolys(b, l2.f, [{pts: [[0, 13.5, 0], [l2.len, 13.5, 0], [e, 15, 0], [0, 15, 0]]}], 'slate');
}

/** Courtyard side: flats over the low shop hall. */
function behind(b: BuildingTools) {
  const q = front(-2.4), T = 16.4, ring: P2[] = [q[3], [-16.67, 17.26], [-17.27, 16.76], [-13.17, 4.97], [-14.5, 3.8], [-7.3, -16.5], [-3.6, -14.6], q[0]];
  for (let i = 0; i + 1 < ring.length; i++) {
    const X = face(fr(ring[i], ring[i + 1]), i > 5 ? 3.55 : -0.3, T, 'brick'), n = Math.floor(X.len / 3.2);
    if (i === 2 || i === 4) for (let j = 0; j < n; j++) for (const y of [5.6, 8.5, 11.4, 14.1]) opening(b, X, X.len / n * (j + 0.5), y, 1.7, 1.5, {depth: 0.18, edge: 0.08, cols: 2});
  }
  for (const [F, t, y0] of [[B, 12.94, -0.25], [A, S + 0.26, 3.6]] as [FR, number, number][]) slab(b, fr(at(F, t, -0.06), at(F, t, -2.36)).f, 1.15, y0, 2.3, T - 0.05 - y0, 0.2, 'brick', -0.2);
  capUp(b, [q[0], q[1], q[2], ...ring.slice(0, 7)], T, 'slate');
  // the low shop hall in the courtyard, a row of high windows on its long side
  const low: P2[] = [[-13.17, 4.97], [-21.52, 2.06], [-18.75, -33.22], [-10.97, -29.26], [0.04, -23.65], [-1.7, -13.6], [-3.6, -14.6], [-7.3, -16.5], [-14.5, 3.8]];
  for (let i = 0; i < 4; i++) { const X = face(fr(low[i], low[i + 1]), -0.3, 4.9, 'gold'); if (i === 1) for (let j = 0; j < 8; j++) opening(b, X, X.len / 8 * (j + 0.5), 2.6, 2, 1.1, {depth: 0.18, edge: 0.08, cols: 2}); }
  capUp(b, low, 4.9, 'slate');
}

export function buildSpaarndammerdijk3(b: BuildingTools, decal: Decal) { resetFaces(); fins(b); ground(b, decal); houses(b, decal); behind(b); flushFaces(b); }
