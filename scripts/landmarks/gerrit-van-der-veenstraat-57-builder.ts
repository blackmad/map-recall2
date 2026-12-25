import type {BuildingTools} from './cultural-builders';
import {addPolys, band, face, flushFaces, opening, pipe, planFrame, resetFaces, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';
import {ledgeStrip, poly, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {box} from './old-row-kit';
import {eave} from './eave-kit';
import {boardSign, storeSign, type Decal, type StoreSign} from './store-sign-kit';

/**
 * Gerrit van der Veenstraat 57: BAG pand 0363100012098993, 1996. The Albert Heijn block on the Beethovenstraat: red brick with yellow brick
 * bands, three broad bays of windows on every street, a round oriel at the north-west corner, grey clad top floors under one wide eave.
 *
 * Plan frame (u, v): metres from the south-west corner, u along the south front, v north along the Beethovenstraat. y = 0 is the lowest ground
 * at the walls (0.5 m NAP). Measured on Gemeente Amsterdam panoramas (CC BY 4.0) of 15 July 2025, 17 December and 6 November 2024, 5 January
 * 2023 and 10 January 2022, laid flat on the BAG outline; roofs from 3DBAG LoD2.2 (CC BY 4.0).
 * INFERRED: the courtyard side with its windows, and the middles of the roof floors behind their terraces.
 */
const {A, fr, capUp, capDown} = planFrame([-38.979, 15.525], [0.99499, 0.10004], [0.1005, -0.99494]);
const BRICK: Col = 'brick', YELLOW: Col = 'gold', WHITE: Col = 'stone', DARK: Col = 'greyBrick', GREY: Col = 'slate', METAL: Col = 'concrete', BLACK: Col = 'ochre', GREEN: Col = 'green', ROOF: Col = 'pink';
const D = 44.05, L = 48.18, HEAD = 3.15, FL = [5.4, 8.17, 10.94, 13.71], H = 1.62, LOW = 10.95, MID = 13.6, FOUR = 16.5, HIGH = 19.05, ATTIC = 16.45, X = 12.7, E0 = 40.35, HALL = 5.9;
const NORTH = fr([48.64, D], [0, D]), WEST = fr([0, D], [0, 0]), SOUTH = fr([0, 0], [L, 0]), east = (v: number): P2 => [L + 0.0104 * v, v];
const pane = {depth: 0.16, edge: 0.08, frame: WHITE};
type Span = [number, number];

/** Side wall of something that stands `o` out of a front at t: s = -1 its left side, 1 its right side. */
function side(F: FR, t: number, o: number, s: number): FR {
  const {origin: q, tangent: d, n} = F.f, k = s < 0 ? 0 : o;
  return {f: {origin: [q[0] + d[0] * t + n[0] * k, q[1] + d[1] * t + n[1] * k], tangent: s < 0 ? n : [-n[0], -n[1]], n: s < 0 ? [-d[0], -d[1]] : d}, len: o};
}
/** One stretch of a bay: brick strips between yellow window floors. Returns the window floors. */
function layers(F: FR, floors: number): Face[] {
  const top = FL[floors - 1] + H + 1.2, out: Face[] = []; let y = 4.75; face(F, 4.5, y, YELLOW);
  for (let k = 0; k < floors; k++) { face(F, y, FL[k] - 0.26, BRICK); out.push(face(F, FL[k] - 0.26, FL[k] + H + 0.28, YELLOW)); y = FL[k] + H + 0.28; }
  face(F, y, top - 0.25, BRICK); face(F, top - 0.25, top, YELLOW); return out;
}
/** A broad bay, four wide windows on every floor; `ends`: a narrow window in both its sides too. */
function bay(b: BuildingTools, F: FR, t0: number, t1: number, o: number, floors: number, ends = false) {
  const w = t1 - t0, top = FL[floors - 1] + H + 1.2, m = 0.12, step = (w - 2 * m) / 4;
  for (const [i, X0] of layers(sub(F, t0, w, o), floors).entries()) for (let k = 0; k < 4; k++) opening(b, X0, m + step * (k + 0.5), FL[i], 2.58, H, {...pane, ...((i + k) % 2 ? {cols: 4} : {colsAt: [0.5, 2.08]}), bar: 0.12});
  for (const s of [-1, 1]) for (const [i, Y] of layers(side(F, s < 0 ? t0 : t1, o, s), floors).entries()) if (ends) opening(b, Y, o / 2, FL[i], 0.62, H, pane);
  addPolys(b, F.f, [{pts: [[t0, top, o], [t1, top, o], [t1, top, 0], [t0, top, 0]]}], ROOF); addPolys(b, F.f, [{pts: [[t0, 4.5, 0], [t1, 4.5, 0], [t1, 4.5, o], [t0, 4.5, o]]}], METAL);
}
/** The yellow lines of the flat walls: under and over every row of windows, and the cap. */
function lines(b: BuildingTools, F: FR, t0: number, t1: number, from: number, to: number, cap: number) {
  for (let k = from; k < to; k++) { band(b, F, t0, t1, FL[k] - 0.25, FL[k] - 0.07, 0.04, YELLOW); band(b, F, t0, t1, FL[k] + H + 0.06, FL[k] + H + 0.24, 0.04, YELLOW); }
  if (!from) band(b, F, t0, t1, 4.5, 4.7, 0.04, YELLOW); band(b, F, t0, t1, cap - 0.2, cap, 0.05, YELLOW);
}
const casement = (b: BuildingTools, F: Face, t: number, y: number) => opening(b, F, t, y, 1.24, H - 0.04, {...pane, cols: 2, bar: 0.1});
/** A round window with one bar. */
function round(b: BuildingTools, F: FR, t: number, y: number) {
  const ring = (r: number) => Array.from({length: 16}, (_, i): [number, number] => [r * Math.cos(i * Math.PI / 8), r * Math.sin(i * Math.PI / 8)]);
  poly(b, F.f, t, y, ring(0.42), 0.06, WHITE, 0); poly(b, F.f, t, y, ring(0.33), 0.05, 'glass', 0.055); slab(b, F.f, t, y - 0.03, 0.64, 0.06, 0.05, WHITE, 0.1);
}
/** The dark foot of the walls, left out where there are doors and windows down to the ground. */
function foot(b: BuildingTools, F: FR, t0: number, t1: number, gaps: Span[]) {
  let a = t0; for (const [p, q] of [...gaps, [t1, t1] as Span]) { if (p - a > 0.05) band(b, F, a, p, 0, 0.72, 0.04, DARK); a = q; }
}
const canopy = (b: BuildingTools, F: FR, t0: number, t1: number, o: number) => { box(b, F, t0, t1, 0, o, 3, HEAD, METAL); band(b, sub(F, 0, F.len, o), t0, t1, 3.02, 3.13, 0.04, WHITE); };
/** A thin rail along a front. */
function rail(b: BuildingTools, F: FR, t0: number, t1: number, y: number, h: number, o: number) {
  const n = Math.round((t1 - t0) / 0.3); ledgeStrip(b, F.f, (t0 + t1) / 2, y + h, t1 - t0, 0.05, 0.05, BLACK, o); for (let k = 0; k <= n; k++) ledgeStrip(b, F.f, t0 + 0.02 + (t1 - t0 - 0.04) * k / n, y, 0.035, h, 0.035, BLACK, o);
}

function west(b: BuildingTools, decal: Decal) {
  const N0 = 1.95, G = face(WEST, 0, HEAD, BRICK), M = face(sub(WEST, N0, D - N0), HEAD, FOUR, BRICK), T = face(sub(WEST, N0, D - N0), FOUR, HIGH, GREY); face(sub(WEST, 0, N0), HEAD, 5.1, BRICK); band(b, WEST, 0, N0, 4.9, 5.1, 0.04, YELLOW);
  const bays: Span[] = [[N0, 13.6], [16.4, 28.2], [30.7, 42.5]], fronts: Span[] = [[2, 7.3], [8.45, 13.7], [15.6, 21.6], [22.8, 28.9], [30, 36.1], [37.1, 42.4]];
  for (const [p, q] of bays) { bay(b, WEST, p, q, 1.1, 4, true); for (let k = 0; k < 4; k++) opening(b, T, p - N0 + 0.12 + (q - p - 0.24) / 4 * (k + 0.5), 16.9, 2.7, 1.72, {depth: 0.16, edge: 0.1, frame: BLACK, ...(k % 2 ? {cols: 4} : {colsAt: [0.55, 2.15]}), bar: 0.12}); rail(b, WEST, p, q, FOUR, 0.55, 0.95); }
  for (const [p, q] of [[13.6, 16.4], [28.2, 30.7], [42.5, D]]) lines(b, WEST, p, q, 0, 4, FOUR);
  for (const [p, q] of fronts) opening(b, M, (p + q) / 2 - N0, 3.28, q - p, 1.12, {depth: 0.18, edge: 0.06, frame: BLACK, back: BLACK, rows: 5, bar: 0.05});
  const shop = (k: number, front: string, paint: string, top = 2.92, door = true) => faceRetailBay(b, G, ...fronts[k], [0.06, top], {front, paint, signs: {}, ...(door ? {} : {door: false})});
  shop(0, 'vishandel', '#2c3130', 2.4); shop(1, 'alexanderhoeve', '#2c3a33'); shop(2, 'holland-and-barrett', '#2c3130'); shop(3, 'pearle', '#2c3130'); shop(4, 'etos', '#2c3130', 2.92, false); shop(5, 'etos', '#2c3130');
  // the boards hang before the glass, their names clear of the canopy's underside at 3 m
  const board = (t: number, w: number, c: Col, key: StoreSign, hex: string, k: number, [y0, y1]: Span = [2.36, 2.92]) => { slab(b, WEST.f, t, y0, w, y1 - y0, 0.13, c, 0.01); boardSign(decal, key, hex, WEST.f, t, [y0, y1], w * k, 0.14, 0.03); };
  board(4.65, 5.3, BLACK, 'centrale-vishandel', '#d9cfae', 0.72); board(11.6, 1.9, BLACK, 'alexanderhoeve', '#e6dcb8', 0.86); board(18.8, 2.4, BLACK, 'holland-barrett', '#e9e6da', 0.9); board(25.9, 1.9, 'copper', 'pearle', '#f4f6f3', 0.5); board(38.1, 1.9, WHITE, 'etos', '#26282b', 0.38, [2.2, 2.92]);
  canopy(b, WEST, 1.6, 42.9, 1.45); for (const t of [15.1, 29.45]) pipe(b, WEST, t, HEAD, HIGH - 0.3, METAL); foot(b, WEST, 0, D, fronts);
}

function north(b: BuildingTools, decal: Decal) {
  const LOWS = face(sub(NORTH, 0, 8.3), 0, LOW, BRICK), G = face(sub(NORTH, 8.3, NORTH.len - 8.3), 0, HEAD, BRICK), g = (t: number) => t - 8.3, M = face(sub(NORTH, 8.3, 44 - 8.3), HEAD, MID, BRICK), T = face(sub(NORTH, 36.3, 44 - 36.3, -0.25), MID, HIGH, GREY);
  opening(b, LOWS, 3.17, 0, 2.95, 4.25, {depth: 0.3, edge: 0.1, frame: GREEN, back: GREEN, rows: 5, bar: 0.04}); opening(b, LOWS, 6.65, 0, 0.9, 2.1, {depth: 0.2, edge: 0.08, frame: BLACK, back: BLACK});
  for (const t of [1.95, 3.9, 6.75]) for (const y of FL.slice(0, 2)) casement(b, LOWS, t, y); lines(b, NORTH, 0, 8.3, 0, 2, LOW);
  bay(b, NORTH, 8.4, 20.7, 0.95, 3); bay(b, NORTH, 23.4, 35.1, 0.95, 3); lines(b, NORTH, 20.7, 23.4, 0, 3, MID); lines(b, NORTH, 35.1, 44, 0, 3, MID);
  for (const t of [38.15, 40.2]) { for (const y of FL.slice(0, 3)) casement(b, M, g(t), y); for (const y of [14.1, 16.8]) opening(b, T, t - 36.3, y, 1.24, 1.35, {...pane, frame: BLACK, cols: 2, bar: 0.1}); }
  for (const y of [14.75, 17.4]) round(b, sub(NORTH, 0, 1, -0.25), 43, y);
  for (const t of [9.4, 13, 16.6, 23.9, 27.4, 31, 34.4, 39.5, 45]) slab(b, NORTH.f, t, 3.5, 0.62, 0.28, 0.05, BLACK);
  // the way into the car park, then the supermarket: glass, its two picture panels, the entrance
  for (const t of [10.05, 12.95]) opening(b, G, g(t), 0, 2.8, 2.34, {depth: 0.35, edge: 0.08, frame: GREEN, back: GREEN, rows: 6, bar: 0.04}); slab(b, NORTH.f, 11.5, 2.4, 5.8, 0.5, 0.08, 'blue', 0.01); boardSign(decal, 'componisten-quartier', '#eef0f4', NORTH.f, 11.5, [2.4, 2.9], 4.6, 0.09, 0.03);
  const glass: Span[] = [[15.5, 21.9], [22.3, 26.6], [31.9, 35.9]]; for (const [p, q] of glass) faceRetailBay(b, G, g(p), g(q), [0.58, 2.9], {front: 'ah', paint: '#2c3130', signs: {}, door: false});
  for (const [p, q, c] of [[26.8, 29.2, 'blue'], [29.5, 31.7, 'red']] as [number, number, Col][]) opening(b, G, g((p + q) / 2), 0.58, q - p, 2.32, {depth: 0.14, edge: 0.07, frame: BLACK, back: c}); storeSign(decal, 'ah', '#f2f6f8', NORTH.f, 28, 1.25, 1.25, -0.13, 0.03);
  faceRetailBay(b, G, g(37.2), g(41.3), [0.06, 2.4], {front: 'ah', paint: '#2c3130', signs: {}}); slab(b, NORTH.f, 39.25, 2.34, 4.3, 0.58, 0.13, BLACK, 0.01); boardSign(decal, 'albert-heijn', '#5bb8ea', NORTH.f, 39.55, [2.34, 2.92], 2.75, 0.14, 0.03); boardSign(decal, 'ah-tile', '#2a9fe0', NORTH.f, 37.75, [2.34, 2.92], 0.48, 0.14, 0.02); boardSign(decal, 'ah', '#ffffff', NORTH.f, 37.75, [2.34, 2.92], 0.28, 0.16, 0.01);
  // the fish shop's side window: a shallow room, so it stays clear of the one on the Beethovenstraat
  faceRetailBay(b, G, g(42.4), g(47.2), [0.58, 2.9], {front: 'vishandel', paint: '#2c3130', signs: {}, door: false, depth: 1.75});
  canopy(b, NORTH, 7, 47.5, 1.05); for (const [p, q] of [[15.5, 26.6], [31.9, 35.9], [42.4, 47.2]]) rail(b, NORTH, p, q, 0, 1.05, 0.35);
  for (const t of [22.05, 36.2]) pipe(b, NORTH, t, HEAD, MID, METAL); foot(b, NORTH, 0, NORTH.len, [[1.69, 4.65], [6.2, 7.1], [8.65, 14.35], [37.2, 41.3]]);
}

/** North-west corner: a round oriel, a terrace, and the end wall of the Beethovenstraat wing two metres back. */
function corner(b: BuildingTools) {
  const v = 42.1, U = 4.64, C = face(sub(NORTH, 44, NORTH.len - 44), HEAD, 5.1, BRICK), K = face(fr([U, v], [0, v]), 5.1, FOUR, BRICK), T = face(fr([U, v], [0, v]), FOUR, HIGH, GREY); void C; void K;
  band(b, NORTH, 44, NORTH.len, 4.9, 5.1, 0.04, YELLOW); capUp(b, [[0, v], [U, v], [U, D], [0, D]], 5.1, METAL); lines(b, fr([U, v], [0, v]), 0, U, 1, 4, FOUR); opening(b, T, U - 1.7, 16.9, 2.7, 1.72, {depth: 0.16, edge: 0.1, frame: BLACK, cols: 4, bar: 0.12});
  const pts: P2[] = [[5.05, D], [4.72, 44.62], [4.2, 44.95], [3.6, 45.06], [3, 44.95], [2.48, 44.62], [2.15, D], [2.1, v]];
  pts.slice(1).forEach((q, i) => { const F = fr(pts[i], q); for (const [k, Z] of layers(F, 3).entries()) if (i < 6) opening(b, Z, F.len / 2, FL[k], F.len - 0.1, H, {depth: 0.14, edge: 0.07, frame: WHITE}); else opening(b, Z, 1, FL[k], 1.3, H, {...pane, cols: 2, bar: 0.1}); });
  const ring: P2[] = [...pts, [5.05, v]]; capUp(b, ring, FL[2] + H + 1.2, METAL); capDown(b, ring, 4.5, METAL);
  rail(b, sub(NORTH, 0, 1, -0.1), 46.6, 48.55, 5.1, 0.8, 0); rail(b, sub(WEST, 0, 1, -0.1), 0.1, 1.9, 5.1, 0.8, 0);
  wall(b, fr([U, D], [U, v]), 5.1, MID, BRICK); wall(b, fr([U, D - 0.25], [U, v]), MID, HIGH, GREY); pipe(b, fr([U, v], [0, v]), 0.35, 13.8, HIGH - 0.3, METAL);
}

function south(b: BuildingTools, decal: Decal) {
  const G = face(sub(SOUTH, 0, 13.8), 0, HEAD, BRICK), G2 = face(sub(SOUTH, 18.9, E0 - 18.9), 0, HEAD, BRICK), M = face(sub(SOUTH, 0, E0), HEAD, MID, BRICK), Q = face(sub(SOUTH, 0, 6), MID, FOUR, BRICK), T = face(sub(SOUTH, 0, 6), FOUR, HIGH, GREY), R = face(fr([7.2, 0.25], [X, 0.25]), MID, HIGH, GREY), S = face(sub(SOUTH, E0, L - E0), 0, LOW, BRICK);
  for (const t of [2.6, 4.5]) { for (const y of FL.slice(0, 3)) casement(b, M, t, y); casement(b, Q, t, FL[3]); opening(b, T, t, 16.95, 1.24, 1.5, {...pane, frame: BLACK, cols: 2, bar: 0.1}); }
  for (const y of FL.slice(0, 3)) { casement(b, M, 6.5, y); casement(b, M, 11.05, y); round(b, SOUTH, 8.8, y + 0.8); } for (const y of [14.1, 16.8]) { opening(b, R, 11.05 - 7.2, y, 1.24, 1.35, {...pane, frame: BLACK, cols: 2, bar: 0.1}); round(b, sub(SOUTH, 0, 1, -0.25), 8.8, y + 0.65); }
  lines(b, SOUTH, 0, 13.75, 0, 3, MID); lines(b, SOUTH, 26.05, 28.5, 0, 3, MID); lines(b, SOUTH, 0, 6, 3, 4, FOUR); bay(b, SOUTH, 13.75, 26.05, 0.95, 3); bay(b, SOUTH, 28.5, 40.3, 0.95, 3);
  // the little terrace beside the corner
  wall(b, fr([6, 0], [6, 2]), MID, FOUR, BRICK); wall(b, fr([6, 0], [6, 2]), FOUR, HIGH, GREY); wall(b, fr([6, 2], [7.2, 2]), MID, HIGH, GREY); wall(b, fr([7.2, 2], [7.2, 0.25]), MID, HIGH, GREY); for (const y of [MID, FOUR]) rail(b, SOUTH, 6.05, 7.15, y, 0.85, -0.12); box(b, SOUTH, 6, 7.2, -2, 0, FOUR - 0.15, FOUR, METAL);
  // Etos has film on its side windows, a rail before them
  for (const [p, q, c] of [[2.7, 7.2, 2], [7.8, 12.3, 2]]) opening(b, G, (p + q) / 2, 0.82, q - p, 2.1, {depth: 0.15, edge: 0.07, frame: BLACK, back: 'canopyGlass', cols: c, bar: 0.08}); slab(b, SOUTH.f, 6.05, 0.95, 2, 1.85, 0.03, 'copper', -0.12); storeSign(decal, 'etos', '#f4f6f3', SOUTH.f, 6.3, 1.9, 0.9, -0.09, 0.03); rail(b, SOUTH, 2.7, 12.3, 0, 1.5, 0.35);
  // entrance of the flats, set back under the bay
  const e: P2[] = [[13.8, 0], [15.7, 0.65], [15.7, 0.82], [18.8, 0.82], [18.9, 0]]; e.slice(1).forEach((q, i) => { const Z = i === 2 ? face(fr([14.9, 0.82], [19.6, 0.82]), 0, 4.4, BRICK) : face(fr(e[i], q), 0, HEAD, BRICK); if (i === 2) opening(b, Z, Z.len / 2, 0.02, 2.7, 2.65, {depth: 0.14, edge: 0.09, frame: BLACK, cols: 4, bars: [2.1], bar: 0.08}); }); capDown(b, [...e], HEAD, METAL); capUp(b, [...e], 0.015, METAL);
  opening(b, M, 17.25, 3.3, 3, 0.85, {depth: 0.16, edge: 0.08, frame: BLACK, cols: 3});
  for (const t of [23.75, 29.25, 34.75]) opening(b, G2, t - 18.9, 2.08, 5.4, 0.66, {depth: 0.15, edge: 0.07, frame: BLACK, back: 'canopyGlass', cols: 4, bar: 0.08}); opening(b, G2, 39.3 - 18.9, 0, 1.4, 2.75, {depth: 0.15, edge: 0.08, frame: GREEN, back: GREEN, bars: [2.05]});
  opening(b, S, 46.25 - E0, 0, 3.5, 4.35, {depth: 0.3, edge: 0.1, frame: GREEN, back: GREEN, rows: 5, bar: 0.04}); opening(b, S, 42.6 - E0, 0, 1, 2.1, {depth: 0.2, edge: 0.08, frame: BLACK, back: BLACK}); slab(b, SOUTH.f, 42.4, 3.85, 1.1, 0.3, 0.05, BLACK); slab(b, SOUTH.f, 8.4, 3.45, 0.62, 0.28, 0.05, BLACK); slab(b, SOUTH.f, 32.4, 3.6, 0.5, 0.35, 0.05, BLACK);
  for (const t of [42.6, 45.4, 47.35]) for (const y of FL.slice(0, 2)) casement(b, S, t - E0, y); lines(b, SOUTH, E0, L, 0, 2, LOW);
  canopy(b, SOUTH, 0.6, 40.8, 1.05); for (const [t, y] of [[1.1, FOUR], [12.95, MID]]) pipe(b, SOUTH, t, HEAD, y, METAL); foot(b, SOUTH, 0, L, [[13.8, 18.9], [38.6, 40], [42.1, 43.1], [44.5, 48]]);
}

/** The set-back top floor of the two side streets: glass boxes over the bays, grey cubes between them, terraces in the middle. */
function top(b: BuildingTools, F: FR, t0: number, t1: number, glass: Span[], cubes: Span[], bays: Span[]) {
  const B = face(sub(F, t0, t1 - t0, -2.6), MID, ATTIC, GREY); for (const [p, q] of bays) { opening(b, B, (p + q) / 2 - t0, MID + 0.25, 5, 2.1, {depth: 0.15, edge: 0.1, frame: BLACK, cols: 4, bar: 0.1}); rail(b, F, p + 0.05, q - 0.05, MID + 0.16, 0.45, 0.8); }
  for (const [p, q] of glass) { const X0 = face(sub(F, p, q - p, -0.45), MID, 16, BLACK); opening(b, X0, (q - p) / 2, MID + 0.3, q - p - 0.5, 1.8, {depth: 0.14, edge: 0.08, frame: BLACK, cols: 4, bar: 0.1}); for (const s of [-1, 1]) wall(b, side(sub(F, 0, F.len, -2.6), s < 0 ? p : q, 2.15, s), MID, 16, BLACK); box(b, F, p - 0.12, q + 0.12, -2.7, 0.1, 16, 16.22, BLACK, ROOF); }
  for (const [p, q] of cubes) { wall(b, sub(F, p, q - p, -0.25), MID, ATTIC, GREY); for (const s of [-1, 1]) wall(b, side(sub(F, 0, F.len, -2.6), s < 0 ? p : q, 2.35, s), MID, ATTIC, GREY); addPolys(b, F.f, [{pts: [[p, ATTIC, -0.25], [q, ATTIC, -0.25], [q, ATTIC, -2.6], [p, ATTIC, -2.6]]}], ROOF); }
}

function roofs(b: BuildingTools) {
  const S1 = 12.5, N1 = 31, yard = (F: FR, y0: number, y1: number, c: Col, n: number, rows: number[]) => { const Z = face(F, y0, y1, c); for (let k = 0; k < n; k++) for (const y of rows) opening(b, Z, F.len * (k + 0.5) / n, y, 2.2, H, {...pane, cols: 3, bar: 0.1}); };
  capUp(b, [[0, 0], [6, 0], [6, 2], [7.2, 2], [7.2, 0.25], [X, 0.25], [X, D - 0.25], [4.64, D - 0.25], [4.64, 42.1], [0, 42.1]], HIGH, ROOF);
  capUp(b, [[6, 0], [E0, 0], [E0, S1], [6, S1]], MID, ROOF); capUp(b, [[4.64, N1], [E0, N1], [E0, D], [4.64, D]], MID, ROOF); capUp(b, [[E0, 0], [L, 0], east(S1), [E0, S1]], LOW, ROOF); capUp(b, [[E0, N1], east(N1), [48.64, D], [E0, D]], LOW, ROOF); capUp(b, [[E0, S1], east(S1), east(N1), [E0, N1]], 8.2, ROOF); capUp(b, [[X, S1], [E0, S1], [E0, N1], [X, N1]], HALL, ROOF);
  top(b, SOUTH, X, E0, [[14.3, 17.3], [22.5, 25.6], [28.7, 31.7], [36.9, 39.9]], [[12.9, 14.18], [25.72, 28.58]], [[13.75, 26.05], [28.5, 40.3]]); top(b, NORTH, 48.64 - E0, 48.64 - X, [[9.4, 12.6], [17.6, 20.6], [23.5, 26.7], [31.9, 35]], [[20.72, 23.38], [35.12, 36.3]], [[8.4, 20.7], [23.4, 35.1]]);
  for (const [a, c] of [[2.6, S1 - 1], [N1 + 1, D - 2.6]]) { capUp(b, [[X, a], [E0, a], [E0, c], [X, c]], ATTIC, ROOF); wall(b, fr([E0, a], [E0, c]), MID, ATTIC, GREY); } wall(b, fr([E0, S1 - 1], [X, S1 - 1]), MID, ATTIC, GREY); wall(b, fr([X, N1 + 1], [E0, N1 + 1]), MID, ATTIC, GREY);
  // courtyard side, inferred; walls to the neighbours
  yard(fr([E0, S1], [X, S1]), HALL, MID, BRICK, 8, FL.slice(1, 3)); yard(fr([X, N1], [E0, N1]), HALL, MID, BRICK, 8, FL.slice(1, 3)); yard(fr([X, S1], [X, N1]), HALL, HIGH, BRICK, 5, [...FL.slice(1), 16.6]); wall(b, fr([X, 0.25], [X, S1]), MID, HIGH, GREY); wall(b, fr([X, N1], [X, D - 0.25]), MID, HIGH, GREY);
  wall(b, fr([E0, N1], [E0, S1]), HALL, 8.2, BRICK); wall(b, fr([E0, 0], [E0, S1]), LOW, MID, BRICK); wall(b, fr([E0, N1], [E0, D]), LOW, MID, BRICK); wall(b, fr(east(S1), [E0, S1]), 8.2, LOW, BRICK); wall(b, fr([E0, N1], east(N1)), 8.2, LOW, BRICK);
  wall(b, fr([L, 0], east(S1)), 0, LOW, BRICK); wall(b, fr(east(S1), east(N1)), 0, 8.2, BRICK); wall(b, fr(east(N1), [48.64, D]), 0, LOW, BRICK);
  // stair tower of the west wing
  const a: P2[] = [[11.4, 9.7], [15.6, 9.7], [15.6, 15.3], [11.4, 15.3]]; a.forEach((p, i) => wall(b, fr(p, a[(i + 1) % 4]), i === 3 ? HIGH : HALL, 22.6, GREY)); capUp(b, a, 22.6, ROOF);
  const E = (u: number, v: number): P2 => { const q = A(u, v); return [q[0], -q[1]]; }; eave(b, [E(4.64, 42.1), E(0, 42.1), E(0, 0), E(7.1, 0)], {o: 1.3, soffit: [HIGH - 0.35, HIGH - 0.12], top: [HIGH + 0.12, HIGH + 0.12], roof: ROOF});
}

export function buildGerritVanDerVeenstraat57(b: BuildingTools, decal: Decal) { resetFaces(); west(b, decal); north(b, decal); corner(b); south(b, decal); roofs(b); flushFaces(b); }
