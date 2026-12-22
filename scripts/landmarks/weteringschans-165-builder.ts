import type {BuildingTools} from './cultural-builders';
import {addPolys, band, face, flushFaces, ledgeStrip, opening, planFrame, resetFaces, slab, wall, type Face, type FR, type P2} from './modern-front-kit';
import {faceRetailBay} from './hand-block-kit';
import {storeSign, type Decal} from './store-sign-kit';

/**
 * Weteringschans 165, on the Weteringcircuit: BAG pand 0363100012168275, bouwjaar 1982. A long white building of steel panels over a
 * dark glazed ground floor, with Albert Heijn, WeWork and the Printerette print shop; bands of five-pane windows whose top row has
 * rounded upper corners. Its back stands in the Lijnbaansgracht.
 *
 * Plan frame (scripts/landmarks/weteringschans-165-footprints.json; native x east, z south, y up from the 3DBAG ground 1.12 m NAP): u along
 * the street front from the west corner, v into the block; 51.7 x 18.6 m. Measured on Gemeente Amsterdam panoramas (CC BY 4.0):
 * front w02-186 and w03-186 of 29 September 2025, canal side w01-6 of 14 July 2025 and TMX7316010203-001974_pano_0000_001260 of
 * 22 January 2021 and (bare trees) TMX7316010203-001542_pano_0001_000272 of 8 January 2020, the west end from recording_2025-07-14_05-25-22_00104 and (bare trees) b_20241211_0954_Track10_Sphere_00032.
 * Roof heights: 3DBAG LoD2.2 (CC BY 4.0). How far the canal bay stands out and the closed east end of the ground
 * floor (behind a kiosk) are INFERRED; the end walls adjoin their neighbours.
 */
const O: P2 = [-22.279, 5.787], U: P2 = [0.99427, 0.10688], V: P2 = [0.10688, -0.99427];
const {fr, capUp, capDown, prism} = planFrame(O, U, V);
const L = 51.7, D = 18.57;

/** Upper walls stand over a ground floor set back behind dark posts. */
const SOFFIT = 2.6, SET = 0.3;
const TALL: P2 = [6, 45.9], TALL_TOP = 15.95, MID = 12.2, LOW = 8.3, TALL_V = 13.1;
/** Window bands: sill and head of the three office storeys. */
const ROWS: [number, number][] = [[4.72, 6.6], [8.86, 10.76], [12.97, 14.7]];
type Win = {u: [number, number]; panes: number; /** the storey whose upper corners are rounded; none above it */ top: number};
const BAYS: Win[] = [
  {u: [1.28, 5.7], panes: 7, top: 1}, {u: [6.42, 10.3], panes: 6, top: 1},
  ...Array.from({length: 8}, (_, k): Win => ({u: [11.17 + 3.93 * k, 14.3 + 3.93 * k], panes: 5, top: 2})),
  {u: [42.44, 45.19], panes: 5, top: 2}, {u: [46.2, 50.5], panes: 7, top: 1},
];

/** White panels filling the upper corners of a window so its glass reads rounded, in the wall plane. */
function roundCorners(b: BuildingTools, F: FR, t0: number, t1: number, top: number, r = 0.55) {
  const arc = Array.from({length: 6}, (_, i) => { const a = (Math.PI / 2) * (i / 5); return [r - r * Math.cos(a), -r + r * Math.sin(a)] as P2; });
  for (let i = 0; i < 5; i++) {
    const p = arc[i], q = arc[i + 1];
    addPolys(b, F.f, [{pts: [[t0, top, 0], [t0 + p[0], top + p[1], 0], [t0 + q[0], top + q[1], 0]]}, {pts: [[t1, top, 0], [t1 - q[0], top + q[1], 0], [t1 - p[0], top + p[1], 0]]}], 'stone');
  }
}
/** One window: white bars between narrow panes, and the panel joints under it down to `below`. */
function windowBay(b: BuildingTools, F: Face, t0: number, t1: number, y: [number, number], panes: number, rounded: boolean, below: number) {
  const w = t1 - t0, t = (t0 + t1) / 2;
  opening(b, F, t, y[0], w, y[1] - y[0], {depth: 0.17, cols: panes, bar: 0.15, edge: 0.06, frame: 'frame'});
  if (rounded) roundCorners(b, F, t0, t1, y[1]);
  for (let i = 0; i <= panes; i++) ledgeStrip(b, F.f, t0 + 0.02 + (w - 0.04) * i / panes, below + 0.05, 0.03, y[0] - below - 0.1, 0.035, 'concrete');
}
/** The office storeys on one long side; `at` turns a plan u into the face's own coordinate. */
function offices(b: BuildingTools, faceOf: (u: number) => {F: Face; at: (u: number) => number}, base: number) {
  for (const x of BAYS) {
    const {F, at} = faceOf(x.u[0]), a = at(x.u[0]), c = at(x.u[1]), t0 = Math.min(a, c), t1 = Math.max(a, c);
    for (let s = 0; s <= x.top; s++) windowBay(b, F, t0, t1, ROWS[s], x.panes, s === x.top, s ? ROWS[s - 1][1] : base);
  }
}

function street(b: BuildingTools, decal: Decal) {
  const parts = ([[0, TALL[0], MID], [TALL[0], TALL[1], TALL_TOP], [TALL[1], L, MID]] as const).map(([p, q, top]) => ({p, q, top, F: face(fr([p, 0], [q, 0]), SOFFIT, top, 'stone')}));
  offices(b, u => { const x = parts.find(i => u >= i.p && u < i.q)!; return {F: x.F, at: v => v - x.p}; }, SOFFIT);
  for (const x of parts) band(b, x.F, 0, x.F.len, x.top - 0.1, x.top + 0.05, 0.04, 'concrete');
  const tall = parts[1].F;
  // the two tall louvres over the first window
  for (const t of [1.38, 3.46]) {
    tall.holes.push({t0: t - 0.3, t1: t + 0.3, y0: 12.1, y1: 14.75, depth: 0.12, back: 'concrete'});
    for (let k = 0; k < 9; k++) slab(b, tall.f, t, 12.2 + k * 0.29, 0.56, 0.1, 0.05, 'stone', -0.09);
  }
  storeSign(decal, 'wework', '#70777b', tall.f, 20.3, 2.92, 4.8, 0.09, 0.09);
  capDown(b, [[0, 0], [L, 0], [L, SET], [0, SET]], SOFFIT, 'sandstone');

  // ground floor
  const G = face(fr([0, SET], [L, SET]), 0, SOFFIT, 'sandstone');
  const letters = {main: {y0: 2.82, y1: 3.6, outM: SET + 0.06, mount: 'letters' as const, behindHex: '#d2d8db'}};
  faceRetailBay(b, G, 1.25, 5.9, [0.35, 2.45], {front: 'street', paint: '#34393c'});
  faceRetailBay(b, G, 11.94, 17.35, [0.1, 2.45], {front: 'street', paint: '#34393c', signs: letters});
  faceRetailBay(b, G, 17.65, 22.75, [0.1, 2.45], {front: 'street', paint: '#34393c'});
  // the porch beside the print shop, its doors at the back
  G.holes.push({t0: 6.3, t1: 11.55, y0: 0, y1: 2.5, depth: 1.5, back: null});
  const porch = face(fr([6.3, SET + 1.5], [11.55, SET + 1.5]), 0, 2.5, 'sandstone');
  slab(b, porch.f, 1.2, 0.05, 1.0, 2.15, 0.06, 'copper');
  opening(b, porch, 3.55, 0.08, 2.9, 2.2, {depth: 0.15, cols: 3, bars: [1.85], frame: 'copper'});
  // grey service door, the offices' entrance and the glass beyond it
  slab(b, G.f, 23.75, 0.05, 1.5, 2.0, 0.06, 'concrete');
  for (const [a, c, cols] of [[24.9, 28.6, 3], [28.85, 33.4, 4], [33.7, 36.15, 2], [36.4, 38.85, 2], [39.1, 41.4, 2]]) opening(b, G, (a + c) / 2, 0.12, c - a, 2.3, {depth: 0.16, cols, bars: [1.75], frame: 'copper'});
  // the goods passage and the closed end
  G.holes.push({t0: 41.65, t1: 44.5, y0: 0, y1: 2.5, depth: 3, back: 'sandstone'});
  slab(b, fr([41.65, SET + 3], [44.5, SET + 3]).f, 1.7, 0.03, 0.95, 2.1, 0.06, 'stone');
  opening(b, G, 48.6, 0.05, 1.0, 2.2, {depth: 0.12, back: 'copper', frame: 'copper'});
  for (const u of [9.0, 11.75, 14.65, 17.5, 22.85, 24.75, 28.72, 33.55, 36.28, 38.98, 41.52, 44.65, 47.6]) slab(b, G.f, u, 0, 0.16, SOFFIT - 0.02, 0.16, 'copper', 0.05);
  // the planter in front of the print shop
  slab(b, G.f, 3.6, 0, 5.0, 0.32, 0.55, 'gold', 0.4);
  for (let k = 0; k < 9; k++) slab(b, G.f, 1.5 + k * 0.52, 0.32, 0.42, 0.12 + 0.07 * ((k * 5) % 4), 0.34, 'green', 0.5);
}

/** The canal side: a concrete foot, a glazed bay with a curved cap standing out over it, two office storeys. */
function canal(b: BuildingTools) {
  const F = face(fr([L, D], [0, D]), 0, LOW, 'stone'), at = (u: number) => L - u;
  const mid = face(fr([TALL[1], D], [TALL[0], D]), LOW, MID, 'stone');
  for (const x of BAYS) {
    const t0 = at(x.u[1]), t1 = at(x.u[0]);
    windowBay(b, F, t0, t1, ROWS[0], x.panes, x.u[0] < TALL[0] || x.u[0] > TALL[1], 2.9);
    if (x.top === 2 || (x.u[0] > TALL[0] && x.u[0] < TALL[1])) windowBay(b, mid, t0 - (L - TALL[1]), t1 - (L - TALL[1]), ROWS[1], x.panes, true, LOW);
  }
  const u0 = 10.75, u1 = 42.05, out = 0.4, B = fr([u1, D + out], [u0, D + out]), y: [number, number] = [0.95, 2.2], r = out;
  const bay = face(B, 0.72, 2.45, 'stone');
  for (const x of BAYS) {
    const t0 = at(x.u[1]), t1 = at(x.u[0]);
    if (x.u[0] > u0 && x.u[1] < u1) opening(b, bay, x.u[0] * -1 + u1 - (x.u[1] - x.u[0]) / 2, y[0], x.u[1] - x.u[0], y[1] - y[0], {depth: 0.16, cols: x.panes, bar: 0.12, edge: 0.05});
    else opening(b, F, (t0 + t1) / 2, y[0], t1 - t0, y[1] - y[0] + 0.1, {depth: 0.17, cols: x.panes, bar: 0.15});
  }
  // grey piers between the bay's windows
  for (let k = 0; k < 7; k++) slab(b, B.f, u1 - (14.7 + 3.93 * k), 0.78, 0.56, 1.66, 0.05, 'concrete');
  // its curved cap and ends
  const arc = Array.from({length: 5}, (_, i) => { const a = (Math.PI / 2) * (i / 4); return [-r + r * Math.cos(a), 2.45 + r * Math.sin(a)] as P2; }), len = B.len;
  for (let i = 0; i < 4; i++) { const [p, q] = [arc[i], arc[i + 1]]; addPolys(b, B.f, [{pts: [[0, p[1], p[0]], [len, p[1], p[0]], [len, q[1], q[0]], [0, q[1], q[0]]]}], 'stone'); }
  const side = [[-r, 0.72], [0, 0.72], ...arc] as P2[];
  addPolys(b, B.f, [{pts: side.map(p => [len, p[1], p[0]] as [number, number, number]).reverse()}, {pts: side.map(p => [0, p[1], p[0]] as [number, number, number])}], 'stone');
  const foot = fr([L, D], [0, D]);
  band(b, foot, 0, L, 0, 0.72, out + 0.1, 'gold');
}

function rest(b: BuildingTools) {
  // party walls
  wall(b, fr([0, D], [0, 7.1]), 0, LOW, 'stone'); wall(b, fr([0, 7.1], [0, SET]), 0, MID, 'stone'); wall(b, fr([0, SET], [0, 0]), SOFFIT, MID, 'stone');
  wall(b, fr([L, 0], [L, SET]), SOFFIT, MID, 'stone'); wall(b, fr([L, SET], [L, 9.1]), 0, MID, 'stone'); wall(b, fr([L, 9.1], [L, 11.3]), 0, 9.6, 'stone'); wall(b, fr([L, 11.3], [L, D]), 0, LOW, 'stone');
  // low ends behind the street part
  const [a, c] = TALL;
  wall(b, fr([a, 7.1], [0, 7.1]), LOW, MID, 'stone'); wall(b, fr([L, 9.1], [c, 9.1]), 9.6, MID, 'stone'); wall(b, fr([L, 11.3], [c, 11.3]), LOW, 9.6, 'stone');
  capUp(b, [[0, 0], [a, 0], [a, 7.1], [0, 7.1]], MID, 'slate'); capUp(b, [[0, 7.1], [a, 7.1], [a, D], [0, D]], LOW, 'slate');
  capUp(b, [[c, 0], [L, 0], [L, 9.1], [c, 9.1]], MID, 'slate'); capUp(b, [[c, 9.1], [L, 9.1], [L, 11.3], [c, 11.3]], 9.6, 'slate'); capUp(b, [[c, 11.3], [L, 11.3], [L, D], [c, D]], LOW, 'slate');
  // the tall part and the canal wing behind it
  wall(b, fr([a, 7.1], [a, 0]), MID, TALL_TOP, 'stone'); wall(b, fr([a, TALL_V], [a, 7.1]), LOW, TALL_TOP, 'stone'); wall(b, fr([a, D], [a, TALL_V]), LOW, MID, 'stone');
  wall(b, fr([c, 0], [c, 9.1]), MID, TALL_TOP, 'stone'); wall(b, fr([c, 9.1], [c, 11.3]), 9.6, TALL_TOP, 'stone'); wall(b, fr([c, 11.3], [c, TALL_V]), LOW, TALL_TOP, 'stone'); wall(b, fr([c, TALL_V], [c, D]), LOW, MID, 'stone');
  // its canal side carries the top row of windows again, seen over the roof edge
  const back = face(fr([c, TALL_V], [a, TALL_V]), MID, TALL_TOP, 'stone');
  for (const x of BAYS) if (x.top === 2) windowBay(b, back, c - x.u[1], c - x.u[0], ROWS[2], x.panes, true, MID + 0.2);
  capUp(b, [[a, 0], [c, 0], [c, TALL_V], [a, TALL_V]], TALL_TOP, 'slate'); capUp(b, [[a, TALL_V], [c, TALL_V], [c, D], [a, D]], MID, 'slate');
  prism(b, [[23.5, 5.7], [31.5, 5.7], [31.5, 12.8], [23.5, 12.8]], TALL_TOP, 18.5, 'stone', 'slate');
  // two phone masts near the front edge
  const m = fr([0, 1.6], [L, 1.6]);
  for (const [u, h] of [[23.6, 3.6], [30.1, 2.6]]) { slab(b, m.f, u, TALL_TOP - 0.05, 0.12, h, 0.12, 'concrete'); for (const s of [-1, 0, 1]) slab(b, m.f, u + s * 0.42, TALL_TOP + h - 1.75, 0.26, 1.7, 0.16, 'concrete', s ? 0.05 : 0.22); }
}

export function buildWeteringschans165(b: BuildingTools, decal: Decal) {
  resetFaces();
  street(b, decal);
  canal(b);
  rest(b);
  flushFaces(b);
}
