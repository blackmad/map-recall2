import type {BuildingTools} from './cultural-builders';
import {slab, type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, retailBay, type Front, type P2, type Src, type Win} from './hand-block-kit';
import {blockedHead, boxDormer, defaultRowZone, gableCrown, groundSnapSrc} from './kinkerstraat-row-kit';
import source from './kinkerstraat-186-202-footprints.json';

/**
 * Kinkerstraat 186-202 (6 contiguous BAG panden, 1892-1896): neo-renaissance 200-202, 192-198 (McDonald's) with
 * white speklagen and brick roof dormers, dark-brick 188, bell-gable 186, and steep olive-brick gable Ten Katestraat 4.
 * Measured from Gemeente Amsterdam panoramas (CC BY 4.0, 2024-12-11; docs/images/kinkerstraat/kinker-186-202-sheet.jpg).
 */
const src = groundSnapSrc(source as unknown as Src);
const C = {
  brick: 'brick', lightBrick: 'ochre', darkBrick: 'greyBrick',
  white: 'stone', frame: 'frame', dark: 'dark', roof: 'slate',
} as const satisfies Record<string, Col>;

const TWIN: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2, bars: [1.35]};
const UPPER: [number, number][] = [[4.45, 6.55], [7.45, 9.45], [10.45, 12.35]];

const A: P2 = [-18.94, 15.70], B: P2 = [24.21, -0.87];
const LEN = Math.hypot(B[0] - A[0], B[1] - A[1]);
const U: P2 = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN];
const N: P2 = [-U[1], U[0]];

// the shopfronts are open retail bays the live shop layer fills (plan 2026-12-17)
const W01_WINS: Win[] = [
  retailBay(2.05, 3.0, [0.1, 3.75]),
  retailBay(6.05, 2.8, [0.1, 3.75]),
  retailBay(10.3, 3.5, [0.1, 3.75]),
  retailBay(16.0, 5.6, [0.1, 3.75]),
  retailBay(23.6, 3.0, [0.1, 3.75]),
  retailBay(29.55, 6.2, [0.1, 3.75]),
  retailBay(36.9, 5.4, [0.1, 3.75]),
  retailBay(42.1, 2.5, [0.1, 3.75]),
];

const AXES = [
  1.15, 2.95, 5.15, 6.95,
  9.2, 11.4, 13.6, 15.8, 18.0, 20.2, 22.4, 24.6,
  26.7, 28.65, 30.6, 32.5,
  34.7, 36.9, 39.1,
  41.8, 44.65,
];
for (const s of AXES) {
  for (const y of UPPER) W01_WINS.push({s, w: 1.05, y, o: TWIN});
}

const W01: Front = {
  tag: 'w01-158', a: A, b: B, n: N,
  segs: [
    {s: [0, 25.62], bands: [[4.0, C.roof], [14.0, C.brick], [99, C.roof]], wins: W01_WINS},
    {s: [25.62, 33.49], bands: [[4.1, C.roof], [14.2, C.darkBrick], [99, C.roof]], wins: W01_WINS},
    {s: [33.49, 40.3], bands: [[4.1, C.roof], [14.2, C.brick], [99, C.brick]], wins: W01_WINS},
    {s: [40.3, LEN], bands: [[4.3, C.roof], [14.8, C.lightBrick], [99, C.lightBrick]], wins: W01_WINS},
  ],
  extra: (b, F) => {
    slab(b, F.f, 12.8, 14.05, 25.4, 0.24, 0.3, C.white, 0);
    slab(b, F.f, 29.55, 14.25, 7.7, 0.24, 0.3, C.white, 0);
    slab(b, F.f, 36.9, 14.25, 6.7, 0.24, 0.3, C.white, 0);
    // White speklagen & blocked heads on neo-renaissance 202-192 (0..25.6)
    for (const y of [4.32, 7.32, 10.32]) slab(b, F.f, 12.8, y, 25.2, 0.12, 0.09, C.white, 0);
    for (const s of AXES) {
      if (s < 25.6) for (const y of UPPER) blockedHead(b, F, s, 1.05, y[1], C.white);
    }
    // Roof silhouettes
    gableCrown(b, F, 2.05, 3.4, 14.35, 2.6, C.brick, C.white, C.roof, false, 0.16);
    gableCrown(b, F, 6.05, 3.4, 14.35, 2.6, C.brick, C.white, C.roof, false, 0.16);
    boxDormer(b, F, 13.5, 14.35, 3.4, C.brick, C.roof);
    boxDormer(b, F, 19.1, 14.35, 2.0, C.brick, C.roof);
    boxDormer(b, F, 23.5, 14.35, 2.0, C.brick, C.roof);
    boxDormer(b, F, 27.7, 14.55, 1.8, C.white, C.roof);
    boxDormer(b, F, 31.5, 14.55, 1.8, C.white, C.roof);
    gableCrown(b, F, 36.9, 4.6, 14.5, 3.0, C.brick, C.white, C.roof, false, 0.18);
    gableCrown(b, F, 43.25, 5.2, 15.0, 3.6, C.lightBrick, C.white, C.roof, false, 0.18);
  },
};

export function buildKinkerstraat186_202(_w: number, _d: number, b: BuildingTools) {
  const baseZone = defaultRowZone(C.brick, C.frame, UPPER);
  buildHandBlock(b, {sidesFollowFront: true,
    src, fronts: [W01], wall: C.brick, roof: C.roof, ledge: C.white, setbackAbove: 17.5,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    zoned: w => (Math.hypot(w.cx - 14.5, w.cz + 4.1) < 2.2 ? {bands: [[99, C.brick]], rows: []} : baseZone(w)),
  });
}
