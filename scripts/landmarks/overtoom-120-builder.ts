import type {BuildingTools} from './cultural-builders';
import {band, face, flushFaces, geom, opening, planFrame, resetFaces, strut, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';
import {archBand, awning, ledgeStrip, poly, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {storeSign, type Decal} from './store-sign-kit';

/**
 * Overtoom 120: BAG pand 0363100012089314, 1927. Hotel Abba over an Albert Heijn: a long brown brick front between two towers, a terrace the
 * whole width behind a brick parapet with the hotel's blue letters, shop windows in oak with coloured glass above. The same pand holds the
 * old house to its left and a house on the street behind, joined by the low hall of the supermarket.
 *
 * Plan frame: (east, north) metres from the pand's vertex average, so (u, v) = (native x, -native z). y = 0 is the pavement (0.1 m under NAP).
 * Measured on Gemeente Amsterdam panoramas (CC BY 4.0) of 31 July 2025 and 7 January 2019, laid flat on the BAG outline; what stands before
 * the wall is corrected for its depth. Roofs from 3DBAG LoD2.2 (CC BY 4.0). INFERRED: the courtyard sides, the depth of the stairs.
 */
const {fr, capUp, capDown} = planFrame([0, 0], [1, 0], [0, -1]);
const FRONT = fr([-11.589, -40.633], [21.045, -27.953]), X0 = 6.15, L = FRONT.len;
const WHITE: Col = 'stone', OAK: Col = 'ochre', pane = {depth: 0.17, edge: 0.09, frame: WHITE};
const TL: [number, number] = [7.1, 9.9], TR: [number, number] = [31.65, 34.45], TOP = 17.65, TOWER = 20, STEP = 12.9;
const at = (F: FR, t: number, o: number): P2 => [F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * o, -(F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * o)];
/** A box before (or behind) the wall: from t0 to t1, from o0 to o1 off it. */
function box(b: BuildingTools, F: FR, t0: number, t1: number, o0: number, o1: number, y0: number, y1: number, c: Col, top: Col = c, under: Col = c) {
  const p = [at(F, t0, o1), at(F, t1, o1), at(F, t1, o0), at(F, t0, o0)];
  p.forEach((q, i) => wall(b, fr(q, p[(i + 1) % 4]), y0, y1, c)); capUp(b, p, y1, top); capDown(b, p, y0, under);
}

/** Sash windows side by side: `n` lights, the meeting rail over the middle, a green sill. */
const sashes = (b: BuildingTools, F: Face, t: number, y: number, n: number, w = n * 1.02, h = 1.7) => { opening(b, F, t, y, w, h, {...pane, cols: n, bar: 0.15, bars: [h * 0.56]}); slab(b, F.f, t, y - 0.09, w + 0.08, 0.09, 0.07, 'green'); };
/** Terrace doors: a pair of doors between side lights, a row of small panes on top. */
const terrace = (b: BuildingTools, F: Face, t: number, n: number, w: number, top = 6.38) => opening(b, F, t, 3.4, w, top - 3.4, {...pane, cols: n, bar: 0.12, bars: [2.42]});

function hotel(b: BuildingTools) {
  // the long wall: plain to the brick step, a hand's breadth further out above it
  const M = sub(FRONT, TL[1], TR[0] - TL[1]), F = face(M, 3.1, STEP, 'brick'), U = sub(M, 0, M.len, 0.1), G = face(U, STEP, TOP, 'brick'), o = TL[1];
  capDown(b, [at(FRONT, o, 0.1), at(FRONT, TR[0], 0.1), at(FRONT, TR[0], 0), at(FRONT, o, 0)], STEP, 'brick');
  const rows: [number, number][] = [[12.05, 2], [15.1, 2], [18.8, 3], [22.83, 3], [26.47, 2], [29.52, 2]];
  for (const [t, n] of rows) for (const y of [7.95, 11.05]) sashes(b, F, t - o, y, n);
  for (const [t, n, w] of [[11.95, 2, 1.6], [15.25, 2, 1.6], [18.8, 4, 3.05], [22.75, 4, 3.05], [26.25, 2, 1.6], [29.65, 2, 1.6]]) terrace(b, F, t - o, n, w);
  for (const t of [12.55, 14.4, 16.22, 18.05, 19.88, 21.68, 23.5, 25.34, 27.17, 29.02]) { opening(b, G, t - o, 14.45, 0.98, 0.9, {...pane, edge: 0.13}); slab(b, U.f, t - o, 14.37, 1.06, 0.08, 0.06, 'slate'); }
  band(b, U, 0, U.len, TOP, TOP + 0.12, 0.09, 'copper');
  for (const t of [12.5, 17.95, 23.45, 28.95]) { const P = (y: number, d: number): [number, number, number] => { const q = at(FRONT, t, d); return [q[0], y, -q[1]]; }; strut(b, P(16.2, 0.05), P(17.95, 1.25), 0.06, 'slate', 6); }
  // the towers
  for (const [t0, t1] of [TL, TR]) {
    const w = t1 - t0, T = face(sub(FRONT, t0, w, 0.3), 3.1, TOWER, 'brick'), c = w / 2;
    for (const y of [8.05, 11.4]) {
      opening(b, T, c, y + 0.1, 1.86, 1.62, {...pane, cols: 2, bar: 0.15, bars: [0.95]});
      for (const s of [-1, 1]) slab(b, T.f, c + s * 1.16, y, 0.44, 1.84, 0.07, WHITE); for (const yy of [y - 0.02, y + 1.74]) slab(b, T.f, c, yy, 2.76, 0.12, 0.09, WHITE);
    }
    terrace(b, T, c, 2, 1.9, 6.55); for (const s of [-1, 1]) slab(b, T.f, c + s * 1.17, 3.4, 0.42, 3.2, 0.07, WHITE);
    opening(b, T, c, 14.85, 1.12, 0.86, {...pane, edge: 0.13}); slab(b, T.f, c, 14.77, 1.2, 0.08, 0.06, 'slate');
    const p = [at(FRONT, t0, 0.3), at(FRONT, t1, 0.3), at(FRONT, t1, -2.6), at(FRONT, t0, -2.6)];
    wall(b, fr(p[1], p[2]), 3.1, TOWER, 'brick'); wall(b, fr(p[2], p[3]), TOP - 0.3, TOWER, 'brick'); wall(b, fr(p[3], p[0]), 3.1, TOWER, 'brick'); capUp(b, p, TOWER, 'greyBrick'); capDown(b, [p[0], p[1], at(FRONT, t1, 0), at(FRONT, t0, 0)], 3.1, 'brick');
    band(b, T, 0, w, TOWER, TOWER + 0.12, 0.08, 'copper');
    box(b, FRONT, t0 - 0.25, t1 + 0.25, 0, 1.4, 6.76, 7.08, 'concrete', 'concrete', 'slate');
  }
  for (const [t0, t1] of [[X0, TL[0]], [TR[1], L]]) { wall(b, sub(FRONT, t0, t1 - t0), 3.1, 17.1, 'brick'); band(b, sub(FRONT, t0, t1 - t0), 0, t1 - t0, 17.1, 17.2, 0.06, 'copper'); }
  box(b, FRONT, TL[1] + 0.25, TR[0] - 0.25, 0, 1.12, 6.42, 6.74, 'concrete', 'concrete', 'slate');
  // the terrace
  const a = 6.7, z = 34.65;
  box(b, FRONT, a, z, 0, 1.19, 3.08, 3.34, WHITE); box(b, FRONT, a, z, 0.95, 1.15, 3.34, 4.42, 'brick', 'copper'); band(b, sub(FRONT, a, z - a, 1.15), 0, z - a, 4.36, 4.46, 0.05, 'copper');
  for (const [t0, t1] of [[a, a + 0.2], [z - 0.2, z]]) box(b, FRONT, t0, t1, 0, 0.94, 3.34, 4.42, 'brick', 'copper');
  box(b, FRONT, 20.6, 21.1, 0, 0.75, 3.34, 6.42, 'brick'); for (const t of [13.5, 28.05]) box(b, FRONT, t - 0.04, t + 0.04, 0, 0.9, 3.34, 5.5, WHITE);
}

/** Two rows of coloured panes in an oak frame over a shop window; `dim`: the dark lit-from-behind panes the shop's letters hang before. */
function colouredGlass(b: BuildingTools, F: FR, t0: number, t1: number, dim = false) {
  band(b, F, t0, t1, 2.42, 3.08, 0.06, OAK); const n = Math.round((t1 - t0 - 0.1) / 0.3), w = (t1 - t0 - 0.1) / n, tone: Col[] = ['blue', 'gold', 'green', 'pink'];
  for (let r = 0; r < 2; r++) for (let k = 0; k < n; k++) slab(b, F.f, t0 + 0.05 + w * (k + 0.5), 2.48 + r * 0.29, w - 0.05, 0.25, 0.04, dim ? 'slate' : tone[(k * 3 + r * 2 + (k % 5 === 0 ? 1 : 0)) % 4], 0.065);
}
function stairs(b: BuildingTools, F: Face, t: number, w = 1.15) {
  F.holes.push({t0: t - w / 2, t1: t + w / 2, y0: 0.04, y1: 3, depth: 2.4, back: 'copper'}); for (let k = 0; k < 9; k++) slab(b, F.f, t, 0.04 + k * 0.19, w - 0.06, 0.19, 0.26, 'concrete', -0.32 - k * 0.23);
  awning(b, F.f, t, 2.35, w + 0.1, 0.72, 0.62, 'slate'); for (const s of [-1, 1]) slab(b, F.f, t + s * 0.88, 1.85, 0.42, 0.5, 0.06, 'slate');
}
function ground(b: BuildingTools, decal: Decal) {
  const F = face(sub(FRONT, X0, L - X0), -0.3, 3.1, 'sandstone'), o = X0, ah = {front: 'overtoom', paint: '#8a5a30', signs: {}};
  opening(b, F, 8.6 - o, 0.04, 2.75, 2.72, {depth: 0.35, edge: 0.12, frame: OAK, back: OAK, cols: 2, bar: 0.05, barCol: 'copper'}); for (const s of [-0.68, 0.68]) for (const y of [0.35, 1.5]) slab(b, F.f, 8.6 - o + s, y, 1, 0.95, 0.04, OAK, -0.33);
  for (const [a, c, door] of [[10.12, 12.25, 0], [15, 20.25, 1], [21.35, 26.65, 0], [29.4, 33.95, 0]]) { faceRetailBay(b, F, a - o, c - o, [door ? 0.06 : 0.55, 2.4], {...ah, ...(door ? {} : {door: false})}); colouredGlass(b, FRONT, a - 0.03, c + 0.03, !!door); if (!door) band(b, FRONT, a - 0.03, c + 0.03, 0.42, 0.53, 0.07, OAK); }
  stairs(b, F, 13.55 - o); stairs(b, F, 28.1 - o);
  storeSign(decal, 'albert-heijn', '#2fa4e0', FRONT.f, 17.6, 2.46, 4.2, 0.13, 0.05);
  storeSign(decal, 'hotel-abba', '#2546b8', FRONT.f, 20.55, 3.62, 4.9, 1.16, 0.07);
}

/** A tall window of the 1880s: two lights under a small top light, white head stone. */
function old(b: BuildingTools, F: Face, t: number, y: number, h: number, w = 1.14, doors = false) {
  opening(b, F, t, y, w, h, {...pane, ...(doors ? {cols: 2, bar: 0.14} : {}), bars: [h * 0.7]}); slab(b, F.f, t, y - 0.1, w + 0.16, 0.1, 0.09, WHITE); slab(b, F.f, t, y + h + 0.02, w + 0.14, 0.13, 0.07, WHITE); slab(b, F.f, t, y + h + 0.02, 0.2, 0.36, 0.1, WHITE);
}
/** An iron balcony on two stone brackets. */
function ironBalcony(b: BuildingTools, F: FR, t: number, y: number, w = 1.9) {
  box(b, F, t - w / 2, t + w / 2, 0, 0.75, y - 0.16, y, WHITE); for (const s of [-1, 1]) slab(b, F.f, t + s * (w / 2 - 0.2), y - 0.7, 0.16, 0.54, 0.4, WHITE);
  const R = sub(F, t - w / 2, w, 0.7), n = 12; for (const r of [0.08, 0.5, 0.88]) ledgeStrip(b, R.f, w / 2, y + r, w, 0.035, 0.035, 'slate'); for (let k = 0; k <= n; k++) ledgeStrip(b, R.f, 0.02 + (w - 0.04) * k / n, y + 0.02, 0.025, 0.88, 0.025, 'slate');
  for (const s of [-1, 1]) for (const r of [0.08, 0.88]) slab(b, F.f, t + s * (w / 2 - 0.02), y + r, 0.035, 0.035, 0.7, 'slate');
}
function oldHouse(b: BuildingTools) {
  const A = sub(FRONT, 0, X0), F = face(A, 1.95, 12.1, 'red'), G = face(A, -0.3, 1.95, 'concrete'), x = [1.42, 3.32, 5.15];
  for (const [y, h] of [[5.75, 2.1], [9.05, 2.1]]) x.forEach((t, i) => old(b, F, t, y, h, 1.14, i === 1));
  ironBalcony(b, A, x[1], 5.7); ironBalcony(b, A, x[1], 9); for (const t of [x[1], x[2]]) { old(b, F, t, 2.3, 2.1); opening(b, G, t, 0.04, 0.95, 1.75, {depth: 0.2, edge: 0.08, frame: 'slate', back: 'slate'}); }
  // the front door over its steps
  opening(b, F, x[0] - 0.12, 1.97, 1.36, 2.55, {depth: 0.35, edge: 0.12, frame: WHITE, back: 'slate', cols: 2, bars: [1.9]}); slab(b, F.f, x[0] - 0.12, 4.55, 1.8, 0.2, 0.16, WHITE);
  for (let k = 0; k < 6; k++) slab(b, A.f, x[0] - 0.12, 0, 1.3, 1.92 - k * 0.32, 0.24 * (k + 1), 'concrete');
  for (const y of [1.98, 4.85, 5.35, 7, 8.25, 8.7, 10.2, 11.45]) band(b, A, 0, X0, y, y + 0.13, 0.04, WHITE);
  // cornice on brackets, slate roof with its dormer
  band(b, A, 0, X0, 12.1, 12.75, 0.1, WHITE); band(b, A, 0, X0, 12.75, 13.15, 0.55, WHITE); wall(b, A, 12.1, 13.15, WHITE); for (const t of [0.25, 2.35, 4.25, 5.9]) slab(b, A.f, t, 12.05, 0.2, 0.7, 0.4, WHITE);
  const p = [at(A, 0, 0), at(A, X0, 0), at(A, X0, -1), at(A, 0, -1)], y0 = 13.15, y1 = 15.6, V = (q: P2, y: number) => [q[0], y, -q[1]];
  b.add(geom([...V(p[0], y0), ...V(p[1], y0), ...V(p[2], y1), ...V(p[0], y0), ...V(p[2], y1), ...V(p[3], y1)]), 'slate');
  const w0: P2 = [-16.953, -27.277], w1: P2 = [-11.502, -26.363]; capUp(b, [p[3], p[2], w1, w0], y1, 'greyBrick');
  const side = (q: P2, r: P2, s: P2, flip: boolean) => { const v = [V(q, y0), V(r, y1), V(r, y0)]; b.add(geom((flip ? v : [v[0], v[2], v[1]]).flat()), 'red'); wall(b, flip ? fr(r, s) : fr(s, r), y0, y1, 'red'); };
  side(p[0], p[3], w0, false); wall(b, fr(w0, p[0]), -0.3, y0, 'red');
  const W = face(fr(w1, w0), 5.2, y1, 'red'); for (const y of [5.9, 9.1, 12.2]) for (const t of [1.5, 4]) opening(b, W, t, y, 1.1, 1.8, {...pane, cols: 2});
  const D = sub(A, x[1] - 0.62, 1.24, 0.08), H = face(D, 13.15, 15, WHITE); opening(b, H, 0.62, 13.4, 0.86, 1.4, {...pane, cols: 2}); const d = [at(D, 0, 0), at(D, 1.24, 0), at(D, 1.24, -1.3), at(D, 0, -1.3)];
  wall(b, fr(d[1], d[2]), 13.15, 15, WHITE); wall(b, fr(d[3], d[0]), 13.15, 15, WHITE); wall(b, fr(d[2], d[3]), 13.15, 15, WHITE); capUp(b, d, 15, 'slate');
  poly(b, D.f, 0.62, 15, [[-0.78, 0], [0.78, 0], [0.78, 0.18], [0.45, 0.62], [0, 0.78], [-0.45, 0.62], [-0.78, 0.18]], 0.2, WHITE, -0.12);
}
/** The house on the street behind: dark brick over a white shopfront wall, a curved gable round its hoisting dormer. */
function backHouse(b: BuildingTools) {
  const q: P2[] = [[-1.128, 23.19], [-6.056, 21.205], [-1.671, 10.059], [2.816, 13.234], [3.29, 12.046]], A = fr(q[0], q[1]), w = A.len, F = face(A, 3.75, 13.4, 'greyBrick'), G = face(A, -0.3, 3.75, WHITE), x = [0.98, 2.66, 4.34];
  opening(b, G, 1.72, 0.04, 2.25, 2.55, {depth: 0.2, edge: 0, back: 'slate'}); for (let k = 0; k < 8; k++) ledgeStrip(b, A.f, 1.72, 0.2 + k * 0.3, 2.2, 0.04, 0.03, 'concrete', -0.19); opening(b, G, 4.45, 0.12, 0.92, 2.4, {depth: 0.2, edge: 0.09, frame: WHITE, back: 'green', bars: [1.75]});
  x.forEach((t, i) => { old(b, F, t, 4.1, 1.9, 1.05); old(b, F, t, 6.95, 2, 1.05, i === 1); old(b, F, t, 9.85, 2, 1.05, i === 1); }); ironBalcony(b, A, x[1], 6.85, 2); ironBalcony(b, A, x[1], 9.75, 2);
  for (const y of [3.75, 6.35, 9.25, 12.35]) band(b, A, 0, w, y, y + 0.16, 0.05, WHITE); band(b, A, 0, w, 12.95, 13.35, 0.3, WHITE);
  const arc = (r: number, n = 9): [number, number][] => Array.from({length: n}, (_, i) => [-r * Math.cos(Math.PI * i / (n - 1)), 1.9 * r / 2.3 * Math.sin(Math.PI * i / (n - 1))]);
  poly(b, A.f, w / 2, 13.38, arc(2.3), 0.3, 'greyBrick', -0.3, [[[-0.9, 0.02], [0.9, 0.02], [0.9, 1.6], [-0.9, 1.6]]]); archBand(b, A.f, w / 2, 11.44, 4.72, 3.98, 0.22, 0.12, WHITE, 0, 14);
  const D = sub(A, x[1] - 1.05, 2.1, 0.16), H = face(D, 13.3, 16.1, 'greyBrick'); opening(b, H, 1.05, 13.4, 1.05, 1.5, {...pane, cols: 2, bars: [1.05]}); for (const s of [-1, 1]) slab(b, D.f, 1.05 + s * 0.88, 13.38, 0.34, 1.75, 0.08, WHITE); band(b, D, 0, 2.1, 15.05, 15.25, 0.12, WHITE); band(b, D, 0, 2.1, 16.1, 16.22, 0.1, 'copper');
  const d = [at(D, 0, 0), at(D, 2.1, 0), at(D, 2.1, -1.6), at(D, 0, -1.6)]; for (let i = 1; i < 4; i++) wall(b, fr(d[i], d[(i + 1) % 4]), 13.3, 16.1, 'greyBrick'); capUp(b, d, 16.1, 'greyBrick');
  capUp(b, q, 13.4, 'slate'); const back = at(A, 0, -3), bk = at(A, w, -3), hi: P2[] = [back, bk, q[2], q[3], q[4]];
  hi.forEach((p, i) => wall(b, fr(p, hi[(i + 1) % 5]), 13.4, 15.4, 'greyBrick')); capUp(b, hi, 15.4, 'slate');
  const R = face(fr(q[2], q[3]), 5.2, 13.4, 'greyBrick'); for (const y of [6.2, 9.4]) for (const t of [1.4, 4]) opening(b, R, t, y, 1.2, 1.8, {...pane, cols: 2});
  wall(b, fr(q[1], q[2]), -0.3, 13.4, 'greyBrick'); wall(b, fr(q[3], q[4]), 5.2, 13.4, 'greyBrick'); wall(b, fr(q[4], q[0]), -0.3, 13.4, 'greyBrick');
}
/** Flat roofs, roof houses, the courtyard sides and the low hall. */
function rear(b: BuildingTools) {
  const a: P2 = [-11.502, -26.363], line: P2[] = [[17.001, -18.151], [9.232, -19.035], [3.053, -19.739], [1.933, -21.636], a], fl = at(FRONT, X0, 0), frr = at(FRONT, L, 0);
  capUp(b, [at(FRONT, X0, 0), at(FRONT, L, 0), ...line], TOP - 0.55, 'greyBrick');
  const U = sub(FRONT, TL[1], TR[0] - TL[1], 0.1), g = 0.3; wall(b, fr(at(U, U.len, -g), at(U, 0, -g)), TOP - 0.55, TOP, 'brick'); capUp(b, [at(U, 0, 0), at(U, U.len, 0), at(U, U.len, -g), at(U, 0, -g)], TOP, 'copper');
  for (let i = 0; i + 1 < line.length; i++) { const F = face(fr(line[i], line[i + 1]), 5.2, TOP - 0.55, 'brick'), n = Math.floor(F.len / 2.7); for (let j = 0; j < n; j++) for (const y of [6, 8.9, 11.9, 14.6]) opening(b, F, F.len / n * (j + 0.5), y, 1.5, 1.6, {...pane, cols: 2}); }
  wall(b, fr(frr, line[0]), -0.3, TOP - 0.55, 'brick'); wall(b, fr(a, fl), 15.6, TOP - 0.55, 'brick');
  const houses: [P2[], number][] = [[[[-2.987, -31.538], [-1.755, -30.929], [-2.633, -27.732], [-5.439, -27.412]], 20.2], [[[7.614, -28.402], [9.358, -27.414], [7.647, -22.463], [5.542, -23.121]], 19.4], [[[12.876, -24.978], [14.269, -24.498], [12.912, -20.562], [11.181, -21.111]], 20.1]];
  for (const [p, y] of houses) { p.forEach((q, i) => wall(b, fr(q, p[(i + 1) % 4]), TOP - 0.55, y, 'concrete')); capUp(b, p, y, 'greyBrick'); }
  const hall: P2[] = [line[0], [16.402, -16.69], [14.058, -10.972], [11.58, -4.927], [7.717, 4.496], [4.181, 9.8], [3.29, 12.046], [2.816, 13.234], [-1.671, 10.059], [0.485, 4.579], [-4.272, 2.662], [-3.286, 0.191], [-24.968, -8.651], [-16.953, -27.277]];
  for (let i = 0; i + 1 < hall.length; i++) if (i !== 7 && i !== 6) wall(b, fr(hall[i], hall[i + 1]), -0.3, 5.2, 'concrete'); capUp(b, [...hall, a, ...line.slice(1, 4).reverse()], 5.2, 'greyBrick');
}

export function buildOvertoom120(b: BuildingTools, decal: Decal) { resetFaces(); hotel(b); ground(b, decal); oldHouse(b); backHouse(b); rear(b); flushFaces(b); }
