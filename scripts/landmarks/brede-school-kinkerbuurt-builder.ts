import type {BuildingTools} from './cultural-builders';
import {boxBand, buildHandBlock, type FR, type Front, type P2, type Src, type Win, type Zone} from './hand-block-kit';
import type {Col, OpenOpts} from './modern-front-kit';
import source from './brede-school-kinkerbuurt-footprints.json';

/**
 * Brede School De Kinkerbuurt, Borgerstraat 109 / Nicolaas Beetsstraat (BAG pand 0363100012147717, 1982, three storeys; feedback
 * e1b76f2b 2026-12-11 "custom model this school"). No monument record and no encyclopedia text names the building (the brief's
 * Wikipedia hits were about the architect Machiel Spaan, not this school, and are not used). Massing is the 3DBAG LoD2.2 shell
 * (native east/south metres from the BAG ring's vertex average), 191 surfaces: three-storey classroom wings round a court, a
 * two-storey south range on the playground, and the gym on the west.
 * Read from rectified municipal panoramas (CC BY 4.0, 50 px/m, crop bottom = street, artifacts/landmark-briefs/brede-school-kinkerbuurt):
 *  - w05-70 / w08-70, the Nicolaas Beetsstraat front (recording_2025-07-31_10-53-44_00115 and _00119, 2025-07-31, square on): grey
 *    speckled brick over a darker 1 m plinth, three storeys of white-framed windows under thin white hoods, a free rhythm of wide
 *    (1.75-1.9 m, four lights) and narrow (0.65-0.9 m) windows, some first-floor openings drawn down as dark sun screens, small red
 *    glazed tiles set in the brick, glazed aluminium stair halls at the wall ends; the windows are placed one by one below.
 *  - w01-250, the gym on the west (recording_2025-07-31_10-53-44_01501): light buff-grey brick, a 17.6 m band of tall glazing
 *    (3.5-7.3 m) in aluminium piers, crowned by a row of metal-clad boxes (7.5-9.6 m) that step in and out.
 *  - w11-160 / w12-160 and w13-15-160 (2025 and TMX7316010203-000053 2016): the two-storey south range on the playground, white
 *    fascia band at the roof, red-framed windows, a white glazed bay at the corner (not modelled: inside the inferred zone).
 * Every other wall takes the zoned style: the same plinth, brick and white-hooded windows in the measured storey heights, wide
 * and narrow alternating; south-facing walls of the low range in red frames, as photographed.
 * INFERRED: w04-250 and w10-339 (no panorama), the court walls. Not modelled: the mural on the gym's north wall (w02-340, a
 * painted image: no photo pixels on models), downpipes, the flag, the red awning, the playground sculpture.
 */
const src = source as unknown as Src;
const C = {
  brick: 'greyBrick', plinth: 'concrete', gym: 'stone', white: 'pink', frame: 'frame', red: 'red', dark: 'dark', metal: 'blue', roof: 'slate',
} as const satisfies Record<string, Col>;

const WIN: OpenOpts = {depth: 0.16, edge: 0.06, bar: 0.05, frame: C.frame, cols: 2};
const WIDE: OpenOpts = {...WIN, cols: 4, bars: [1.15]};
const NARROW: OpenOpts = {...WIN, cols: 1};
const SCREEN: OpenOpts = {depth: 0.1, edge: 0.06, frame: C.frame, cols: 1, back: C.dark};
const GLASSHALL: OpenOpts = {depth: 0.12, edge: 0.07, bar: 0.06, frame: C.metal, cols: 2, rows: 4};
const DOOR: OpenOpts = {depth: 0.2, edge: 0.07, frame: C.frame, cols: 1, bars: [2.3], back: C.dark};
/** storey sill/head heights measured on w05-70 (m above the pavement) */
const G: [number, number] = [1.4, 3.1], F1: [number, number] = [3.9, 5.75], F2: [number, number] = [6.75, 8.65];
const PLINTH: [number, Col][] = [[1.0, C.plinth], [99, C.brick]];

const w = (s: number, wd: number, y: [number, number], o: OpenOpts = wd > 1.4 ? WIDE : NARROW): Win => ({s, w: wd, y, o});
/** thin white hood over each window head, standing 12 cm out */
const hoods = (wins: Win[]) => (b: BuildingTools, F: FR) => {
  for (const x of wins) if (x.o !== GLASSHALL && x.o !== DOOR) boxBand(b, F, x.s - x.w / 2 - 0.1, x.s + x.w / 2 + 0.1, x.y[1] + 0.02, x.y[1] + 0.14, 0.12, C.white);
};
/** small red glazed tiles in the brick (w05, w08) */
const tiles = (ss: [number, number][]) => (b: BuildingTools, F: FR) => { for (const [s, y] of ss) boxBand(b, F, s - 0.18, s + 0.18, y - 0.18, y + 0.18, 0.06, C.red); };

// ---- w05-70 (19.97 m): a = north-west end (viewer's left) -----------------------------------------------------------------
const W05_WINS: Win[] = [
  // glazed stair hall at the left end, to 5.9 m, and the low glazed porch at the right end, to 3.3 m
  {s: 0.9, w: 1.6, y: [0.1, 5.85], o: GLASSHALL},
  {s: 18.6, w: 2.6, y: [0.1, 3.25], o: {...GLASSHALL, rows: 2}},
  w(0.85, 0.9, F2), w(3.0, 1.9, F2), w(5.1, 0.9, F2), w(7.3, 1.85, F2), w(9.5, 0.9, F2), w(11.6, 1.8, F2), w(13.75, 0.8, F2), w(15.9, 1.8, F2), w(18.1, 0.9, F2),
  w(3.0, 1.9, [5.0, 5.7], WIDE), w(5.05, 1.9, [5.0, 5.7], WIDE), w(7.3, 1.85, [5.0, 5.7], WIDE), w(9.5, 1.85, F1), w(11.65, 1.8, [5.0, 5.7], WIDE), w(13.8, 1.75, F1), w(15.9, 1.75, F1), w(18.0, 1.75, F1),
  w(3.0, 1.55, [1.45, 2.1], WIDE), w(5.15, 1.7, G), w(7.3, 0.65, [1.6, 3.1]), w(9.5, 1.8, G), w(11.65, 0.7, [1.6, 3.1]), w(13.75, 1.6, G), w(15.9, 0.7, [1.6, 3.1]),
];
const W05: Front = {
  // bandCut false: the glass halls through the plinth stand on 1.3-2.3 m corner pieces and fail the openings gate when cut;
  // they wait for a photo check (lane model-fixes-20261212)
  bandCut: false,
  tag: 'w05-70', a: [16.07, -19.57], b: [9.19, -38.31], n: [0.9387, -0.3446],
  segs: [{s: [0, 19.97], bands: PLINTH, wins: W05_WINS}],
  extra: (b, F) => { hoods(W05_WINS)(b, F); tiles([[6.45, 2.6], [15.1, 2.6]])(b, F); },
};
// ---- w08-70 (16.28 m): a = south end --------------------------------------------------------------------------------------
const W08_WINS: Win[] = [
  w(2.04, 0.8, [6.8, 8.2]), w(4.2, 0.8, [6.8, 8.2]), w(6.85, 1.8, [6.8, 8.65], SCREEN), w(9.0, 0.75, [6.8, 8.2]), w(11.15, 1.8, [6.8, 8.6]), w(13.3, 0.75, [6.8, 8.2]),
  w(2.0, 1.9, [4.5, 5.85], SCREEN), w(4.2, 1.9, [4.5, 5.85], SCREEN), w(6.9, 1.75, F1), w(9.0, 1.75, F1), w(11.1, 0.65, [5.6, 6.2]),
  {s: 15.5, w: 1.55, y: [0.1, 5.8], o: GLASSHALL},
  w(2.06, 1.6, [1.45, 2.0], WIDE), {s: 4.27, w: 1.65, y: [0.1, 3.1], o: DOOR}, w(6.9, 1.75, [1.0, 3.1]), w(9.05, 1.7, [1.0, 3.1]), w(11.1, 0.6, [1.0, 2.0]), w(13.3, 0.65, [1.85, 3.1]),
];
const W08: Front = {
  // bandCut false: the glass halls through the plinth stand on 1.3-2.3 m corner pieces and fail the openings gate when cut;
  // they wait for a photo check (lane model-fixes-20261212)
  bandCut: false,
  tag: 'w08-70', a: [22.15, -3.06], b: [16.54, -18.34], n: [0.9387, -0.3447],
  segs: [{s: [0, 16.28], bands: PLINTH, wins: W08_WINS}],
  extra: (b, F) => { hoods(W08_WINS)(b, F); tiles([[0.95, 8.15], [3.15, 2.9], [7.95, 5.55]])(b, F); },
};
// ---- w01-250, the gym (33.69 m): a = north end ------------------------------------------------------------------------------
const GYM_WINS: Win[] = [];
for (let s = 7.5 + 0.8; s < 25.1; s += 1.6) GYM_WINS.push({s, w: 1.45, y: [3.4, 6.95], o: {depth: 0.2, edge: 0.07, frame: C.metal, cols: 1, bars: [3.0]}});
const GYM: Front = {
  tag: 'w01-250', a: [-37.81, 9.19], b: [-26.05, 40.77], n: [-0.9371, 0.3491],
  segs: [{s: [0, 33.69], bands: [[99, C.gym]], wins: GYM_WINS}],
  // the crown of metal-clad boxes over the glazing, alternately 0.6 and 0.3 m proud
  extra: (b, F) => { for (let k = 0, s = 7.4; s < 25.1; s += 1.76, k++) boxBand(b, F, s, Math.min(25.2, s + 1.7), 7.15, 8.6, k % 2 ? 0.3 : 0.6, C.metal); },
};

const isGym = (g: {cx: number; cz: number}) => g.cx < -6 && g.cz > -3;
/** The south walls of the two-storey range: outward normal close to (0.35, 0.94). */
const south = (n: P2) => n[0] * 0.35 + n[1] * 0.937 > 0.95;
/** Inferred walls: the measured storeys with wide and narrow windows alternating on a 3.0 m mean pitch, white hoods. */
function zone(g: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null {
  // the gym block west of x -6 (w01-250 to w03-160, the mural wall w02-340): plain buff brick, its glazing is the measured front
  if (isGym(g)) return {bands: [[99, C.gym]], rows: []};
  if (g.yb > 0.5) return {bands: [[99, C.brick]], rows: []};
  const low = g.yt < 7.5, red = low && south(g.n), frame = red ? C.red : C.frame;
  const stor: [number, number][] = [G, F1, F2].filter(y => y[1] < g.yt - 0.35);
  const wins: Win[] = [];
  const n = Math.floor((g.len - 0.8) / 3.0);
  if (n >= 1) {
    const p = (g.len - 0.8) / n;
    for (let k = 0; k < n; k++) {
      const s = 0.4 + (k + 0.5) * p, wide = k % 2 === 0 || p > 4;
      for (const y of stor) wins.push({s, w: wide ? Math.min(1.85, p - 0.7) : 0.85, y, o: {...(wide ? WIDE : NARROW), frame}});
    }
  } else if (g.len > 1.6) for (const y of stor) wins.push({s: g.len / 2, w: Math.min(0.9, g.len - 0.7), y, o: {...NARROW, frame}});
  const bands: [number, Col][] = low ? [[1.0, C.plinth], [g.yt - 0.75, C.brick], [99, C.white]] : PLINTH;
  return {bands, rows: [], wins, extra: low ? undefined : (b, F) => hoods(wins)(b, F)};
}

export function buildBredeSchoolKinkerbuurt(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {
    src, fronts: [W05, W08, GYM], wall: C.brick, roof: C.roof, ledge: C.brick, setbackAbove: 99,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    wallFor: g => (isGym(g) ? C.gym : C.brick),
    zoned: g => zone(g),
  });
}
