import type {BuildingTools} from './cultural-builders';
import {slab, type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, retailBay, shop, type Front, type P2, type Src, type Win} from './hand-block-kit';
import {blockedHead, defaultRowZone, groundSnapSrc, pedimentDormer} from './kinkerstraat-row-kit';
import source from './kinkerstraat-244-286-footprints.json';

/**
 * Kinkerstraat 244-286 (even side, 13 BAG panden, 91.75 m): brick-arched & plain-brick row (286-274), three pale-grey stucco
 * fronts (272-264), brick-arched row (262-250), and dark post-war Kruidvat block (244-248).
 * Measured from Gemeente Amsterdam panoramas (CC BY 4.0, 2024-12-11, 2025-06-30; docs/images/kinkerstraat/kinker-244-332-sheet.jpg).
 */
const src = groundSnapSrc(source as unknown as Src);
const C = {
  brick: 'brick', stucco: 'greyBrick', darkPost: 'ochre',
  white: 'stone', frame: 'frame', dark: 'dark', roof: 'slate',
} as const satisfies Record<string, Col>;

const TWIN: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2, bars: [1.3]};
const MOD: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2};
const UPPER_3: [number, number][] = [[4.3, 6.3], [7.25, 9.2], [10.15, 12.0]];

const A: P2 = [-29.79, 24.68], B: P2 = [55.86, -8.2];
const LEN = Math.hypot(B[0] - A[0], B[1] - A[1]);
const U: P2 = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN];
const N: P2 = [-U[1], U[0]];

// every ground-storey shopfront is an open retail bay the live shop layer fills (plan 2026-12-17)
const W01_WINS: Win[] = [];
const ARCH_AXES: number[] = [];

// Historic pands 286..250 (s 0..74.1):
const HIST_SPANS: [number, number, boolean][] = [
  [0.1, 8.2, true], [8.25, 12.3, true], [12.35, 16.4, true], [16.45, 20.5, false],
  [20.55, 28.85, false], [28.9, 32.9, false],
  [32.95, 37.05, false], [37.1, 41.15, false], [41.2, 45.25, false], // 3 pale stucco fronts
  [45.3, 49.25, false], [49.3, 57.4, false], [57.45, 74.1, true],
];
/** 278 (s 16.45) and 272 (s 28.9) are dwellings on the ground storey (BAG woonfunctie only, no live shop): glazed panes. */
const RESIDENTIAL_GROUND = new Set([16.45, 28.9]);
for (const [s0, s1, arched] of HIST_SPANS) {
  const w = s1 - s0;
  const subs = Math.max(1, Math.round(w / 6.0));
  for (let j = 0; j < subs; j++) {
    const s = s0 + (j + 0.5) * (w / subs), bw = Math.max(2.4, w / subs - 1.1);
    W01_WINS.push(RESIDENTIAL_GROUND.has(s0) ? shop(s, bw, [0.1, 3.25], C.dark) : retailBay(s, bw, [0.1, 3.25]));
  }
  const n = Math.max(2, Math.round(w / 2.05)), p = (w - 0.8) / n;
  for (let k = 0; k < n; k++) {
    const s = s0 + 0.4 + (k + 0.5) * p;
    if (arched) ARCH_AXES.push(s);
    for (const y of UPPER_3) W01_WINS.push({s, w: Math.min(1.0, p - 0.45), y, o: TWIN, across: true});
  }
}

// 244-248 dark post-war Kruidvat block (s 74.1..LEN); its red pui was Kruidvat's, now the tenant's: the live shop layer
// draws it in open retail bays (plan 2026-12-17) under a plain dark pui band
for (const s of [78.0, 83.2, 88.2]) W01_WINS.push(retailBay(s, 4.4, [0.1, 3.2]));
for (let k = 0; k < 6; k++) {
  const s = 75.7 + k * 2.9;
  for (const y of [[4.4, 6.1], [7.2, 8.9], [10.0, 11.7], [12.7, 14.3]] as [number, number][]) {
    W01_WINS.push({s, w: 1.75, y, o: MOD, across: true});
  }
}

const W01: Front = {
  tag: 'w01-159', a: A, b: B, n: N,
  segs: [
    {s: [0, 32.9], bands: [[3.6, C.roof], [12.8, C.brick], [99, C.white]], wins: W01_WINS},
    {s: [32.9, 45.25], bands: [[3.6, C.roof], [12.9, C.stucco], [99, C.white]], wins: W01_WINS},
    {s: [45.25, 74.1], bands: [[3.6, C.roof], [12.8, C.brick], [99, C.white]], wins: W01_WINS},
    {s: [74.1, LEN], bands: [[3.7, C.roof], [99, C.darkPost]], wins: W01_WINS},
  ],
  extra: (b, F) => {
    slab(b, F.f, 37.0, 13.45, 73.8, 0.26, 0.32, C.white, 0);
    // White sill/impost courses on 286-278 and 258-250
    for (const y of [4.2, 7.15, 10.05]) {
      slab(b, F.f, 8.2, y, 16.0, 0.12, 0.1, C.white, 0);
      slab(b, F.f, 65.7, y, 16.4, 0.12, 0.1, C.white, 0);
    }
    for (const s of ARCH_AXES) for (const y of UPPER_3) blockedHead(b, F, s, 1.0, y[1], C.white);
    for (let s = 3.5; s < 72.5; s += 5.4) pedimentDormer(b, F, s, 14.0, C.white, C.roof);
  },
};

export function buildKinkerstraat244_286(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {sidesFollowFront: true,
    src, fronts: [W01], wall: C.brick, roof: C.roof, ledge: C.white, setbackAbove: 15.6,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    zoned: defaultRowZone(C.brick, C.frame, UPPER_3),
  });
}
