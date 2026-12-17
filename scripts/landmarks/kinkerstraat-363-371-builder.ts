import type {BuildingTools} from './cultural-builders';
import {slab, type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, retailBay, shop, type Front, type P2, type Src, type Win} from './hand-block-kit';
import {balconette, boxDormer, defaultRowZone, gableCrown, groundSnapSrc} from './kinkerstraat-row-kit';
import source from './kinkerstraat-363-371-footprints.json';

/**
 * Kinkerstraat 363-371 (4 BAG panden, 1902): 363-365 with white-painted ground storey and pointed gable,
 * 367 narrow pointed-gable house, 369 (Flamingo's) with stacked double balconies and pointed gable,
 * and 371 (Citynet) with stepped gable and brick chimney stack.
 * Measured from Gemeente Amsterdam panoramas (CC BY 4.0, 2024-12-11; docs/images/kinkerstraat/kinker-363-371-sheet.jpg).
 */
const src = groundSnapSrc(source as unknown as Src);
const C = {
  brick: 'brick', lightBrick: 'ochre', darkBrick: 'greyBrick',
  white: 'stone', frame: 'frame', dark: 'dark', roof: 'slate',
} as const satisfies Record<string, Col>;

const TWIN: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2, bars: [1.35]};
const UPPER: [number, number][] = [[4.3, 6.45], [7.25, 9.3], [10.2, 12.15]];

const A: P2 = [17.37, 2.64], B: P2 = [-10.54, -12.55];
const LEN = Math.hypot(B[0] - A[0], B[1] - A[1]);
const U: P2 = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN];
const N: P2 = [-U[1], U[0]];

const W01_WINS: Win[] = [
  // Ground shops per pand piece (staying strictly inside each 3DBAG wall piece): open retail bays the live shop layer
  // fills (plan 2026-12-17); the white pui band on 363-365 is architecture and stays
  retailBay(2.2, 3.1, [0.1, 3.3]),
  retailBay(7.2, 4.3, [0.1, 3.3]),
  shop(12.6, 3.8, [0.1, 3.3], C.dark), // 367: a ground-storey dwelling (BAG 367H woonfunctie, no live shop) keeps its glass
  retailBay(19.25, 6.4, [0.1, 3.45]),
  retailBay(27.55, 6.4, [0.1, 3.45]),
];

const AXES = [
  // 363-365 (0..10.08)
  1.25, 3.1, 6.1, 8.65,
  // 367 (10.08..15.12)
  11.0, 12.6, 14.2,
  // 369 (15.12..23.38)
  16.2, 18.25, 20.3, 22.3,
  // 371 (23.38..31.78)
  24.5, 26.55, 28.6, 30.65,
];
for (const s of AXES) {
  for (const y of UPPER) W01_WINS.push({s, w: 1.05, y, o: TWIN});
}

const W01: Front = {
  tag: 'w01-331', a: A, b: B, n: N,
  segs: [
    {s: [0, 10.08], bands: [[3.7, C.white], [13.7, C.darkBrick], [99, C.roof]], wins: W01_WINS},
    {s: [10.08, 15.12], bands: [[3.7, C.roof], [13.5, C.brick], [99, C.brick]], wins: W01_WINS},
    {s: [15.12, 23.38], bands: [[4.0, C.roof], [14.2, C.brick], [99, C.brick]], wins: W01_WINS},
    {s: [23.38, LEN], bands: [[4.0, C.roof], [14.4, C.brick], [99, C.brick]], wins: W01_WINS},
  ],
  extra: (b, F) => {
    // Cornice ledges per pand elevation
    slab(b, F.f, 5.04, 13.75, 9.9, 0.24, 0.3, C.white, 0);
    slab(b, F.f, 12.6, 13.55, 4.9, 0.22, 0.28, C.white, 0);
    slab(b, F.f, 19.25, 14.25, 8.1, 0.24, 0.3, C.white, 0);
    slab(b, F.f, 27.58, 14.45, 8.2, 0.24, 0.3, C.white, 0);
    // White ground cornice band on 363-365
    slab(b, F.f, 5.04, 3.72, 9.9, 0.16, 0.14, C.white, 0);
    // Stacked balconies on 365 axis 3 (s=6.1) and 369 axes 3-4 (s=21.3)
    for (const y of [4.22, 7.17, 10.12]) {
      balconette(b, F, 6.1, y, 1.35, C.white, C.roof);
      balconette(b, F, 21.3, y, 3.4, C.white, C.roof);
    }
    // Three pointed gables (363 left, 367, 369 right) + dormer on 365 (resting cleanly atop each cornice)
    gableCrown(b, F, 2.2, 4.0, 14.0, 3.0, C.darkBrick, C.white, C.roof, false, 0.16);
    boxDormer(b, F, 7.4, 14.0, 1.8, C.white, C.roof);
    gableCrown(b, F, 12.6, 4.2, 13.78, 3.0, C.brick, C.white, C.roof, false, 0.18);
    gableCrown(b, F, 21.3, 4.1, 14.5, 3.2, C.brick, C.white, C.roof, false, 0.18);
    // Stepped gable + brick chimney stack on 371
    gableCrown(b, F, 28.6, 4.2, 14.7, 3.1, C.brick, C.white, C.roof, true, 0.18);
    slab(b, F.f, 31.1, 14.4, 0.95, 3.8, 0.55, C.brick, -0.12);
    slab(b, F.f, 31.1, 18.2, 1.05, 0.14, 0.62, C.white, -0.12);
  },
};

export function buildKinkerstraat363_371(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {
    src, fronts: [W01], wall: C.brick, roof: C.roof, ledge: C.white, setbackAbove: 16.8,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    zoned: defaultRowZone(C.brick, C.frame, UPPER),
  });
}
