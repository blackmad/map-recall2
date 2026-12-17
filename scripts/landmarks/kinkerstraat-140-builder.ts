import type {BuildingTools} from './cultural-builders';
import {slab, type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, retailBay, type Front, type P2, type Src, type Win} from './hand-block-kit';
import {boxDormer, defaultRowZone, groundSnapSrc} from './kinkerstraat-row-kit';
import source from './kinkerstraat-140-footprints.json';

/**
 * Kinkerstraat 140 (1895 corner building west of Bellamyplein): white-framed classical corner shopfront wrapping
 * Kinkerstraat and Bellamyplein, 3-axis brown-brick upper elevation with white cornice and mansard box dormer.
 * Measured from Gemeente Amsterdam panoramas (CC BY 4.0, 2025-06-30).
 */
const src = groundSnapSrc(source as unknown as Src);
const C = {
  brick: 'brick', white: 'stone', frame: 'frame', dark: 'dark', roof: 'slate',
} as const satisfies Record<string, Col>;

const TWIN: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2, bars: [1.35]};
const UPPER: [number, number][] = [[4.4, 6.5], [7.35, 9.35], [10.25, 12.15]];

// W01: Kinkerstraat front (7.02 m)
const A1: P2 = [-4.56, 5.09], B1: P2 = [1.90, 2.34];
const L1 = Math.hypot(B1[0] - A1[0], B1[1] - A1[1]);
const U1: P2 = [(B1[0] - A1[0]) / L1, (B1[1] - A1[1]) / L1];
const N1: P2 = [-U1[1], U1[0]];
// the corner shop: an open retail bay on each street inside the white classical pui frame, which stays (plan 2026-12-17)
const W01_WINS: Win[] = [retailBay(L1 / 2, 5.4, [0.1, 3.45])];
for (const s of [1.35, 3.5, 5.65]) {
  for (const y of UPPER) W01_WINS.push({s, w: 1.05, y, o: TWIN});
}

// W02: Bellamyplein east return (12.10 m)
const A2: P2 = [2.50, 0.96], B2: P2 = [-2.19, -10.20];
const L2 = Math.hypot(B2[0] - A2[0], B2[1] - A2[1]);
const U2: P2 = [(B2[0] - A2[0]) / L2, (B2[1] - A2[1]) / L2];
const N2: P2 = [-U2[1], U2[0]];
const W02_WINS: Win[] = [retailBay(3.8, 5.8, [0.1, 3.45])];
for (const s of [1.6, 3.8, 6.0, 9.8, 11.1]) {
  for (const y of UPPER) W02_WINS.push({s, w: 1.0, y, o: TWIN});
}

const W01: Front = {
  tag: 'w01-156', a: A1, b: B1, n: N1,
  segs: [{s: [0, L1], bands: [[3.85, C.white], [13.5, C.brick], [99, C.roof]], wins: W01_WINS}],
  extra: (b, F) => {
    slab(b, F.f, L1 / 2, 3.88, L1 - 0.1, 0.16, 0.16, C.white, 0);
    slab(b, F.f, L1 / 2, 13.55, L1 - 0.1, 0.24, 0.3, C.white, 0);
    boxDormer(b, F, L1 / 2, 14.1, 2.2, C.white, C.roof);
  },
};

const W02: Front = {
  tag: 'w02-67', a: A2, b: B2, n: N2,
  segs: [{s: [0, L2], bands: [[3.85, C.white], [13.5, C.brick], [99, C.roof]], wins: W02_WINS}],
  extra: (b, F) => {
    slab(b, F.f, L2 / 2, 3.88, L2 - 0.1, 0.16, 0.16, C.white, 0);
    slab(b, F.f, L2 / 2, 13.55, L2 - 0.1, 0.24, 0.3, C.white, 0);
  },
};

export function buildKinkerstraat140(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {
    src, fronts: [W01, W02], wall: C.brick, roof: C.roof, ledge: C.white, setbackAbove: 16.0,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    zoned: defaultRowZone(C.brick, C.frame, UPPER),
  });
}
