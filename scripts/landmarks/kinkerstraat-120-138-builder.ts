import type {BuildingTools} from './cultural-builders';
import {slab, type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, door, retailBay, type Front, type P2, type Src, type Win} from './hand-block-kit';
import {boxDormer, defaultRowZone, gableCrown, pedimentDormer} from './kinkerstraat-row-kit';
import source from './kinkerstraat-120-138-footprints.json';

/**
 * Kinkerstraat 120-138 (3 contiguous BAG panden, 1890): 134-138 (Legerdump) brown-brick 6-axis row with white fascia,
 * 126-132 (Pets Place) 8-axis red-brick row with twin pointed brick end gables, and 120-124 twin 3-axis shopfronts.
 * Measured from Gemeente Amsterdam panoramas (CC BY 4.0, 2024-12-11; docs/images/kinkerstraat/kinker-120-138-sheet.jpg).
 */
const src = source as unknown as Src;
const C = {
  brick: 'brick', lightBrick: 'ochre', darkBrick: 'greyBrick',
  white: 'stone', frame: 'frame', dark: 'dark', roof: 'slate',
} as const satisfies Record<string, Col>;

const TWIN: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2, bars: [1.35]};
const UPPER: [number, number][] = [[4.3, 6.4], [7.25, 9.25], [10.15, 12.05]];

const A: P2 = [-21.30, 21.79], B: P2 = [18.09, 5.33];
const LEN = Math.hypot(B[0] - A[0], B[1] - A[1]);
const U: P2 = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN];
const N: P2 = [-U[1], U[0]];

const W01_WINS: Win[] = [
  // the shopfronts are open retail bays the live shop layer fills (plan 2026-12-17)
  // 134-138 Legerdump (0..3.19, 4.6..14.76)
  retailBay(1.6, 2.2, [0.1, 3.35]),
  retailBay(9.65, 8.4, [0.1, 3.35]),
  // 126-132 Pets Place (16.97..31.31)
  retailBay(24.15, 12.4, [0.1, 3.4]),
  // 124 (32.80..37.74) & 120-122 (37.74..42.72), read off the 2025-06-30 panorama (sign-reading thread, narrow fronts
  // 2026-12-25): 124's shop glass runs 0.18..3.65 m with the white stair door east of it; 120-122 has the stair door at
  // its west end and the shop over the rest. The old bays sat at the door spots, 1.4 and 1.8 m wide.
  retailBay(34.715, 3.47, [0.1, 3.25]),
  door(36.865, 0.69, C.dark, 3.15),
  door(38.485, 0.83, C.dark, 3.15),
  retailBay(40.68, 3.14, [0.1, 3.25]),
];

const AXES = [
  // 134-138 (0..14.76)
  1.35, 3.65, 5.95, 8.25, 10.55, 12.85,
  // 126-132 (15.05..32.78)
  16.15, 18.35, 20.55, 22.75, 24.95, 27.15, 29.35, 31.55,
  // 124 (32.94..37.74)
  33.75, 35.35, 36.85,
  // 120-122 (37.74..42.68)
  38.65, 40.25, 41.85,
];
for (const s of AXES) {
  for (const y of UPPER) W01_WINS.push({s, w: 1.0, y, o: TWIN});
}

const W01: Front = {
  tag: 'w01-157', a: A, b: B, n: N,
  segs: [
    {s: [0, 14.9], bands: [[3.8, C.roof], [13.2, C.darkBrick], [99, C.roof]], wins: W01_WINS},
    {s: [14.9, 32.85], bands: [[3.85, C.roof], [13.2, C.brick], [99, C.brick]], wins: W01_WINS},
    {s: [32.85, 37.74], bands: [[3.7, C.roof], [12.8, C.darkBrick], [99, C.roof]], wins: W01_WINS},
    {s: [37.74, LEN], bands: [[3.7, C.roof], [12.8, C.brick], [99, C.roof]], wins: W01_WINS},
  ],
  extra: (b, F) => {
    // 134-138 heavy cornice + 2 box dormers (the Legerdump fascia is the tenant's: the live shop layer draws it)
    slab(b, F.f, 7.4, 13.25, 14.6, 0.28, 0.34, C.white, 0);
    boxDormer(b, F, 3.75, 13.9, 2.1, C.white, C.roof);
    boxDormer(b, F, 10.75, 13.9, 2.1, C.white, C.roof);
    // 126-132 cornice + twin pointed brick end gables + 2 pediment dormers (the Pets Place ochre fascia is the tenant's)
    slab(b, F.f, 23.85, 13.25, 17.5, 0.24, 0.3, C.white, 0);
    gableCrown(b, F, 17.25, 3.9, 13.5, 3.1, C.brick, C.white, C.roof, false, 0.18);
    gableCrown(b, F, 30.45, 3.9, 13.5, 3.1, C.brick, C.white, C.roof, false, 0.18);
    pedimentDormer(b, F, 21.65, 13.7, C.white, C.roof);
    pedimentDormer(b, F, 26.05, 13.7, C.white, C.roof);
    // 120-124 cornices + box dormers
    slab(b, F.f, 37.8, 12.85, 9.6, 0.24, 0.28, C.white, 0);
    boxDormer(b, F, 35.35, 13.55, 1.9, C.white, C.roof);
    boxDormer(b, F, 40.25, 13.55, 1.9, C.white, C.roof);
  },
};

export function buildKinkerstraat120_138(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {
    src, fronts: [W01], wall: C.brick, roof: C.roof, ledge: C.white, setbackAbove: 16.2,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    zoned: defaultRowZone(C.brick, C.frame, UPPER),
  });
}
