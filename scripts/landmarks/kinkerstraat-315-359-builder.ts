import type {BuildingTools} from './cultural-builders';
import {balcony, slab, type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, retailBay, shop, type Front, type P2, type Src, type Win} from './hand-block-kit';
import {balconette, defaultRowZone, gableCrown, groundSnapSrc, pedimentDormer} from './kinkerstraat-row-kit';
import source from './kinkerstraat-315-359-footprints.json';

/**
 * Kinkerstraat 315-359 (19 BAG panden, 117.41 m): 1985 Bestseller curved-balcony corner (315-319) + 18-pand 1902 dark-brick
 * balcony-axis commercial row (321-359) with centre balconettes, pointed/pair gables, and roof dormers.
 * Measured from Gemeente Amsterdam panoramas (CC BY 4.0, 2024-12-11, 2025-07-31; docs/images/kinkerstraat/kinker-315-359-sheet.jpg).
 */
const src = groundSnapSrc(source as unknown as Src);
const C = {
  brick: 'brick', corner: 'greyBrick', white: 'stone', conc: 'concrete',
  frame: 'frame', dark: 'dark', roof: 'slate',
} as const satisfies Record<string, Col>;

const TWIN: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2, bars: [1.3]};
const MOD: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2};
const UPPER_HIST: [number, number][] = [[4.3, 6.35], [7.3, 9.25], [10.2, 12.05]];
const UPPER_CORNER: [number, number][] = [[4.4, 6.0], [7.1, 8.7], [9.8, 11.4], [12.5, 14.1]];

const A: P2 = [61.36, -31.93], B: P2 = [-48.35, 9.87];
const LEN = Math.hypot(B[0] - A[0], B[1] - A[1]);
const U: P2 = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN];
const N: P2 = [-U[1], U[0]];

// 18 historic pands (321..359) starting at s = 21.0
const HIST_PANDS: [number, number, 'point' | 'step' | 'dormer'][] = [
  [21.0, 27.1, 'dormer'],   // 321
  [27.15, 31.1, 'point'],   // 323
  [31.15, 36.0, 'dormer'],  // 325
  [36.05, 50.0, 'step'],    // 327-331 (wide 3-module, tall gable on right)
  [50.05, 54.2, 'point'],   // 333
  [54.25, 59.1, 'dormer'],  // 335
  [59.15, 64.0, 'dormer'],  // 337
  [64.05, 68.9, 'dormer'],  // 339
  [68.95, 73.8, 'dormer'],  // 341
  [73.85, 77.95, 'point'],  // 343
  [78.0, 82.15, 'point'],   // 345
  [82.2, 87.05, 'dormer'],  // 347
  [87.1, 91.95, 'dormer'],  // 349
  [92.0, 96.85, 'dormer'],  // 351
  [96.9, 101.2, 'point'],   // 353
  [101.25, 106.8, 'dormer'],// 355
  [106.85, 112.6, 'dormer'],// 357
  [112.65, 117.3, 'dormer'],// 359
];

// every ground-storey shopfront is an open retail bay the live shop layer fills (plan 2026-12-17)
const W01_WINS: Win[] = [];
const BALC_AXES: number[] = [];

// Bestseller corner (315-319, s 0..21.0)
for (const [s, w] of [[3.18, 5.45], [9.5, 4.8], [15.5, 4.8]]) W01_WINS.push(retailBay(s, w, [0.1, 3.3])); // first bay: 2025 photo glass from 0.45
for (const s of [2.5, 6.0, 9.5, 13.0, 17.5]) {
  for (const y of UPPER_CORNER) W01_WINS.push({s, w: s > 15 ? 2.8 : 1.9, y, o: MOD, across: true});
}

// Historic 1902 balcony-axis row (321-359)
for (const [s0, s1] of HIST_PANDS) {
  const w = s1 - s0, c = (s0 + s1) / 2;
  if (w > 10) {
    // 327-331 wide 3-module pand
    W01_WINS.push(retailBay(s0 + 3.5, 5.2, [0.1, 3.25]));
    W01_WINS.push(retailBay(s0 + 10.5, 5.2, [0.1, 3.25]));
    for (let k = 0; k < 8; k++) {
      const s = s0 + 0.9 + k * 1.75;
      for (const y of UPPER_HIST) W01_WINS.push({s, w: 1.0, y, o: TWIN, across: true});
    }
    BALC_AXES.push(s0 + 4.4, s0 + 11.4);
  } else {
    // 357 (s 106.85, 0363100012236481) is a dwelling on the ground storey (BAG woonfunctie only, no live shop): glazed pane
    W01_WINS.push(s0 === 106.85 ? shop(c, Math.max(2.4, w - 1.0), [0.1, 3.25], C.dark) : retailBay(c, Math.max(2.4, w - 1.0), [0.1, 3.25]));
    const n = w > 4.6 ? 3 : 2;
    const pitch = (w - 0.8) / n;
    for (let k = 0; k < n; k++) {
      const s = s0 + 0.4 + (k + 0.5) * pitch;
      for (const y of UPPER_HIST) W01_WINS.push({s, w: Math.min(1.0, pitch - 0.45), y, o: TWIN, across: true});
    }
    BALC_AXES.push(c);
  }
}

const W01: Front = {
  tag: 'w01-339', a: A, b: B, n: N,
  segs: [
    {s: [0, 21.0], bands: [[3.65, C.conc], [99, C.corner]], wins: W01_WINS},
    {s: [21.0, LEN], bands: [[3.6, C.roof], [13.0, C.brick], [99, C.brick]], wins: W01_WINS},
  ],
  extra: (b, F) => {
    // Bestseller corner concrete lintel & stacked curved balconies at s 15.2..19.8
    slab(b, F.f, 10.5, 3.55, 20.8, 0.35, 0.25, C.conc, 0);
    for (const y of [6.75, 9.45, 12.15]) {
      balcony(b, F, 15.3, 4.4, 1.35, y, {rLeft: 1.2, rRight: 1.2, slabT: 0.2, railH: 0.9, slab: C.conc, rail: C.conc});
    }
    // Historic 1902 cornice & centre balconette stacks
    slab(b, F.f, (21.0 + LEN) / 2, 13.25, LEN - 21.2, 0.26, 0.32, C.white, 0);
    for (const s of BALC_AXES) for (const y of [4.3, 7.3, 10.2]) balconette(b, F, s, y, 1.25, C.white, C.roof);
    // Pointed gables, stepped central gable (327-331), and dormers
    for (const [s0, s1, crown] of HIST_PANDS) {
      const c = (s0 + s1) / 2;
      if (crown === 'step') {
        gableCrown(b, F, s1 - 2.3, 4.4, 13.4, 3.4, C.brick, C.white, C.roof, true);
        pedimentDormer(b, F, s0 + 3.2, 14.35, C.white, C.roof);
      } else if (crown === 'point') {
        gableCrown(b, F, c, Math.min(4.2, s1 - s0 - 0.2), 13.4, 3.1, C.brick, C.white, C.roof, false);
      } else {
        pedimentDormer(b, F, c, 14.35, C.white, C.roof);
      }
    }
  },
};

export function buildKinkerstraat315_359(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {sidesFollowFront: true,
    src, fronts: [W01], wall: C.brick, roof: C.roof, ledge: C.white, setbackAbove: 15.6,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    zoned: defaultRowZone(C.brick, C.frame, UPPER_HIST),
  });
}
