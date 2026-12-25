import type {BuildingTools} from './cultural-builders';
import {slab, type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, retailBay, type Front, type P2, type Src, type Win} from './hand-block-kit';
import {blockedHead, defaultRowZone, gableCrown, groundSnapSrc, pedimentDormer} from './kinkerstraat-row-kit';
import source from './kinkerstraat-288-332-footprints.json';

/**
 * Kinkerstraat 288-332 (even side, 13 BAG panden, 95.32 m): brick-arched row (332-322), plain-brick (318-308), black-painted
 * 306, white-banded neo-renaissance (304-296), and olive-grey 1985 infill (288-292) with central gable dormer.
 * Measured from Gemeente Amsterdam panoramas (CC BY 4.0, 2024-12-11, 2025-06-30; docs/images/kinkerstraat/kinker-244-332-sheet.jpg).
 */
const src = groundSnapSrc(source as unknown as Src);
const C = {
  brick: 'brick', darkBrick: 'ochre', infill: 'greyBrick',
  white: 'stone', frame: 'frame', dark: 'dark', roof: 'slate',
} as const satisfies Record<string, Col>;

const TWIN: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2, bars: [1.3]};
const MOD: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2};
const UPPER_3: [number, number][] = [[4.3, 6.3], [7.25, 9.2], [10.15, 12.0]];

const A: P2 = [-42.99, 29.39], B: P2 = [45.92, -4.98];
const LEN = Math.hypot(B[0] - A[0], B[1] - A[1]);
const U: P2 = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN];
const N: P2 = [-U[1], U[0]];

// every ground-storey shopfront is an open retail bay the live shop layer fills (plan 2026-12-17)
const W01_WINS: Win[] = [];
const ARCH_AXES: number[] = [];

// 332-322 (s 0..30.15, brick-arched), 318-308 (30.15..58.35, plain), 306 (58.35..62.5, black), 304-296 (62.5..83.0, arched)
const HIST_SPANS: [number, number, boolean][] = [
  [0.2, 17.9, true], [17.95, 26.1, true], [26.15, 30.15, true],
  [30.2, 38.2, false], [38.25, 42.25, false], [42.3, 46.25, false], [46.3, 54.3, false], [54.35, 58.35, false],
  [58.4, 62.5, true], [62.55, 74.8, true], [74.85, 78.75, true], [78.8, 83.0, true],
];
for (const [s0, s1, arched] of HIST_SPANS) {
  const w = s1 - s0;
  const subs = Math.max(1, Math.round(w / 6.0));
  for (let j = 0; j < subs; j++) W01_WINS.push(retailBay(s0 + (j + 0.5) * (w / subs), Math.max(2.4, w / subs - 1.1), [0.1, 3.85]));
  const n = Math.max(2, Math.round(w / 2.05)), p = (w - 0.8) / n;
  for (let k = 0; k < n; k++) {
    const s = s0 + 0.4 + (k + 0.5) * p;
    if (arched) ARCH_AXES.push(s);
    for (const y of UPPER_3) W01_WINS.push({s, w: Math.min(1.0, p - 0.45), y, o: TWIN, across: true});
  }
}

// 288-292 olive-grey 1985 infill (s 83.0..95.32)
W01_WINS.push(retailBay(89.1, 10.6, [0.1, 3.85]));
for (const s of [85.2, 89.1, 93.1]) {
  for (const y of [[4.5, 6.4], [7.5, 9.4], [10.5, 12.4]] as [number, number][]) {
    W01_WINS.push({s, w: 2.5, y, o: MOD, across: true});
  }
}

const W01: Front = {
  tag: 'w02-159', a: A, b: B, n: N,
  segs: [
    {s: [0, 30.15], bands: [[4.0, C.roof], [12.75, C.brick], [99, C.white]], wins: W01_WINS},
    {s: [30.15, 58.35], bands: [[4.0, C.roof], [12.85, C.darkBrick], [99, C.white]], wins: W01_WINS},
    {s: [58.35, 62.5], bands: [[4.0, C.roof], [13.0, C.roof], [99, C.white]], wins: W01_WINS},
    {s: [62.5, 83.0], bands: [[4.0, C.roof], [12.75, C.brick], [99, C.white]], wins: W01_WINS},
    {s: [83.0, LEN], bands: [[4.0, C.roof], [99, C.infill]], wins: W01_WINS},
  ],
  extra: (b, F) => {
    slab(b, F.f, 41.5, 13.45, 82.8, 0.26, 0.32, C.white, 0);
    // White sill/impost courses on 332-322 and 304-296 (clear of window sill reveals)
    for (const y of [4.1, 7.05, 9.95]) {
      slab(b, F.f, 15.1, y, 29.8, 0.12, 0.1, C.white, 0);
      slab(b, F.f, 72.7, y, 20.2, 0.12, 0.1, C.white, 0);
    }
    for (const s of ARCH_AXES) for (const y of UPPER_3) blockedHead(b, F, s, 1.0, y[1], C.white);
    // Dormers along 332-296 + central gable on 288-292 infill
    for (let s = 3.2; s < 81.5; s += 5.4) pedimentDormer(b, F, s, 14.55, C.white, C.roof);
    gableCrown(b, F, 89.1, 3.8, 15.2, 2.4, C.infill, C.white, C.roof, false, 0.14);
  },
};

export function buildKinkerstraat288_332(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {
    src, fronts: [W01], wall: C.brick, roof: C.roof, ledge: C.brick, setbackAbove: 20,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    zoned: defaultRowZone(C.brick, C.frame, UPPER_3),
  });
}
