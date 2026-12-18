import type {BuildingTools} from './cultural-builders';
import {slab, type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, retailBay, type Front, type P2, type Src, type Win} from './hand-block-kit';
import {balconette, blockedHead, defaultRowZone, gableCrown, groundSnapSrc, pedimentDormer} from './kinkerstraat-row-kit';
import source from './kinkerstraat-334-374-footprints.json';

/**
 * Kinkerstraat 334-374 (even side, 18 BAG panden, 99.49 m): 6 plain-brick 4-storey fronts (374-364), 10 1902 balcony-axis
 * fronts (362-344, with tall stepped/curved gables at 362 and 352-344), and 2 wide brick-arched fronts (342-334) with white
 * courses, blocked heads, and frieze cornices.
 * Measured from Gemeente Amsterdam panoramas (CC BY 4.0, 2024-12-11, 2025-10-01; docs/images/kinkerstraat/kinker-334-374-sheet.jpg).
 */
const src = groundSnapSrc(source as unknown as Src);
const C = {
  brick: 'brick', darkBrick: 'ochre', white: 'stone', frame: 'frame', dark: 'dark', roof: 'slate',
} as const satisfies Record<string, Col>;

const TWIN: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2, bars: [1.3]};
const UPPER_3: [number, number][] = [[4.3, 6.3], [7.25, 9.2], [10.15, 12.0]];

const A: P2 = [-40.38, 22.75], B: P2 = [52.61, -12.63];
const LEN = Math.hypot(B[0] - A[0], B[1] - A[1]);
const U: P2 = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN];
const N: P2 = [-U[1], U[0]];

// 18 pands left->right (374 down to 334):
const PANDS: [number, number, 'plain' | 'balc-dormer' | 'balc-gable' | 'arched'][] = [
  [0.0, 5.4, 'plain'], [5.4, 10.4, 'plain'], [10.4, 15.3, 'plain'],
  [15.3, 20.1, 'plain'], [20.1, 24.9, 'plain'], [24.9, 30.1, 'plain'],
  [30.1, 35.1, 'balc-gable'], [35.1, 40.15, 'balc-dormer'], [40.15, 44.95, 'balc-dormer'],
  [44.95, 49.95, 'balc-dormer'], [49.95, 54.9, 'balc-dormer'],
  [54.9, 59.95, 'balc-gable'], [59.95, 65.05, 'balc-gable'], [65.05, 69.8, 'balc-gable'],
  [69.8, 74.9, 'balc-gable'], [74.9, 79.65, 'balc-gable'],
  [79.65, 91.95, 'arched'], [91.95, LEN, 'arched'],
];

// every ground-storey shopfront is an open retail bay the live shop layer fills (plan 2026-12-17)
const W01_WINS: Win[] = [];
const BALC_AXES: number[] = [];
const ARCH_AXES: number[] = [];

for (const [s0, s1, kind] of PANDS) {
  const w = s1 - s0, c = (s0 + s1) / 2;
  if (kind === 'arched') {
    const subs = w > 10 ? 2 : 1;
    for (let j = 0; j < subs; j++) W01_WINS.push(retailBay(s0 + (j + 0.5) * (w / subs), w / subs - 1.2, [0.1, 3.25]));
    const n = Math.round(w / 2.0), p = (w - 0.8) / n;
    for (let k = 0; k < n; k++) {
      const s = s0 + 0.4 + (k + 0.5) * p;
      ARCH_AXES.push(s);
      for (const y of UPPER_3) W01_WINS.push({s, w: Math.min(1.0, p - 0.5), y, o: TWIN, across: true});
    }
  } else {
    W01_WINS.push(retailBay(c, Math.max(2.6, w - 1.0), [0.1, 3.25]));
    const n = 3, p = (w - 0.8) / n;
    for (let k = 0; k < n; k++) {
      const s = s0 + 0.4 + (k + 0.5) * p;
      for (const y of UPPER_3) W01_WINS.push({s, w: Math.min(0.95, p - 0.4), y, o: TWIN, across: true});
    }
    if (kind === 'balc-dormer' || kind === 'balc-gable') BALC_AXES.push(c);
  }
}

const W01: Front = {
  tag: 'w01-159', a: A, b: B, n: N,
  segs: [
    {s: [0, 30.1], bands: [[3.6, C.roof], [12.9, C.brick], [99, C.white]], wins: W01_WINS},
    {s: [30.1, 79.65], bands: [[3.6, C.roof], [12.9, C.darkBrick], [99, C.darkBrick]], wins: W01_WINS},
    {s: [79.65, LEN], bands: [[3.6, C.roof], [12.7, C.brick], [99, C.white]], wins: W01_WINS},
  ],
  extra: (b, F) => {
    slab(b, F.f, LEN / 2, 13.45, LEN - 0.2, 0.26, 0.32, C.white, 0);
    // Balconettes on 344-362
    for (const s of BALC_AXES) for (const y of [4.3, 7.25, 10.15]) balconette(b, F, s, y, 1.2, C.white, C.roof);
    // White sill/impost courses & blocked heads on 334-342
    for (const y of [4.2, 7.15, 10.05]) slab(b, F.f, 89.6, y, 19.6, 0.12, 0.1, C.white, 0);
    for (const s of ARCH_AXES) for (const y of UPPER_3) blockedHead(b, F, s, 1.0, y[1], C.white);
    // Crowns: dormers on plain & balc-dormer, tall stepped gables on balc-gable, dormers on arched
    for (const [s0, s1, kind] of PANDS) {
      const c = (s0 + s1) / 2;
      if (kind === 'balc-gable') {
        const tall = s0 > 64 && s0 < 66; // 350 tallest stepped gable
        gableCrown(b, F, c, Math.min(4.4, s1 - s0 - 0.2), 14.4, tall ? 3.8 : 2.9, C.darkBrick, C.white, C.roof, true, 0.14);
      } else if (kind === 'arched') {
        const subs = s1 - s0 > 10 ? 3 : 2;
        for (let j = 0; j < subs; j++) pedimentDormer(b, F, s0 + (j + 0.5) * ((s1 - s0) / subs), 14.35, C.white, C.roof);
      } else {
        pedimentDormer(b, F, c, 14.35, C.white, C.roof);
      }
    }
  },
};

export function buildKinkerstraat334_374(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {
    src, fronts: [W01], wall: C.brick, roof: C.roof, ledge: C.white, setbackAbove: 15.6,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    zoned: defaultRowZone(C.brick, C.frame, UPPER_3),
  });
}
