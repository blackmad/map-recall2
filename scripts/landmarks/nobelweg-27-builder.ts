import type {BuildingTools} from './cultural-builders';
import {face, flushFaces, opening, planFrame, resetFaces, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';
import {ledgeStrip, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {box} from './old-row-kit';
import type {Decal} from './store-sign-kit';
import {fruitPrint, lidlMark} from './lidl-signs';

/**
 * Lidl, Nobelweg 27, with twenty homes above it: BAG pand 0363100012075250 (1961). A long low shop of red-brown brick under a concrete band, two
 * floors of yellow brick with one wide window and one balcony a home, open galleries along the Foucaultstraat, and a glazed stair in dark brick
 * at each end.
 *
 * Plan frame: t metres along the front on the Nobelweg from its north-west corner, v metres into the block. y = 0 is the pavement (3.7 m below
 * NAP, AHN). Measured on Gemeente Amsterdam panoramas (CC BY 4.0) of 29 January 2020, 2 and 8 October 2024 and 20 June 2025, laid flat on the BAG
 * outline; roof heights from 3DBAG LoD2.2 (CC BY 4.0).
 * INFERRED: where exactly the front doors and windows stand on the galleries (read through the railings from one side), the depth of the galleries.
 */
const O: P2 = [-28.777, -25.339], U: P2 = [0.69433, 0.71965], V: P2 = [0.71965, -0.69433];
const {fr, capUp, capDown} = planFrame(O, U, V);
const YELLOW: Col = 'brick', RED: Col = 'ochre', DARK: Col = 'greyBrick', WHITE: Col = 'stone', GREY: Col = 'sandstone', STEEL: Col = 'slate', FILM: Col = 'copper', DOOR: Col = 'bronze', NAVY: Col = 'blue', BARS: Col = 'pink', RUST: Col = 'red', ROOFING: Col = 'concrete';
const L = 77.73, BAND = 3.05, FLOOR = [3.5, 6.42], EAVE = 8.9, ROOF = 9.35, LOW = 3.7, STEP = 8.6, GAL = 11.1, INNER = 9.75;
const HOMES = Array.from({length: 9}, (_, k) => 2.1 + k * STEP);

/** Upright bars between two rails. */
function rail(b: BuildingTools, F: FR, t0: number, t1: number, y: number, h: number, c: Col, out: number, step = 0.14) {
  const w = t1 - t0, n = Math.max(2, Math.round(w / step)); for (const q of [0.06, h - 0.05]) ledgeStrip(b, F.f, (t0 + t1) / 2, y + q, w, 0.045, 0.04, c, out); for (let k = 0; k <= n; k++) ledgeStrip(b, F.f, t0 + 0.02 + (w - 0.04) * k / n, y + 0.06, 0.022, h - 0.1, 0.022, c, out);
}
/** An advertising board of the shop: white frame, its mark and a print of fruit. */
function poster(b: BuildingTools, decal: Decal, F: FR, t0: number, t1: number, y0: number, y1: number) {
  slab(b, F.f, (t0 + t1) / 2, y0, t1 - t0, y1 - y0, 0.08, WHITE); slab(b, F.f, t0 + 0.62, y0 + 0.1, 1.05, y1 - y0 - 0.2, 0.13, NAVY); lidlMark(decal, F, t0 + 0.62, (y0 + y1) / 2, 0.98, 0.13); fruitPrint(decal, F, t0 + 1.1, t1 - 0.02, y0 + 0.02, y1 + 0.02, 0.115);
}

function front(b: BuildingTools, decal: Decal) {
  const F = fr([0, 0], [L, 0]), S = face(sub(F, 0, 34.6), 0, BAND, STEEL), R = face(sub(F, 34.6, L - 34.6), 0, BAND, RED), X = face(F, BAND, EAVE, YELLOW), r = (t: number) => t - 34.6;
  // the shop: entrance, white panel with the board, sales floor, prints
  const live = (P: Face, p: number, q: number, y: [number, number], door?: false) => faceRetailBay(b, P, p, q, y, {front: 'supermarket', paint: '#3c4449', signs: {}, ...(door === false ? {door} : {})});
  live(S, 0.75, 8.85, [0.05, 2.85]); live(S, 13.65, 19.75, [0.5, 2.6], false); live(S, 19.95, 26.1, [0.5, 2.6], false); slab(b, F.f, 0.3, 0, 0.56, BAND, 0.1, WHITE);
  for (const [y, h, c] of [[0, 0.42, WHITE], [0.42, 0.16, FILM], [0.58, 0.32, WHITE], [0.9, 0.2, FILM], [1.1, BAND - 1.1, WHITE]] as [number, number, Col][]) slab(b, F.f, 11.25, y, 4.5, h, 0.1, c); slab(b, F.f, 11.2, 1.45, 1.5, 1.5, 0.22, NAVY); lidlMark(decal, F, 11.2, 2.2, 1.5, 0.22);
  opening(b, S, 29.05, 0.45, 3.7, 2.2, {depth: 0.1, edge: 0.05, frame: FILM, back: FILM, cols: 3}); slab(b, F.f, 28.45, 1.4, 0.62, 0.62, 0.03, NAVY, -0.09); lidlMark(decal, F, 28.45, 1.71, 0.6, -0.055); opening(b, S, 32.65, 0.45, 3.5, 2.2, {depth: 0.13, edge: 0.05, frame: FILM, back: WHITE, cols: 3}); fruitPrint(decal, F, 30.95, 34.35, 0.45, 2.65, -0.095);
  live(R, r(43.5), r(50.3), [0.5, 2.6], false); opening(b, R, r(50.98), 0.05, 0.95, 2.55, {depth: 0.12, edge: 0.07, frame: STEEL}); ledgeStrip(b, F.f, 47.35, 2.62, 8.1, BAND - 2.62, 0.06, STEEL); ledgeStrip(b, F.f, 46.9, 0.05, 7, 0.42, 0.06, STEEL);
  for (const [p, q] of [[37.5, 40.6], [56.8, 59.95], [69.6, 72.8]]) poster(b, decal, F, p, q, 0.95, 2.55); slab(b, F.f, 53.1, 0, 0.09, BAND, 0.09, GREY, 0.03); slab(b, F.f, 52.75, 0, 0.36, 0.85, 0.3, GREY);
  box(b, F, -0.05, L + 0.05, -0.1, 0.22, BAND, FLOOR[0], WHITE);
  // homes: a loggia with its balcony, then one wide window
  for (const s of HOMES) for (const [k, y] of FLOOR.entries()) {
    const top = k ? EAVE - 0.05 : FLOOR[1] - 0.3, t0 = s - 1.65, t1 = s + 2.28, w = t1 - t0, d = 1.25; X.holes.push({t0, t1, y0: y + 0.06, y1: top, depth: d, back: null, reveal: GREY});
    const B = face(sub(F, t0, w, -d), y + 0.06, top, WHITE); opening(b, B, 0.95, y + 0.12, 1.55, top - y - 0.3, {depth: 0.16, edge: 0.07, bars: [1.9]}); opening(b, B, 2.2, y + 0.1, 0.8, 2.1, {depth: 0.16, edge: 0.07, bars: [0.95]}); opening(b, B, 3.25, y + 0.95, 1.05, 1.25, {depth: 0.16, edge: 0.07});
    box(b, F, s - 0.02, t1 + 0.1, 0.02, 0.72, y - 0.22, y + 1.02, GREY); rail(b, F, t0, s - 0.04, y, 0.98, RUST, -0.08); if (k) ledgeStrip(b, F.f, (t0 + t1) / 2, y - 0.3, w, 0.32, 0.05, WHITE);
    const a = s + 2.85, z = s + 6.42; opening(b, X, (a + z) / 2, y + 0.42, z - a, 2.1, {depth: 0.14, edge: 0.1, colsAt: [1.02], bar: 0.08}); ledgeStrip(b, F.f, a + 0.56, y + 0.86, 0.92, 0.07, 0.09, 'frame', -0.14); ledgeStrip(b, F.f, (a + z) / 2, y + 2.56, z - a + 0.35, 0.1, 0.1, WHITE); ledgeStrip(b, F.f, (a + z) / 2, y + 0.33, z - a + 0.06, 0.07, 0.07, WHITE);
  }
}
/** The Foucaultstraat: a blind shop wall, open galleries set back above it. */
function back(b: BuildingTools, decal: Decal) {
  const G: P2 = [82.22, 13.15], H: P2 = [-4.56, 12.65], F = fr(G, H), S = face(F, 0, LOW, RED);
  for (const t of [2.4, F.len - 2.3]) opening(b, S, t, 2.35, 4.4, 0.75, {depth: 0.14, edge: 0.07, cols: 3}); poster(b, decal, F, 5.4, 8.55, 1.15, 2.8); poster(b, decal, F, 9, 12.1, 1.15, 2.8);
  opening(b, S, 15.25, 0.05, 2, 2.6, {depth: 0.17, edge: 0.07, frame: DOOR, back: DOOR, cols: 2}); opening(b, S, 49.9, 0.05, 1.1, 2.3, {depth: 0.17, edge: 0.07, frame: DOOR, back: DOOR}); opening(b, S, 18.65, 2.55, 0.7, 0.45, {depth: 0.08, edge: 0.04, frame: GREY, back: FILM, rows: 4});
  box(b, F, -0.05, F.len + 0.05, -0.3, 0.12, LOW - 0.45, LOW + 0.08, WHITE);
  // the galleries: posts every 4.3 m, railings, two windows and a front door for every home; s runs from the stair at the south-east end
  const E = L, I = face(fr([E, INNER], [0, INNER]), LOW, EAVE, YELLOW), P = fr([E, GAL], [0, GAL]);
  for (const [k, y] of [LOW, 6.42].entries()) {
    for (let s = 0.1; s + 7 < E; s += STEP) { for (const t of [1.5, 6.8]) { opening(b, I, s + t, y + 0.95, 1.35, 1.2, {depth: 0.17, edge: 0.07}); ledgeStrip(b, I.f, s + t, y + 0.86, 1.5, 0.08, 0.06, GREY); } opening(b, I, s + 3.8, y + 0.04, 1.05, 2.25, {depth: 0.3, edge: 0.08, frame: FILM, back: DARK, bars: [1.9]}); slab(b, I.f, s + 4.75, y, 0.1, EAVE - 6.72, 0.1, GREY); }
    if (k) box(b, P, 0, E, INNER - GAL - 0.02, 0, y - 0.28, y, WHITE);
    rail(b, P, 0, E, y, 1, BARS, -0.09, 0.17); for (let t = 4.3; t < E - 1; t += 4.3) ledgeStrip(b, P.f, t, y, 0.09, (k ? EAVE : 6.14) - y, 0.09, WHITE, -0.12);
  }
}
/** Dark brick stair tower with a glazed side, and the low glass porch before it, at the end `e` (0 the north-west, 1 the south-east). */
function end(b: BuildingTools, decal: Decal, e: 0 | 1) {
  // q(d, v): d metres out from the end wall, so both ends share one drawing; faces turn round for the mirrored one
  const base = e ? L : 0, sgn = e ? 1 : -1, q = (d: number, v: number): P2 => [base + sgn * d, v], f = (p: P2, r: P2) => (e ? fr(p, r) : fr(r, p)), v0 = e ? 6.47 : 5.95, D = e ? 3.05 : 2.87;
  // the end wall of the homes, its foot in dark brick; the shop's board on the north-west one
  const A = face(f(q(0, 0), q(0, v0)), FLOOR[0], EAVE, YELLOW), len = A.len, g = (v: number) => (e ? v : len - v); wall(b, sub(A, 0, len), 0, BAND, DARK); box(b, A, 0, len, -0.1, 0.08, BAND, FLOOR[0], WHITE);
  if (e) for (const y of [4.35, 7.2]) opening(b, A, 5.2, y, 1.85, 0.6, {depth: 0.12, edge: 0.07, cols: 2});
  else { slab(b, A.f, g(1.25), 0, 2.5, BAND, 0.08, WHITE); slab(b, A.f, g(1), 1.5, 1.25, 1.25, 0.2, NAVY); lidlMark(decal, A, g(1), 2.125, 1.25, 0.2); }
  // tower: glass towards the Nobelweg, glass over the porch towards the Foucaultstraat, a blind dark wall at the end
  const S = face(f(q(0, v0), q(D, v0)), 0, EAVE, DARK), T = face(f(q(D, v0), q(D, GAL)), 0, EAVE, DARK), N = face(f(q(D, GAL), q(0, GAL)), LOW, EAVE, DARK);
  opening(b, S, S.len / 2, 0.3, S.len - 0.5, EAVE - 0.5, {depth: 0.14, edge: 0.08, cols: 2, bars: [2.6, 4.2, 5.7, 7.2]}); for (const y of [LOW + 0.1, 6.45]) opening(b, N, N.len / 2, y, N.len - 0.35, 2.35, {depth: 0.14, edge: 0.08, cols: 4});
  if (e) { const c = GREY; for (const [y, h] of [[3.95, 1.6], [5.57, 1.6], [7.19, 1.7]]) slab(b, T.f, 2.9, y, 1.15, h, 0.06, c); } else { const c = [q(-0.02, 4.3), q(0.73, 4.3), q(0.73, 5.93), q(-0.02, 5.93)] as P2[]; c.forEach((p, i) => wall(b, f(p, c[(i + 1) % 4]), 0, 10.25, DARK)); capUp(b, e ? c : c.slice().reverse(), 10.25, ROOFING); }
  wall(b, f(q(0, GAL), q(0, INNER)), LOW, EAVE, DARK);
  // porch: glass front and side under a white canopy
  const w = 4.5, y1 = 3.05, a = q(D, 8.65), c = q(w, 8.65), z = q(w, e ? 13.15 : 12.65), W1 = face(f(a, c), 0, LOW, RED), W2 = face(f(c, z), 0, LOW, DARK);
  opening(b, W1, W1.len / 2, 0.3, W1.len - 0.5, y1 - 0.45, {depth: 0.1, edge: 0.08, bars: [2.05]}); for (const t of [0.3, 1.95]) opening(b, W2, (e ? 0 : 0.5) + t + 0.72, 0.28, 1.44, 2.62, {depth: 0.16, edge: 0.08, cols: 2, bars: [1.9]});
  box(b, W2, e ? -0.7 : 0, W2.len + (e ? 0 : 0.7), -1.4, 0.75, LOW - 0.48, LOW + 0.16, WHITE, ROOFING);
}

export function buildNobelweg27(b: BuildingTools, decal: Decal) {
  resetFaces(); front(b, decal); back(b, decal); end(b, decal, 0); end(b, decal, 1);
  // roofs: the terrace of the low shop, the flat roof with its ribbed white edge
  capUp(b, [[-4.56, 8.65], [-2.87, 8.65], [-2.87, GAL], [0, GAL], [0, INNER], [L, INNER], [L, GAL], [80.78, GAL], [80.78, 8.65], [82.22, 8.65], [82.22, 13.15], [-4.56, 12.65]], LOW, ROOFING);
  const R: P2[] = [[-0.15, -0.25], [L + 0.15, -0.25], [L + 0.15, 6.3], [80.95, 6.3], [80.95, GAL + 0.15], [-3.02, GAL + 0.15], [-3.02, 5.8], [-0.15, 5.8]]; capUp(b, R, ROOF, ROOFING); capDown(b, R, EAVE, WHITE);
  R.forEach((p, i) => { const F = fr(p, R[(i + 1) % R.length]); wall(b, F, EAVE, ROOF, WHITE); if (F.len > 20) for (let t = 0.2; t < F.len; t += 0.42) ledgeStrip(b, F.f, t, EAVE + 0.03, 0.05, ROOF - EAVE - 0.08, 0.035, GREY); });
  const T = fr([0, 0], [L, 0]); for (const t of [4, 11, 19.5, 28, 36.6, 45.1, 53.8]) box(b, T, t, t + 0.9, -4.2, -3.5, ROOF - 0.02, ROOF + 0.5, DARK); box(b, T, 55.5, 60, -4.6, -3.6, ROOF - 0.02, ROOF + 0.75, GREY); box(b, T, 65, 67.5, -7, -4.5, ROOF - 0.02, ROOF + 0.6, GREY); flushFaces(b);
}
