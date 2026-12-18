import type {BuildingTools} from './cultural-builders';
import {slab, type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, retailBay, shop, type Front, type P2, type Src, type Win} from './hand-block-kit';
import {balconette, boxDormer, defaultRowZone, gableCrown, groundSnapSrc} from './kinkerstraat-row-kit';
import source from './kinkerstraat-386-392-footprints.json';

/**
 * Kinkerstraat 386-392 (3 contiguous BAG panden, 1914): 390 red-fascia shopfront, 386-388 (Retro Witgoed) dark-brick
 * balcony row, and 392 Kostverlorenkade corner with stone plinth, dark-brick ground storey, stacked balconies, and
 * curved-shoulder gable parapet.
 * Measured from Gemeente Amsterdam panoramas (CC BY 4.0, 2024-12-11 & 2025-07-31).
 */
const src = groundSnapSrc(source as unknown as Src);
const C = {
  brick: 'brick', darkBrick: 'greyBrick', white: 'stone', frame: 'frame', dark: 'dark', roof: 'slate',
} as const satisfies Record<string, Col>;

const TWIN: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2, bars: [1.35]};
const REFORM: OpenOpts = {depth: 0.18, edge: 0.06, bar: 0.04, frame: C.white, cols: 2, bars: [1.45]};
const UPPER: [number, number][] = [[4.3, 6.4], [7.25, 9.25], [10.15, 12.1]];

// W01: 390 (0..3.79), 386-388 (3.79..14.20), 392 bevel (15.0..17.20)
const A1: P2 = [-11.68, 1.53], B1: P2 = [3.44, 9.73];
const L1 = Math.hypot(B1[0] - A1[0], B1[1] - A1[1]);
const U1: P2 = [(B1[0] - A1[0]) / L1, (B1[1] - A1[1]) / L1];
const N1: P2 = [-U1[1], U1[0]];

// 390 and 386-388: open retail bays the live shop layer fills (plan 2026-12-17; 390's red fascia is the tenant's, so it is
// no longer baked); 392's windows on its stone plinth are not shopfronts and keep their glass
const W01_WINS: Win[] = [
  retailBay(1.9, 2.7, [0.1, 3.3]),
  retailBay(6.4, 4.0, [0.1, 3.45]),
  retailBay(11.6, 4.0, [0.1, 3.45]),
  shop(16.1, 1.3, [0.85, 3.25], C.dark),
];
for (const s of [1.0, 2.8, 4.8, 6.4, 8.0, 9.6, 11.2, 12.8, 16.1]) {
  for (const y of UPPER) W01_WINS.push({s, w: 1.0, y, o: TWIN});
}

// W02: 392 south front facing Kostverlorenkade (11.65 m)
const A2: P2 = [3.44, 9.73], B2: P2 = [15.07, 10.47];
const L2 = Math.hypot(B2[0] - A2[0], B2[1] - A2[1]);
const U2: P2 = [(B2[0] - A2[0]) / L2, (B2[1] - A2[1]) / L2];
const N2: P2 = [-U2[1], U2[0]];
const W02_WINS: Win[] = [
  shop(2.3, 2.2, [0.85, 3.3], C.white),
  shop(5.7, 1.0, [0.85, 3.25], C.white),
  shop(8.0, 1.1, [0.85, 3.25], C.white),
  shop(10.15, 1.5, [0.85, 3.25], C.white),
];
for (const s of [1.3, 3.4, 5.65, 7.95, 10.2]) {
  for (const y of UPPER) W02_WINS.push({s, w: 1.2, y, o: REFORM});
}

const W01: Front = {
  tag: 'w01-211', a: A1, b: B1, n: N1,
  segs: [
    {s: [0, 3.79], bands: [[3.7, C.roof], [13.9, C.brick], [99, C.roof]], wins: W01_WINS},
    {s: [3.79, 14.2], bands: [[3.9, C.roof], [13.8, C.darkBrick], [99, C.roof]], wins: W01_WINS},
    {s: [15.0, L1], bands: [[0.8, C.white], [3.8, C.darkBrick], [14.4, C.brick], [99, C.brick]], wins: W01_WINS},
  ],
  extra: (b, F) => {
    slab(b, F.f, 1.9, 13.95, 3.7, 0.24, 0.3, C.white, 0);
    slab(b, F.f, 9.0, 13.85, 10.3, 0.24, 0.3, C.white, 0);
    for (const y of [4.2, 7.15, 10.05]) {
      balconette(b, F, 6.4, y, 1.5, C.white, C.roof);
      balconette(b, F, 11.2, y, 1.5, C.white, C.roof);
    }
    boxDormer(b, F, 6.4, 14.3, 2.0, C.white, C.roof);
    boxDormer(b, F, 11.2, 14.3, 2.0, C.white, C.roof);
  },
};

const W02: Front = {
  tag: 'w02-184', a: A2, b: B2, n: N2,
  segs: [{s: [0, L2], bands: [[0.8, C.white], [3.8, C.darkBrick], [14.2, C.brick], [99, C.brick]], wins: W02_WINS}],
  extra: (b, F) => {
    for (const y of [4.2, 7.15, 10.05]) balconette(b, F, 7.95, y, 1.85, C.white, C.roof);
    gableCrown(b, F, 7.95, 5.4, 14.4, 2.4, C.brick, C.white, C.roof, false, 0.18);
    slab(b, F.f, 2.4, 14.25, 4.6, 0.22, 0.24, C.white, 0);
  },
};

export function buildKinkerstraat386_392(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {
    src, fronts: [W01, W02], wall: C.brick, roof: C.roof, ledge: C.white, setbackAbove: 16.8,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    zoned: defaultRowZone(C.brick, C.frame, UPPER),
  });
}
