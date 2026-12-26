import type {BuildingTools} from './cultural-builders';
import {band, fabricAwning, face, flushFaces, opening, resetFaces, sub, type Face, type P2, wall} from './modern-front-kit';
import {facePanel, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {boardSign, type Decal} from './store-sign-kit';
import {balcony, boxWindow, glassWall, HOMES, homeWindows, mid, on, pane, PLAN, shell, shopLine, slatEdge, SQUARE, type Mass, type Span, type Win} from './bos-en-lommerplein-kit';

/**
 * Bos en Lommerplein 2-136 and Gulden Winckelplantsoen 3-7: BAG pand 0363100012097332, 2003, the east side of the shopping centre. Albert Heijn and
 * KFC on the Gulden Winckelplantsoen, homes over them, a corner tower over the Coffee Company, and on the square, 4 m higher, HEMA, Holland & Barrett,
 * Droppie and the butcher Petit Kaddour under a glass wall.
 *
 * Plan and heights: bos-en-lommerplein-kit.ts. Walls laid flat on the BAG outline from Gemeente Amsterdam panoramas (CC BY 4.0) of 25 September 2025,
 * 18 September 2024 and 29 March 2021; roofs from 3DBAG LoD2.2 (CC BY 4.0).
 * INFERRED: the walls round the yard, the tower's side to the square, the homes behind the poplars.
 */
const SW: P2 = [-20.524, 36.484], SE: P2 = [35.717, 18.835], NE: P2 = [17.897, -38.078], NW: P2 = [-15.246, -27.662], C11: P2 = [-1.118, 17.347], C12: P2 = [-7.928, 19.475], C13: P2 = [-8.213, 18.559], C14: P2 = [-24.502, 23.605];
const TE = on(SW, SE, 16.85), N1: P2 = [7.4, -34.78], WE: P2 = on([7.024, -34.659], NW, 10.7), WS = on(NW, C11, 40.9), YARD: P2 = [21.5, 10.24], WY: P2 = [8.9, 7.6];
const MASSES: Mass[] = [
  {h: 20.4, c: 'brick', floors: HOMES.map(y => y + 0.5), ring: [TE, SE, NE, N1, YARD, C11, C12]},
  {h: 25.9, c: 'brick', floors: [9.8, 12.5, 15.2, 17.9, 20.6, 23.3], ring: [C13, C14, SW, TE, C12]},
  {h: 17.55, c: 'ochre', floors: [10.2, 13.8], ring: [WE, NW, WS, WY]},
  {h: 9.1, c: 'greyBrick', ring: [N1, WE, WY, WS, C11, YARD]},
];
const near = (m: P2, p: P2, q: P2) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), s = ((m[0] - p[0]) * (q[0] - p[0]) + (m[1] - p[1]) * (q[1] - p[1])) / l; return s > 0 && s < l && Math.abs((m[0] - p[0]) * (q[1] - p[1]) - (m[1] - p[1]) * (q[0] - p[0])) / l < 0.12; };
const FOOT = -0.3;

/** The Bos en Lommerweg: a tower with white box windows, sunk balconies beside them, homes, and a glass street floor that the pavement climbs past. */
function south(b: BuildingTools, decal: Decal) {
  const S = PLAN.fr(SW, SE), T = 16.85, A = face(sub(S, 0, T), FOOT, 25.9, 'brick'), B = face(sub(S, T, S.len - T), FOOT, 20.4, 'brick'), pav = (t: number) => 2.35 - 0.0185 * t;
  const F = (t: number): [Face, number] => t < T ? [A, 0] : [B, T], put = (s: Span, y0: number, y1: number, o: Parameters<typeof opening>[6]) => { const [f, d] = F(mid(s)); opening(b, f, mid(s) - d, y0, s[1] - s[0], y1 - y0, o); };
  const floors: Win[][] = [
    [[13, 'm'], [19.1, 'w'], [23.2, 'm'], [26, 'm'], [28.9, 'm'], [35.2, 'L'], [39.4, 'm'], [42.1, 'm'], [46.2, 'L'], [51.3, 'L'], [55.7, 'n']],
    [[13, 'm'], [15.5, 'n'], [19.1, 'w'], [23.2, 'm'], [26, 'n'], [29, 'm'], [31.5, 'n'], [35.2, 'L'], [39.4, 'm'], [42, 'n'], [46.2, 'L'], [51.3, 'L'], [55.7, 'n']],
    [[13, 'm'], [15.5, 'n'], [19.1, 'w'], [23.2, 'm'], [26, 'n'], [28.7, 'm'], [31.5, 'n'], [35.2, 'L'], [39.4, 'm'], [42, 'n'], [46.2, 'L'], [51.3, 'L'], [55.7, 'n']],
    [[13, 'm'], [15.5, 'n'], [19.1, 'w'], [23.2, 'm'], [26, 'n'], [28.7, 'm'], [31.4, 'n'], [34.4, 'm'], [37, 'm'], [39.4, 'n'], [42.3, 'n'], [46.2, 'w'], [51.3, 'L'], [55.7, 'n']]];
  floors.forEach((ws, k) => { for (const w of ws) { const [f, d] = F(w[0]); homeWindows(b, f, d, HOMES[k], [w]); } balcony(b, S, [6.05, 56.8], HOMES[k]); });
  for (const y of [...HOMES, 19.35, 22.05]) { homeWindows(b, A, 0, y, [[8.25, 'L']]); boxWindow(b, A, 2.05, y + 1.28, 3.6, 1.55, 3); }
  for (const y of [19.35, 22.05]) { balcony(b, S, [6.05, 10.4], y); facePanel(b, S.f, 11.05, y + 1.2, 1.15, 1.65, 'stone', 0.04); opening(b, A, 14.2, y + 1.2, 4.8, 1.65, {...pane, cols: 4}); }
  // the shop windows: a tall one for the coffee bar, then two doors to the homes between glass in two storeys with a timber board across
  faceRetailBay(b, A, 0.35, 7.45, [2.42, 6.4], {front: 'coffee-south', paint: '#8d9290', pavementM: 2.3, signs: {}, glass: {headM: 2.5, frame: '#b9bcba'}});
  put([9.4, 10.95], 2.3, 6.55, {...pane, frame: 'white', back: 'bronze', bars: [3.1]}); put([11.05, 15.95], 2.25, 6.55, {...pane, frame: 'white', cols: 4, bars: [2.3, 3.2]});
  const two = (s: Span, y: number, lower: 'glass' | 'grey', cols = 4) => { put(s, y + 0.72, 6.7, {...pane, depth: 0.16, frame: 'white', cols, bars: [1.0]}); put(s, pav(mid(s)) + 0.08, y - 0.04, {...pane, depth: 0.16, frame: 'white', cols: 3, ...(lower === 'grey' ? {back: 'white' as const} : {})}); band(b, S, s[0], s[1], y, y + 0.68, 0.06, 'copper'); };
  two([17.2, 24.0], 3.1, 'glass'); for (const t of [18.35, 20.6, 22.85]) facePanel(b, S.f, t, 4.1, 1.5, 1.2, 'stone', -0.05);
  put([25.3, 32.0], 4.72, 6.7, {...pane, depth: 0.16, frame: 'white', cols: 4}); band(b, S, 25.3, 32, 4.0, 4.68, 0.06, 'copper');
  faceRetailBay(b, B, 25.3 - T, 32 - T, [1.95, 3.96], {front: 'gym-door', paint: '#8d9290', pavementM: 1.85, signs: {main: {y0: 4.04, y1: 4.64, outM: 0.07, mount: 'board'}}, glass: {frame: '#8d9290'}});
  two([33.5, 36.1], 3.75, 'grey', 2); put([36.2, 40.1], 1.75, 6.7, {...pane, frame: 'white', cols: 3, bars: [2.4, 3.4]});
  two([41.5, 48.3], 3.1, 'glass'); two([49.6, 56.2], 3.1, 'glass'); for (const t of [34.8, 45, 54]) boardSign(decal, 'kfc', '#e8e6e0', S.f, t, t < 40 ? [3.8, 4.38] : [3.14, 3.74], 1.5, 0.07);
  opening(b, B, 58.2 - T, 1.3, 0.9, 5.4, {...pane, frame: 'white', bars: [1.8, 2.5]}); for (const y of HOMES) opening(b, B, 58.2 - T, y + 0.04, 0.95, 2.2, pane);
  band(b, S, 0.02, T - 0.02, 25.72, 25.92, 0.07, 'slate'); band(b, S, T, S.len, 20.22, 20.42, 0.07, 'slate'); for (const t of [12.9]) slab(b, S.f, t, 24.6, 0.14, 0.4, 0.3, 'slate');
}

/** The Gulden Winckelplantsoen: seven bays of glass in two storeys between brick piers, homes with a balcony along each floor. */
function east(b: BuildingTools, decal: Decal) {
  const E = PLAN.fr(SE, NE), F = face(E, FOOT, 20.4, 'brick'), pav = (t: number) => Math.max(0, 1.05 - 0.045 * t), n = (...ts: number[]): Win[] => ts.map(t => [t, 'n']), w = (...ts: number[]): Win[] => ts.map(t => [t, 'w']), m = (...ts: number[]): Win[] => ts.map(t => [t, 'm']);
  const first = n(3.5, 6.2, 9.0);
  const floors: Win[][] = [
    [...first, ...m(18.4), ...n(22.4, 25.2), ...w(29.7), ...n(33.3, 36), ...w(40.5), ...n(44.2, 47), ...w(51.4), ...n(56.2)],
    [...first, ...n(17, 19.9), ...w(23.3, 28.8), ...n(33.3, 36), ...w(39.6, 45.1), ...w(50.4), ...n(56.2)],
    [...first, ...n(17, 19.9, 22.4, 25.2, 27.9, 30.7, 33.4, 36.1, 38.7, 41.4, 44.1, 46.9, 52.3, 55)],
    [...first, ...m(18.4, 23.7), ...w(29.7), ...n(33.8, 36.2), ...w(40.6, 45.9, 51.4), ...n(56.2)]];
  floors.forEach((ws, k) => { homeWindows(b, F, 0, HOMES[k], ws); balcony(b, E, [2.6, 59.4], HOMES[k]); });
  for (const y of HOMES) opening(b, F, 0.8, y + 0.04, 0.95, 2.2, pane); opening(b, F, 0.8, 1.2, 0.95, 5.5, {...pane, frame: 'white', bars: [1.9, 2.6]});
  const bays: Span[] = [[2.8, 9.5], [11, 17.7], [19.1, 25.9], [27.2, 33.9], [35.4, 42.1], [43.4, 50.3], [51.5, 58.3]];
  bays.forEach((s, k) => {
    opening(b, F, mid(s), 3.88, s[1] - s[0], 2.84, {...pane, depth: 0.16, frame: 'white', cols: 5, bars: [1.0]}); band(b, E, s[0], s[1], 3.1, 3.84, 0.06, 'copper');
    if (k < 2 || k > 3) faceRetailBay(b, F, s[0], s[1], [pav(s[0]) + 0.08, 3.06], {front: k < 2 ? 'kfc-east' : 'ah-east', paint: '#8d9290', signs: {}, ...(pav(s[0]) > 0.2 ? {pavementM: +pav(mid(s)).toFixed(2)} : {}), ...(k === 1 || k > 4 ? {door: false as const} : {}), glass: {frame: '#9a9f9d'}});
  });
  // a grey front beside the KFC, then the goods doors and louvres of the supermarket
  opening(b, F, 20.2, 0.3, 2.2, 2.7, {...pane, frame: 'white', cols: 2}); opening(b, F, 23.65, 0.3, 4.5, 2.7, {depth: 0.12, edge: 0.06, frame: 'white', back: 'white', cols: 3}); opening(b, F, 28.5, 0.08, 2.5, 2.9, {depth: 0.14, edge: 0.07, frame: 'white', back: 'white', cols: 2}); opening(b, F, 31.85, 0.08, 4.0, 2.9, {depth: 0.14, edge: 0.07, frame: 'white', back: 'slate', bars: [0.35, 0.7, 1.05, 1.4, 1.75, 2.1, 2.45], bar: 0.09});
  for (const t of [6.1, 14.3, 21.4]) boardSign(decal, 'kfc', '#e8e6e0', E.f, t, [3.16, 3.78], 1.6, 0.07); for (const t of [38.6, 57]) boardSign(decal, 'albert-heijn', '#009ee0', E.f, t, [3.16, 3.78], 2.3, 0.07);
  band(b, E, 0.02, E.len - 0.02, 20.22, 20.42, 0.07, 'slate');
}

/** The square: the glass wall over HEMA and its neighbours, and the tower's blank brick with its box windows. */
function square(b: BuildingTools, decal: Decal) {
  const W = PLAN.fr(NW, C11), top = 40.9, U = face(sub(W, 0, top), 7.3, 17.55, 'ochre'); face(sub(W, top, W.len - top), 7.3, 9.1, 'ochre');
  glassWall(b, U, 0, [0.95, 39.9], 7, 'red'); slatEdge(b, W, [0, top], 17.55);
  shopLine(b, W, 0, W.len, [{s: [1.2, 8.9], front: 'kaddour', paint: '#1f5a44'}, {s: [9.7, 14.2], front: 'kaddour', paint: '#1f5a44', mute: true, door: false}, {s: [14.4, 17.3], front: 'droppie', mute: true, door: false}, {s: [18.1, 25.4], front: 'droppie'}, {s: [26.2, 33.7], front: 'hema-square', mute: true}, {s: [34.5, 41.9], front: 'barrett'}, {s: [42.7, 46.7]}], FOOT);
  boardSign(decal, 'hema', '#d8121f', W.f, 31.4, [7.34, 7.86], 1.5, 0.1);
  { const G = face(sub(W, 0, W.len, 0.02), 7.28, 7.29, 'slate'); for (const s of [[1.2, 7.4], [7.7, 14.0]] as Span[]) fabricAwning(b, G, s[0], s[1] - s[0], 7.0, 1.7, 0.75, 'green', 'slate'); }
  const T = PLAN.fr(C14, SW), F = face(T, FOOT, 25.9, 'brick');
  opening(b, F, 3.95, SQUARE + 0.05, 2.6, 2.95, {depth: 0.2, edge: 0.08, frame: 'white', cols: 2, bars: [1.9]}); opening(b, F, 9.0, 7.35, 6.0, 0.8, {depth: 0.12, edge: 0.05, frame: 'slate', back: 'slate', bars: [0.2, 0.4, 0.6]});
  faceRetailBay(b, F, 7.5, 13.2, [SQUARE + 0.06, 6.4], {front: 'coffee-square', paint: '#3f4447', pavementM: SQUARE, signs: {main: {y0: 5.85, y1: 6.35, outM: 0.02, mount: 'letters'}}, glass: {headM: 1.75, frame: '#b9bcba'}});
  [...HOMES, 19.35, 22.05].forEach((y, k) => { const w = k < 2 ? 3.6 : 4.9; boxWindow(b, F, 6.35 + w / 2, y + 1.28, w, 1.55, k < 2 ? 3 : 4); boxWindow(b, F, 12.35, y + 1.28, 1.7, 1.55, 2); });
  band(b, T, 0.02, T.len - 0.02, 25.72, 25.92, 0.07, 'slate');
}

/** The tower and the homes seen from the square: nobody photographed this side, so plain windows (inferred). Under the square the garage wall runs on down. */
function north(b: BuildingTools) {
  for (const [p, q, h] of [[C13, C14, 25.9], [C11, C12, 20.4]] as [P2, P2, number][]) {
    const F = PLAN.fr(p, q), G = face(F, SQUARE - 0.45, h, 'brick'), k = Math.floor(F.len / 3.6); wall(b, F, FOOT, SQUARE - 0.45, 'slate');
    for (let j = 0; j < k; j++) for (const y of [5.2, 9.8, 12.5, 15.2, 17.9, 20.6, 23.3]) if (y + 2 < h) opening(b, G, F.len * (j + 0.5) / k, y, 1.7, 1.6, {...pane, cols: 2});
  }
}

/** Beside the stairs, under the bridge: plain brick with two tall windows, then the shops at the height of the square (panorama 2025_09_25_11_23_59_00079). The
 * first pair of windows of the homes over them is inferred: the corner hides it. */
function stairs(b: BuildingTools) {
  const A = PLAN.fr(NE, N1), F = face(A, FOOT, 20.4, 'brick'), P = PLAN.fr(N1, WE), Q = PLAN.fr(WE, NW);
  for (const t of [3.75, 8.15]) opening(b, F, t, 4.75, 1.35, 3.0, {...pane, frame: 'white'});
  shopLine(b, P, 0, P.len, [{s: [0.9, 5.6]}, {s: [6.5, P.len - 0.4]}], FOOT); face(P, 7.3, 9.1, 'greyBrick');
  shopLine(b, Q, 0, Q.len, [{s: [0.5, 5.8]}, {s: [6.7, Q.len - 0.5]}], FOOT);
  const U = face(Q, 7.3, 17.55, 'ochre'); for (const y of [9.3, 12.8]) homeWindows(b, U, 0, y, [[3, 'w'], [9.2, 'w']]); balcony(b, Q, [5.6, Q.len - 0.6], 12.8);
}

export function buildBosEnLommerplein2(b: BuildingTools, decal: Decal) {
  resetFaces();
  shell(b, MASSES, FOOT, (m, y0) => y0 < 1 && (near(m, SW, SE) || near(m, SE, NE) || near(m, NW, C11) || near(m, C14, SW) || near(m, C13, C14) || near(m, C11, C12) || near(m, NE, N1) || near(m, N1, WE) || near(m, WE, NW)));
  south(b, decal); east(b, decal); square(b, decal); stairs(b); north(b); flushFaces(b);
}
