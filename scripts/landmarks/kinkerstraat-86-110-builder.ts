import type {BuildingTools} from './cultural-builders';
import {slab, type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, retailBay, type Front, type P2, type Src, type Win} from './hand-block-kit';
import {blockedHead, defaultRowZone, pedimentDormer} from './kinkerstraat-row-kit';
import source from './kinkerstraat-86-110-footprints.json';

/**
 * Kinkerstraat 86-110 (10 contiguous BAG panden, 1889-1892): warm red-brown brick historic shopfront row
 * (Coffee Room, Camino Taqueria, Swiss Juwelier, SuperBra, Corner Inn) with white head blocks, heavy cornice,
 * and 10 rhythmic pediment dormers.
 * Measured from Gemeente Amsterdam panoramas (CC BY 4.0, 2024-11-29; docs/images/kinkerstraat/kinker-86-110-sheet.jpg).
 */
const src = source as unknown as Src;
const C = {
  brick: 'brick', lightBrick: 'ochre', darkBrick: 'greyBrick',
  white: 'stone', frame: 'frame', dark: 'dark', roof: 'slate',
} as const satisfies Record<string, Col>;

const TWIN: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2, bars: [1.35]};
const UPPER: [number, number][] = [[4.3, 6.4], [7.25, 9.25], [10.15, 12.1]];

const A: P2 = [-22.68, 20.04], B: P2 = [30.77, -4.66];
const LEN = Math.hypot(B[0] - A[0], B[1] - A[1]);
const U: P2 = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN];
const N: P2 = [-U[1], U[0]];

const PANDS: [number, number][] = [
  [0, 4.43], [5.2, 14.03], [14.03, 18.85], [18.85, 23.11], [23.11, 27.33],
  [27.76, 33.34], [33.34, 38.33], [38.33, 46.99], [46.99, 51.18], [51.18, 58.88],
];

const W01_WINS: Win[] = [];
const ALL_AXES: number[] = [];
PANDS.forEach(([s0, s1]) => {
  const w = s1 - s0, c = (s0 + s1) / 2;
  // every ground storey here is an ordinary shopfront: an open retail bay the live shop layer fills (plan 2026-12-17)
  W01_WINS.push(retailBay(c, Math.max(2.6, w - 1.1), [0.1, 4.05]));
  const n = w > 7.5 ? 5 : w > 5.8 ? 4 : 3;
  const pitch = (w - 0.8) / n;
  for (let k = 0; k < n; k++) {
    const s = s0 + 0.4 + (k + 0.5) * pitch;
    ALL_AXES.push(s);
    for (const y of UPPER) W01_WINS.push({s, w: Math.min(1.0, pitch - 0.46), y, o: TWIN});
  }
});

const W01: Front = {
  tag: 'w01-155', a: A, b: B, n: N,
  segs: [
    {s: [0, 23.11], bands: [[4.15, C.roof], [14.0, C.brick], [99, C.roof]], wins: W01_WINS},
    {s: [23.11, 27.5], bands: [[4.15, C.white], [14.0, C.lightBrick], [99, C.roof]], wins: W01_WINS},
    {s: [27.5, 51.18], bands: [[4.15, C.roof], [14.0, C.brick], [99, C.roof]], wins: W01_WINS},
    {s: [51.18, LEN], bands: [[4.15, C.white], [14.0, C.lightBrick], [99, C.roof]], wins: W01_WINS},
  ],
  extra: (b, F) => {
    slab(b, F.f, LEN / 2, 14.05, LEN - 0.2, 0.26, 0.32, C.white, 0);
    for (const y of [4.18, 7.12, 10.02]) slab(b, F.f, LEN / 2, y, LEN - 0.4, 0.1, 0.08, C.white, 0);
    for (const s of ALL_AXES) for (const y of UPPER) blockedHead(b, F, s, 0.95, y[1], C.white);
    for (const [s0, s1] of PANDS) {
      if (s1 - s0 > 7.5) {
        pedimentDormer(b, F, s0 + (s1 - s0) * 0.3, 14.35, C.white, C.roof);
        pedimentDormer(b, F, s0 + (s1 - s0) * 0.7, 14.35, C.white, C.roof);
      } else {
        pedimentDormer(b, F, (s0 + s1) / 2, 14.35, C.white, C.roof);
      }
    }
  },
};

export function buildKinkerstraat86_110(_w: number, _d: number, b: BuildingTools) {
  const baseZone = defaultRowZone(C.brick, C.frame, UPPER);
  buildHandBlock(b, {sidesFollowFront: true,
    src, fronts: [W01], wall: C.brick, roof: C.roof, ledge: C.white, setbackAbove: 17.0,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    zoned: w => (Math.hypot(w.cx - 3.1, w.cz + 4.0) < 2.5 ? {bands: [[99, C.brick]], rows: []} : baseZone(w)),
  });
}
