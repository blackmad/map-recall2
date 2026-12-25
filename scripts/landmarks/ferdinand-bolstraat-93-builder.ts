import type {BuildingTools} from './cultural-builders';
import {addPolys, band, face, flushFaces, opening, pipe, planFrame, resetFaces, sub, wall, type Col, type FR, type P2} from './modern-front-kit';
import {facePanel, ledgeStrip, poly, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {box} from './old-row-kit';
import {signHeight, storeSign, type Decal} from './store-sign-kit';

/**
 * Ferdinand Bolstraat 93: BAG pand 0363100012233666, 1938. The HEMA on the corner of the Eerste Jan van der Heijdenstraat: long bands of
 * grey brick and windows between white panels on the Bolstraat, yellow brick round a cut-off corner, a white canopy that turns the corner in a
 * curve and carries the red letters, four floors of homes with small balconies on the side street.
 *
 * Plan frame (u, v): metres from the south-west corner of the BAG outline, u along the side street, v north along the Bolstraat. y = 0 is the
 * pavement (0.4 m NAP). Measured on Gemeente Amsterdam panoramas (CC BY 4.0) of 29 September and 30 July 2025, 3 January 2023 and 23 March 2022,
 * laid flat on the BAG outline; how far the canopy stands out from two rows of them, 8 and 11 m away. Roofs from 3DBAG LoD2.2 (CC BY 4.0).
 * INFERRED: the court side with its windows; which small windows of the set-back top floor belong to which home.
 */
const {fr, capUp, capDown} = planFrame([-9.231, 17.365], [0.97591, -0.21815], [-0.21311, -0.97703]);
const BUFF: Col = 'brick', GREY: Col = 'greyBrick', WHITE: Col = 'stone', IRON: Col = 'slate', TILE: Col = 'ochre', BROWN: Col = 'copper', BOARD: Col = 'bronze', DOOR: Col = 'blue', BARE: Col = 'sandstone', IVY: Col = 'green', ROOF: Col = 'concrete';
const L = 26.85, D = 39.33, SOFFIT = 3.5, LID = 3.72, FL = [5.5, 8.5, 11.5], H = 1.72, PAR = 14.85, H1 = 14.4, TOP = 16.9, STRIP = 13, LOW = 3.85, BACK = 0.75, U1 = 9.6, X = 11, X2 = 13.8, V = 11.2, V2 = 14.5;
const RED = '#cf2130', WEST = fr([0, L], [0, 0]), SOUTH = fr([0, 0], [D, 0]), CUT = fr([0, 1], [1.1, 0]), east = (v: number): P2 => [D - 0.0325 * v, v];
const pane = {depth: 0.14, edge: 0.08, frame: 'frame' as Col, bar: 0.08};
type Span = [number, number];
/** A wide steel window: top lights over tall panes. */
const lights = (h: number) => ({...pane, bars: [h - 0.42]});

/** A small balcony: a concrete floor in an iron edge, iron bars round it. */
function balcony(b: BuildingTools, F: FR, t: number, y: number, w: number, d: number) {
  box(b, F, t - w / 2, t + w / 2, 0, d, y - 0.16, y, IRON, BARE, BARE);
  const R = sub(F, t - w / 2, w, d - 0.05), n = Math.round(w / 0.17);
  for (const r of [0.07, 0.92]) { ledgeStrip(b, R.f, w / 2, y + r, w, 0.04, 0.04, IRON); for (const s of [-1, 1]) slab(b, F.f, t + s * (w / 2 - 0.02), y + r, 0.04, 0.04, d, IRON); }
  for (let k = 0; k <= n; k++) ledgeStrip(b, R.f, 0.02 + (w - 0.04) * k / n, y, 0.026, 0.93, 0.026, IRON);
  for (const s of [-1, 1]) for (let k = 1; k < 4; k++) ledgeStrip(b, sub(F, 0, 1, d * k / 4 - 0.01).f, t + s * (w / 2 - 0.02), y, 0.026, 0.93, 0.026, IRON);
}
/** The little white HEMA box under the canopy, square to the wall, lettered on both sides. */
function flag(b: BuildingTools, decal: Decal, F: FR, t: number, y = 3.0) {
  box(b, F, t - 0.09, t + 0.09, 0.35, 1.25, y, y + 0.32, WHITE); slab(b, F.f, t, y + 0.32, 0.05, SOFFIT - y - 0.32, 0.05, IRON, 0.8);
  const {origin: q, tangent: d, n} = F.f, p = (o: number, s: number): P2 => [q[0] + d[0] * (t + s * 0.09) + n[0] * o, q[1] + d[1] * (t + s * 0.09) + n[1] * o];
  for (const s of [-1, 1]) storeSign(decal, 'hema', RED, {origin: p(0.8, s), tangent: s < 0 ? n : [-n[0], -n[1]], n: s < 0 ? [-d[0], -d[1]] : d}, 0, y + 0.07, 0.68, 0.005, 0.015);
}
/** The big red letters on their iron frame, standing on the canopy. */
function bigSign(b: BuildingTools, decal: Decal, F: FR, t: number, w: number) {
  const y = LID + 0.42; storeSign(decal, 'hema', RED, F.f, t, y, w, 0, 0.16);
  for (const r of [y + 0.12, y + signHeight('hema', w) - 0.2]) ledgeStrip(b, F.f, t, r, w - 0.3, 0.05, 0.05, IRON, -0.07); for (const s of [-1, 0, 1]) ledgeStrip(b, F.f, t + s * w * 0.36, LID, 0.05, 1.2, 0.05, IRON, -0.13);
}

function west(b: BuildingTools, decal: Decal) {
  const T0 = 2.05, T1 = 23.05, E = 25.85, o = 0.15;
  // three floors of windows between grey brick bands, standing a hand's breadth before the wall
  const G = face(sub(WEST, T0, T1 - T0, o), LID, PAR, GREY), wide: Span[] = [[2.15, 3.65], [4.2, 6], [6.45, 8.25], [8.85, 11.9], [12.5, 15.6], [16.3, 18.1], [18.7, 20.5], [21.15, 22.95]];
  for (const [i, y] of FL.entries()) {
    for (const [p, q] of wide) opening(b, G, (p + q) / 2 - T0, y, q - p, H, {...lights(H), ...(q - p > 2.5 ? {colsAt: [0.8, q - p - 0.8]} : {cols: 2})});
    wide.slice(1).forEach(([p], k) => facePanel(b, G.f, (wide[k][1] + p) / 2 - T0, y, p - wide[k][1] - 0.02, H, WHITE, 0.05));
    band(b, G, 0.02, 10.4, y - 0.1, y - 0.03, 0.05, IRON); band(b, G, 10.43, G.len - 0.02, y - 0.1, y - 0.03, 0.05, IRON); if (!i) band(b, G, 5.6, G.len - 0.02, 4.86, 4.92, 0.04, BARE);
  }
  for (const s of [0, 1]) addPolys(b, WEST.f, [{pts: s ? [[T1, LID, o], [T1, LID, 0], [T1, PAR, 0], [T1, PAR, o]] : [[T0, LID, 0], [T0, LID, o], [T0, PAR, o], [T0, PAR, 0]]}], GREY);
  addPolys(b, WEST.f, [{pts: [[T0, PAR, o], [T1, PAR, o], [T1, PAR, 0], [T0, PAR, 0]]}], BARE);
  // top floor: a strip of low windows under a concrete shelf, then plain yellow brick
  const S = face(sub(WEST, T0, T1 - T0), PAR, TOP, BUFF); for (const [p, q] of wide) opening(b, S, (p + q) / 2 - T0, PAR + 0.08, q - p, 0.42, {depth: 0.14, edge: 0.05, frame: 'frame', cols: q - p > 2.5 ? 3 : 2, bar: 0.07});
  box(b, WEST, T0 - 0.03, T1 + 0.35, 0, 0.45, 15.42, 15.76, BARE); for (const t of [5.1, 7.4, 17.1, 19.7]) slab(b, WEST.f, t, 16.35, 0.11, 0.14, 0.95, IRON);
  // the narrow strip beside the neighbour: a door and a balcony on every floor
  const N = face(sub(WEST, 0, T0), LID, TOP, GREY); for (const [i, y] of [...FL, 14.5].entries()) { opening(b, N, 1.3, y - 0.88, 1.15, i < 3 ? H + 0.86 : 1.75, {...pane, cols: 2, bars: i < 3 ? [2.1] : []}); balcony(b, WEST, 1.24, y - 0.92, 1.5, 0.6); }
  // the yellow brick before the corner, with the portrait of Jan van der Heijden
  const M = face(sub(WEST, T1, E - T1), LID, TOP, BUFF); for (const y of FL) { opening(b, M, 25.12 - T1, y, 1.3, H, {...lights(H), colsAt: [0.5]}); band(b, M, 1.38, 2.78, y - 0.1, y - 0.03, 0.05, IRON); }
  slab(b, WEST.f, 23.82, 5.4, 0.64, 1.1, 0.06, BROWN); slab(b, WEST.f, 23.82, 5.48, 0.5, 0.94, 0.03, IRON, 0.06); band(b, WEST, T1 + 0.02, E - 0.02, 4.86, 4.92, 0.04, BARE);
  bigSign(b, decal, sub(WEST, 0, L, 1.2), 3.65, 3.6);
}

/** The street floor on the Bolstraat: a window, the homes' door in a recess, two entrances set back 1.5 m, the long window to the corner. */
function shops(b: BuildingTools, decal: Decal) {
  const a = 5.16, m = 7.4, e = 17.1, IN = 1.5, A = face(sub(WEST, 0, a), 0, LID, TILE), F = face(sub(WEST, a, m - a, -0.7), 0, LID, TILE), R = face(sub(WEST, m, e - m, -IN), 0, LID, TILE), G = face(sub(WEST, e, L - e), 0, LID, WHITE);
  const bay = (X0: typeof A, t0: number, t1: number, y: Span, more: object = {}) => faceRetailBay(b, X0, t0, t1, y, {front: 'hema', paint: '#c9cbc6', signs: {}, ...more});
  bay(A, 0.7, 5, [0.35, 3.15], {door: false}); facePanel(b, A.f, 2.85, 3.18, 4.4, 0.3, WHITE, 0.05);
  opening(b, F, (m - a) / 2, 0.05, 2.1, 3, {depth: 0.12, edge: 0.08, frame: BROWN, back: BROWN, colsAt: [0.85, 1.25], bars: [1, 2.1], bar: 0.07});
  bay(R, 8.75 - m, 11.45 - m, [0.06, 2.72], {setbackM: IN}); bay(R, 12.8 - m, 16.35 - m, [0.06, 2.72], {setbackM: IN, door: false});
  for (const [p, q] of [[8.75, 11.45], [12.8, 16.35]]) { slab(b, R.f, (p + q) / 2 - m, 2.74, q - p, 0.42, 0.06, WHITE); storeSign(decal, 'hema', RED, R.f, (p + q) / 2 - m, 2.82, 0.95, 0.065, 0.02); }
  box(b, WEST, 11.7, 12.6, -IN, -1.07, 0, SOFFIT, TILE);
  bay(G, 0.2, L - e - 0.2, [0.35, 3.2], {door: false});
  // sides, floor and ceiling of the recess
  const side = (t: number, o0: number, o1: number, s: number) => wall(b, s > 0 ? fr([-o0, L - t], [-o1, L - t]) : fr([-o1, L - t], [-o0, L - t]), 0, LID, TILE);
  side(a, 0, -0.7, 1); side(m, -0.7, -IN, 1); side(e, 0, -IN, -1);
  const plan: P2[] = [[0, L - e], [IN, L - e], [IN, L - m], [0.7, L - m], [0.7, L - a], [0, L - a]].reverse() as P2[]; capDown(b, plan, SOFFIT, WHITE); capUp(b, plan, 0.02, BARE);
  for (const t of [1.2, 7.55, 16.75, 23.4]) flag(b, decal, WEST, t); flag(b, decal, SOUTH, 6.4);
}

/** The white canopy: along the Bolstraat, round the corner in a curve, as far as the stairs in the side street. */
function canopy(b: BuildingTools) {
  const O = 1.5, r = 2.6, c = r - O, arc = Array.from({length: 11}, (_, k): P2 => { const w = Math.PI * (1 + k / 20); return [c + r * Math.cos(w), c + r * Math.sin(w)]; });
  const ring: P2[] = [[-O, L - 0.1], ...arc, [7.35, -O], [7.35, 0], [1.1, 0], [0, 1], [0, L - 0.1]];
  capUp(b, ring, LID, BARE); capDown(b, ring.map(([u, v], i) => i === ring.length - 2 ? [0, 0] as P2 : [u, v] as P2).filter((_, i) => i !== ring.length - 3), SOFFIT, WHITE);
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; if (i <= arc.length + 1 || i === ring.length - 1) wall(b, fr(p, q), SOFFIT, LID, WHITE); });
}

function corner(b: BuildingTools, decal: Decal) {
  const C = face(CUT, LID, TOP, BUFF), S = face(sub(SOUTH, 1.1, 5.9), LID, TOP, BUFF), Z = face(sub(SOUTH, 7, U1 - 7), 0, TOP, BUFF), G = face(sub(SOUTH, 0, 7), 0, LID, WHITE);
  for (const y of FL) { opening(b, C, C.len / 2, y, C.len - 0.14, H, lights(H)); band(b, C, 0.02, C.len - 0.02, y - 0.1, y - 0.03, 0.05, IRON); opening(b, S, 1.93 - 1.1, y, 1.42, H, {...lights(H), colsAt: [0.92]}); opening(b, S, 5.68 - 1.1, y, 1.28, H, {...lights(H), colsAt: [0.45]}); for (const t of [1.93, 5.68]) band(b, SOUTH, t - 0.76, t + 0.76, y - 0.1, y - 0.03, 0.05, IRON); }
  for (const y of FL.slice(1)) { opening(b, Z, 8 - 7, y, 1.28, H, {...lights(H), colsAt: [0.45]}); band(b, SOUTH, 7.3, 8.7, y - 0.1, y - 0.03, 0.05, IRON); }
  for (const t of [4, 5.9]) opening(b, S, t - 1.1, 14.75, 1.22, 0.92, {depth: 0.26, edge: 0.07, frame: 'frame', cols: 2, bar: 0.07}); opening(b, Z, 0.85, 14.75, 1.22, 0.92, {depth: 0.26, edge: 0.07, frame: 'frame', cols: 2, bar: 0.07});
  band(b, SOUTH, 1.12, 7.3, 4.86, 4.92, 0.04, BARE); band(b, CUT, 0.02, CUT.len - 0.02, 4.86, 4.92, 0.04, BARE); slab(b, SOUTH.f, 2.1, 5.05, 1.2, 0.2, 0.03, DOOR);
  bigSign(b, decal, sub(CUT, 0, CUT.len, 1.45), CUT.len / 2, 3.6);
  // side window of the shop: the first half belongs to the corner, its room is the one on the Bolstraat
  opening(b, G, 2.15, 0.35, 3.9, 2.85, {depth: 0.14, edge: 0.07, frame: WHITE, colsAt: [2.1], bar: 0.09}); faceRetailBay(b, G, 4.25, 6.8, [0.35, 3.2], {front: 'hema-side', paint: '#c9cbc6', signs: {}, door: false});
  // the open stairs up to the homes, and the round window over them
  slab(b, SOUTH.f, 7.18, 0, 0.36, SOFFIT, 0.06, TILE); const w = 1.25, at = 8.05; opening(b, Z, at - 7, 0, w, 5.35, {depth: 1.5, edge: 0, back: GREY});
  for (let k = 0; k < 8; k++) box(b, SOUTH, at - w / 2 + 0.02, at + w / 2 - 0.02, -1.48, -0.1 - k * 0.17, k * 0.18, (k + 1) * 0.18, BARE); for (let k = 0; k < 9; k++) ledgeStrip(b, sub(SOUTH, 0, 1, -0.07).f, at - w / 2 + 0.05 + (w - 0.1) * k / 8, 0.2, 0.028, 1.15, 0.028, IRON); for (const y of [0.24, 1.3]) ledgeStrip(b, sub(SOUTH, 0, 1, -0.07).f, at, y, w, 0.05, 0.04, IRON);
  const ring = (r: number) => Array.from({length: 20}, (_, i): [number, number] => [r * Math.cos(i * Math.PI / 10), r * Math.sin(i * Math.PI / 10)]); poly(b, SOUTH.f, at, 6.62, ring(0.66), 0.05, BARE, 0); poly(b, SOUTH.f, at, 6.62, ring(0.54), 0.045, IRON, 0.05);
}

/** Climbing plants on the street floor: flat leafy patches [u, y, radius] at a few depths, so their edges overlap. */
function ivy(b: BuildingTools, patches: [number, number, number][]) {
  patches.forEach(([u, y, r], k) => poly(b, SOUTH.f, u, y, Array.from({length: 14}, (_, i): [number, number] => { const q = r * (i % 2 ? 0.84 : 1.04) * (1 + 0.1 * Math.sin(i * 2.3 + k)), w = i * Math.PI / 7 + k; return [q * Math.cos(w), Math.max(q * Math.sin(w), 0.03 - y)]; }), 0.1 + 0.045 * ((k * 3) % 5), IVY, 0));
}

const HOMES = [12.3, 18.45, 24.5, 30.35, 36.5];
function south(b: BuildingTools) {
  const S = face(sub(SOUTH, U1, D - U1), LID, H1, BUFF), T = face(sub(SOUTH, U1, D - U1 - 0.03, -BACK), H1, TOP, BUFF), g = (u: number) => u - U1;
  for (const c of HOMES) {
    for (const y of FL) {
      for (const s of [-1, 1]) { opening(b, S, g(c + s * 1.62), y, 1.5, H, {...lights(H), colsAt: [s < 0 ? 1 : 0.5]}); facePanel(b, S.f, g(c + s * 0.755), y, 0.21, H, WHITE, 0.05); band(b, S, g(c + s * 1.62) - 0.78, g(c + s * 1.62) + 0.78, y - 0.1, y - 0.03, 0.05, IRON); }
      opening(b, S, g(c), y - 0.86, 1.28, H + 0.86, {...pane, cols: 2, bars: [2.12]}); balcony(b, SOUTH, c, y - 0.9, 1.7, 0.85);
    }
    for (const s of [-1, 1]) opening(b, T, g(c + s * 1.55), 15.25, 1.25, 0.72, {depth: 0.13, edge: 0.07, frame: 'frame', cols: 2, bar: 0.07}); slab(b, SOUTH.f, c, 13.75, 0.11, 0.14, 0.95, IRON);
  }
  for (const [p, q] of [[U1, 24.4], [24.43, D]]) band(b, SOUTH, p + 0.02, q - 0.02, H1 - 0.12, H1, 0.12, IRON); addPolys(b, SOUTH.f, [{pts: [[U1, H1, 0], [D, H1, 0], [D, H1, -BACK], [U1, H1, -BACK]]}], ROOF); wall(b, fr([U1, 0], [U1, BACK]), H1, TOP, BUFF); wall(b, fr(east(0), east(BACK)), 0, H1, BUFF);
  for (const t of [9.42, 15.75, 27.35, 39.1]) { pipe(b, SOUTH, t, 0.1, 13.3, WHITE); slab(b, SOUTH.f, t, 13.3, 0.26, 0.28, 0.2, WHITE, 0.02); }
  // street floor: boarded shop windows behind the ivy, then doors, high windows and grilles in dark tiles
  const P = face(sub(SOUTH, U1, 19 - U1), 0, LID, TILE), K = face(sub(SOUTH, 19, D - 19), 0, LID, TILE), k = (u: number) => u - 19; for (const [p, q] of [[U1, 26], [26.03, D]]) band(b, SOUTH, p + 0.02, q - 0.02, LID - 0.17, LID, 0.06, BARE);
  for (const [p, q] of [[9.75, 12.6], [12.75, 15.6], [15.9, 18.75]]) opening(b, P, (p + q) / 2 - U1, 0.35, q - p, 3.05, {depth: 0.1, edge: 0.07, frame: BARE, back: BOARD, cols: 2});
  const door = (u: number) => { opening(b, K, k(u), 0.12, 0.86, 2.2, {depth: 0.16, edge: 0.07, frame: WHITE, back: DOOR}); opening(b, K, k(u), 2.4, 0.86, 1.02, {depth: 0.12, edge: 0.07, frame: WHITE}); slab(b, SOUTH.f, u + 0.02, 1.02, 0.28, 0.07, 0.02, BARE, -0.13); poly(b, SOUTH.f, u, 1.65, Array.from({length: 12}, (_, i): [number, number] => [0.16 * Math.cos(i * Math.PI / 6), 0.16 * Math.sin(i * Math.PI / 6)]), 0.03, BARE, -0.14); };
  for (const u of [19.7, 23.3, 31.45, 35.2]) door(u);
  for (const u of [20.9, 22.12, 24.45, 25.7, 26.85, 28.15]) opening(b, K, k(u), 2.55, 0.88, 0.86, {depth: 0.1, edge: 0.07, frame: WHITE, back: BOARD});
  const grille = (u: number, y0: number, y1: number, w: number) => { opening(b, K, k(u), y0, w, y1 - y0, {depth: 0.1, edge: 0.05, frame: IRON, back: IRON}); for (let y = y0 + 0.14; y < y1 - 0.1; y += 0.14) ledgeStrip(b, SOUTH.f, u, y, w - 0.12, 0.05, 0.05, BARE, -0.08); };
  grille(25.7, 0.75, 2.45, 0.95); grille(32.45, 2.55, 3.4, 0.8); grille(34.1, 2.55, 3.4, 0.8);
  opening(b, K, k(32.45), 0.12, 0.8, 2.3, {depth: 0.12, edge: 0.06, frame: BARE, back: DOOR}); opening(b, K, k(37.5), 0.12, 2.4, 3.2, {depth: 0.2, edge: 0.07, frame: DOOR, back: DOOR, cols: 4, bar: 0.04});
  ivy(b, [[9.3, 0.9, 0.75], [9.2, 2.2, 0.7], [9.35, 3.4, 0.72], [9.6, 4.4, 0.55], [10.5, 3.9, 0.6], [10.6, 2.8, 0.8], [10.7, 1.3, 0.95], [11.6, 3.5, 0.62], [12, 2.3, 0.85], [12.2, 0.95, 0.85], [12.9, 3.3, 0.5], [13.5, 1.1, 0.8], [13.8, 2.3, 0.5], [14.5, 0.8, 0.6]]);
  ivy(b, [[28.8, 0.8, 0.65], [28.7, 2, 0.62], [28.9, 2.9, 0.45], [29.7, 1.4, 0.7], [29.8, 2.6, 0.55], [30.4, 0.7, 0.5]]);
}

function roofs(b: BuildingTools) {
  capUp(b, [[0, 1], [1.1, 0], [U1, 0], [U1, BACK], east(BACK), east(V), [X, V], [X, L], [0, L]], TOP, ROOF); capUp(b, [[X, V], east(V), east(V2), [X2, V2], [X2, L], [X, L]], STRIP, ROOF); capUp(b, [[X2, V2], east(V2), [38.45, 27.09], [X2, L]], LOW, ROOF);
  // the parapets as a thin dark edge
  for (const [F, t0, t1] of [[WEST, 0.02, 12.8], [WEST, 12.83, 25.83], [CUT, 0.02, CUT.len - 0.02], [SOUTH, 1.12, U1 - 0.02], [sub(SOUTH, 0, D, -BACK), U1 + 0.05, 24.4], [sub(SOUTH, 0, D, -BACK), 24.43, D - 0.06]] as [FR, number, number][]) band(b, F, t0, t1, TOP - 0.12, TOP, 0.05, IRON);
  // court side, inferred: windows and kitchen doors in plain rows
  const yard = (F: FR, y0: number, y1: number, n: number, rows: number[]) => { const Z = face(F, y0, y1, BUFF); for (let i = 0; i < n; i++) for (const y of rows) opening(b, Z, F.len * (i + 0.5) / n, y, 1.5, 1.6, {...pane, cols: 2}); };
  yard(fr(east(V2), [X2, V2]), LOW, STRIP, 8, [5.4, 8.4, 10.9]); yard(fr([X2, V2], [X2, L]), LOW, STRIP, 4, [5.4, 8.4, 10.9]); yard(fr(east(V), [X, V]), STRIP, TOP, 8, [14.3]); yard(fr([X, V], [X, L]), STRIP, TOP, 5, [14.3]);
  // walls to the neighbours
  wall(b, fr([X, L], [0, L]), 0, TOP, GREY); wall(b, fr([X2, L], [X, L]), 0, STRIP, GREY); wall(b, fr([38.45, 27.09], [X2, L]), 0, LOW, GREY);
  wall(b, fr(east(BACK), east(V)), 0, TOP, GREY); wall(b, fr(east(V), east(V2)), 0, STRIP, GREY); wall(b, fr(east(V2), [38.45, 27.09]), 0, LOW, GREY);
}

export function buildFerdinandBolstraat93(b: BuildingTools, decal: Decal) { resetFaces(); west(b, decal); shops(b, decal); canopy(b); corner(b, decal); south(b); roofs(b); flushFaces(b); }
