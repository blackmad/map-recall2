import type {BuildingTools} from './cultural-builders';
import {slab, type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, retailBay, shop, type Front, type P2, type Src, type Win} from './hand-block-kit';
import {blindCorner, blockedHead, boxDormer, defaultRowZone, groundSnapSrc, pedimentDormer} from './kinkerstraat-row-kit';
import source from './kinkerstraat-31-49-footprints.json';

/**
 * Kinkerstraat 31-49 (10 BAG panden, 1886-1890): black-painted corner 31, eight 1890s 3-axis plain-brick shopfronts (33-47)
 * with heavy cream cornices and white pediment dormers (box dormer on 33), and neo-renaissance corner 49 with white speklagen
 * and a centre brick wall dormer.
 * Measured from Gemeente Amsterdam panoramas (CC BY 4.0, 2024-12-11, 2025-07-03; docs/images/kinkerstraat/kinker-31-49-sheet.jpg).
 */
const src = groundSnapSrc(source as unknown as Src);
const C = {
  black: 'blue', // black-painted brick (material-slot-tags.ts)
  brick: 'brick', lightBrick: 'ochre', darkBrick: 'greyBrick',
  white: 'stone', frame: 'frame', dark: 'dark', roof: 'slate',
} as const satisfies Record<string, Col>;

const TWIN: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2, bars: [1.35]};
const UPPER: [number, number][] = [[4.35, 6.4], [7.35, 9.3], [10.25, 12.1]];

const A: P2 = [24.03, -17.0], B: P2 = [-28.98, 5.14];
const LEN = Math.hypot(B[0] - A[0], B[1] - A[1]);
const U: P2 = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN];
const N: P2 = [-U[1], U[0]];

// Pand centres & widths along W01 (s 0..57.45):
// 31 [0..5.2], 33 [5.2..10.7], 35 [10.7..16.7], 37 [16.7..22.9], 39 [22.9..28.7],
// 41 [28.7..34.7], 43 [34.7..40.4], 45 [40.4..46.7], 47 [46.7..53.0], 49 [53.0..57.45]
const PANDS: [number, number][] = [
  [0.2, 5.1], [5.2, 10.6], [10.7, 16.6], [16.7, 22.8], [22.9, 28.6],
  [28.7, 34.6], [34.7, 40.3], [40.4, 46.6], [46.7, 52.9], [53.0, 57.3],
];

/** 47 (0363100012161457): no live shop; its ground unit is lodging (BAG 47H logiesfunctie), not retail: glazed pane. */
const NOT_RETAIL_GROUND = new Set([8]);
const W01_WINS: Win[] = [];
const ALL_AXES: number[] = [];
PANDS.forEach(([s0, s1], i) => {
  const c = (s0 + s1) / 2, w = s1 - s0;
  // ordinary shopfronts: an open retail bay the live shop layer fills (plan 2026-12-17)
  W01_WINS.push(NOT_RETAIL_GROUND.has(i) ? shop(c, Math.max(2.6, w - 1.1), [0.1, 3.25], C.dark) : retailBay(c, Math.max(2.6, w - 1.1), [0.1, 3.25]));
  const n = i === 0 ? 2 : 3;
  const pitch = (w - 1.0) / n;
  for (let k = 0; k < n; k++) {
    const s = s0 + 0.5 + (k + 0.5) * pitch;
    ALL_AXES.push(s);
    for (const y of UPPER) W01_WINS.push({s, w: Math.min(1.05, pitch - 0.55), y, o: TWIN, across: true});
  }
});

const W01: Front = {
  tag: 'w01-337', a: A, b: B, n: N,
  segs: [
    {s: [0, 5.15], bands: [[3.6, C.roof], [13.0, C.black], [99, C.white]], wins: W01_WINS},
    {s: [5.15, 16.65], bands: [[3.6, C.roof], [12.9, C.darkBrick], [99, C.white]], wins: W01_WINS},
    {s: [16.65, 40.35], bands: [[3.6, C.roof], [12.9, C.brick], [99, C.white]], wins: W01_WINS},
    {s: [40.35, LEN], bands: [[3.6, C.roof], [12.9, C.lightBrick], [99, C.white]], wins: W01_WINS},
  ],
  extra: (b, F) => {
    // Heavy cream cornice ledge across the entire row
    slab(b, F.f, LEN / 2, 13.75, LEN - 0.2, 0.28, 0.34, C.white, 0);
    // Blocked white heads on corner 31 and neo-renaissance 49
    for (const s of ALL_AXES) {
      if (s < 5.2 || s > 52.8) for (const y of UPPER) blockedHead(b, F, s, 1.0, y[1], C.white);
    }
    // White speklagen on neo-renaissance corner 49
    for (const y of [4.22, 7.22, 10.12]) slab(b, F.f, 55.2, y, 4.4, 0.12, 0.1, C.white, 0);
    // Box dormer on 33, white pediment dormers on 35-47, brick wall dormer on 49
    boxDormer(b, F, 7.9, 14.1, 2.0, C.white, C.roof);
    for (let i = 2; i <= 8; i++) pedimentDormer(b, F, (PANDS[i][0] + PANDS[i][1]) / 2, 14.1, C.white, C.roof);
    boxDormer(b, F, 55.2, 14.0, 2.2, C.lightBrick, C.roof);
  },
};

/**
 * The party wall between 31 and 33 (3DBAG gives pand 33 a full-height wall on it, 11.3 m long): coincident with 31's own,
 * so its row-zone windows were always buried; 31's open retail bay now runs 4 m in beside it, and its lining would stand in
 * front of them. Plain brick.
 */
const isParty31_33 = (g: {cx: number; cz: number; len: number}) => Math.hypot(g.cx - 21.45, g.cz + 9.77) < 0.6 && Math.abs(g.len - 11.34) < 0.3;

export function buildKinkerstraat31_49(_w: number, _d: number, b: BuildingTools) {
  const rowZone = defaultRowZone(C.brick, C.frame, UPPER);
  buildHandBlock(b, {sidesFollowFront: true,
    src, fronts: [W01], wall: C.brick, roof: C.roof, ledge: C.white, setbackAbove: 14.6,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    zoned: g => (isParty31_33(g) ? {bands: [[99, C.brick]], rows: []} : blindCorner(rowZone(g)!, g, {corner: A, axes: 4, blind: 2, upperYs: UPPER})),
  });
}
