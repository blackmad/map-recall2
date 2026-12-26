import type {BuildingTools} from './cultural-builders';
import {band, face, flushFaces, opening, resetFaces, sub, wall, type Face, type FR, type P2} from './modern-front-kit';
import {facePanel, ledgeStrip, letters, slab} from './nearbar-kit';
import {box} from './old-row-kit';
import {faceRetailBay} from './hand-block-kit';
import {boardSign, type Decal} from './store-sign-kit';
import {balcony, boxWindow, glassWall, HOMES, homeWindows, mid, on, pane, PLAN, shell, shopLine, slatEdge, SQUARE, type Mass, type Span, type Win} from './bos-en-lommerplein-kit';

/**
 * Bos en Lommerplein 176-270: BAG pand 0363100012118358, 2003, the west side of the shopping centre. The city's service desk (Stadsloket West) and the
 * library, 130 m of red steel offices along the ring road over a black tiled foot, homes and a corner tower on the Bos en Lommerweg, and shops on the
 * square under the same glass wall as its neighbours.
 *
 * Plan and heights: bos-en-lommerplein-kit.ts. Walls laid flat on the BAG outline from Gemeente Amsterdam panoramas (CC BY 4.0) of 25 September 2025,
 * 26 November 2024, 12 December, 6 October and 25 January 2022, 22 September and 29 March 2021; roofs from 3DBAG LoD2.2 (CC BY 4.0).
 * INFERRED: the tower and homes on the side of the square, how far the red floor runs over the passage, the first bays of the square's shops (behind the tower).
 */
const FOOT = -0.3, RED = 24.8;
const V8: P2 = [11.52, -89.65], V9: P2 = [-2.769, -89.269], V16: P2 = [-35.145, 28.759], V40: P2 = [-9.48, -12.734], V41: P2 = [-7.822, -18.926], V42: P2 = [23.612, -28.812], V43: P2 = [18.114, -46.265], V44: P2 = [14.171, -45.059], V0: P2 = [9.865, -58.886], V1: P2 = [13.098, -59.943], V6: P2 = [12.116, -65.239];
const V39: P2 = [7.497, 41.358], V38: P2 = [16.338, 38.625], V37: P2 = [16.044, 37.687], V36: P2 = [32.282, 32.594], V32: P2 = [36.305, 45.422], V28: P2 = [-8.545, 59.6], V26: P2 = [-11.423, 59.652];
const HALL: P2[] = [[-32.003, 29.712], [-35.382, 42.009], [-24.759, 44.812], [-22.557, 45.305], [-20.323, 45.626], [-18.071, 45.775], [-15.815, 45.748], [-13.567, 45.548], [-13.138, 45.503]];
const KE: P2 = [11.74, -79.4], KW: P2 = on(V9, V16, 3.6), NK: P2 = [-0.3, -40.3], K1: P2 = [7, -67.4], K2: P2 = [8.1, -75], K3: P2 = [9.8, -78.8], RS: P2 = [-8.8, -10.7], RW: P2 = [-20.4, 32.2], SW: P2 = [-9.8, 31.9];
const TD = on(V28, V32, 29.5), TO = 1.1, out = (p: P2): P2 => [p[0] + 0.3016 * TO, p[1] + 0.9534 * TO], C = on(V28, V32, 7.2), CI: P2 = [-2.34, 55.3], VI: P2 = [-11.66, 57.7], HW: P2 = [-7, 39.9], HQ: P2 = [-2, 44.1];

/** A stretch of the red wall that is something else, by floor (0 = the first over the foot): sheets of glass or a field of grey louvres. */
type Zone = {s: Span; floor: number; kind: 'glass' | 'louvres'};
/** The ring road side, metres from its north end (panoramas of 6 October 2022 and 22 September 2021 laid flat): a hall of glass, two glass rooms, plant. */
const RING: Zone[] = [
  {s: [65.3, 79.6], floor: 0, kind: 'glass'}, {s: [65.3, 79.6], floor: 1, kind: 'glass'}, {s: [14.9, 33], floor: 0, kind: 'glass'}, {s: [86, 100], floor: 0, kind: 'glass'},
  {s: [50.4, 71.7], floor: 3, kind: 'louvres'}];

/**
 * The offices: floors of purple steel panels between red posts, windows of one or two panels, dark perforated screens that stand out in front, and a
 * dark ledge at every floor.
 */
function redWall(b: BuildingTools, F: FR, y0: number, y1: number, zones: readonly Zone[] = []) {
  const L = F.len, n = Math.max(1, Math.round(L / 1.12)), p = L / n, W = face(F, y0, y1, 'green'); let r = Math.round(Math.abs(F.f.origin[0] * 991 + F.f.origin[1] * 77)) + 3; const rnd = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648;
  const LEVELS = [8.4, 13.2, 16.7, 20.2, 23.9];
  LEVELS.forEach((y, k) => {
    if (y > y0 - 0.2 && y < y1 - 0.2) band(b, F, 0, L, y, y + 0.32, 0.32, 'slate'); if (k === 4) return;
    const foot = Math.max(y0, y + 0.32), top = Math.min(y1, LEVELS[k + 1]); if (top - foot < 1.6 || n < 3) return;
    const here = zones.filter(z => z.floor === k), taken = (t: number) => here.some(z => t > z.s[0] - 0.02 && t < z.s[1] + 0.02);
    for (const {s: [s0, s1], kind} of here) {
      const m = Math.max(1, Math.round((s1 - s0) / (kind === 'glass' ? 2.4 : 3)));
      if (kind === 'glass') opening(b, W, (s0 + s1) / 2, foot + 0.08, s1 - s0, top - foot - 0.2, {depth: 0.12, edge: 0.07, frame: 'slate', cols: m, bar: 0.08});
      else for (let j = 0; j < m; j++) opening(b, W, s0 + (s1 - s0) * (j + 0.5) / m, foot + 0.1, (s1 - s0) / m - 0.12, top - foot - 0.25, {depth: 0.1, edge: 0.04, frame: 'slate', back: 'slate', bars: [0.5, 1, 1.5, 2, 2.5]});
    }
    for (let j = 0; j <= n; j++) if (!taken(j * p)) ledgeStrip(b, F.f, Math.min(L - 0.04, Math.max(0.04, j * p)), foot, 0.07, top - foot, 0.09, 'gold');
    for (let j = 0; j < n;) {
      if (taken(j * p) || taken((j + 1) * p)) { j++; continue; }
      const v = rnd(), sill = top - 2.55, h = 2.1;
      if (v < 0.16) { slab(b, F.f, (j + 0.5) * p, foot, p * 0.9, top - foot - 0.05, 0.2, 'bronze'); j++; }
      else if (v < 0.4 && j + 1 < n && !taken((j + 2) * p)) { if (sill > foot) opening(b, W, (j + 1) * p, sill, 2 * p - 0.14, h, {depth: 0.12, edge: 0.05, frame: 'gold'}); j += 2; }
      else if (v < 0.75) { if (sill > foot) opening(b, W, (j + 0.5) * p, sill, p - 0.14, h, {depth: 0.12, edge: 0.05, frame: 'gold'}); j++; } else j++;
    }
  });
  if (y1 === RED) band(b, F, 0, L, RED - 0.35, RED, 0.36, 'slate');
}
/** A louvre in the black tiles of the passage. */
const louvre = (b: BuildingTools, G: Face, t: number) => opening(b, G, t, 5.75, 2.3, 2.3, {depth: 0.1, edge: 0.05, frame: 'slate', back: 'slate', bars: [0.38, 0.76, 1.14, 1.52, 1.9]});
/** The offices stand on a foot of black tiles: plain along the ring road but for the hall of glass, louvres high up along the passage. */
const redOffice = (b: BuildingTools) => (F: FR, y0: number, y1: number) => {
  if (y0 > 5) { redWall(b, F, y0, y1); return; }
  const G = face(F, y0, 8.4, 'bronze'), ring = F.len > 100;
  if (ring) opening(b, G, (RING[0].s[0] + RING[0].s[1]) / 2, 4.1, RING[0].s[1] - RING[0].s[0], 4.2, {depth: 0.12, edge: 0.07, frame: 'slate', cols: 6, bar: 0.08}); else if (F.len > 9) for (let t = 3; t < F.len - 1.4; t += 4.8) louvre(b, G, t);
  redWall(b, F, 8.4, y1, ring ? RING : []);
};

const near = (m: P2, p: P2, q: P2) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), s = ((m[0] - p[0]) * (q[0] - p[0]) + (m[1] - p[1]) * (q[1] - p[1])) / l; return s > 0 && s < l && Math.abs((m[0] - p[0]) * (q[1] - p[1]) - (m[1] - p[1]) * (q[0] - p[0])) / l < 0.12; };
const pav = (t: number) => 3.4 - 0.011 * t;

/** The Bos en Lommerweg: the Stadsloket's tall glass door in smooth brick, homes over Manzaram, and a tower that leans out over the FEBO. */
function south(b: BuildingTools, decal: Decal) {
  const S = PLAN.fr(V28, V32), T = 29.5, A = face(sub(S, 0, 7.2), FOOT, 20.4, 'brick'), H = face(sub(S, 7.2, T - 7.2), FOOT, 20.4, 'brick'), X = face(sub(S, T, S.len - T), FOOT, 13.85, 'brick'), F = (t: number): [Face, number] => t < 7.2 ? [A, 0] : t < T ? [H, 7.2] : [X, T];
  opening(b, A, 2.62, 3.4, 4.85, 9.6, {depth: 0.35, edge: 0.1, frame: 'slate', colsAt: [1.2, 2.45, 3.7], bar: 0.08, bars: [2.95, 3.6, 5.1, 7.4]});
  letters(b, S.f, 'Stadsloket', 2.6, 6.72, -0.12, 0.062, 0.05, 'stone'); for (let k = 0; k < 3; k++) letters(b, S.f, 'X', 6.2, 9 + k * 1.25, 0.12, 0.145, 0.08, 'gold'); slab(b, S.f, 6.95, 8.6, 0.16, 5.2, 0.22, 'slate');
  const floors: Win[][] = [
    [[11, 'L'], [16.8, 'L'], [21.9, 'L'], [26.6, 'L'], [31.4, 'm'], [33.8, 'm'], [37.3, 'L']],
    [[9.9, 'm'], [12.6, 'n'], [15.7, 'n'], [17.9, 'n'], [20.7, 'm'], [23.4, 'n'], [26.1, 'm'], [28.6, 'n'], [31.5, 'm'], [34.2, 'n'], [37.3, 'L']],
    [[9.9, 'm'], [12.6, 'n'], [15.7, 'n'], [17.9, 'n'], [20.6, 'm'], [23.4, 'n'], [26.1, 'm'], [28.6, 'n']],
    [[9.5, 'n'], [12.6, 'n'], [15.7, 'n'], [17.9, 'n'], [21.1, 'n'], [23.3, 'n'], [26.1, 'm'], [28.6, 'n']]];
  floors.forEach((ws, k) => { for (const w of ws) { const [f, d] = F(w[0]); homeWindows(b, f, d, HOMES[k] + 0.2, [w]); } balcony(b, S, [8.8, k < 2 ? 39.4 : 29.3], HOMES[k] + 0.2); });
  for (const y of [8.75, 11.45]) boxWindow(b, X, 44.4 - T, y + 1.05, 2.7, 1.5, 3);
  // shops: a timber board over each front; the entrance to the homes between them
  const shop = (s: Span, front: string, o: {sign?: boolean; door?: false; paint?: string} = {}) => { const [f, d] = F(mid(s)); band(b, S, s[0], s[1], 6.58, 7.3, 0.06, 'copper'); faceRetailBay(b, f, s[0] - d, s[1] - d, [+(pav(s[0]) + 0.12).toFixed(2), 6.54], {front, paint: o.paint ?? '#c9c8c0', pavementM: +pav(mid(s)).toFixed(2), ...(o.door === false ? {door: false as const} : {}), signs: o.sign ? {main: {y0: 6.62, y1: 7.26, outM: 0.07, mount: 'board'}} : {}, glass: {headM: 2.3, frame: '#c9c8c0'}}); };
  shop([8.9, 13], 'manzaram', {}); shop([15.2, 21.1], 'manzaram', {sign: true, door: false}); shop([22.3, 29.1], 'manzaram', {door: false});
  opening(b, X, 32.85 - T, 3.12, 4.7, 4.15, {...pane, frame: 'stone', colsAt: [1.6, 2.4, 3.2], bars: [2.6]}); band(b, S, 35.4, S.len, 6.58, 7.3, 0.06, 'copper');
  opening(b, X, 36.5 - T, 3.3, 2.1, 3.2, {...pane, frame: 'stone', cols: 1, back: 'stone'}); faceRetailBay(b, X, 40.7 - T, 46.4 - T, [3.1, 6.54], {front: 'febo', paint: '#c9c8c0', pavementM: 2.92, signs: {main: {y0: 6.62, y1: 7.26, outM: 0.07, mount: 'board'}}, glass: {headM: 2.3, frame: '#c9c8c0'}});
  band(b, S, 0.02, T - 0.02, 20.22, 20.42, 0.07, 'slate');
  // the tower stands 1.1 m out over the street from its third floor
  const Z = PLAN.fr(out(TD), out(V32)), G = face(Z, 13.85, 25.9, 'brick');
  for (const y of [15.35, 18.05, 20.75, 23.45]) {
    for (const [t, side] of [[3.0, 5.5], [13.7, 11]] as [number, number][]) { opening(b, G, t, y, 4.3, 1.6, {...pane, frame: 'stone', cols: 4, bar: 0.1}); facePanel(b, Z.f, side, y, 0.75, 1.6, 'stone', 0.045); }
    opening(b, G, 7.85, y - 0.75, 3.7, 2.35, {depth: 1.0, edge: 0.08, frame: 'frame', cols: 3}); for (const v of [y - 0.65, y + 0.2]) ledgeStrip(b, Z.f, 7.85, v, 3.7, 0.05, 0.05, 'pink'); for (let k = 0; k <= 20; k++) facePanel(b, Z.f, 6.05 + k * 0.18, y - 0.65, 0.03, 0.85, 'pink', 0.012);
  }
  band(b, Z, 0.02, Z.len - 0.02, 25.72, 25.92, 0.07, 'slate');
  // its east side: a boxed window at the corner and a plain one beside it on every floor, the rest blank brick
  const E = PLAN.fr(V32, V36), W = face(E, FOOT, 25.9, 'brick');
  for (const y of [15.35, 18.05, 20.75, 23.45]) { boxWindow(b, W, 2.05, y, 3.3, 1.55, 2); opening(b, W, 5.65, y, 3.2, 1.55, {...pane, frame: 'stone', cols: 3, bar: 0.1}); }
  for (const y of [9.8, 12.5]) { opening(b, W, 0.95, y, 1.2, 1.5, {...pane, frame: 'stone'}); opening(b, W, y < 10 ? 6.75 : 5.65, y, y < 10 ? 1.0 : 3.2, 1.5, {...pane, frame: 'stone', cols: y < 10 ? 1 : 3}); }
  band(b, E, 0, 7.2, 6.58, 7.3, 0.06, 'copper'); faceRetailBay(b, W, 1.9, 7.0, [3.2, 6.54], {front: 'febo-east', paint: '#c9c8c0', pavementM: 3.05, signs: {main: {y0: 6.62, y1: 7.26, outM: 0.07, mount: 'board'}}, glass: {headM: 2.2, frame: '#c9c8c0'}}); opening(b, W, 0.9, 3.4, 1.4, 3.1, {...pane, frame: 'stone', bars: [2.2]});
  opening(b, W, 4.8, 7.85, 6.0, 0.6, {depth: 0.12, edge: 0.05, frame: 'slate', back: 'slate', bars: [0.2, 0.4]}); opening(b, W, 10.6, 4.3, 2.6, 3.3, {...pane, frame: 'stone', cols: 2, bars: [2.4]}); facePanel(b, E.f, 10.6, 7.65, 2.6, 1.0, 'copper', 0.045);
  band(b, E, 0.02, E.len - 0.02, 25.72, 25.92, 0.07, 'slate'); void decal;
}

/** The square: the glass wall over the bakery, Kruidvat and their neighbours, the library's tall door in the corner, ADL Markt on the north side. */
function square(b: BuildingTools, decal: Decal) {
  const E = PLAN.fr(V39, V40), U = face(E, 7.3, 17.55, 'ochre'); glassWall(b, U, 0, [0.95, E.len - 0.4], 17, 'red'); slatEdge(b, E, [0.6, E.len], 17.55);
  shopLine(b, E, 0, E.len, [{s: [1, 5.7]}, {s: [6.6, 13.9]}, {s: [14.7, 21.9], front: 'bakkerij', paint: '#3f4447'}, {s: [22.8, 30], front: 'kruidvat', paint: '#d2232a', mute: true, door: false}, {s: [30.9, 38.1], front: 'kruidvat', paint: '#d2232a', mute: true}, {s: [38.9, 46.1], front: 'dilara'}, {s: [47, 54.2]}], FOOT);
  boardSign(decal, 'kruidvat', '#d2232a', E.f, 35, [7.33, 7.87], 2.2, 0.1);
  const L = PLAN.fr(V40, V41), G = face(L, SQUARE - 0.45, 13.2, 'slate'); wall(b, L, FOOT, SQUARE - 0.45, 'slate'); opening(b, G, L.len / 2, SQUARE + 0.05, 5.4, 8.6, {depth: 0.4, edge: 0.12, frame: 'slate', cols: 4, bar: 0.09, bars: [2.5, 3.2, 5, 6.8]}); redWall(b, L, 13.2, RED);
  letters(b, L.f, 'OBA', L.len / 2, 12.72 - 0.1, 0.05, 0.075, 0.05, 'stone');
  const N = PLAN.fr(V41, V42), V = face(N, 7.3, 17.55, 'ochre'); glassWall(b, V, 0, [0.4, N.len - 0.35], 23, 'red'); slatEdge(b, N, [0, N.len], 17.55);
  shopLine(b, N, 0, N.len, [{s: [2.6, 4.4]}, {s: [5.2, 12.4], front: 'adl', paint: '#3f4447', door: false}, {s: [13.2, 20.4], front: 'adl', paint: '#3f4447'}, {s: [21.3, 28.5], front: 'adl', paint: '#3f4447', door: false}, {s: [29.2, 32.5]}], FOOT);
}

/** The way from the station: ADL's side of the square turns the corner, red brick beyond it (panorama of 4 January 2022). */
function lane(b: BuildingTools) {
  const Y = PLAN.fr(V42, V43), c = 10; shopLine(b, Y, 0, c, [{s: [0.5, 4.6]}, {s: [5.5, 9.5]}], FOOT); face(sub(Y, 0, c), 7.3, 17.55, 'ochre'); face(sub(Y, c, Y.len - c), FOOT, 17.55, 'ochre');
}

/** The hall beside the ring road: a wall of glass between dark posts under a row of pale panels. */
function hall(b: BuildingTools) {
  const F = PLAN.fr(HALL[0], HALL[1]), G = face(F, FOOT, 16.3, 'slate'); opening(b, G, F.len / 2, 4.3, F.len - 0.7, 10.2, {depth: 0.2, edge: 0.1, frame: 'slate', cols: 8, bar: 0.09, bars: [2.6, 5.1, 7.7]});
  for (let k = 0; k < 8; k++) facePanel(b, F.f, 0.35 + (F.len - 0.7) * (k + 0.5) / 8, 14.75, (F.len - 0.7) / 8 - 0.06, 1.2, 'blue', 0.045);
}

/** The tower over the roof of the homes: plain brick with one window on the top floor (panorama of 25 January 2022). */
function towerWest(b: BuildingTools) { const F = PLAN.fr(V38, TD); opening(b, face(F, 20.4, 25.9, 'brick'), 9, 22.75, 1.5, 1.7, {...pane, frame: 'stone'}); }

/** The way into the car park under the end of the offices. */
function garage(b: BuildingTools) {
  const F = PLAN.fr(KE, KW), G = face(F, FOOT, 8.35, 'bronze'), hole = {depth: 1.2, edge: 0, back: 'slate' as const};
  opening(b, G, 2.1, 0.02, 1.8, 3.3, hole); opening(b, G, 5.2, 0.02, 3.6, 3.3, hole); opening(b, G, 11.2, 0.02, 6.8, 2.75, hole); box(b, F, 7.8, 14.6, 0, 0.16, 2.85, 4.1, 'stone'); letters(b, F.f, 'BOS EN LOMMER', 11.9, 3.25, 0.2, 0.05, 0.04, 'slate');
}

export function buildBosEnLommerplein250(b: BuildingTools, decal: Decal) {
  resetFaces(); const skin = redOffice(b);
  const MASSES: Mass[] = [
    {h: RED, c: 'green', skin, foot: 8.35, ring: [V8, V9, KW, KE]},
    {h: RED, c: 'green', skin, ring: [KE, KW, V16, HALL[0], [-22.8, 32.1], RW, RS, V40, V41, NK, K1, K2, K3]},
    {h: 8.7, c: 'bronze', skin: (F, y0, y1) => { const G = face(F, y0, y1, 'bronze'); if (F.len > 9) for (const t of [1.6, 6.4, 11]) louvre(b, G, t); }, ring: [V0, V1, V6, KE, K3, K2, K1]},
    {h: 13.5, c: 'green', skin, ring: [V44, V0, K1, NK]},
    {h: 17.55, c: 'ochre', floors: [10.2, 13.8], ring: [V41, V42, V43, V44, NK]},
    {h: 17.55, c: 'ochre', ring: [V39, V40, RS, RW, SW, HW, HQ]},
    {h: 20.4, c: 'brick', floors: HOMES.map(y => y + 0.6), ring: [C, TD, V38, V39, HQ, HW, CI]},
    {h: 25.9, c: 'brick', floors: [5.2, 9.8, 12.5, 15.2, 17.9, 20.6, 23.3], ring: [TD, V32, V36, V37, V38]},
    {h: 25.9, c: 'brick', foot: 13.85, ring: [out(TD), out(V32), V32, TD]},
    {h: 20.4, c: 'brick', ring: [V26, V28, C, CI, VI]},
    {h: 16.3, c: 'brick', ring: [...HALL, VI, CI, HW, SW, RW, [-22.8, 32.1]]},
  ];
  shell(b, MASSES, FOOT, (m, y0, M) => (y0 < 1 && (near(m, V28, V32) || near(m, V32, V36) || near(m, V39, V40) || near(m, V40, V41) || near(m, V41, V42) || near(m, V42, V43) || near(m, KE, KW) || near(m, HALL[0], HALL[1]))) || (M.foot === 13.85 && near(m, out(TD), out(V32))) || (M.h === 25.9 && near(m, V38, TD)), m => !near(m, V37, V36) && !near(m, V39, V38) && !near(m, V43, V42) && !near(m, V42, V43));
  south(b, decal); square(b, decal); garage(b); hall(b); lane(b); towerWest(b); flushFaces(b);
}
