import type {BuildingTools} from './cultural-builders';
import {band, face, flushFaces, geom, opening, planFrame, resetFaces, strut, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';
import {archBand, ledgeStrip, poly, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {storeSign, type Decal} from './store-sign-kit';

/**
 * Tweede Nassaustraat 23, on the corner of De Wittenstraat: BAG pand 0363100012140258, 1987. Flats of brown brick over an arcade on dark
 * blue columns, with Dirk van den Broek behind it. Two tall arched stair windows with yellow panels in green steel, stacks of blue balconies
 * on green posts, a white bay window on each side of the corner, a white top storey under a blue edge.
 *
 * Plan frame: (east, north) metres from the pand's vertex average, so (u, v) = (native x, -native z). y = 0 is the pavement (0.35 m NAP).
 * Measured on Gemeente Amsterdam panoramas (CC BY 4.0) of 18 June 2025 and 7 January 2019, each stretch laid flat on the BAG outline; what
 * stands behind the arcade is corrected for its depth (2.6 m, from the shift between neighbouring panoramas). Roofs from 3DBAG LoD2.2.
 * INFERRED: the courtyard sides and the set-back wall behind the corner's roof terrace.
 */
const {fr, capUp, capDown} = planFrame([0, 0], [1, 0], [0, -1]);
const S: P2 = [24.586, -11.511], C: P2 = [-5.545, 17.867], W: P2 = [-21.535, 1.603];
/** Where the bay windows leave the wall, on the Tweede Nassaustraat and on De Wittenstraat. */
const E1: P2 = [0.884, 11.656], E2: P2 = [-1.294, 13.772], N1: P2 = [-9.655, 13.647], N2: P2 = [-11.778, 11.48];
const BEAM = [3.3, 4.05], BRICK = 13.3, FASCIA = 14.85, TOP = 15.85, HEAD = 13.05, DEEP = 2.6;
const FLOOR = [4.95, 7.75, 10.5], WHITE: Col = 'stone', NAVY: Col = 'copper', RED: Col = 'red', pane = {depth: 0.17, edge: 0.09, frame: WHITE};
const at = (F: FR, t: number, o: number): P2 => [F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * o, -(F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * o)];
const NE = fr(S, C), NW = fr(C, W);

/** A closed solid over the plan points `p` (street side from the viewer's left to right, then back). */
function solid(b: BuildingTools, p: P2[], y0: number, y1: number, c: Col, top: Col = c) { p.forEach((q, i) => wall(b, fr(q, p[(i + 1) % p.length]), y0, y1, c)); capUp(b, p, y1, top); capDown(b, p, y0, c); }
/** A window of two panes with its low rail, a white blind box over it and a concrete sill. */
function flat(b: BuildingTools, F: Face, t: number, y: number, k: number, w = 1.58) {
  opening(b, F, t, y, w, 1.8, {...pane, cols: 2, bars: [0.27], bar: 0.07});
  slab(b, F.f, t, y - 0.1, w + 0.16, 0.1, 0.09, 'concrete'); slab(b, F.f, t, y + 1.82, w + 0.04, 0.13, 0.08, k === 2 ? 'concrete' : WHITE);
  if (!k) ledgeStrip(b, F.f, t, y + 0.24, w - 0.04, 0.05, 0.04, 'green', -0.02);
}
/** The arched window of a staircase: green steel, dark glass, yellow panels up the middle. */
function stairWindow(b: BuildingTools, F: Face, t: number) {
  const w = 1.9, r = w / 2, y0 = 4.9, spring = 11.6, y1 = spring + r + 0.02;
  F.holes.push({t0: t - r, t1: t + r, y0, y1, depth: 0.26, back: 'glass'});
  const arc = Array.from({length: 13}, (_, i): [number, number] => [r * Math.cos(Math.PI * i / 12), r * Math.sin(Math.PI * i / 12)]);
  for (const s of [1, -1]) poly(b, F.f, t, spring, ([[r, r + 0.02], [r, 0], ...arc.slice(1, 7), [0, r + 0.02]] as [number, number][]).map(p => [p[0] * s, p[1]]), 0.2, 'brick', -0.2);
  archBand(b, F.f, t, y0, w - 0.02, y1 - y0 - 0.03, 0.1, 0.1, 'green', -0.05, 12);
  slab(b, F.f, t, 5.35, 0.92, spring - 5.5, 0.1, 'gold', -0.25);
  const bar = (x: number, y: number, bw: number, h: number) => ledgeStrip(b, F.f, t + x, y, bw, h, 0.12, 'green', -0.2);
  for (const s of [-1, 1]) { bar(s * 0.5, y0 + 0.02, 0.09, spring - y0); for (const y of [7.25, 9.1]) bar(s * 0.72, y, 0.36, 0.08); }
  for (const y of [5.28, 6.2, 8.2, 9]) bar(0, y, 0.92, 0.08); bar(0, spring - 0.12, w - 0.2, 0.16); bar(0, spring + 0.06, 0.08, r - 0.12);
  slab(b, F.f, t, y0 - 0.12, w + 0.16, 0.12, 0.09, 'concrete');
}
/** Three balconies over each other: blue sheet on splayed slabs between two green posts, glass doors behind. */
function balconies(b: BuildingTools, F: Face, t: number) {
  const p: P2[] = [[-0.95, 0], [-0.36, 0.9], [0.36, 0.9], [0.95, 0]], q = p.map(([s, o]) => at(F, t + s, o)), i: P2[] = p.map(([s, o]) => at(F, t + s * 0.93, o - (o ? 0.06 : 0)));
  [4.3, 7.1, 9.85].forEach((y, k) => {
    solid(b, q, y - 0.27, y, 'concrete');
    for (let j = 0; j < 3; j++) { const X = fr(q[j], q[j + 1]); wall(b, X, y + 0.02, y + 0.76, 'blue'); wall(b, fr(i[j + 1], i[j]), y + 0.02, y + 0.76, 'blue'); capUp(b, [q[j], q[j + 1], i[j + 1], i[j]], y + 0.76, 'blue'); for (const r of [0.86, 1.04]) ledgeStrip(b, X.f, X.len / 2, y + r, X.len, 0.05, 0.05, 'green', -0.02); }
    opening(b, F, t, y + 0.04, 1.86, 2.2, {...pane, colsAt: [0.62, 1.24], bars: [0.85]});
    band(b, F, t - 0.95, t + 0.95, y + 2.27, y + (k === 2 ? 2.62 : 2.5), 0.05, WHITE);
  });
  for (const s of [-0.36, 0.36]) slab(b, F.f, t + s, 4.05, 0.09, 7.4, 0.09, 'green', 0.92);
}
/** The white storey and the blue edge over a stretch of front. */
function attic(b: BuildingTools, F: FR, ts: number[]) {
  const X = face(F, BRICK, FASCIA, WHITE); for (const t of ts) opening(b, X, t, 13.48, 1.25, 1.27, {...pane, cols: 2});
  band(b, F, 0, F.len, BRICK - 0.06, BRICK + 0.06, 0.07, 'concrete');
  band(b, F, 0, F.len, FASCIA, TOP - 0.22, 0.24, 'slate'); band(b, F, 0, F.len, TOP - 0.22, TOP, 0.3, 'bronze'); wall(b, F, FASCIA, TOP, 'slate');
  for (const t of ts) slab(b, F.f, t, FASCIA + 0.42, 1.2, 0.07, 0.06, 'concrete', 0.24);
}
function mainFronts(b: BuildingTools) {
  const X = sub(NE, 0, 33.12), F = face(X, BEAM[1], BRICK, 'brick');
  FLOOR.forEach((y, k) => { for (const t of [1.36, 3.46, 8.26, 10.36, 12.7, 14.85, 19.6, 21.68, 24.2, 26.32, 31]) flat(b, F, t, y, k); });
  stairWindow(b, F, 5.86); stairWindow(b, F, 17.18); balconies(b, F, 28.67);
  attic(b, X, [2.4, 5.86, 9.3, 13.75, 17.18, 20.6, 24.2, 26.32, 31]);
  for (const t of [0.28, 11.55, 22.95, 32.68]) slab(b, X.f, t, 4.1, 0.11, 11.2, 0.11, 'green', 0.09);
  const Y = sub(NW, 8.92, 13.88), G = face(Y, BEAM[1], BRICK, 'brick');
  FLOOR.forEach((y, k) => { for (const t of [2.36, 5.68, 10.45, 12.52]) flat(b, G, t, y, k); });
  balconies(b, G, 8.05); attic(b, Y, [2.36, 5.72, 10.42, 12.45]); for (const t of [0.65, 13.45]) slab(b, Y.f, t, 4.1, 0.11, 11.2, 0.11, 'green', 0.09);
}
/** A bay of white panels on a brick foot, between wall points p[0] and p[3]. */
function whiteBay(b: BuildingTools, p: P2[], grow: number) {
  for (let i = 0; i < 3; i++) {
    const X = fr(p[i], p[i + 1]), F = face(X, 4.7, TOP, WHITE); wall(b, X, 4.1, 4.7, 'brick');
    for (const y of [4.82, 7.55, 10.3, 13.05]) opening(b, F, X.len / 2, y, X.len - 0.2, 1.62, {...pane, ...(i === 1 ? {cols: 2} : {}), bars: [0.28], bar: 0.07});
    for (const y of [6.52, 9.25, 12]) slab(b, X.f, X.len / 2, y, X.len + 0.04, 0.07, 0.06, 'concrete');
  }
  const m: P2 = [(p[0][0] + p[3][0]) / 2, (p[0][1] + p[3][1]) / 2], q = p.map((v): P2 => [m[0] + (v[0] - m[0]) * grow, m[1] + (v[1] - m[1]) * grow]);
  solid(b, q, 3.86, 4.1, 'concrete');
}
/** The corner block: two windows a floor beside open loggias that share one corner room. */
function corner(b: BuildingTools) {
  const A = fr(E2, C), B = fr(C, N1), X = face(A, BEAM[1], HEAD, 'brick'), Y = face(B, BEAM[1], HEAD, 'brick'), l = A.len;
  const p = (a: number, c: number): P2 => { const q = at(B, a, 0); return [q[0] - A.f.tangent[0] * c, q[1] + A.f.tangent[1] * c]; };
  FLOOR.forEach((y, k) => {
    flat(b, X, 2.27, y, k); flat(b, Y, B.len - 2.27, y, k);
    for (const [F, t] of [[X, l - 1.3], [Y, 1.3]] as [Face, number][]) {
      F.holes.push({t0: t - 0.85, t1: t + 0.85, y0: y, y1: y + 1.85, depth: 0.25, back: null});
      slab(b, F.f, t, y - 0.1, 1.86, 0.1, 0.09, 'concrete'); slab(b, F.f, t, y + 1.87, 1.76, 0.12, 0.08, 'concrete'); for (const r of [0.2, 0.42]) ledgeStrip(b, F.f, t, y + r, 1.7, 0.06, 0.05, 'green', -0.12);
    }
    // the room: p(along De Wittenstraat, along the Tweede Nassaustraat), both from the corner
    const room = [p(0.25, 2.2), p(1.35, 2.2), p(2.2, 1.35), p(2.2, 0.25)];
    wall(b, fr(room[0], room[1]), y, y + 1.85, WHITE); wall(b, fr(room[2], room[3]), y, y + 1.85, WHITE);
    const D = face(fr(room[1], room[2]), y, y + 1.85, WHITE); opening(b, D, D.len / 2, y + 0.06, D.len - 0.16, 1.72, {...pane, cols: 2});
    const all = [...room, p(0.25, 0.25)]; capUp(b, all, y, 'concrete'); capDown(b, all, y + 1.85, 'concrete');
    for (const [u, v] of [[p(0.25, 0.25), p(0.25, 0.45)], [p(0.45, 0.25), p(0.25, 0.25)]]) wall(b, fr(u, v), y, y + 1.85, 'brick');
  });
  whiteBay(b, [E1, [0.886, 12.626], [-0.276, 13.77], E2], 1.05); whiteBay(b, [N1, [-10.671, 13.646], [-11.79, 12.489], N2], 1.05);
  const back = face(fr(E2, N1), HEAD, TOP, WHITE); for (const t of [2, 6.3]) opening(b, back, t, HEAD + 0.35, 1.7, 2, {...pane, cols: 2});
  capUp(b, [E2, C, N1], HEAD, 'greyBrick'); for (const F of [A, B]) band(b, F, 0, F.len, HEAD - 0.14, HEAD + 0.02, 0.07, 'concrete');
}

/** A flag of the shop on a leaning pole, seen from both sides. */
function flag(b: BuildingTools, F: FR, t: number) {
  const P = (s: number, y: number, o: number): [number, number, number] => { const q = at(F, t + s, o); return [q[0], y, -q[1]]; };
  strut(b, P(0, 3.45, 0.05), P(0, 4.7, 1.1), 0.025, 'concrete', 6);
  // the cloth hangs from the upper half of the pole in one soft fold
  const v: [number, number, number][] = [[0, 4.66, 1.07], [0, 3.85, 0.4], [0.16, 3.15, 0.5], [0.3, 3.3, 0.98]];
  for (const o of [0, 0.04]) { const w = v.map(([s, y, d]) => P(s, y, d + o)), q = o ? [w[0], w[1], w[2], w[0], w[2], w[3]] : [w[0], w[2], w[1], w[0], w[3], w[2]]; b.add(geom(q.flat()), RED); }
}
function arcade(b: BuildingTools, decal: Decal) {
  const inS = at(NE, 0, -DEEP), t = NE.f.tangent, u = NW.f.tangent, inC: P2 = [C[0] - (t[0] - u[0]) * DEEP, C[1] + (t[1] - u[1]) * DEEP], end = 8.92 + 6.55, inW = at(NW, end, -DEEP), outW = at(NW, end, 0);
  const N = face(fr(inS, inC), 0, BEAM[0], NAVY), Q = face(fr(inC, inW), 0, BEAM[0], NAVY), dirk = {front: 'dirk', paint: '#e6e4de', signs: {}, setbackM: DEEP};
  // floor, ceiling, beam and columns
  const floor: P2[][] = [[S, C, inC, inS], [C, outW, inW, inC]];
  for (const q of floor) { capUp(b, q, 0.02, 'greyBrick'); capDown(b, q, BEAM[0], WHITE); }
  wall(b, fr(inW, outW), 0, BEAM[0], WHITE); wall(b, fr(S, inS), 0, BEAM[0], NAVY);
  for (const [F, l] of [[NE, NE.len], [NW, NW.len]] as [FR, number][]) band(b, F, 0, l, BEAM[0], BEAM[1], 0.06, NAVY, [true, false]);
  for (const s of [0.36, 11.4, 22.88, 28.65, 33.0, 36.85, 40.4]) slab(b, NE.f, s, -0.3, 0.5, BEAM[0] + 0.3, 0.5, NAVY, -0.52);
  for (const s of [5.86, 17.18]) strut(b, [at(NE, s, -0.28)[0], -0.3, -at(NE, s, -0.28)[1]], [at(NE, s, -0.28)[0], BEAM[0], -at(NE, s, -0.28)[1]], 0.18, NAVY, 14);
  for (const s of [0.8, 3.95, 9.55, 13]) slab(b, NW.f, s, -0.3, 0.5, BEAM[0] + 0.3, 0.5, NAVY, -0.52);
  // the wall behind it on the Tweede Nassaustraat
  const white = (F: FR, a: number, c: number, y0: number, y1: number) => band(b, F, a, c, y0, y1, 0.05, WHITE), red = (F: FR, a: number, c: number, y0: number, y1: number) => slab(b, F.f, (a + c) / 2, y0, c - a, y1 - y0, 0.05, RED, 0.07);
  opening(b, N, 2.3, 1.75, 3.4, 1.35, {depth: 0.15, edge: 0.08, frame: WHITE, cols: 7}); white(N, 0.6, 4, 0.12, 1.7); for (const a of [0.75, 1.9, 3.1]) red(N, a, a + 0.32, 0.4, 1.6);
  for (const [s, w] of [[5.1, 0.95], [6.6, 0.85], [16.8, 1.3], [18, 0.9], [31, 1.4]]) opening(b, N, s, 0.06, w, 2.25, {depth: 0.2, edge: 0.12, frame: WHITE, bars: [0.9], cols: w > 1 ? 2 : 1});
  white(N, 7.5, 11.1, 0.4, 2.5); for (const [a, c] of [[7.58, 8.3], [8.42, 9.75], [9.85, 11.02]]) red(N, a, c, 0.55, 2.4);
  const parts: [number, number, boolean?][] = [[11.2, 15.35, true], [19, 22.7], [23.3, 27.9], [33.45, 36.55, true]];
  for (const [a, c, door] of parts) { faceRetailBay(b, N, a, c, [door ? 0.06 : 0.6, 2.45], {...dirk, ...(a === 33.45 ? {} : {door: false})}); white(N, a - 0.05, c + 0.05, 2.5, 3.28); if (!door) white(N, a - 0.05, c + 0.05, 0.1, 0.55); }
  // the last window before the corner stands against the side of the other street's room: plain glass
  opening(b, N, 38.27, 0.6, 1.85, 1.85, {depth: 0.15, edge: 0.08, frame: WHITE}); white(N, 37.3, 39.25, 2.5, 3.28); white(N, 37.3, 39.25, 0.1, 0.55);
  // and on De Wittenstraat
  for (const [a, c] of [[0.35, 2.35], [2.75, 5.6]]) { faceRetailBay(b, Q, a, c, [0.6, 2.45], {...dirk, door: false, depth: 2.6}); white(Q, a - 0.05, c + 0.05, 2.5, 3.28); red(Q, a, c, 0.13, 0.55); }
  white(Q, 6.6, 9.4, 0.4, 3.28); for (const a of [6.7, 7.62, 8.54]) red(Q, a, a + 0.8, 0.55, 2.4);
  opening(b, Q, 11.2, 0.06, 1.9, 2.3, {depth: 0.2, edge: 0.12, frame: WHITE, cols: 2, bars: [1.5]});
  // the red panels at the pavement
  const R = sub(NW, end, NW.len - end), Z = face(R, -0.3, BEAM[0], WHITE), o = 6.55;
  opening(b, Z, 10.85 - o, 1.75, 1.9, 0.9, {...pane, bars: [0.45]});
  for (const [a, c, y0, y1] of [[6.68, 7.6, 0.2, 1.05], [6.68, 7.6, 1.15, 2.15], [6.68, 7.6, 2.25, 3.2], [8.38, 9.05, 0.95, 3.2], [9.13, 9.8, 0.95, 3.2], [9.9, 11.8, 2.75, 3.2], [9.9, 11.8, 0.95, 1.65], [11.9, 12.52, 0.95, 3.2], [12.6, 13.25, 0.95, 3.2], [8.38, 9.8, 0.2, 0.85], [9.9, 11.8, 0.2, 0.85], [11.9, 13.25, 0.2, 0.85]]) slab(b, R.f, (a + c) / 2 - o, y0, c - a, y1 - y0, 0.05, RED);
  slab(b, R.f, 8.02 - o, -0.3, 0.5, 3.6, 0.1, NAVY); slab(b, R.f, 13.6 - o, -0.3, 0.5, 3.6, 0.1, NAVY);
  // signs under the beam
  const name = (F: FR, a: number, c: number) => { slab(b, F.f, (a + c) / 2, 2.5, c - a, 0.84, 0.16, RED, -0.02); storeSign(decal, 'dirk-wordmark', '#f6f5f1', F.f, (a + c) / 2, 2.66, (c - a) * 0.9, 0.17, 0.03); };
  name(NE, 17.55, 22.5); name(NE, 37.1, NE.len + 0.13); name(NW, 0, 4.95);
  for (const s of [11.75, 23.2, 28.4, 32.3]) flag(b, NE, s); for (const s of [9.6, 12.95]) flag(b, NW, s);
}

/** Roofs, the courtyard side and the low part behind. */
function rear(b: BuildingTools) {
  const w: P2 = [-21.444, 1.33], c1: P2 = [-13.887, -6.087], c2: P2 = [-13.477, -5.669], c3: P2 = [-5.854, 2.118], c4: P2 = [-3.064, -0.81], c5: P2 = [9.526, -14.64], c6: P2 = [10.728, -15.289], c7: P2 = [15.738, -20.549], c8: P2 = [22.5, -13.641], m: P2 = [-11.503, -7.681];
  const ring: P2[] = [S, E1, [0.886, 12.626], [-0.276, 13.77], E2, N1, [-10.671, 13.646], [-11.79, 12.489], N2, W, w, c1, c2, c3, c4, c5, c6, c7, c8];
  capUp(b, ring, TOP - 0.02, 'greyBrick');
  const court: [P2, P2, number][] = [[c1, c2, 4.3], [c2, c3, 12.9], [c3, c4, 12.9], [c4, c5, 4.3], [c5, c6, 4.3], [c6, c7, 4.3]];
  for (const [p, q, y0] of court) {
    const F = face(fr(p, q), y0, TOP, 'brick'), n = Math.floor(F.len / 2.7);
    for (let j = 0; j < n; j++) for (const y of y0 > 5 ? [13.5] : [...FLOOR, 13.4]) opening(b, F, F.len / n * (j + 0.5), y, 1.5, 1.7, {...pane, cols: 2});
  }
  for (const [p, q] of [[W, w], [w, c1], [c7, c8], [c8, S]] as [P2, P2][]) wall(b, fr(p, q), -0.3, TOP, 'brick');
  const M: [P2, P2][] = [[c2, m], [m, c4]]; for (const [p, q] of M) { const F = face(fr(p, q), 4.3, 12.95, 'brick'), n = Math.floor(F.len / 2.6); for (let j = 0; j < n; j++) for (const y of FLOOR) opening(b, F, F.len / n * (j + 0.5), y, 1.5, 1.7, {...pane, cols: 2}); }
  capUp(b, [c2, m, c4, c3], 12.95, 'greyBrick');
  const low: P2[] = [w, [-21.627, 1.51], [-3.573, -16.214], [8.44, -28.007], c7]; for (let i = 1; i + 1 < low.length; i++) wall(b, fr(low[i], low[i + 1]), -0.3, 4.35, 'brick');
  capUp(b, [low[1], low[2], low[3], c7, c6, c5, c4, m, c2, c1], 4.35, 'greyBrick');
}

export function buildTweedeNassaustraat23(b: BuildingTools, decal: Decal) { resetFaces(); mainFronts(b); corner(b); arcade(b, decal); rear(b); flushFaces(b); }
