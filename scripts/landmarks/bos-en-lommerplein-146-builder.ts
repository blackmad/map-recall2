import type {BuildingTools} from './cultural-builders';
import {band, face, flushFaces, opening, resetFaces, sub, type FR, type P2} from './modern-front-kit';
import {facePanel, ledgeStrip, letters, slab} from './nearbar-kit';
import {box} from './old-row-kit';
import {faceRetailBay} from './hand-block-kit';
import {balcony, glassWall, HOMES, homeWindows, mid, on, pane, PLAN, shell, shopLine, slatEdge, type Mass, type Span, type Win} from './bos-en-lommerplein-kit';

/**
 * Bos en Lommerplein 138-174 and Leeuwendalersweg 5-25: BAG pand 0363100012150733, 2003, the north side of the shopping centre, with the two volumes
 * that bridge the ways up to the square: 0363100012201129 (homes over the stairs) and 0363100012227645 (the glass wall over the way from the station).
 * Vomar and Basic-Fit on the low streets, Xenos and its neighbours on the square, and the Blue Tower hotel: eleven rows of windows in blue glass.
 *
 * Plan and heights: bos-en-lommerplein-kit.ts. Walls laid flat on the BAG outline from Gemeente Amsterdam panoramas (CC BY 4.0) of 25 September 2025,
 * 18 September 2024, 12 December and 24 June 2022; roofs from 3DBAG LoD2.2 (CC BY 4.0).
 * INFERRED: the walls round the yards, the tower's south and east side (drawn like its north), the bridges' sides to the passage.
 */
const FOOT = -0.3, SE: P2 = [64.336, 20.154], NE: P2 = [49.138, -28.38], V1: P2 = [16.487, -18.133], V2: P2 = [-11.233, -17.464], S35: P2 = [-3.541, 41.443], S36: P2 = [53.465, 23.564], S33: P2 = [-5.061, 22.699], S34: P2 = [-9.037, 23.963], N31: P2 = [-4.497, 14.998], N32: P2 = [-7.198, 15.856];
const CURVE: P2[] = [[-12.35, -17.3], [-13.39, -16.85], [-14.27, -16.14], [-14.94, -15.22], [-15.33, -14.16], [-15.429, -13.026]];
const WEST: P2[] = [[-14.895, 7.495], [-14.59, 9.16], [-14.218, 10.38], [-9.388, 8.868], [-7.925, 13.583], [-5.221, 12.753]];
const HN = on(NE, V1, 26.9), Q: P2 = [HN[0] + 2.75, HN[1] + 8.78], HI: P2 = [41, -16.2], back = (p: P2): P2 => [p[0] - 5.486, p[1] - 17.488], S1 = on(S35, S36, 37.5), T1 = on(S35, S36, 45.9), DK: P2 = [32, 3.7];
const TN: P2 = [6.3, -13.42], PN = on(V1, V2, 10.19), TNE: P2 = [20.7, -13.77], TSE: P2 = [21.1, 4.1], TSW: P2 = [-14.965, 4.8], TNW = CURVE[5];
// the bridge over the stairs, and the one over the way from the station
const B0: P2 = [53.1, 23.68], B1: P2 = [57.6, 37.96], B2: P2 = [68.81, 34.44], L0: P2 = [-6.26, 32.79], L1: P2 = [-12.92, 34.94], L2: P2 = [-10.21, 43.55];
const TOWER = 38.1, POD = 8.7, LOW = 5.4;
const MASSES: Mass[] = [
  {h: 20.4, c: 'brick', floors: HOMES.map(y => y + 0.5), ring: [SE, NE, HN, Q, HI, S36]},
  {h: 17.55, c: 'ochre', floors: [10.2, 13.8], ring: [S34, S35, S1, back(S1), S33]},
  {h: 14.3, c: 'ochre', ring: [S1, T1, back(T1), back(S1)]},
  {h: 9.3, c: 'greyBrick', ring: [T1, S36, HI, Q, DK, N31, N32, S33, back(S1), back(T1)]},
  {h: LOW, c: 'brick', ring: [HN, V1, PN, TN, TNE, TSE, TSW, ...WEST, N31, DK, Q]},
  {h: POD, c: 'brick', ring: [PN, V2, ...CURVE, TN]},
  {h: TOWER, c: 'green', ring: [TSW, TSE, TNE, TN, TNW]},
  {h: 20.4, c: 'brick', foot: 13.05, floors: [17.1], ring: [B0, B1, B2, SE]},
  {h: 17.55, c: 'ochre', foot: 11.6, floors: [13.9], ring: [L0, L1, L2, S35]},
];
const near = (m: P2, p: P2, q: P2) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), s = ((m[0] - p[0]) * (q[0] - p[0]) + (m[1] - p[1]) * (q[1] - p[1])) / l; return s > 0 && s < l && Math.abs((m[0] - p[0]) * (q[1] - p[1]) - (m[1] - p[1]) * (q[0] - p[0])) / l < 0.12; };
const n = (...ts: number[]): Win[] => ts.map(t => [t, 'n']), w = (...ts: number[]): Win[] => ts.map(t => [t, 'w']);

/** The Gulden Winckelplantsoen: Vomar's red fronts and Basic-Fit under a band of windows, homes with a balcony along each floor, and the bridge. */
function east(b: BuildingTools) {
  const E = PLAN.fr(SE, NE), F = face(E, FOOT, 20.4, 'brick');
  const floors: Win[][] = [
    [...n(4.8, 10.1), ...w(14.5), ...n(18.1, 20.8), ...w(24.6), ...n(28.8, 31.5), ...w(35), ...n(41.1), ...w(46.7)],
    [...n(4.8), ...w(9.3, 14.5, 19, 24.1, 29.5, 35.1, 42.2, 46.7)],
    [...n(4.6, 7.4, 10.1, 12.7, 15.4, 18.1, 20.8, 23.4, 26.1, 28.8, 31.5, 34.2, 37, 41.3), ...w(46.7)],
    [...w(3.4, 9.2, 14.5, 19.8, 25.2, 29.5, 34.9, 42.3, 46.7)]];
  floors.forEach((ws, k) => { homeWindows(b, F, 0, HOMES[k], ws); balcony(b, E, [0.05, 48.6], HOMES[k]); });
  // the wall beside the stairs, under the bridge: two tall windows in plain brick
  const T = face(PLAN.fr(S36, SE), FOOT, 13.05, 'brick'); for (const t of [4, 7.7]) opening(b, T, t, 5.7, 1.35, 2.7, {...pane, frame: 'white'});
  const bays: Span[] = [[1.2, 8], [9.4, 16.1], [17.4, 24.1], [25.5, 32.2], [33.5, 40.2], [41.6, 48.4]];
  bays.forEach((s, k) => {
    band(b, E, s[0], s[1], 3.1, 3.82, 0.06, k < 2 ? 'gold' : 'copper');
    faceRetailBay(b, F, s[0], s[1], [0.08, 3.06], {front: k < 2 ? 'vomar-east' : 'basic-east', paint: k < 2 ? '#c4202f' : '#8d9290', ...(k === 0 || k === 2 || k === 5 ? {door: false as const} : {}), signs: k === 0 || k === 2 || k === 4 ? {main: {y0: 3.14, y1: 3.78, outM: 0.07, mount: 'board'}} : {}, glass: {frame: k < 2 ? '#c4202f' : '#9a9f9d'}});
    if (k < 3) opening(b, F, mid(s), 4.84, s[1] - s[0], 2.1, {...pane, frame: 'white', cols: 6});
  });
  opening(b, F, (25.5 + 48.3) / 2, 4.84, 22.8, 2.1, {...pane, frame: 'white', cols: 18});
  band(b, E, 0.02, E.len - 0.02, 20.22, 20.42, 0.07, 'slate');
  // over the stairs: the top floor of the homes runs on, over a glazed gallery and a pale beam
  const X = PLAN.fr(B2, SE), G = face(X, 13.05, 20.4, 'brick'), Lx = X.len;
  homeWindows(b, G, 0, HOMES[3], w(2.5, 8.4, 12.9)); balcony(b, X, [0, Lx - 0.05], HOMES[3]); band(b, X, 0, Lx, 20.22, 20.42, 0.07, 'slate');
  opening(b, G, Lx / 2, 14.0, Lx - 0.3, 2.25, {depth: 0.6, edge: 0.08, frame: 'white', cols: 14}); facePanel(b, X.f, Lx / 2, 14.02, Lx - 0.35, 1.05, 'stone', -0.1); box(b, X, 0, Lx, 0, 0.35, 13.05, 13.75, 'stone');
}

/** The Leeuwendalersweg: homes over Basic-Fit, Vomar's goods doors, the Blue Tower's entrance under a long louvred window, a round brick corner. */
function north(b: BuildingTools) {
  const N = PLAN.fr(NE, V1), F = face(sub(N, 0, 26.9), FOOT, 20.4, 'brick');
  [n(6, 8.6, 11.2, 17, 23, 25.4), n(6, 11.2, 20.5), n(3.4, 6, 8.6, 11.2, 17, 25.4), n(3.4, 8.6, 20.5, 25.4)].forEach((ws, k) => { homeWindows(b, F, 0, HOMES[k], ws); balcony(b, N, [2.7, 26.1], HOMES[k]); });
  for (const s of [[2.9, 9.4], [10.8, 17.4]] as Span[]) { band(b, N, s[0], s[1], 3.1, 3.82, 0.06, 'copper'); faceRetailBay(b, F, s[0], s[1], [0.08, 3.06], {front: 'basic-north', paint: '#8d9290', ...(s[0] < 5 ? {door: false as const} : {}), signs: s[0] > 5 ? {main: {y0: 3.14, y1: 3.78, outM: 0.07, mount: 'board'}} : {}, glass: {frame: '#9a9f9d'}}); }
  opening(b, F, 22.35, 4.84, 7.1, 2.1, {...pane, frame: 'white', cols: 6}); opening(b, F, 22.35, 0.08, 7.1, 3.7, {...pane, frame: 'white', colsAt: [1.7, 2.7, 3.5, 5.3], bars: [2.75]});
  band(b, N, 0.02, 26.88, 20.22, 20.42, 0.07, 'slate');
  const R = face(sub(N, 26.9, N.len - 26.9), FOOT, LOW, 'brick'), red = (t: number, len: number, A: typeof R) => { opening(b, A, t, 0.06, len, 3.0, {depth: 0.12, edge: 0.08, frame: 'gold', back: 'gold', cols: Math.round(len / 1.7), bar: 0.05}); };
  red(3.6, 6.4, R); band(b, R, 0.4, 6.8, 3.1, 3.8, 0.06, 'gold');
  const M = PLAN.fr(V1, V2), P0 = 10.19, A = face(sub(M, 0, P0), FOOT, LOW, 'brick'), B = face(sub(M, P0, M.len - P0), FOOT, POD, 'brick');
  opening(b, A, 4.6, 0.06, 6.7, 3.0, {depth: 0.15, edge: 0.08, frame: 'slate', back: 'slate', cols: 2, bars: [0.4, 0.8, 1.2, 1.6, 2, 2.4], bar: 0.09}); band(b, M, 1.25, 7.95, 3.1, 3.8, 0.06, 'gold');
  opening(b, B, 11.35 - P0, 0.06, 1.9, 3.1, {depth: 0.12, edge: 0.08, frame: 'gold', back: 'gold', cols: 2}); opening(b, B, 14.3 - P0, 0.06, 3.4, 3.4, {depth: 0.12, edge: 0.07, frame: 'white', back: 'white', cols: 4});
  opening(b, B, 20.6 - P0, 0.06, 6.2, 3.0, {depth: 0.45, edge: 0.09, frame: 'slate', cols: 5, bars: [2.3]}); box(b, M, 17.4, 23.8, 0, 0.16, 3.1, 4.25, 'slate'); letters(b, M.f, 'BLUE TOWER', 20.6, 3.5, 0.2, 0.052, 0.03, 'stone');
  opening(b, B, 26.5 - P0, 0.06, 3.6, 3.0, {...pane, frame: 'white', cols: 3, bars: [2.3]});
  const lou = (t0: number, t1: number, y0: number, y1: number) => { opening(b, B, (t0 + t1) / 2 - P0, y0, t1 - t0, y1 - y0, {...pane, frame: 'white', cols: Math.round((t1 - t0) / 1.5)}); for (let y = y0 + 0.5; y < y1 - 0.1; y += 0.62) ledgeStrip(b, M.f, (t0 + t1) / 2, y, t1 - t0 + 0.1, 0.1, 0.16, 'red', 0.02); };
  lou(11.0, 23.2, 5.45, 7.35); lou(24.9, 28.2, 4.5, 8.2); letters(b, M.f, 'Saffron', 14.6, 7.72, 0.05, 0.1, 0.04, 'red');
  for (const [p, q] of [[V2, CURVE[0]], ...CURVE.slice(1).map((c, i) => [CURVE[i], c])] as [P2, P2][]) { const K = PLAN.fr(p, q); face(K, FOOT, POD, 'brick'); for (let y = 5; y < 8.1; y += 0.62) ledgeStrip(b, K.f, K.len / 2, y, K.len + 0.04, 0.1, 0.12, 'red', 0.02); }
  // the glass stairs between the homes and the tower
  const Y0: P2 = [TNE[0], TNE[1] + 0.9], Y1: P2 = [HN[0] + 2.3, HN[1] + 7.5]; for (const [p, q] of [[Y1, Y0], [[Y0[0], Y0[1] + 1.8], [Y1[0] + 0.56, Y1[1] + 1.8]]] as [P2, P2][]) { const K = PLAN.fr(p, q), G = face(K, LOW, 14.4, 'slate'); opening(b, G, K.len / 2, LOW + 0.9, K.len - 0.3, 7.9, {depth: 0.1, edge: 0.08, frame: 'stone', cols: 7, bars: [1.5, 3.05, 4.6, 6.2]}); }
  PLAN.capUp(b, [Y1, Y0, [Y0[0], Y0[1] + 1.8], [Y1[0] + 0.56, Y1[1] + 1.8]].reverse() as P2[], 14.4, 'concrete');
}

/** The hotel tower: a skin of blue glass on a grid of 1.85 m, a row of windows in pale frames on every floor, darker glass low down. */
function tower(b: BuildingTools) {
  const side = (F: FR, foot: number, seed: number) => {
    const n = Math.round(F.len / 1.85), p = F.len / n, W = [face(F, foot, 15.4, 'bronze'), face(F, 15.4, TOWER, 'green')]; let r = seed; const rnd = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let y = 6.6; y < 37; y += 2.95) {
      if (y < foot + 0.1) continue; opening(b, W[y < 15.4 ? 0 : 1], F.len / 2, y, F.len - 0.12, 1.12, {depth: 0.13, edge: 0.08, frame: 'stone'});
      for (let k = 0; k < n; k++) { const v = rnd(); if (v < 0.42) ledgeStrip(b, F.f, p * (k + 0.5), y + 0.08, 0.1, 0.96, 0.09, 'stone', -0.13); if (v > 0.93 || v < 0.05) facePanel(b, F.f, p * (k + (v < 0.05 ? 0.26 : 0.5)), y + 0.12, v < 0.05 ? 0.75 : 1.6, 0.88, v < 0.05 ? 'slate' : 'blue', -0.08); }
    }
    for (let k = 0; k <= n; k++) for (let z = 0; z < 3; z++) ledgeStrip(b, F.f, Math.min(F.len - 0.04, Math.max(0.04, p * k)), foot + (TOWER - foot) * z / 3, 0.075, (TOWER - foot) / 3 - 0.02, 0.18, 'frame', -0.13);
    for (let y = 6.6; y < 37; y += 2.95) if (y > foot + 0.1) for (const v of [y - 0.09, y + 1.12]) ledgeStrip(b, F.f, F.len / 2, v, F.len, 0.08, 0.09, 'stone', 0);
    band(b, F, 0, F.len, TOWER - 0.22, TOWER, 0.12, 'slate');
  };
  side(PLAN.fr(TNE, TN), LOW, 11); side(PLAN.fr(TN, TNW), POD, 29); side(PLAN.fr(TNW, TSW), POD, 47); side(PLAN.fr(TSW, TSE), LOW, 71); side(PLAN.fr(TSE, TNE), LOW, 97);
  // the plant behind a grey screen on the roof
  const r: P2[] = [[-8.5, 2], [18.6, 2], [18.2, -11.5], [-8.9, -11]]; PLAN.capUp(b, r, 41.5, 'concrete'); r.forEach((p, i) => { const K = PLAN.fr(p, r[(i + 1) % 4]); band(b, K, 0, K.len, TOWER, 41.5, 0, 'slate', [false, false]); for (let y = TOWER + 0.5; y < 41.3; y += 0.6) ledgeStrip(b, K.f, K.len / 2, y, K.len, 0.12, 0.06, 'concrete'); });
  // under the glass on the side of the passage: brick with louvres and doors
  const W = PLAN.fr(TNW, WEST[0]), t1 = Math.hypot(TSW[0] - TNW[0], TSW[1] - TNW[1]), F = face(sub(W, 0, t1), FOOT, POD, 'brick');
  opening(b, F, t1 / 2, 7.1, t1 - 0.8, 1.1, {depth: 0.14, edge: 0.06, frame: 'slate', back: 'slate', bars: [0.25, 0.5, 0.75]}); for (const t of [2.2, 11.8]) opening(b, F, t, t < 5 ? 1.2 : 2.2, 1.4, 2.2, {depth: 0.12, edge: 0.07, frame: 'white', back: 'white'}); opening(b, F, 8, 3.2, 1.9, 0.6, {depth: 0.1, edge: 0.05, frame: 'slate', back: 'slate', bars: [0.2, 0.4]});
}

/** The square: the glass wall over the shops, a roof terrace behind its last bay, and the same wall over the way from the station. */
function square(b: BuildingTools) {
  const S = PLAN.fr(S35, S36), U = face(sub(S, 0, 37.5), 7.3, 17.55, 'ochre'), V = face(sub(S, 37.5, 8.4), 7.3, 14.3, 'ochre'); face(sub(S, 45.9, S.len - 45.9), 7.3, 9.3, 'ochre');
  glassWall(b, U, 0, [0.35, 37.2], 13, 'red'); glassWall(b, V, 37.5, [37.8, 45.6], 31, 'red', 9.5, 14.2); slatEdge(b, S, [0, 45.9], 17.55);
  // the terrace: posts and a brick beam before the open sky
  box(b, S, 37.5, 45.9, -0.35, 0, 16.4, 17.55, 'ochre'); box(b, S, 45.45, 45.9, -0.35, 0, 14.3, 16.4, 'ochre'); for (let k = 0; k < 9; k++) slab(b, S.f, 38.2 + k * 0.88, 14.3, 0.085, 2.1, 0.12, 'red', -0.2);
  letters(b, S.f, 'Buurtteam Amsterdam', 9.6, 14.72, 0.09, 0.115, 0.04, 'gold');
  shopLine(b, S, 0, S.len, [{s: [0.5, 4.4]}, {s: [5.4, 12.7], front: 'chica'}, {s: [13.5, 20.8], front: 'xenos'}, {s: [21.6, 29], front: 'xenos', door: false}, {s: [29.9, 37], front: 'valentino'}, {s: [37.8, 45.7], front: 'johnny'}, {s: [46.5, 52.6]}, {s: [53.5, 59.2]}], FOOT);
  // the way from the station under the bridge: the shops of the square turn the corner (panorama of 12 December 2022), red brick beyond them
  const Y = PLAN.fr(S34, S35), c = 9.2, e = Y.len - 0.7, Z = face(sub(Y, 0, c), FOOT, 17.55, 'ochre'); shopLine(b, Y, c, e - c, [{s: [c + 0.6, c + 4.2]}, {s: [c + 5.1, e - 0.4]}], FOOT); face(sub(Y, c, e - c), 7.3, 11.6, 'ochre'); face(sub(Y, e, 0.7), FOOT, 11.6, 'ochre');
  for (const t of [2.4, 6.9]) for (const y of [10.2, 13.8]) opening(b, Z, t, y, 1.7, 1.6, {...pane, cols: 2});
  const K = PLAN.fr(L2, S35), G = face(K, 11.6, 17.55, 'ochre'); glassWall(b, G, 0, [0.3, K.len - 0.3], 5, 'red', 13.15, 16.4); slatEdge(b, K, [0, K.len], 17.55);
  box(b, K, 0, K.len, 0, 0.3, 11.6, 13.05, 'copper'); letters(b, K.f, 'BOLO', K.len / 2, 12.0, 0.34, 0.1, 0.05, 'stone');
}

export function buildBosEnLommerplein146(b: BuildingTools) {
  resetFaces();
  const T: [P2, P2][] = [[TNE, TN], [TN, TNW], [TNW, TSW], [TSW, TSE], [TSE, TNE]];
  shell(b, MASSES, FOOT, (m, y0, M) => M.h === TOWER && T.some(([p, q]) => near(m, p, q)) || (y0 < 1 && (near(m, S36, SE) || near(m, S34, S35) || near(m, SE, NE) || near(m, NE, V1) || near(m, V1, V2) || near(m, S35, S36) || [V2, ...CURVE].some((p, i, a) => i > 0 && near(m, a[i - 1], p)))) || (M.foot === 13.05 && near(m, B2, SE)) || (M.foot === 11.6 && near(m, L2, S35)), m => near(m, HN, Q));
  east(b); north(b); tower(b); square(b); flushFaces(b);
}
