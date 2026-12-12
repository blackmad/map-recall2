import type {BuildingTools} from './cultural-builders';
import {boxBand, buildHandBlock, grid, squareFrontTops, type Front, type P2, type Src, type Win, type Zone} from './hand-block-kit';
import {pipe, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {slab} from './nearbar-kit';
import {cantedBayOn} from './canted-bay-kit';
import source from './overtoom-1982-hollandsche-manege-footprints.json';

/**
 * The 1982-83 housing on the Overtoom in front of the Hollandsche Manege (BAG panden 0363100012118761 Overtoom 161,
 * 0363100012123146 and 0363100012061351; feedback ba11096c 2026-12-11 "this building probably deserves custom build"). No
 * monument record and no encyclopedia text names it. Massing is the 3DBAG LoD2.2 shell of the three panden
 * (multi-pand-shell-prepare.ts, native east/south metres from the first pand's BAG ring average), the Overtoom front squared
 * where the photograph's skyline differs from 3DBAG (the walls behind the bays rise to the bays' 13.9 m head, the stretch west of
 * them to the main parapet; free-standing over 3DBAG's lower roofs).
 * Read from rectified municipal panoramas (CC BY 4.0, 47-50 px/m, crop bottom = street; artifacts/landmark-briefs/
 * overtoom-1982-hollandsche-manege; heights scaled 0.97 to the 3DBAG parapet):
 *  - w01-338, the Overtoom front (recording_2025-07-31_07-49-05_00055, 2025-07-31; 2024 alt for colour): grey-brown brick,
 *    five storeys of white-framed two-light windows over a raised ground floor, thin light concrete string courses over the
 *    ground floor and at 9.6 m, two pairs of three-sided brick bays (light bands at foot and head) carried up to 13.9 m, a
 *    corner bay at the east end over the car passage into the court, two narrow glazed stair towers in red frames, recessed
 *    porches with dark red doors, and at the west end a glazed corner penthouse over a recessed shop arcade.
 *  - w03-248, the west end on the square in front of the manege (recording_2025-07-31_06-59-14_01641): the shop glazing round
 *    the corner, the storeys stepping down to the court with red-railed balconies on concrete slabs.
 * INFERRED: w02-158 (the court, no panorama; a 2016 view across the court shows brick and red-railed balconies) and w04-68 (a
 * 5 m end wall seen only obliquely), drawn as the brick and windows of the storeys. Not modelled: the concrete sculpture
 * columns on the square (street furniture, not this building), lamps and signs.
 */
const src = source as unknown as Src;
const C = {
  brick: 'brick', band: 'concrete', frame: 'frame', red: 'red', door: 'bronze', dark: 'dark', trim: 'stone', roof: 'slate', glass: 'glass',
} as const satisfies Record<string, Col>;

const WIN: OpenOpts = {depth: 0.16, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2, bars: [1.05]};
const SHOP: OpenOpts = {depth: 0.8, edge: 0.08, bar: 0.07, frame: C.frame, cols: 4, bars: [2.9]};
/** storeys (sill, head), m above the pavement: the raised ground floor and four upper storeys */
const G: [number, number] = [2.45, 4.1];
const UP: [number, number][] = [[5.25, 6.9], [7.95, 9.5], [10.6, 12.2], [13.3, 14.95]];
const ALL: [number, number][] = [G, ...UP];

/** A stair tower's glazing: an opening set into the brick, red frame, a transom every 0.95 m. */
const stairGlazing = (t: number): Win => ({s: t, w: 0.8, y: [4.15, 14.4], o: {depth: 0.12, edge: 0.06, bar: 0.07, frame: C.red, cols: 2, rows: 11}});

// ---- w01-338, the Overtoom front (47.15 m): a = east end, the viewer's left ----------------------------------------------
const W01_WINS: Win[] = [
  // the car passage into the court under the corner bay, the two porches, the shop arcade and its recessed entrance
  {s: 3.8, w: 4.9, y: [0.1, 4.1], o: {depth: 1.2, edge: 0, back: C.dark}},
  {s: 22.4, w: 2.3, y: [0.3, 4.1], o: {depth: 1.1, edge: 0.06, frame: C.frame, back: C.door, cols: 2}},
  {s: 39.65, w: 2.4, y: [0.3, 4.1], o: {depth: 1.2, edge: 0.06, frame: C.frame, back: C.door, cols: 2}},
  {s: 44.15, w: 6.1, y: [0.3, 4.05], o: SHOP},
  ...grid([5.35, 10.85, 27.8, 36.9], 1.25, UP, WIN),
  ...grid([10.85, 19.65, 27.8, 36.9], 1.25, [G], WIN),
  ...grid([19.65, 22.35], 1.25, UP, WIN),
  ...grid([39.65, 42.3, 45.6], 1.15, UP.slice(0, 3), WIN),
  // under the bays: a window under the east bay of each pair, a door with its side light under the west one
  ...grid([13.3, 30.75], 1.8, [G], {...WIN, cols: 3}),
  {s: 17.1, w: 1.8, y: [0.3, 4.1], o: {...WIN, cols: 3, bars: [2.6]}},
  {s: 34.85, w: 1.8, y: [0.3, 4.1], o: {...WIN, cols: 3, bars: [2.6]}},
  stairGlazing(8.1), stairGlazing(25.45),
  // the glazed corner penthouse on the west end
  ...Array.from({length: 5}, (_, k): Win => ({s: 41.95 + k * 1.15, w: 1.0, y: [13.95, 16.9], o: {...WIN, cols: 1, bars: [2.1]}})),
];
const W01: Front = {
  tag: 'w01-338', a: [22.86, -15.5], b: [-20.79, 2.32], n: [-0.378, -0.9258],
  segs: [{s: [0, 47.15], bands: [[99, C.brick]], wins: W01_WINS}],
  extra: (b, F) => overtoomFront(b, F),
};

/** A three-sided brick bay with white-framed lights on its facets, a light band at its foot and head and under every
 * storey's lights (the photograph's bays read as stacked light-banded storeys). */
function bay(b: BuildingTools, F: FR, t: number, base: number, front: number, out: number, y0: number, y1: number, rows: [number, number][]) {
  cantedBayOn(b, F.f, {plan: {t, base, front, out}, body: [y0, y1], colours: {wall: C.brick, trim: C.trim, glass: C.glass, frame: C.frame},
    windows: rows.filter(r => r[0] > y0 && r[1] < y1).map(r => ({y0: r[0], y1: r[1], cols: 2, rows: 1, margin: 0.14, out: 0.02})),
    bands: [{y: y0, h: 0.16, d: 0.05}, ...rows.filter(r => r[0] - 0.3 > y0 + 0.3 && r[1] < y1).map(r => ({y: r[0] - 0.3, h: 0.16, d: 0.05})), {y: y1 - 0.32, h: 0.18, d: 0.06}]});
}

/** A narrow glazed stair tower (stairGlazing, the opening set into the brick) framed by red jambs and head and foot rails
 * standing 0.3 m proud, under a light cap. */
function stairTower(b: BuildingTools, F: FR, t: number) {
  const y0 = 4.0, y1 = 14.55;
  for (const s of [-1, 1]) boxBand(b, F, t + s * 0.5 - 0.05, t + s * 0.5 + 0.05, y0, y1, 0.3, C.red);
  for (const y of [y0, y1 - 0.1]) boxBand(b, F, t - 0.4, t + 0.4, y, y + 0.1, 0.3, C.red);
  slab(b, F.f, t, y1, 1.2, 0.18, 0.42, C.trim);
}

function overtoomFront(b: BuildingTools, F: FR) {
  // string courses: over the ground floor and at 9.6 m, broken by the bays and the stair towers
  for (const y of [4.15, 9.6]) for (const [t0, t1] of [[6.3, 7.5], [8.7, 12.0], [18.5, 24.85], [26.05, 29.3], [36.2, 47.1]] as [number, number][])
    boxBand(b, F, t0, t1, y, y + 0.12, 0.06, C.band);
  bay(b, F, 2.3, 3.2, 2.0, 0.85, 4.25, 13.9, UP);
  for (const t of [13.3, 17.1, 30.75, 34.85]) bay(b, F, t, 2.4, 1.6, 0.6, 4.25, 13.9, UP);
  stairTower(b, F, 8.1);
  stairTower(b, F, 25.45);
  // the shop arcade's light columns, standing in the arcade's front plane
  for (const t of [42.15, 44.65]) slab(b, F.f, t, 0, 0.3, 4.05, 0.75, C.trim, -0.8);
  boxBand(b, F, 41.0, 47.15, 4.1, 4.3, 0.1, C.trim);
  // the penthouse's light fascia and the downpipes
  boxBand(b, F, 41.3, 47.15, 16.95, 17.25, 0.12, C.trim);
  for (const t of [11.95, 18.6, 29.2]) pipe(b, F, t, 0.3, 15.3, C.band);
}

// ---- w03-248, the west end on the square (16.64 m): a = north end, the viewer's left --------------------------------------
const W03: Front = {
  tag: 'w03-248', a: [-20.79, 2.32], b: [-14.5, 17.72], n: [-0.9258, 0.3781],
  segs: [{s: [0, 16.64], bands: [[99, C.brick]], wins: [
    {s: 2.7, w: 4.9, y: [0.3, 4.05], o: {...SHOP, cols: 3}},
    ...grid([5.1], 1.1, UP, WIN),
    ...grid([12.95], 1.25, UP.slice(0, 2), WIN),
    // balcony doors of the stepped storeys
    ...grid([8.5, 10.4], 0.9, [[4.5, 6.6], [7.3, 9.4]], {...WIN, cols: 1, bars: [1.4]}),
    {s: 10.0, w: 2.2, y: [0.3, 3.4], o: {...WIN, cols: 3}},
  ]}],
  extra: (b, F) => {
    // concrete balcony slabs with red railings in front of the balcony doors
    for (const y of [4.35, 7.15]) {
      boxBand(b, F, 7.7, 11.2, y - 0.18, y, 1.1, C.band);
      slab(b, F.f, 9.45, y + 0.95, 3.5, 0.06, 0.06, C.red, 1.04);
      for (let t = 7.8; t < 11.15; t += 0.14) slab(b, F.f, t, y, 0.03, 0.95, 0.03, C.red, 1.04);
    }
    boxBand(b, F, 0, 5.6, 4.1, 4.3, 0.1, C.trim);
  },
};

/** Court and end walls: the brick and the storeys' white-framed windows on a 3.0 m bay. */
function zone(g: {n: P2; len: number; yb: number; yt: number}): Zone | null {
  // the short facets where the court's stepped storeys meet (2.0-2.4 m) carry no window: one would sit behind the next facet
  if (g.len < 2.6) return {bands: [[99, C.brick]], rows: []};
  if (g.yb > 12.5) return {bands: [[99, C.brick]], rows: [{y: [g.yb + 0.6, Math.min(g.yt - 0.25, g.yb + 2.4)], pitch: 2.4, w: 1.6, o: {...WIN, cols: 2}}]};
  return {bands: [[99, C.brick]], rows: ALL.map(y => ({y, pitch: 3.0, w: 1.25, o: WIN}))};
}

export function buildOvertoom1982HollandscheManege(_w: number, _d: number, b: BuildingTools) {
  const surfaces = squareFrontTops(src.surfaces as never[], {a: W01.a, b: W01.b},
    [{s0: 12.0, s1: 19.4, top: 13.9, keepRoof: true}, {s0: 33.4, s1: 36.15, top: 13.9, keepRoof: true}, {s0: 36.15, s1: 38.25, top: 15.5, keepRoof: true}]);
  buildHandBlock(b, {
    src: {...src, surfaces}, fronts: [W01, W03], wall: C.brick, roof: C.roof, ledge: C.brick, setbackAbove: 99,
    defaults: {edge: 0.07}, gridDefaults: {edge: 0.07}, runGrid: {bay: 3.0},
    zoned: g => zone(g),
  });
}
