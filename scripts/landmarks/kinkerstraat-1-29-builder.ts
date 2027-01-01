import type {BuildingTools} from './cultural-builders';
import {slab, type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, door, retailBay, type Front, type P2, type Src, type Win} from './hand-block-kit';
import {blockedHead, defaultRowZone, gableCrown, pedimentDormer} from './kinkerstraat-row-kit';
import source from './kinkerstraat-1-29-footprints.json';

/**
 * Kinkerstraat 1-29 (11 contiguous BAG panden, 1888-1932): Orange Copy corner (1), 3-5 (7 Days red fascia),
 * 7-17 (Ashoka) long 1930s Amsterdam School brown-brick block with horizontal stone band, 19-23 tall ornate
 * neo-renaissance trio with white stone bands & wall dormers, and 25-29 lighter brick trio with white frieze panels.
 * Measured from Gemeente Amsterdam panoramas (CC BY 4.0, 2024-12-11; docs/images/kinkerstraat/kinker-1-29-sheet.jpg).
 */
const src = source as unknown as Src;
const C = {
  brick: 'brick', lightBrick: 'ochre', darkBrick: 'greyBrick',
  white: 'stone', frame: 'frame', dark: 'dark', roof: 'slate',
} as const satisfies Record<string, Col>;

const TWIN: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2, bars: [1.35]};
const MOD: OpenOpts = {depth: 0.18, edge: 0.06, bar: 0.04, frame: C.white, cols: 2, bars: [1.15]};
const UPPER: [number, number][] = [[4.3, 6.4], [7.25, 9.25], [10.15, 12.05]];
const ASH_Y: [number, number][] = [[4.25, 6.1], [7.0, 8.85], [9.75, 11.6], [12.5, 14.2]];

const A: P2 = [45.55, -26.46], B: P2 = [-39.60, 9.23];
const LEN = Math.hypot(B[0] - A[0], B[1] - A[1]);
const U: P2 = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN];
const N: P2 = [-U[1], U[0]];

const W01_WINS: Win[] = [
  // every ground storey is an ordinary shopfront: an open retail bay the live shop layer fills (plan 2026-12-17)
  // 1 Orange Copy (0..11)
  retailBay(5.5, 8.8, [0.1, 4.12]),
  // 3, 5a, 5b (11..15.62, 16.04..21.45, 21.45..27)
  retailBay(13.3, 3.3, [0.1, 4.12]),
  retailBay(18.75, 4.0, [0.1, 4.12]),
  retailBay(24.2, 4.2, [0.1, 4.12]),
  // 7-17 Ashoka (27..60.48)
  retailBay(33.5, 10.5, [0.1, 4.12]),
  retailBay(44.0, 8.5, [0.1, 4.12]),
  retailBay(54.0, 10.5, [0.1, 4.12]),
  // 19, 21, 23 (60.58..66.47, 66.99..70.71, 71.73..77.52)
  retailBay(63.5, 4.4, [0.1, 4.12]),
  // 21: the pand runs 66.47..71.73; the 2025 photo shows its stair door at the left (0.5..1.4 m) and the Salumeria's pui
  // from there to the party wall (David 2026-12-25: "why are these so narrow in the bay?"; it was a 2.6 m bay)
  door(67.1, 0.95, C.dark),
  retailBay(69.77, 3.69, [0.1, 4.12]),
  retailBay(74.6, 4.2, [0.1, 4.12]),
  // 25, 27, 29 (77.52..82.98, 82.98..88.51, 88.51..92.33)
  retailBay(80.25, 4.0, [0.1, 4.12]),
  retailBay(85.75, 4.0, [0.1, 4.12]),
  retailBay(90.4, 2.7, [0.1, 4.12]),
];

// 1 Orange Copy (4 axes, 3 upper floors)
for (const s of [1.6, 4.2, 6.8, 9.4]) {
  for (const y of UPPER) W01_WINS.push({s, w: 1.1, y, o: TWIN});
}
// 3-5 (3 axes per pand)
for (const s of [11.9, 13.3, 14.7, 17.1, 18.75, 20.4, 22.5, 24.2, 25.9]) {
  for (const y of UPPER) W01_WINS.push({s, w: 0.95, y, o: TWIN});
}
// 7-17 Ashoka (1930s horizontal block: 14 rhythmic axes across 4 upper storeys)
for (let k = 0; k < 14; k++) {
  const s = 28.4 + k * 2.36;
  for (const y of ASH_Y) W01_WINS.push({s, w: 1.25, y, o: MOD});
}
// 19-23 ornate neo-renaissance trio
const NEO_AXES = [61.7, 63.5, 65.3, 68.1, 69.6, 72.8, 74.6, 76.4];
for (const s of NEO_AXES) {
  for (const y of UPPER) W01_WINS.push({s, w: 1.0, y, o: TWIN});
}
// 25-29 lighter brick trio
for (const s of [78.6, 80.25, 81.9, 84.1, 85.75, 87.4, 89.5, 91.3]) {
  for (const y of UPPER) W01_WINS.push({s, w: 0.95, y, o: TWIN});
}

const W01: Front = {
  tag: 'w01-337', a: A, b: B, n: N,
  segs: [
    {s: [0, 11.0], bands: [[4.2, C.roof], [14.6, C.darkBrick], [99, C.roof]], wins: W01_WINS},
    {s: [11.0, 27.0], bands: [[4.2, C.roof], [13.5, C.brick], [99, C.roof]], wins: W01_WINS},
    {s: [27.0, 60.5], bands: [[4.2, C.roof], [15.2, C.darkBrick], [99, C.roof]], wins: W01_WINS},
    {s: [60.5, 66.6], bands: [[4.2, C.roof], [14.4, C.brick], [99, C.brick]], wins: W01_WINS},
    {s: [66.6, 77.52], bands: [[4.2, C.white], [14.4, C.brick], [99, C.brick]], wins: W01_WINS},
    {s: [77.52, LEN], bands: [[4.2, C.roof], [13.6, C.lightBrick], [99, C.roof]], wins: W01_WINS},
  ],
  extra: (b, F) => {
    // 1 cornice + 3-5 cornice & tall dormers (the 7 Days red fascia is the tenant's: the live shop layer draws it)
    slab(b, F.f, 5.5, 14.65, 10.8, 0.24, 0.3, C.white, 0);
    slab(b, F.f, 19.0, 13.55, 15.8, 0.26, 0.32, C.white, 0);
    pedimentDormer(b, F, 13.3, 13.85, C.white, C.roof);
    pedimentDormer(b, F, 18.75, 13.85, C.white, C.roof);
    pedimentDormer(b, F, 24.2, 13.85, C.white, C.roof);
    // 7-17 Ashoka white stone ledge, over the shop fronts, & crisp flat cornice
    slab(b, F.f, 43.75, 4.2, 33.3, 0.14, 0.14, C.white, 0);
    slab(b, F.f, 43.75, 15.22, 33.3, 0.22, 0.28, C.white, 0);
    // 19-23 white speklagen, blocked heads, cornices, and tall ornate gable dormers
    for (const y of [4.18, 7.12, 10.02]) slab(b, F.f, 69.0, y, 16.8, 0.12, 0.09, C.white, 0);
    for (const s of NEO_AXES) for (const y of UPPER) blockedHead(b, F, s, 1.0, y[1], C.white);
    slab(b, F.f, 69.0, 14.45, 16.8, 0.24, 0.3, C.white, 0);
    gableCrown(b, F, 63.5, 3.2, 14.7, 2.8, C.brick, C.white, C.roof, false, 0.16);
    gableCrown(b, F, 69.0, 3.0, 14.7, 2.8, C.brick, C.white, C.roof, false, 0.16);
    gableCrown(b, F, 74.6, 3.2, 14.7, 2.8, C.brick, C.white, C.roof, false, 0.16);
    // 25-29 white frieze band + cornice + pediment dormers
    slab(b, F.f, 84.9, 13.45, 14.6, 0.42, 0.28, C.white, 0);
    pedimentDormer(b, F, 80.25, 13.9, C.white, C.roof);
    pedimentDormer(b, F, 85.75, 13.9, C.white, C.roof);
    pedimentDormer(b, F, 90.4, 13.9, C.white, C.roof);
  },
};

export function buildKinkerstraat1_29(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {sidesFollowFront: true,
    src, fronts: [W01], wall: C.brick, roof: C.roof, ledge: C.white, setbackAbove: 17.5,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    zoned: defaultRowZone(C.brick, C.frame, UPPER),
  });
}
