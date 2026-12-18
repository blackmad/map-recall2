import type {BuildingTools} from './cultural-builders';
import {slab, type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, retailBay, type Front, type P2, type Src, type Win} from './hand-block-kit';
import {blockedHead, defaultRowZone, pedimentDormer} from './kinkerstraat-row-kit';
import source from './kinkerstraat-376-380-footprints.json';

/**
 * Kinkerstraat 376-380 (3 contiguous BAG panden, 1902): 4-storey neo-renaissance red-brown brick trio just east of
 * Kinkerbrug (380 Yarnhugs dark ground, 378 De Kinker blue fascia, 376 Ria red-orange fascia) with white keystones,
 * continuous white cornice, and three matching pediment roof dormers.
 * Measured from Gemeente Amsterdam panoramas (CC BY 4.0, 2024-12-11; docs/images/kinkerstraat/kinker-376-380-sheet.jpg).
 */
const src = source as unknown as Src;
const C = {
  brick: 'brick', white: 'stone', frame: 'frame', dark: 'dark', roof: 'slate',
} as const satisfies Record<string, Col>;

const TWIN: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.white, cols: 2, bars: [1.3]};
const UPPER: [number, number][] = [[3.8, 5.8], [6.65, 8.6], [9.45, 11.4], [12.25, 14.15]];

const A: P2 = [-4.50, 9.40], B: P2 = [10.00, 3.93];
const LEN = Math.hypot(B[0] - A[0], B[1] - A[1]);
const U: P2 = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN];
const N: P2 = [-U[1], U[0]];

// three shopfronts: open retail bays the live shop layer fills (plan 2026-12-17)
const W01_WINS: Win[] = [
  retailBay(2.7, 4.1, [0.1, 3.1]),
  retailBay(7.9, 3.9, [0.1, 3.1]),
  retailBay(12.95, 3.9, [0.1, 3.1]),
];
const AXES = [1.0, 2.7, 4.4, 6.25, 7.9, 9.55, 11.3, 12.95, 14.6];
for (const s of AXES) {
  for (const y of UPPER) W01_WINS.push({s, w: 0.95, y, o: TWIN});
}

const W01: Front = {
  tag: 'w01-159', a: A, b: B, n: N,
  segs: [{s: [0, LEN], bands: [[3.5, C.roof], [15.4, C.brick], [99, C.roof]], wins: W01_WINS}],
  extra: (b, F) => {
    // (the coloured shop fascias of 378, blue De Kinker, and 376, red-orange Ria, are the tenants': the live shop layer
    // draws them in the open retail bays)
    // White blocked keystones on all 4 upper storeys
    for (const s of AXES) for (const y of UPPER) blockedHead(b, F, s, 0.95, y[1], C.white);
    // Heavy white cornice + three matching pediment dormers
    slab(b, F.f, LEN / 2, 15.45, LEN - 0.15, 0.3, 0.34, C.white, 0);
    pedimentDormer(b, F, 2.7, 15.55, C.white, C.roof);
    pedimentDormer(b, F, 7.9, 15.55, C.white, C.roof);
    pedimentDormer(b, F, 12.95, 15.55, C.white, C.roof);
  },
};

export function buildKinkerstraat376_380(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {
    src, fronts: [W01], wall: C.brick, roof: C.roof, ledge: C.white, setbackAbove: 18.0,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    zoned: defaultRowZone(C.brick, C.white, UPPER),
  });
}
