import type {BuildingTools} from './cultural-builders';
import {slab, type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, retailBay, type Front, type P2, type Src, type Win} from './hand-block-kit';
import {blockedHead, boxDormer, defaultRowZone, gableCrown} from './kinkerstraat-row-kit';
import source from './kinkerstraat-56-84-footprints.json';

/**
 * Kinkerstraat 56-84 (5 contiguous BAG panden, 1894-1965): Xenos horizontal concrete-lintel block with twin rooftop
 * pavilions (76-84) beside the dramatic neo-renaissance stepped & pointed gable parade (56-74, including Otemba Ramen).
 * Measured from Gemeente Amsterdam panoramas (CC BY 4.0, 2024-11-29; docs/images/kinkerstraat/kinker-56-84-sheet.jpg).
 */
const src = source as unknown as Src;
const C = {
  brick: 'brick', lightBrick: 'ochre', darkBrick: 'greyBrick',
  white: 'stone', frame: 'frame', dark: 'dark', roof: 'slate',
} as const satisfies Record<string, Col>;

const TWIN: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2, bars: [1.35]};
const MOD: OpenOpts = {depth: 0.18, edge: 0.06, bar: 0.04, frame: C.white, cols: 1};
const UPPER: [number, number][] = [[4.35, 6.45], [7.35, 9.35], [10.35, 12.25]];
const XENOS_Y: [number, number][] = [[4.3, 6.1], [7.0, 8.8], [9.7, 11.5]];

const A: P2 = [-24.09, 20.49], B: P2 = [27.79, -3.47];
const LEN = Math.hypot(B[0] - A[0], B[1] - A[1]);
const U: P2 = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN];
const N: P2 = [-U[1], U[0]];

const W01_WINS: Win[] = [
  // the shopfronts are open retail bays the live shop layer fills (plan 2026-12-17)
  // 76-84 Xenos (0..15.78)
  retailBay(7.8, 12.6, [0.1, 3.45]),
  // 72-74 (15.78..23.79), 68-70 (23.79..32.36), 64-66 (32.36..40.0), 56-62 (40.0..57.14)
  retailBay(19.8, 6.0, [0.1, 3.45]),
  retailBay(28.05, 6.6, [0.1, 3.45]),
  retailBay(36.2, 6.0, [0.1, 3.45]),
  retailBay(44.3, 6.6, [0.1, 3.55]),
  retailBay(52.8, 6.6, [0.1, 3.55]),
];

// 76-84 Xenos: 9 narrow vertical windows per floor
for (let k = 0; k < 9; k++) {
  const s = 1.2 + k * 1.65;
  for (const y of XENOS_Y) W01_WINS.push({s, w: 0.9, y, o: MOD});
}
// 56-74 neo-renaissance row: 4 + 4 + 4 + 8 axes
const NEO_AXES = [
  16.9, 18.85, 20.8, 22.7,
  24.9, 27.0, 29.1, 31.2,
  33.4, 35.3, 37.2, 39.0,
  41.2, 43.2, 45.2, 47.2, 49.4, 51.4, 53.5, 55.6,
];
for (const s of NEO_AXES) {
  for (const y of UPPER) W01_WINS.push({s, w: 1.05, y, o: TWIN});
}

const W01: Front = {
  tag: 'w01-155', a: A, b: B, n: N,
  segs: [
    {s: [0, 15.78], bands: [[3.8, C.roof], [13.5, C.darkBrick], [99, C.roof]], wins: W01_WINS},
    {s: [15.78, 32.36], bands: [[3.85, C.roof], [13.6, C.brick], [99, C.brick]], wins: W01_WINS},
    {s: [32.36, 40.0], bands: [[3.85, C.roof], [13.8, C.darkBrick], [99, C.darkBrick]], wins: W01_WINS},
    {s: [40.0, LEN], bands: [[4.0, C.roof], [14.0, C.brick], [99, C.brick]], wins: W01_WINS},
  ],
  extra: (b, F) => {
    // Xenos block's white ground lintel (the first of its concrete lintel bands: architecture, kept), lintel bands, roof parapet & twin rooftop pavilions
    slab(b, F.f, 7.89, 3.82, 15.6, 0.28, 0.14, C.white, 0);
    for (const y of [6.18, 8.88, 11.58]) slab(b, F.f, 7.89, y, 15.5, 0.14, 0.09, C.white, 0);
    slab(b, F.f, 7.89, 13.55, 15.6, 0.24, 0.28, C.white, 0);
    boxDormer(b, F, 3.5, 13.8, 3.6, C.lightBrick, C.roof);
    boxDormer(b, F, 10.6, 13.8, 4.2, C.lightBrick, C.roof);
    // 56-74 neo-renaissance speklagen, blocked heads & cornices
    for (const y of [4.22, 7.22, 10.22]) slab(b, F.f, 36.4, y, 41.0, 0.12, 0.09, C.white, 0);
    for (const s of NEO_AXES) for (const y of UPPER) blockedHead(b, F, s, 1.05, y[1], C.white);
    slab(b, F.f, 24.05, 13.65, 16.4, 0.24, 0.3, C.white, 0);
    slab(b, F.f, 36.2, 13.85, 7.5, 0.24, 0.3, C.white, 0);
    slab(b, F.f, 48.55, 14.05, 17.0, 0.24, 0.3, C.white, 0);
    // Stepped & pointed gable parade across 56-74 (7 gables!)
    gableCrown(b, F, 17.9, 3.8, 13.9, 3.3, C.brick, C.white, C.roof, false, 0.18);
    gableCrown(b, F, 25.9, 3.8, 13.9, 3.3, C.brick, C.white, C.roof, true, 0.18);
    gableCrown(b, F, 30.1, 3.8, 13.9, 3.3, C.brick, C.white, C.roof, false, 0.18);
    gableCrown(b, F, 34.4, 3.6, 14.1, 3.3, C.darkBrick, C.white, C.roof, true, 0.18);
    gableCrown(b, F, 38.1, 3.6, 14.1, 3.3, C.darkBrick, C.white, C.roof, false, 0.18);
    gableCrown(b, F, 43.2, 4.4, 14.3, 3.3, C.brick, C.white, C.roof, false, 0.18);
    gableCrown(b, F, 49.4, 4.4, 14.3, 3.6, C.brick, C.white, C.roof, true, 0.18);
    gableCrown(b, F, 54.6, 4.2, 14.3, 3.3, C.brick, C.white, C.roof, false, 0.18);
  },
};

export function buildKinkerstraat56_84(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {sidesFollowFront: true,
    src, fronts: [W01], wall: C.brick, roof: C.roof, ledge: C.white, setbackAbove: 17.5,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    zoned: defaultRowZone(C.brick, C.frame, UPPER),
  });
}
