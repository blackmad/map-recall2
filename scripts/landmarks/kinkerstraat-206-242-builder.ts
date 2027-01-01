import type {BuildingTools} from './cultural-builders';
import {slab, type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, retailBay, shop, type Front, type P2, type Src, type Win} from './hand-block-kit';
import {blindCorner, blockedHead, boxDormer, defaultRowZone, gableCrown, pedimentDormer} from './kinkerstraat-row-kit';
import source from './kinkerstraat-206-242-footprints.json';

/**
 * Kinkerstraat 206-242 (15 contiguous BAG panden, 1892-1900): Sun City dark corner (242), 4 narrow pointed-gable
 * houses (234-240), plain brick 228-232, Fat Phill's with white attic storey (224), narrow 218-222, Action
 * cream-fascia 6-axis front (212-216), Etos (208-210), and Tex & Leder (206).
 * Measured from Gemeente Amsterdam panoramas (CC BY 4.0, 2024-12-11; docs/images/kinkerstraat/kinker-206-242-sheet.jpg).
 */
const src = source as unknown as Src;
const C = {
  black: 'blue', // black-painted brick (material-slot-tags.ts)
  brick: 'brick', lightBrick: 'ochre', darkBrick: 'greyBrick',
  white: 'stone', frame: 'frame', dark: 'dark', roof: 'slate',
} as const satisfies Record<string, Col>;

const TWIN: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2, bars: [1.35]};
const UPPER: [number, number][] = [[4.3, 6.4], [7.25, 9.25], [10.15, 12.05]];

const A: P2 = [-27.57, 22.21], B: P2 = [45.29, -5.84];
const LEN = Math.hypot(B[0] - A[0], B[1] - A[1]);
const U: P2 = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN];
const N: P2 = [-U[1], U[0]];

const PANDS: [number, number][] = [
  [0, 4.15], [4.15, 8.14], [8.14, 12.16], [12.16, 16.16], [16.16, 20.17],
  [20.17, 24.23], [24.68, 28.3], [28.3, 32.41], [32.41, 40.61],
  [40.61, 44.82], [44.82, 48.92], [50.14, 53.02], [54.78, 65.32], [65.32, 73.63], [73.64, 78.08],
];

/** Panden whose ground storey is a dwelling (BAG woonfunctie only, no live shop): 240, 222, 220, 218 keep their glazed pane. */
const RESIDENTIAL_GROUND = new Set([1, 9, 10, 11]);
const W01_WINS: Win[] = [];
const TRIM_AXES: number[] = [];
PANDS.forEach(([s0, s1], i) => {
  const w = s1 - s0, c = (s0 + s1) / 2;
  // ordinary shopfronts: an open retail bay the live shop layer fills (plan 2026-12-17)
  W01_WINS.push(RESIDENTIAL_GROUND.has(i) ? shop(c, Math.max(2.0, w - 1.1), [0.1, 3.35], C.dark) : retailBay(c, Math.max(2.0, w - 1.1), [0.1, 3.55]));
  const n = w > 9.5 ? 6 : w > 7.5 ? 4 : w > 4.2 ? 3 : 2;
  const pitch = (w - 0.8) / n;
  for (let k = 0; k < n; k++) {
    const s = s0 + 0.4 + (k + 0.5) * pitch;
    if (i <= 4 || i >= 12) TRIM_AXES.push(s);
    for (const y of UPPER) W01_WINS.push({s, w: Math.min(1.0, pitch - 0.46), y, o: TWIN});
  }
});

const W01: Front = {
  tag: 'w01-158', a: A, b: B, n: N,
  segs: [
    {s: [0, 4.15], bands: [[3.8, C.black], [12.5, C.black], [99, C.roof]], wins: W01_WINS},
    {s: [4.15, 20.17], bands: [[3.8, C.roof], [12.6, C.brick], [99, C.brick]], wins: W01_WINS},
    {s: [20.17, 32.41], bands: [[3.8, C.roof], [13.5, C.darkBrick], [99, C.roof]], wins: W01_WINS},
    {s: [32.41, 40.61], bands: [[4.0, C.roof], [13.8, C.brick], [99, C.white]], wins: W01_WINS},
    {s: [40.61, 54.0], bands: [[3.8, C.roof], [13.0, C.darkBrick], [99, C.roof]], wins: W01_WINS},
    {s: [54.0, 73.63], bands: [[3.8, C.roof], [13.2, C.brick], [99, C.roof]], wins: W01_WINS},
    {s: [73.63, LEN], bands: [[3.8, C.roof], [13.4, C.lightBrick], [99, C.roof]], wins: W01_WINS},
  ],
  extra: (b, F) => {
    // Cornices across the row
    slab(b, F.f, 10.1, 12.65, 20.0, 0.24, 0.28, C.white, 0);
    slab(b, F.f, 26.3, 13.55, 12.0, 0.24, 0.28, C.white, 0);
    slab(b, F.f, 36.5, 13.85, 8.1, 0.24, 0.28, C.white, 0);
    slab(b, F.f, 47.0, 13.05, 12.4, 0.24, 0.28, C.white, 0);
    slab(b, F.f, 66.2, 13.3, 23.0, 0.26, 0.32, C.white, 0);
    // (the Action + Etos cream fascia band is the tenants': the live shop layer draws it)
    // White sill/speklagen courses on Action + Etos + Tex & Leder
    for (const y of [4.08, 7.04, 9.94]) slab(b, F.f, 66.2, y, 22.8, 0.12, 0.09, C.white, 0);
    for (const s of TRIM_AXES) for (const y of UPPER) blockedHead(b, F, s, 0.95, y[1], C.white);
    // Pointed gables on 234-240 + dormers on 228-232, 218-222, Action (3), Etos (2), Tex & Leder (1)
    gableCrown(b, F, 6.15, 3.2, 12.9, 2.4, C.brick, C.white, C.roof, false, 0.16);
    gableCrown(b, F, 10.15, 3.2, 12.9, 2.4, C.brick, C.white, C.roof, false, 0.16);
    gableCrown(b, F, 14.15, 3.2, 12.9, 2.4, C.brick, C.white, C.roof, false, 0.16);
    gableCrown(b, F, 18.15, 3.2, 12.9, 2.4, C.brick, C.white, C.roof, false, 0.16);
    for (const c of [22.2, 26.5, 30.3]) pedimentDormer(b, F, c, 13.85, C.white, C.roof);
    boxDormer(b, F, 36.5, 14.1, 6.8, C.white, C.roof);
    for (const c of [42.7, 46.8, 51.6]) pedimentDormer(b, F, c, 13.35, C.white, C.roof);
    for (const c of [56.8, 60.0, 63.3, 67.5, 71.5, 75.8]) pedimentDormer(b, F, c, 13.6, C.white, C.roof);
  },
};

export function buildKinkerstraat206_242(_w: number, _d: number, b: BuildingTools) {
  const rowZone = defaultRowZone(C.brick, C.frame, UPPER);
  buildHandBlock(b, {sidesFollowFront: true,
    src, fronts: [W01], wall: C.brick, roof: C.roof, ledge: C.white, setbackAbove: 16.5,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    zoned: g => blindCorner(rowZone(g)!, g, {corner: A, axes: 3, blind: 2, upperYs: UPPER, panel: 'white'}),
  });
}
