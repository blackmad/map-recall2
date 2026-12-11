import type {BuildingTools} from './cultural-builders';
import {boxBand, buildHandBlock, longBand, roofSlope, type FR, type Front, type P2, type Src, type Win, type Zone} from './hand-block-kit';
import type {Col, OpenOpts} from './modern-front-kit';
import source from './lab111-footprints.json';

/**
 * LAB111, Arie Biemondstraat 105-111: A.R. Hulshoff's 1928-31 pathological-anatomical laboratory of the Wilhelmina Gasthuis for
 * Publieke Werken, rijksmonument 524816 (BAG pand 0363100012237077), a cinema and restaurant since 2017. Feedback 70948387
 * (2026-12-11, "custom model lab111, and as much of WG as possible"). Replaces the generic `independent-cinemas-builders.ts`
 * massing (four rows of identical sashes on three extruded boxes) for this id only.
 * nl.wikipedia "Arie Biemondstraat 105-111" (CC BY-SA 4.0): "verstrakte Amsterdamse School en zakelijk expressionisme ... kubische
 * bouwvolumes ... bakstenen uiterlijk ... teruggetrokken verdiepte vensters, strikt rechthoekig ... een centraal deel met twee
 * zijvleugels"; Hildo Krop's hardstone figures in the piers.
 * Massing: the 3DBAG LoD2.2 shell (180 walls, 29 roofs: the 16.5 m main wing, the 17.6 m canal block, the 22 m entrance tower,
 * the 8.7 m lecture hall on the canal with its copper lean-to roof, the 9.4 m aula and the 12 m south-west wing).
 * Fronts read from rectified municipal panoramas (CC BY 4.0, 50 px/m, crop bottom = street; artifacts/landmark-briefs/lab111):
 *  - w01-158 Arie Biemondstraat main wing (b_20241129_0829_Track20_Sphere_00008, 2024, leaf-off; 2025 is scaffolded): ten bays on a
 *    2.54 m pitch from s 3.9, 1.2 m deep-set windows in four rows (basement 0.5-1.86 barred; 3.4-5.8; 7.5-10.0; 11.6-13.7).
 *  - w02-338 canal side (b_20241211_0838_Track59_Sphere_00013, 2024): the lecture hall, eight 1.9 m steel-gridded windows 4.0-7.5 m
 *    on a 3.47 m pitch under a stone cornice and the copper lean-to; above it, on the main wing's set-back north wall, seven
 *    half-round lunettes on the 2.54 m bay (measured 10.2-11.0 m on the crop plane, 12.6-13.7 m on the wall 11 m behind).
 *  - w03-338 canal block (recording_2025-07-31_10-03-10_00482): three bays of 1.9 m white-framed windows in three rows (4.0-7.0,
 *    8.4-11.0, 12.5-15.0), a tall narrow stair window 4.0-8.45 m, a white stone porch at the foot of the aula.
 *  - w04-247 and w06-247 (00454, 00448): the south-west wing's windows (7.7-9.8 and 4.2-6.0 m on a 2.57 m pitch) over a white
 *    canopy at 2.4-2.9 m on pillars; the aula end wall blank with three groups of six vertical vent slots at 3.86-4.6 m.
 * Every other wall: the same deep-set 1.2 m windows on the 2.54 m bay in the measured storeys (INFERRED where no panorama).
 * The entrance tower (w09-155) is scaffolded in both panorama years: its windows are the inferred grid, its door the photographed
 * stone surround. Not drawn: Krop's figures (scaffolded), the LAB111 banner, downpipes, railings, the stair to the entrance.
 */
const src = source as unknown as Src;
const C = {brick: 'brick', stone: 'stone', frame: 'frame', steel: 'dark', recess: 'bronze', copper: 'copper', roof: 'slate'} as const satisfies Record<string, Col>;

const DEEP: OpenOpts = {depth: 0.3, edge: 0.06, bar: 0.05, frame: C.frame, cols: 2};
const BARRED: OpenOpts = {depth: 0.25, edge: 0.05, bar: 0.04, frame: C.steel, cols: 4, back: C.steel};
const HALL: OpenOpts = {depth: 0.25, edge: 0.06, bar: 0.04, frame: C.steel, cols: 4, rows: 5};
const WIDE: OpenOpts = {depth: 0.3, edge: 0.06, bar: 0.05, frame: C.frame, cols: 3, rows: 2};
const STAIR: OpenOpts = {depth: 0.25, edge: 0.06, bar: 0.04, frame: C.frame, cols: 2, rows: 7};
const VENT: OpenOpts = {depth: 0.15, edge: 0, cols: 1, back: C.steel};
const DOOR: OpenOpts = {depth: 0.35, edge: 0.08, bar: 0.06, frame: C.steel, cols: 2, bars: [2.2], back: C.steel};

const BAY = 2.54;
const ROWS: [number, number][] = [[3.4, 5.8], [7.5, 10.0], [11.6, 13.7]];
const grid = (ss: number[], wd: number, ys: [number, number][], o: OpenOpts): Win[] => ss.flatMap(s => ys.map(y => ({s, w: wd, y, o})));
const range = (s0: number, pitch: number, n: number) => Array.from({length: n}, (_, k) => s0 + k * pitch);

/** white stone canopy on the colonnade at the foot of the south-west wing and the aula, with its pillars */
const colonnade = (len: number, pillars: number[]) => (b: BuildingTools, F: FR) => {
  longBand(b, F, 0, len, 2.4, 2.95, 0.55, C.stone);
  for (const s of pillars) boxBand(b, F, s - 0.25, s + 0.25, 0, 2.4, 0.2, C.stone);
};

// ---- w01-158, Arie Biemondstraat main wing (29.5 m) ----------------------------------------------------------------------------
const W01_S = range(3.9, BAY, 10);
const W01: Front = {
  tag: 'w01-158', a: [1.46, 4.36], b: [28.72, -6.91], n: [0.3819, 0.9242],
  segs: [{s: [0, 29.5], bands: [[99, C.brick]], wins: [...grid(W01_S, 1.2, ROWS, {...DEEP, bars: [1.75]}), ...grid(W01_S, 1.2, [[0.5, 1.86]], BARRED)]}],
  ownEdge: true,
  extra: (b, F) => longBand(b, F, 0, 29.5, 16.25, 16.55, 0.1, C.stone),
};
// ---- w02-338, the lecture hall on the canal (28.93 m) ----------------------------------------------------------------------------
const W02: Front = {
  tag: 'w02-338', a: [22.73, -26.65], b: [-4.05, -15.71], n: [-0.378, -0.9258],
  segs: [{s: [0, 28.93], bands: [[99, C.brick]], wins: grid(range(2.9, 3.47, 8), 1.9, [[4.0, 7.5]], HALL)}],
  extra: (b, F) => longBand(b, F, 0, 28.93, 7.85, 8.15, 0.18, C.stone),
};
// ---- w03-338, the canal block (25.88 m) --------------------------------------------------------------------------------------------
const W03: Front = {
  tag: 'w03-338', a: [-4.98, -18.28], b: [-28.96, -8.55], n: [-0.376, -0.9266],
  segs: [
    {s: [0, 18.9], bands: [[99, C.brick]], wins: [...grid([3.26, 6.44, 9.6], 1.9, [[4.0, 7.0], [8.4, 11.0], [12.5, 15.0]], WIDE), {s: 14.0, w: 1.55, y: [4.0, 8.45], o: STAIR}]},
    {s: [18.9, 25.88], bands: [[3.2, C.stone], [99, C.brick]], wins: grid([20.6, 21.7], 0.6, [[0.6, 2.3]], {...DEEP, cols: 1, rows: 3})},
  ],
};
// ---- w04-247, the south-west wing (18.39 m) and w06-247, the aula end (10.64 m) ------------------------------------------------------
const W04_S = range(1.3, 2.57, 7);
const W04: Front = {
  tag: 'w04-247', a: [-15.72, 6.24], b: [-8.62, 23.2], n: [-0.9225, 0.386],
  segs: [{s: [0, 18.39], bands: [[2.4, C.recess], [99, C.brick]], wins: grid(W04_S, 1.2, [[4.2, 6.0], [7.7, 9.8]], {...DEEP, bars: [1.5]})}],
  extra: colonnade(18.39, [0.6, 3.7, 6.7, 9.7, 12.7, 15.6]),
};
const VENTS: Win[] = [2.1, 5.4, 8.66].flatMap(c => range(c - 0.83, 0.33, 6).map(s => ({s, w: 0.12, y: [3.86, 4.6] as [number, number], o: VENT})));
const W06: Front = {
  tag: 'w06-247', a: [-28.35, -8.32], b: [-24.27, 1.5], n: [-0.9233, 0.384],
  segs: [{s: [0, 10.64], bands: [[2.4, C.recess], [99, C.brick]], wins: VENTS}],
  extra: colonnade(10.64, [0.5, 3.6, 6.9, 10.1]),
};
// ---- w09-155, the entrance at the foot of the tower (5.9 m) -----------------------------------------------------------------------
const W09: Front = {
  tag: 'w09-155', a: [-2.87, 9.33], b: [2.47, 6.81], n: [0.4275, 0.904],
  segs: [{s: [0, 5.9], bands: [[99, C.brick]], wins: [{s: 2.4, w: 2.0, y: [0.9, 3.4], o: DOOR}, ...grid([1.3, 2.95, 4.6], 1.15, [[5.2, 7.0], [7.5, 9.2], [9.7, 11.6], [12.4, 14.2]], {...DEEP, rows: 3})]}],
  // the stone door surround with its lettering band
  extra: (b, F) => { boxBand(b, F, 1.15, 1.35, 0.9, 4.4, 0.12, C.stone); boxBand(b, F, 3.45, 3.65, 0.9, 4.4, 0.12, C.stone); boxBand(b, F, 1.15, 3.65, 3.5, 4.4, 0.12, C.stone); },
};

const NORTH: P2 = [-0.377, -0.926];
const facing = (n: P2, f: P2) => n[0] * f[0] + n[1] * f[1] > 0.95;
/** Walls without a front: the lunettes on the main wing's set-back north wall over the hall, otherwise the deep-set bay grid. */
function zone(g: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null {
  if (g.yb > 8 && g.yt > 15 && facing(g.n, NORTH) && g.cx > 0 && g.cx < 22) {
    const n = Math.min(7, Math.floor(g.len / BAY)), s0 = g.len / 2 - (n - 1) * BAY / 2;
    return {bands: [[99, C.brick]], rows: [], wins: range(s0, BAY, n).map(s => ({s, w: 1.7, y: [12.6, 13.7] as [number, number], o: {...DEEP, cols: 3}, head: {spring: 12.9, segmental: true}}))};
  }
  if (g.len < 2.2) return {bands: [[99, C.brick]], rows: []};
  const rows: [number, number][] = [...(g.yb < 0.3 ? [[0.5, 1.86] as [number, number]] : []), ...ROWS, [15.0, 16.8], [18.2, 20.0]]
    .filter(y => y[0] > g.yb + 0.4 && y[1] < g.yt - 0.6);
  const n = Math.max(1, Math.floor((g.len - 0.6) / BAY)), s0 = g.len / 2 - (n - 1) * BAY / 2;
  return {bands: [[99, C.brick]], rows: [], wins: range(s0, BAY, n).flatMap(s => rows.map(y => ({s, w: 1.2, y, o: y[0] < 1 ? BARRED : {...DEEP, bars: [1.6]}})))};
}

export function buildLab111(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {
    src, fronts: [W01, W02, W03, W04, W06, W09], wall: C.brick, roof: C.roof, ledge: C.brick, setbackAbove: 99,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    roofFor: s => (roofSlope(s) > 8 ? C.copper : C.roof),
    zoned: g => zone(g),
  });
}
