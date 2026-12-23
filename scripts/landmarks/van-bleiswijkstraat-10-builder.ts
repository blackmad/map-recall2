import type {BuildingTools} from './cultural-builders';
import {face, flushFaces, opening, pipe, planFrame, resetFaces, sub, wall, type Col, type FR, type P2} from './modern-front-kit';
import {ledgeStrip, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {at, box} from './old-row-kit';
import {signHeight, storeSign, type Decal} from './store-sign-kit';

/**
 * Van Bleiswijkstraat 10 and Haarlemmerweg 325: BAG pand 0363100012110408. JYSK and Sanidirect in a brick foot, four parking decks above it
 * behind screens of printed glass, brick stair corner in the north-west, concrete drums and a glass stair on the Haarlemmerweg.
 *
 * Plan frame: (east, north) metres from the pand's vertex average, so (u, v) = (native x, -native z). y = 0 is the pavement (0.48 m NAP).
 * Measured on Gemeente Amsterdam panoramas (CC BY 4.0) of 11 September 2024 and 2 October 2025, laid flat on the BAG outline; roof heights from
 * 3DBAG LoD2.2 (CC BY 4.0).
 * INFERRED: JYSK's boards (it took over from Leen Bakker after the last photo; they hang where Leen Bakker's hung), the east wall against the
 * neighbours, what stands on the roof.
 */
const {fr, capUp} = planFrame([0, 0], [1, 0], [0, -1]);
const BRICK: Col = 'brick', CLAY: Col = 'ochre', STEEL: Col = 'slate', PRINT: Col = 'stone', GLASS: Col = 'canopyGlass', CONCRETE: Col = 'greyBrick', DARK: Col = 'copper', DECK: Col = 'concrete', CYAN: Col = 'pink', BLUE: Col = 'blue', FRAME: Col = 'frame';
const N = fr([10.507, 47.968], [-40.929, 47.182]), W = fr([-40.929, 47.182], [-40.06, -10.775]), S = fr([-40.06, -10.775], [-0.134, -10.231]), Q = fr([6.64, -9.712], [21.352, -6.521]);
const FOOT = 5, ROOF = 14.5, TOWER = 15.7, STOREY = 2.73, FIRST = 6.35, BACK = 0.75;

/** Four parking decks open to the street: concrete edges, steel gratings and posts, glass panels in three rows a storey. `strips` prints them. */
function screens(b: BuildingTools, F: FR, t0: number, t1: number, strips: boolean, top = ROOF) {
  const w = t1 - t0, mid = (t0 + t1) / 2, n = Math.round(w / 2.42), m = w / n, hi = strips ? top + 1 : top;
  for (let k = 0; k < 4; k++) {
    const y = FIRST + k * STOREY; box(b, F, t0, t1, -BACK, -0.45, y - 0.95, Math.min(y - 0.05, top - 0.12), CONCRETE); if (y < top + 0.1) box(b, F, t0, t1, -BACK, 0.02, y, y + 0.09, STEEL);
  }
  for (let i = 0; i <= n; i++) slab(b, F.f, Math.min(t1 - 0.05, Math.max(t0 + 0.05, t0 + i * m)), FOOT + 0.25, 0.08, hi - FOOT - 0.25, 0.1, STEEL, 0.02);
  const rows: [number, number][] = [[FOOT + 0.42, FIRST - 0.12]]; for (let k = 0; k < 3; k++) for (const r of [0.2, 1.06, 1.92]) { const y = FIRST + k * STOREY + r; if (y + 0.7 < top + 0.1) rows.push([y, y + 0.7]); }
  for (const [y0, y1] of rows) for (let i = 0; i < n; i++) {
    const c = t0 + (i + 0.5) * m, g = m - 0.36; ledgeStrip(b, F.f, c, y0, g, y1 - y0, 0.04, strips ? GLASS : PRINT, 0.02); if (strips) for (let q = 0; q < 7; q++) wall(b, sub(F, c - g / 2 + g * (q + 0.24) / 7, g * 0.52 / 7, 0.1), y0 + 0.02, y1 - 0.02, PRINT);
  }
  if (strips) for (let i = 0; i < n; i++) for (let q = 0; q < 7; q++) slab(b, F.f, t0 + (i + 0.5) * m + (m - 0.36) * ((q + 0.5) / 7 - 0.5), top + 0.13, (m - 0.36) * 0.52 / 7, 0.82, 0.05, PRINT, 0.02); // the rail round the top deck
  for (let k = 0; k < 3; k++) for (const r of [0.98, 1.84]) { const y = FIRST + k * STOREY + r; if (y < top - 0.3) ledgeStrip(b, F.f, mid, y, w - 0.1, 0.05, 0.05, STEEL, -0.04); }
}
/** A board on the wall with raised letters. */
function board(b: BuildingTools, decal: Decal, F: FR, t0: number, t1: number, y0: number, y1: number, c: Col, k: 'jysk' | 'sanidirect', share: number) {
  slab(b, F.f, (t0 + t1) / 2, y0, t1 - t0, y1 - y0, 0.12, c); storeSign(decal, k, '#f4f6f7', F.f, (t0 + t1) / 2, (y0 + y1 - signHeight(k, (t1 - t0) * share)) / 2, (t1 - t0) * share, 0.12, 0.05);
}
/** Six courses of terracotta slabs between the piers. */
function clay(b: BuildingTools, F: FR, t0: number, t1: number) { for (let k = 0; k < 6; k++) slab(b, F.f, (t0 + t1) / 2, 0.2 + k * 0.5, t1 - t0, 0.44, 0.07, CLAY); }

function north(b: BuildingTools, decal: Decal) {
  const X = face(N, 0, TOWER, BRICK), g = (r: number) => r - 1;
  opening(b, X, (g(4) + g(44.5)) / 2, FOOT + 0.2, 40.5, 8.5, {depth: BACK, edge: 0, back: DARK}); opening(b, X, g(45.95), FOOT - 0.1, 2.75, 8.7, {depth: 1.7, edge: 0, back: DARK}); opening(b, X, g(48.55), FOOT - 0.1, 2.35, 8.7, {depth: 0.5, edge: 0.07, frame: STEEL, cols: 2, bars: Array.from({length: 7}, (_, k) => 1.08 * (k + 1))});
  screens(b, N, g(5.7), g(44.5), false, 13.6);
  // the first bay by the neighbour has no screens: open decks behind a rail (panoramas of 27 January and 8 May 2020)
  for (let k = 0; k < 4; k++) { const y = FIRST + k * STOREY; box(b, N, g(4), g(5.7), -BACK, -0.45, y - 0.95, Math.min(y - 0.05, 13.5), CONCRETE); if (k < 3) for (const r of [0.55, 1.05]) ledgeStrip(b, N.f, g(4.85), y + r, 1.7, 0.06, 0.06, STEEL, -0.3); }
  drum(b, at(N, g(45.95), -1.6), 1.42, FOOT, 17.3);
  for (const r of [13.85, 17.35]) opening(b, X, g(r), 0.5, 1.1, 2.8, {depth: 0.18, edge: 0.07, frame: STEEL, back: DARK, bars: [2.2]});
  for (const [p, q] of [[6.2, 8.9], [10.2, 12.2], [14.5, 16], [18, 19.3]]) clay(b, N, g(p), g(q));
  for (const r of [21.45, 25, 28.5, 32.05, 35.55]) opening(b, X, g(r), 0.4, 2.35, 2.7, {depth: 0.12, edge: 0.08, frame: FRAME, back: PRINT, bars: [2.15]});
  for (const r of [39, 42.5]) { faceRetailBay(b, X, g(r) - 1.12, g(r) + 1.12, [0.3, 2.42], {front: 'furnishing', paint: '#e6e6e2', signs: {}, door: false}); slab(b, N.f, g(r), 2.5, 2.24, 0.5, 0.06, CYAN); }
  for (const r of [20.1, 22.95, 26.75, 30.25, 33.8, 37.3, 40.75, 44.25]) slab(b, N.f, g(r), 0.1, 0.22, 3, 0.05, CLAY);
  board(b, decal, N, g(24.2), g(32.7), 3.2, 4.7, BLUE, 'jysk', 0.34); board(b, decal, N, g(37.3), g(44.3), 3.2, 4.7, CYAN, 'sanidirect', 0.74);
  opening(b, X, g(47.75), 0.05, 3.5, 2.6, {depth: 0.9, edge: 0.08, frame: STEEL, cols: 3}); slab(b, N.f, g(47.75), 2.66, 3.7, 0.14, 0.5, STEEL);
}
/** A round concrete drum with its shuttering seams. */
function drum(b: BuildingTools, c: P2, r: number, y0: number, y1: number, n = 18) {
  const p = Array.from({length: n}, (_, k): P2 => [c[0] + r * Math.cos(2 * Math.PI * k / n), c[1] + r * Math.sin(2 * Math.PI * k / n)]);
  for (let k = 0; k < n; k++) { const F = fr(p[k], p[(k + 1) % n]); wall(b, F, y0, y1, CONCRETE); for (let y = y0 + 2.7; y < y1 - 1; y += 2.7) ledgeStrip(b, F.f, F.len / 2, y, F.len, 0.05, 0.035, DARK); } capUp(b, p, y1, CONCRETE);
}
function west(b: BuildingTools, decal: Decal) {
  const g = (r: number) => r - 1.1, T = face(sub(W, 0, 6.8), 0, TOWER, BRICK), L = W.len - 6.8, B = face(sub(W, 6.8, L), 0, FOOT, BRICK), h = (r: number) => g(r) - 6.8;
  opening(b, T, g(5.1), 1.2, 2.2, 12.6, {depth: 0.35, edge: 0.08, frame: STEEL, colsAt: [1.35], bars: Array.from({length: 11}, (_, k) => 1.05 * (k + 1))}); slab(b, W.f, g(5.55), 1.2, 0.26, 12.6, 0.2, CONCRETE, -0.3);
  opening(b, B, h(8.35), 0.05, 0.9, 4.8, {depth: 0.2, edge: 0, back: DARK}); for (let k = 0; k < 12; k++) ledgeStrip(b, W.f, g(8.35), 0.3 + k * 0.38, 0.88, 0.06, 0.08, STEEL, -0.12);
  board(b, decal, W, g(9), g(15), 3.2, 4.3, BLUE, 'jysk', 0.35); board(b, decal, W, g(9), g(15), 1.85, 3.16, CYAN, 'sanidirect', 0.74); clay(b, W, g(15.1), g(20.5));
  for (const [i, [p, q]] of [[20.8, 25.2], [25.7, 31.1], [31.6, 37.1], [37.6, 43.1], [43.7, 47.2]].entries()) { faceRetailBay(b, B, h(p), h(q), [0.42, 2.6], {front: 'furnishing', paint: '#e6e6e2', signs: {}, door: false}); slab(b, W.f, g((p + q) / 2), 2.66, q - p, 0.44, 0.06, CYAN); for (const s of i < 4 ? [0.27, 0.8] : [0.35]) slab(b, W.f, g(p + (q - p) * s), 0.42, 0.07, 2.2, 0.05, FRAME, 0.02); }
  opening(b, B, h(50.45), 0.42, 5.5, 2.68, {depth: 0.12, edge: 0.07, frame: FRAME, back: CYAN, bars: [2.2], colsAt: [1.1, 4.8]}); opening(b, B, h(54.2), 0.05, 1, 3.05, {depth: 0.14, edge: 0.06, frame: FRAME, back: CYAN, bars: [2.5]});
  upper(b, W, 6.8, W.len, [true, false]);
}
/** Dark back wall of the open decks, the brick foot's top, then the screens. */
function upper(b: BuildingTools, F: FR, t0: number, t1: number, ends: [boolean, boolean]) {
  const a = ends[0] ? t0 : t0 + BACK, z = ends[1] ? t1 : t1 - BACK, U = sub(F, a, z - a, -BACK); wall(b, U, FOOT, ROOF, DARK); capUp(b, [at(F, t0, 0), at(F, t1, 0), at(F, z, -BACK), at(F, a, -BACK)], FOOT, BRICK); screens(b, F, t0, t1, true);
  for (const [i, t] of [t0, t1].entries()) if (ends[i]) wall(b, i ? fr(at(F, t, 0), at(F, t, -BACK)) : fr(at(F, t, -BACK), at(F, t, 0)), FOOT, i ? ROOF : TOWER, i ? STEEL : BRICK);
}
function south(b: BuildingTools, decal: Decal) {
  const E = 37.9, X = face(sub(S, 0, E), 0, FOOT, BRICK), g = (r: number) => r - 1;
  opening(b, X, g(5.65), 0.05, 1.2, 2.65, {depth: 0.12, edge: 0.06, frame: FRAME, back: CYAN}); faceRetailBay(b, X, g(6.35), g(10.1), [0.1, 2.68], {front: 'furnishing', paint: '#e6e6e2', signs: {}}); slab(b, S.f, g(7.55), 2.74, 5.1, 0.46, 0.06, CYAN); board(b, decal, S, g(5), g(10.1), 3.3, 4.8, CYAN, 'sanidirect', 0.86);
  faceRetailBay(b, X, g(11), g(15.9), [0.1, 2.68], {front: 'furnishing', paint: '#e6e6e2', signs: {}}); faceRetailBay(b, X, g(16.6), g(19.6), [0.1, 3.1], {front: 'furnishing', paint: '#e6e6e2', signs: {}, door: false}); slab(b, S.f, g(13.45), 2.74, 4.9, 0.4, 0.06, CYAN); board(b, decal, S, g(10.7), g(19.6), 3.3, 4.8, BLUE, 'jysk', 0.34);
  opening(b, X, g(34.4), 0.3, 4, 3, {depth: 0.2, edge: 0.09, frame: FRAME, back: PRINT, bars: [0.6, 1.2, 1.8, 2.4]}); slab(b, S.f, g(34), 0.4, 1, 2, 0.04, FRAME, -0.18);
  upper(b, S, 0, E, [false, true]);
  // glass stair between two concrete fins, 2 m deep
  const G = sub(S, E, S.len - E), Z = face(G, 0, 17.6, 'greyBrick'); opening(b, Z, G.len / 2, 0.9, G.len - 0.5, 16.5, {depth: 0.2, edge: 0.07, frame: STEEL, bars: Array.from({length: 14}, (_, k) => 1.1 * (k + 1))});
  const back = (t: number) => at(G, t, -2.4); wall(b, fr(at(G, G.len, 0), back(G.len)), 0, 17.6, CONCRETE); wall(b, fr(back(0), at(G, 0, 0)), FOOT, 17.6, CONCRETE); wall(b, fr(back(G.len), back(0)), ROOF, 17.6, CONCRETE); capUp(b, [at(G, 0, 0), at(G, G.len, 0), back(G.len), back(0)], 17.6, DECK);
  // glazed link and the big drum
  const K = face(fr([-0.162, -8.231], [5.111, -8.05]), 0, ROOF, CONCRETE); opening(b, K, 1, 0.05, 1.8, 14, {depth: 0.15, edge: 0.07, frame: STEEL, cols: 2, bars: Array.from({length: 12}, (_, k) => 1.08 * (k + 1))}); drum(b, [3.1, -8.36], 1.48, 0, 17.4);
}
/** The car park's own front, set back from the shops: gates, a black board, wire screens and open decks. */
function carPark(b: BuildingTools, decal: Decal) {
  const g = (r: number) => r - 8.1, X = face(Q, 0, ROOF, CONCRETE); box(b, Q, 0, Q.len, -0.25, 0, ROOF, 14.9, CONCRETE);
  opening(b, X, g(12.7), 0.05, 7, 2.75, {depth: 0.35, edge: 0, back: DARK}); for (let k = 0; k <= 26; k++) slab(b, Q.f, g(9.25) + k * 6.9 / 26, 0.08, 0.07, 2.7, 0.05, PRINT, -0.12); opening(b, X, g(19.5), 0.05, 5.8, 2.75, {depth: 1.2, edge: 0, back: DARK}); slab(b, Q.f, g(19.5), 2.25, 5.7, 0.14, 0.1, PRINT, -0.1);
  slab(b, Q.f, Q.len / 2, 2.9, Q.len, 1.65, 0.25, DARK); storeSign(decal, 'westergasfabriek', '#eef0f0', Q.f, g(20.3), 3.55, 4.4, 0.25, 0.04); storeSign(decal, 'q-park', '#eef0f0', Q.f, g(17.1), 3.55, 1.3, 0.25, 0.04);
  for (const [y, h] of [[4.75, 3], [8.02, 0.3], [10.55, 0.45], [13.2, 0.4]]) opening(b, X, Q.len / 2, y, Q.len - 0.8, h, {depth: 0.6, edge: 0, back: DARK});
  for (const y of [4.75, 6.1, 7.7]) ledgeStrip(b, Q.f, Q.len / 2, y, Q.len, 0.08, 0.22, STEEL); for (let k = 0; k <= 10; k++) slab(b, Q.f, 0.05 + k * (Q.len - 0.1) / 10, 4.7, 0.07, 3.1, 0.1, STEEL, 0.1); for (let k = 0; k < 40; k++) slab(b, Q.f, 0.2 + k * (Q.len - 0.4) / 39, 4.8, 0.03, 2.9, 0.04, STEEL, 0.1);
  for (const y of [9.45, 12.1, 14.8]) { ledgeStrip(b, Q.f, Q.len / 2, y, Q.len, 1.05, 0.04, GLASS, 0.12); for (const o of [0, 1.05]) ledgeStrip(b, Q.f, Q.len / 2, y + o, Q.len, 0.06, 0.2, STEEL); for (let k = 0; k <= 10; k++) slab(b, Q.f, 0.05 + k * (Q.len - 0.1) / 10, y, 0.05, 1.05, 0.1, STEEL, 0.1); }
}

export function buildVanBleiswijkstraat10(b: BuildingTools, decal: Decal) {
  resetFaces(); north(b, decal); west(b, decal); south(b, decal); carPark(b, decal);
  // the walls that no street shows: the court beside the drum, the east side against the neighbours, the nick in the north-east
  const E: P2[] = [[21.352, -6.521], [12.519, 36.304], [12.715, 36.346], [10.624, 46.146], [10.507, 47.968]]; for (let k = 0; k < 4; k++) wall(b, fr(E[k], E[k + 1]), 0, ROOF, BRICK);
  const c = face(fr([5.111, -4.143], [6.64, -9.712]), 0, ROOF, CONCRETE); for (let y = 1; y < 13; y += 2.73) opening(b, c, 2.6, y, 1.6, 1.8, {depth: 0.16, edge: 0.06, frame: STEEL}); wall(b, fr([5.111, -8.05], [5.111, -4.143]), 0, ROOF, CONCRETE);
  // roof deck, the parapet round the stair corner and the lift house
  capUp(b, [[-40.06 + BACK, -10.775 + BACK], at(S, 37.9, -BACK), at(S, 37.9, 0), [-0.134, -10.231], [-0.162, -8.231], [5.111, -8.05], [5.111, -4.143], [6.64, -9.712], [21.352, -6.521], [12.519, 36.304], [12.715, 36.346], [10.624, 46.146], [10.507, 47.968], [-40.929, 47.182], at(W, 6.8, 0), at(W, 6.8, -BACK)], ROOF, DECK);
  box(b, N, 0, N.len, -0.4, 0, ROOF, TOWER, BRICK, DECK); box(b, W, 0.4, 6.8, -3, 0, ROOF, TOWER, BRICK, DECK); const l = sub(W, 2.5, 2.1); box(b, l, 0, 2.1, -4.2, -1.2, ROOF, 18.6, CONCRETE, DECK); for (let k = 0; k < 7; k++) ledgeStrip(b, l.f, 1.05, 16 + k * 0.34, 1.9, 0.1, 0.06, STEEL, -1.2);
  pipe(b, W, 6.95, FOOT + 0.1, ROOF, STEEL); flushFaces(b);
}
