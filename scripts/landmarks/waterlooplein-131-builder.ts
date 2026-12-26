import type {BuildingTools} from './cultural-builders';
import {addPolys, band, face, flushFaces, ledgeStrip, opening, pipe, planFrame, resetFaces, slab, wall, type Face, type FR, type P2} from './modern-front-kit';
import {faceRetailBay} from './hand-block-kit';
import {storeSign, type Decal} from './store-sign-kit';

/**
 * Waterlooplein 129-165, on the corner of the Houtkopersdwarsstraat, through to the Jodenbreestraat: BAG pand 0363100012171991,
 * bouwjaar 1966. Fifty flats round a yard over Ekoplaza and Screaming Beans on the square and Kruidvat on the Jodenbreestraat.
 * Red-brown brick with white windows, grey concrete frames with whole storeys of white panels and glass between them, small
 * boxed and hexagonal windows, a set-back top floor with a zigzag front, and concrete hoists in the shape of an A.
 *
 * Plan frame (scripts/landmarks/waterlooplein-131-footprints.json; native x east, z south): u along the Waterlooplein from the west
 * corner, v into the block; 31.7 x 43.05 m. y = 0 is the square (0.77 m NAP); the side street climbs to the Jodenbreestraat, whose
 * pavement lies 1.5 m higher (`NORTH`). Measured on Gemeente Amsterdam panoramas (CC BY 4.0) of 17 and 19 June 2025, 8 January 2025
 * and 21 April 2020; all heights set to one line, the white band under the first floor, because each street's crop has its own ground.
 * Roofs from 3DBAG LoD2.2 (CC BY 4.0), the zigzag and the hoists' places from the PDOK orthophoto (CC BY 4.0).
 * INFERRED: the walls of the yard, the set-back top floor's windows, the depth of the porch and of the open loading bay.
 */
const {A, fr, capUp, prism} = planFrame([-24.776, 28.193], [0.8232, 0.5677], [0.5677, -0.8232]);
void A;
const L = 31.73, D = 43.05, BAND = 5.06, LOW = 17.1, TOP = 20, NORTH = 1.5;
/** Sills of the five storeys; the windows are 1.7 m high. */
const SILL = [6, 8.9, 11.8, 14.7, 17.6], GLASS = 1.7;
const S = fr([0, 0], [L, 0]), W = fr([0, D], [0, 0]), N = fr([L, D], [0, D]);

// ---- windows ---------------------------------------------------------------------------------------------------------
const tall = (b: BuildingTools, F: Face, t: number, floors: number, w = 1.12) => { for (let k = 0; k < floors; k++) opening(b, F, t, SILL[k], w, GLASS, {depth: 0.13, edge: 0.11, bars: [0.4], bar: 0.08}); };
const square = (b: BuildingTools, F: Face, t: number, floors: number) => { for (let k = 0; k < floors; k++) opening(b, F, t, SILL[k] + 0.2, 1.22, 1.3, {depth: 0.13, edge: 0.11}); };
/** A small window in a white box that stands out of the brick. */
function boxed(b: BuildingTools, F: Face, t: number, floors: number) {
  for (let k = 0; k < floors; k++) {
    const y = SILL[k] + 0.86; opening(b, F, t, y + 0.08, 0.46, 0.48, {depth: 0.14, edge: 0});
    for (const s of [-1, 1]) slab(b, F.f, t + s * 0.27, y, 0.08, 0.64, 0.16, 'stone');
    for (const at of [y, y + 0.56]) slab(b, F.f, t, at, 0.46, 0.08, 0.16, 'stone');
  }
}
/** A six-sided window deep in a white box with a thin rim, points left and right; the wall fills the hole's corners. */
function hexagon(b: BuildingTools, F: Face, t: number, y: number) {
  const pts = (r: number): P2[] => Array.from({length: 6}, (_, i): P2 => [t + r * Math.cos(i * Math.PI / 3), y + 0.98 * r * Math.sin(i * Math.PI / 3)]), a = pts(0.5), c = pts(0.44), O = 0.13;
  const h = a[1][1] - y, l = t - 0.5, r = t + 0.5; F.holes.push({t0: l, t1: r, y0: y - h, y1: y + h, depth: 0.34, back: 'glass'});
  const tri = (p: P2, q: P2, s: P2) => ({pts: [p, q, s].map(v => [v[0], v[1], 0] as [number, number, number])});
  addPolys(b, F.f, [tri([r, y + h], a[1], a[0]), tri([l, y + h], a[3], a[2]), tri([l, y - h], a[4], a[3]), tri([r, y - h], a[0], a[5])], 'brick');
  addPolys(b, F.f, a.flatMap((p, i) => { const q = a[(i + 1) % 6], m = c[i], n = c[(i + 1) % 6]; return [
    {pts: [[p[0], p[1], O], [q[0], q[1], O], [n[0], n[1], O], [m[0], m[1], O]]}, {pts: [[p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1], O], [p[0], p[1], O]]},
    {pts: [[m[0], m[1], O], [n[0], n[1], O], [n[0], n[1], -0.34], [m[0], m[1], -0.34]]}] as {pts: [number, number, number][]}[]; }), 'stone');
}
const hexagons = (b: BuildingTools, F: Face, t: number, floors: number) => { for (let k = 0; k < floors; k++) hexagon(b, F, t, SILL[k] + 1.02); };
/**
 * A grey concrete frame from t0 to t1, whole storeys of white panels under glass inside it: each flat has a casement and one wide
 * pane. `cuts`: the posts between the flats.
 */
function glazedBay(b: BuildingTools, F: FR, t0: number, t1: number, floors: number, cuts: number[] = []) {
  const top = floors === 5 ? TOP : LOW, Z = face(fr0(F, t0, t1), BAND, top, 'stone'), w = t1 - t0, x = [0.13, ...cuts.map(c => c - t0), w - 0.13];
  for (let k = 0; k < floors; k++) {
    for (let i = 0; i + 1 < x.length; i++) {
      const a = x[i] + 0.13, c = x[i + 1] - 0.13;
      opening(b, Z, a + 0.41, SILL[k], 0.82, GLASS + 0.03, {depth: 0.14, edge: 0.08, bars: [0.36], bar: 0.07});
      opening(b, Z, (a + 0.98 + c) / 2, SILL[k], c - a - 0.98, GLASS + 0.03, {depth: 0.14, edge: 0.08});
    }
    slab(b, Z.f, w / 2, k ? SILL[k] - 1.12 : BAND + 0.02, w, k ? 0.17 : 0.12, 0.12, 'concrete');
  }
  slab(b, Z.f, w / 2, top - 0.2, w + 0.1, 0.36, 0.2, 'concrete');
  for (const t of x) slab(b, Z.f, t, BAND + 0.02, 0.24, top - BAND - 0.2, 0.17, 'concrete');
}
/** The part of wall F from t0 to t1 as a frame of its own. */
const fr0 = (F: FR, t0: number, t1: number): FR => ({f: {origin: [F.f.origin[0] + F.f.tangent[0] * t0, F.f.origin[1] + F.f.tangent[1] * t0], tangent: F.f.tangent, n: F.f.n}, len: t1 - t0});
/** A concrete hoist: two legs that meet over the parapet, leaning out over the street. */
function hoist(b: BuildingTools, F: FR, t: number) {
  const foot = LOW - 0.35, apex = LOW + 1.75, w = 0.09;
  for (const s of [-1, 1]) {
    const at = (x: number, y: number, o: number): [number, number, number] => [x, y, o], x0 = t + s * 0.42, x1 = t + s * 0.06, o0 = 0.22, o1 = 0.95, d = 0.2;
    const q = (f: (x: number, k: number) => [number, number, number][]) => ({pts: f(0, 0)});
    addPolys(b, F.f, [
      q(() => [at(x0 - w, foot, o0 + d), at(x0 + w, foot, o0 + d), at(x1 + w, apex, o1 + d), at(x1 - w, apex, o1 + d)]), q(() => [at(x0 + w, foot, o0), at(x0 - w, foot, o0), at(x1 - w, apex, o1), at(x1 + w, apex, o1)]),
      q(() => [at(x0 - w, foot, o0), at(x0 - w, foot, o0 + d), at(x1 - w, apex, o1 + d), at(x1 - w, apex, o1)]), q(() => [at(x0 + w, foot, o0 + d), at(x0 + w, foot, o0), at(x1 + w, apex, o1), at(x1 + w, apex, o1 + d)]),
      q(() => [at(x1 - w, apex, o1 + d), at(x1 + w, apex, o1 + d), at(x1 + w, apex, o1), at(x1 - w, apex, o1)]), q(() => [at(x0 - w, foot, o0), at(x0 + w, foot, o0), at(x0 + w, foot, o0 + d), at(x0 - w, foot, o0 + d)]),
    ], 'concrete');
  }
}
/** White edge on a wall's top, from the parapet's back to a little before the front. */
const edge = (b: BuildingTools, F: FR, t0: number, t1: number, y: number) => slab(b, F.f, (t0 + t1) / 2, y, t1 - t0, 0.25, 0.3, 'stone', -0.22);
const brick = (F: FR, t0: number, t1: number, y1 = LOW) => face(fr0(F, t0, t1), BAND, y1, 'brick');

// ---- the three fronts over the shops -----------------------------------------------------------------------------------
function upperFronts(b: BuildingTools) {
  // Waterlooplein
  glazedBay(b, S, 0.25, 7.28, 5, [3.18]); wall(b, S, BAND, TOP, 'brick', 0, 0.25);
  let F = brick(S, 7.28, 11.04, TOP); tall(b, F, 1.12, 5); boxed(b, F, 2.75, 5);
  F = brick(S, 11.04, 17.1); square(b, F, 1.25, 4); tall(b, F, 3.45, 4, 1.1); tall(b, F, 4.88, 4, 1.1);
  glazedBay(b, S, 17.1, 25.4, 4, [21.2]);
  F = brick(S, 25.4, L); tall(b, F, 0.98, 4, 1.12); tall(b, F, 2.55, 4, 1.12); square(b, F, 4.8, 4);
  for (const t of [3.18, 17.75, 21.95]) hoist(b, S, t);
  edge(b, S, 0, 11.04, TOP); edge(b, S, 11.04, L, LOW); band(b, S, 7.28, 17.1, BAND - 0.02, BAND + 0.28, 0.07, 'stone'); band(b, S, 25.4, 28.6, BAND - 0.02, BAND + 0.28, 0.07, 'stone');
  // Houtkopersdwarsstraat
  F = brick(W, 0, 3.66); tall(b, F, 1.01, 4); tall(b, F, 2.62, 4);
  glazedBay(b, W, 3.66, 8.56, 4);
  F = brick(W, 8.56, 12.27); tall(b, F, 1.12, 4); tall(b, F, 2.65, 4);
  glazedBay(b, W, 12.27, 16.2, 4);
  F = brick(W, 16.2, 26.49); tall(b, F, 1.06, 4); tall(b, F, 2.67, 4); square(b, F, 5.16, 4); tall(b, F, 7.68, 4); tall(b, F, 9.23, 4);
  glazedBay(b, W, 26.49, 30.2, 4);
  F = brick(W, 30.2, 33.4, TOP); square(b, F, 1.88, 5);
  glazedBay(b, W, 33.4, 37.25, 4);
  F = brick(W, 37.25, D, TOP); hexagons(b, F, 3.6, 5); pipe(b, W, 37.38, BAND, LOW, 'concrete');
  for (const t of [4.2, 12.95, 27.1, 34.0]) hoist(b, W, t);
  edge(b, W, 0, 30.2, LOW); edge(b, W, 30.2, 33.4, TOP); edge(b, W, 33.4, 37.25, LOW); edge(b, W, 37.25, D, TOP);
  for (const [a, c] of [[0, 3.66], [8.56, 12.27], [16.2, 26.49], [30.2, 33.4], [37.25, D]]) band(b, W, a, c, BAND - 0.02, BAND + 0.28, 0.07, 'stone');
  // Jodenbreestraat
  F = brick(N, 0, 3.1, TOP); square(b, F, 1.54, 5);
  F = brick(N, 3.1, 6.5); tall(b, F, 0.93, 4, 1.07); boxed(b, F, 2.65, 4);
  glazedBay(b, N, 6.5, 14.74, 4, [10.6]);
  F = brick(N, 14.74, 18.37); boxed(b, F, 0.82, 4); tall(b, F, 2.5, 4, 1.07);
  F = brick(N, 18.37, 27.2, 21); tall(b, F, 1.03, 4, 1.07); boxed(b, F, 3.39, 4); tall(b, F, 4.95, 4, 1.07); tall(b, F, 7.6, 4, 1.07);
  // the studio: a wide strip of glass over a taller one in the middle
  for (const [t0, t1, y0, cols] of [[0.25, 2.62, 19.15, 2], [2.72, 6.18, 17.2, 3], [6.28, 8.6, 19.15, 2]]) opening(b, F, (t0 + t1) / 2, y0, t1 - t0, 20.65 - y0, {depth: 0.13, edge: 0.1, cols, bar: 0.09, ...(cols === 3 ? {bars: [1.9]} : {})});
  F = brick(N, 27.2, L); hexagons(b, F, 3.2, 4);
  edge(b, N, 0, 3.1, TOP); edge(b, N, 3.1, 18.37, LOW); edge(b, N, 18.37, 27.2, 21); edge(b, N, 27.2, L, LOW);
  pipe(b, N, 3.02, NORTH, LOW, 'concrete'); pipe(b, N, 27.32, BAND, LOW, 'concrete');
  band(b, N, 3.1, L, BAND - 0.02, BAND + 0.2, 0.07, 'stone');
}

// ---- the ground floors ---------------------------------------------------------------------------------------------------
function square131(b: BuildingTools, decal: Decal) {
  // Screaming Beans: white glazing in two rows, round the corner too
  const G = face(fr0(S, 0, 7.15), 0, BAND, 'stone'), P = fr([7.15, 1.2], [13.62, 1.2]);
  faceRetailBay(b, G, 0.3, 7.0, [0.05, 2.35], {front: 'square', paint: '#efeee9', signs: {}});
  storeSign(decal, 'screaming-beans', '#f4f1ec', G.f, 3.52, 2.78, 2.9, 0.03, 0.03);
  for (const [t, w] of [[1.05, 1.45], [3.52, 3.1], [5.4, 0.5], [6.3, 1.1]]) opening(b, G, t, 2.62, w, 1.52, {depth: 0.15, edge: 0.05});
  // the porch: two white doors under a row of panes
  wall(b, fr([7.15, 0], [7.15, 1.2]), 0, BAND, 'stone'); wall(b, fr([13.62, 1.2], [13.62, 0]), 0, BAND, 'stone');
  // its floor level with the square's pavement, which stops at the building's outline: lower, it was a pit (2026-12-26)
  const B = face(P, 0.02, BAND, 'stone'); capUp(b, [[7.15, 0], [13.62, 0], [13.62, 1.2], [7.15, 1.2]], 0.16, 'concrete');
  addPolys(b, S.f, [{pts: [[7.15, BAND, 0], [13.62, BAND, 0], [13.62, BAND, -1.2], [7.15, BAND, -1.2]]}], 'stone');
  opening(b, B, 1.5, 2.6, 2.8, 1.7, {depth: 0.14, edge: 0.06, cols: 4, rows: 2, bar: 0.06}); opening(b, B, 4.4, 2.6, 1.9, 1.7, {depth: 0.14, edge: 0.06, cols: 3, rows: 2});
  opening(b, B, 0.4, 0.35, 0.65, 1.85, {depth: 0.14, edge: 0.06, bars: [0.5]}); opening(b, B, 1.5, 0.05, 1.3, 2.2, {depth: 0.14, edge: 0.13, cols: 2, bar: 0.18}); opening(b, B, 2.65, 0.35, 0.65, 1.85, {depth: 0.14, edge: 0.06, bars: [0.5]});
  opening(b, B, 3.72, 0.9, 0.6, 1.35, {depth: 0.14, edge: 0.05}); slab(b, B.f, 4.62, 0.05, 0.85, 2.15, 0.05, 'stone'); opening(b, B, 5.32, 0.9, 0.25, 1.35, {depth: 0.14, edge: 0.04});
  // Ekoplaza: a glass wall two storeys high in thin aluminium, its purple strip and board half way
  const E = face(fr0(S, 13.62, 28.6), 0, BAND, 'concrete');
  faceRetailBay(b, E, 0.15, 14.85, [0.05, 2.45], {front: 'square', paint: '#c4c8c8', signs: {}});
  opening(b, E, 7.5, 3.02, 14.7, 1.85, {depth: 0.15, edge: 0.05, cols: 19, bar: 0.05, frame: 'concrete'});
  slab(b, E.f, 7.5, 2.62, 14.7, 0.3, 0.05, 'pink');
  slab(b, E.f, 9.74, 2.5, 3.8, 0.7, 0.14, 'pink'); storeSign(decal, 'ekoplaza', '#f6f3ee', E.f, 10.1, 2.69, 2.55, 0.145, 0.03); storeSign(decal, 'ekoplaza-leaf', '#35b45a', E.f, 8.35, 2.66, 0.55, 0.145, 0.03);
  // the flats' own brick end: a six-sided window over the door
  const Q = face(fr0(S, 28.6, L), 0, BAND, 'brick');
  hexagon(b, Q, 1.55, 4.15); opening(b, Q, 2.05, 0.05, 0.98, 2.25, {depth: 0.15, edge: 0.07, frame: 'concrete'}); slab(b, Q.f, 0.78, 0.45, 1.25, 1.05, 0.12, 'sandstone'); slab(b, Q.f, 2.02, 2.42, 1.0, 0.24, 0.05, 'stone');
}
function sideStreet(b: BuildingTools, decal: Decal) {
  // from the Jodenbreestraat down: slate, a dark door, the glass doors of a games room, Kruidvat's closed window
  const G = face(fr0(W, 0, 12.6), 0, BAND, 'sandstone');
  opening(b, G, 4.73, 1.15, 1.6, 2.5, {depth: 0.08, edge: 0.05, frame: 'copper', back: 'copper'});
  opening(b, G, 6.88, 1.1, 2.65, 2.6, {depth: 0.14, edge: 0.1, frame: 'concrete', cols: 2, bars: [1.0, 2.1], bar: 0.12});
  slab(b, G.f, 8.08, 3.25, 0.14, 0.92, 0.85, 'stone', 0.05);
  slab(b, G.f, 10.15, 1.15, 2.72, 2.52, 0.06, 'concrete'); slab(b, G.f, 10.15, 1.22, 2.58, 2.38, 0.11, 'red'); storeSign(decal, 'kruidvat', '#f4f1ec', G.f, 9.75, 2.1, 1.5, 0.115, 0.02);
  // the open loading bay behind its railing
  const O = face(fr0(W, 12.6, 20.0), 0, BAND, 'concrete');
  for (const [t0, t1] of [[0.12, 4.1], [4.6, 7.25]]) { O.holes.push({t0, t1, y0: 1.85, y1: 4.6, depth: 2.4, back: 'copper', reveal: 'sandstone'}); slab(b, O.f, (t0 + t1) / 2, 2.92, t1 - t0, 0.06, 0.05, 'concrete', -0.1); slab(b, O.f, (t0 + t1) / 2, 2.2, t1 - t0, 0.32, 0.03, 'stone', -0.14); for (let t = t0 + 0.14; t < t1; t += 0.24) ledgeStrip(b, O.f, t, 1.85, 0.035, 1.07, 0.035, 'concrete', -0.1); }
  slab(b, O.f, 3.7, 0.95, 7.3, 0.85, 0.06, 'ochre');
  wall(b, fr0(W, 20.0, 22.78), 0, 4.36, 'sandstone');
  // Ekoplaza's back door and goods doors under its name
  const E = face(fr0(W, 22.78, 30.4), 0, 4.36, 'stone');
  for (const [t, w] of [[0.55, 0.85], [1.45, 0.8], [3.08, 0.85]]) opening(b, E, t, 2.85, w, 1.35, {depth: 0.14, edge: 0.05});
  for (const t of [1.0, 1.95, 2.85]) ledgeStrip(b, E.f, t, 0.5, 0.03, 2.2, 0.04, 'concrete');
  opening(b, E, 4.95, 2.85, 2.35, 1.35, {depth: 0.14, edge: 0.05}); opening(b, E, 4.95, 0.35, 2.35, 2.35, {depth: 0.15, edge: 0.05, frame: 'concrete', back: 'concrete'});
  for (let y = 0.6; y < 2.6; y += 0.2) ledgeStrip(b, E.f, 4.95, y, 2.2, 0.03, 0.05, 'sandstone', -0.12);
  slab(b, W.f, 25.2, 4.36, 10.4, 0.66, 0.1, 'concrete', -0.04); wall(b, W, 4.36, BAND, 'concrete', 20.0, 30.4);
  storeSign(decal, 'ekoplaza', '#6a2a80', W.f, 28.35, 4.52, 2.5, 0.065, 0.03); storeSign(decal, 'ekoplaza-leaf', '#1f9a48', W.f, 26.6, 4.5, 0.55, 0.065, 0.03);
  // Screaming Beans round the corner
  const C = face(fr0(W, 30.4, D), 0, BAND, 'stone');
  faceRetailBay(b, C, 0.4, 12.35, [0.42, 2.38], {front: 'side', paint: '#efeee9', door: false, signs: {}});
  for (const [t, w] of [[1.05, 1.45], [3.35, 0.7], [4.95, 1.85], [6.5, 0.85], [7.95, 0.85], [9.35, 1.75], [10.85, 0.8], [12.0, 0.95]]) opening(b, C, t, 2.62, w, 1.5, {depth: 0.15, edge: 0.05});
  for (const t of [1.3, 3.0, 6.6, 9.9, 12]) ledgeStrip(b, C.f, t, 4.62, 0.55, 0.2, 0.04, 'sandstone');
}
function jodenbreestraat(b: BuildingTools, decal: Decal) {
  const B = face(fr0(N, 0, 3.1), 0, BAND, 'brick'); opening(b, B, 1.2, NORTH + 0.05, 0.9, 2.1, {depth: 0.15, edge: 0.06, frame: 'copper'}); slab(b, B.f, 2.25, NORTH + 0.4, 1.25, 1.3, 0.12, 'blue');
  const G = face(fr0(N, 3.1, L), 0, BAND, 'sandstone'), at = (t: number) => t - 3.1, y: P2 = [NORTH + 0.06, 3.98];
  // a dark strip between short concrete piers under the band
  for (const t of [6.35, 10.5, 14.7, 18.6, 21, 25, 28.3]) slab(b, G.f, at(t), 4.5, 0.42, 0.52, 0.1, 'concrete');
  for (const [a, c] of [[3.2, 6.1], [6.6, 10.25], [10.75, 14.45], [14.95, 18.35], [18.85, 20.75], [21.25, 24.75], [25.25, 28.05], [28.55, 31.6]]) slab(b, G.f, at((a + c) / 2), 4.6, c - a, 0.3, 0.05, 'copper');
  const o = {front: 'jodenbreestraat', pavementM: NORTH, paint: '#a7abab'};
  // closed show window, two windows and the entrance, the closed show window at the far end
  faceRetailBay(b, G, at(3.2), at(5.85), y, {...o, door: false, signs: {}}); faceRetailBay(b, G, at(7.0), at(10.25), y, {...o, door: false, signs: {}});
  faceRetailBay(b, G, at(10.8), at(14.25), y, {...o, signs: {}}); faceRetailBay(b, G, at(14.95), at(18.0), y, {...o, door: false, signs: {}});
  faceRetailBay(b, G, at(18.4), at(20.5), y, {...o, door: false, signs: {}}); faceRetailBay(b, G, at(21.1), at(24.25), y, {...o, door: false, signs: {}});
  for (const t of [6.4, 10.52, 14.6, 20.8, 24.55]) slab(b, G.f, at(t), NORTH, 0.42, 2.55, 0.05, 'concrete');
  // Kruidvat's red strip over the entrance
  slab(b, G.f, at(12.52), 3.6, 3.4, 0.42, 0.13, 'red'); storeSign(decal, 'kruidvat', '#f4f1ec', G.f, at(12.52), 3.67, 1.25, 0.135, 0.02);
  // the cash machines
  opening(b, G, at(26.1), NORTH + 0.05, 1.4, 2.55, {depth: 0.07, edge: 0.05, frame: 'copper', back: 'copper', cols: 2}); slab(b, G.f, at(25.95), NORTH + 0.95, 0.6, 0.72, 0.1, 'concrete');
  slab(b, G.f, at(29.9), NORTH + 0.05, 2.6, 2.2, 0.05, 'copper');
  for (const t of [29.35, 30.45]) { slab(b, G.f, at(t), NORTH + 0.75, 0.9, 1.0, 0.13, 'gold'); slab(b, G.f, at(t), NORTH + 0.9, 0.62, 0.7, 0.18, 'concrete'); }
}

// ---- roofs, top floor and yard ----------------------------------------------------------------------------------------------
/** The top floor stands back from the streets behind a zigzag front, flush with the brick towers. */
const zig = (from: number, to: number, points: number[], line: number, tip: number, at: (a: number, c: number) => P2): P2[] => {
  const s = Math.sign(to - from), o = points.filter(p => (p - from) * s > 0.8 && (to - p) * s > 0.8).sort((p, q) => (p - q) * s);
  return [at(from, line), ...o.flatMap(p => [at(p - s * 0.75, line), at(p, tip), at(p + s * 0.75, line)]), at(to, line)];
};
function roofs(b: BuildingTools) {
  const yard: P2[] = [[L, 12.4], [12.4, 12.4], [12.4, 31.6], [L, 31.6]];
  capUp(b, [[0, 0], [L, 0], ...yard, [L, D], [0, D]], LOW, 'slate');
  const top: P2[] = [[0, 0], [11.04, 0], ...zig(11.04, 29.2, [13.6, 17.3, 21.4, 25.5], 3.4, 2.7, (a, c) => [a, c]), [29.2, 6], [L, 6], [L, 10.9], [11, 10.9], [11, 33.1], [L, 33.1],
    [L, D], [28.63, D], ...zig(28.63, 13.36, [25.3, 21.2, 17.2], 41.5, 42.2, (a, c) => [a, c]), [13.36, D], [4.53, D], [4.53, 39.4], ...zig(39.4, 12.85, [34.9, 31.1, 27.2, 23.5, 16.9], 3.4, 2.7, (a, c) => [c, a]), [0, 12.85], [0, 9.65], [1.5, 9.65], [1.5, 5.8], [0, 5.8]];
  top.forEach((p, i) => {
    const q = top[(i + 1) % top.length], flush = (p[1] === 0 && q[1] === 0) || (p[0] === 0 && q[0] === 0) || (p[1] === D && q[1] === D);
    if (flush) return;
    const F = fr(p, q), party = p[0] === L && q[0] === L, front = p[0] > 1.6 && !party;
    if (!front) { wall(b, F, LOW, TOP, 'brick'); return; }
    const X = face(F, LOW, TOP, 'concrete'), n = Math.floor((F.len - 0.4) / 1.1);
    for (let k = 0; k < n; k++) opening(b, X, (F.len / n) * (k + 0.5), LOW + 0.45, F.len / n - 0.3, 2.0, {depth: 0.14, edge: 0.07});
    slab(b, F.f, F.len / 2, TOP - 0.12, F.len, 0.2, 0.08, 'concrete', 0.01);
  });
  // under the studio the roof stops behind its glass
  capUp(b, top.map((p): P2 => p[1] === D && (p[0] === 13.36 || p[0] === 4.53) ? [p[0], D - 0.4] : p), TOP, 'slate');
  // the studio's higher roof, the lift and stair heads
  prism(b, [[4.53, 39.95], [13.36, 39.95], [13.36, D], [4.53, D]], TOP, 21, 'brick', 'slate', [2]);
  for (const [v0, v1] of [[10.95, 15.2], [29, 33.05]]) prism(b, [[28.9, v0], [31.1, v0], [31.1, v1], [28.9, v1]], 5.25, 23.5, 'concrete', 'slate');
  // the yard over the shops: galleries to the flats' doors (inferred)
  capUp(b, [[12.4, 12.4], [L, 12.4], [L, 31.6], [12.4, 31.6]], 5.25, 'slate');
  for (const [p, q] of [[[L, 12.4], [12.4, 12.4]], [[12.4, 12.4], [12.4, 31.6]], [[12.4, 31.6], [L, 31.6]]] as [P2, P2][]) {
    const F = fr(p, q), Y = face(F, 5.25, LOW, 'brick'), n = Math.floor(F.len / 3.2);
    for (let k = 0; k < 4; k++) { for (let i = 0; i < n; i++) opening(b, Y, (F.len / n) * (i + 0.5), SILL[k] - 0.1, 1.9, 1.8, {depth: 0.16, edge: 0.1, cols: 2}); if (k) slab(b, F.f, F.len / 2, SILL[k] - 0.75, F.len, 0.16, 0.12, 'concrete'); }
    slab(b, F.f, F.len / 2, LOW - 0.02, F.len, 0.25, 0.25, 'stone', -0.2);
  }
  wall(b, fr([L, 0], [L, 12.4]), 0, LOW, 'brick'); wall(b, fr([L, 12.4], [L, 31.6]), 0, 5.25, 'brick'); wall(b, fr([L, 31.6], [L, D]), 0, LOW, 'brick');
}

export function buildWaterlooplein131(b: BuildingTools, decal: Decal) {
  resetFaces();
  upperFronts(b); square131(b, decal); sideStreet(b, decal); jodenbreestraat(b, decal); roofs(b);
  flushFaces(b);
}
