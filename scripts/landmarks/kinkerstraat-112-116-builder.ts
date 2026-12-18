import type {BuildingTools} from './cultural-builders';
import {slab, type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, retailBay, type Front, type P2, type Src, type Win} from './hand-block-kit';
import {boxDormer, defaultRowZone} from './kinkerstraat-row-kit';
import source from './kinkerstraat-112-116-footprints.json';

/**
 * Kinkerstraat 112-116 (2 contiguous BAG panden, 1908): Knip je Knap (116) and LOT61 Coffee Roasters (112-114) with
 * 4 storeys of white-sashed red-brown brick, straddling twin brick dormer tower, and moulded-brick corbelled east bay.
 * Measured from Gemeente Amsterdam panoramas (CC BY 4.0, 2024-12-11; docs/images/kinkerstraat/kinker-112-116-sheet.jpg).
 */
const src = source as unknown as Src;
const C = {
  brick: 'brick', darkBrick: 'greyBrick', white: 'stone', frame: 'frame', dark: 'dark', roof: 'slate',
} as const satisfies Record<string, Col>;

const TWIN: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.white, cols: 2, bars: [1.35]};
const UPPER: [number, number][] = [[3.2, 5.2], [6.05, 8.0], [8.85, 10.75], [11.6, 13.45]];

const A: P2 = [-5.69, 5.25], B: P2 = [9.15, -1.09];
const LEN = Math.hypot(B[0] - A[0], B[1] - A[1]);
const U: P2 = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN];
const N: P2 = [-U[1], U[0]];

// Knip je Knap and LOT61: open retail bays the live shop layer fills (plan 2026-12-17)
const W01_WINS: Win[] = [
  retailBay(2.5, 3.8, [0.1, 2.75]),
  retailBay(9.0, 6.4, [0.1, 2.75]),
  retailBay(14.5, 2.2, [0.1, 2.75]),
];
for (const s of [0.95, 2.55, 4.15, 6.2, 8.0, 9.8, 11.6]) {
  for (const y of UPPER) W01_WINS.push({s, w: 1.05, y, o: TWIN});
}

const W01: Front = {
  tag: 'w01-157', a: A, b: B, n: N,
  segs: [{s: [0, LEN], bands: [[2.9, C.roof], [13.95, C.brick], [99, C.roof]], wins: W01_WINS}],
  extra: (b, F) => {
    // Cornice ledge + straddling twin brick dormer tower over s 4.15 & 6.2
    slab(b, F.f, LEN / 2, 14.0, LEN - 0.15, 0.24, 0.3, C.white, 0);
    boxDormer(b, F, 5.15, 14.25, 3.4, C.brick, C.roof);
    // Moulded-brick corbelled ornament bay on east end of 112 (s 13.0..15.9)
    slab(b, F.f, 14.5, 5.8, 2.4, 5.6, 0.22, C.brick, 0);
    slab(b, F.f, 14.5, 11.2, 2.6, 1.1, 0.28, C.darkBrick, 0);
    slab(b, F.f, 14.5, 13.8, 1.4, 3.0, 0.45, C.brick, -0.05);
    slab(b, F.f, 14.5, 16.8, 1.5, 0.16, 0.52, C.white, -0.05);
  },
};

export function buildKinkerstraat112_116(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {
    src, fronts: [W01], wall: C.brick, roof: C.roof, ledge: C.white, setbackAbove: 16.5,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    zoned: defaultRowZone(C.brick, C.white, UPPER),
  });
}
