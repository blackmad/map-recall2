import type {BuildingTools} from './cultural-builders';
import {slab, type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, retailBay, type Front, type P2, type Src, type Win} from './hand-block-kit';
import {defaultRowZone, groundSnapSrc} from './kinkerstraat-row-kit';
import source from './kinkerstraat-182-184-footprints.json';

/**
 * Kinkerstraat 182-184 (2 contiguous BAG panden, 1958): modernist grey-olive brick corner block east of Ten Katestraat
 * (Geldmaat & Kema Vlees) with continuous glazed-balustrade gallery fascia, red Kema Vlees fascia, deep recessed loggia
 * stack on 184, crisp concrete stringcourses, and top-storey square lights.
 * Measured from Gemeente Amsterdam panoramas (CC BY 4.0, 2024-12-11; docs/images/kinkerstraat/kinker-182-184-sheet.jpg).
 */
const src = groundSnapSrc(source as unknown as Src);
const C = {
  darkBrick: 'greyBrick', white: 'stone', frame: 'frame', dark: 'dark', roof: 'slate',
} as const satisfies Record<string, Col>;

const MOD: OpenOpts = {depth: 0.18, edge: 0.06, bar: 0.04, frame: C.white, cols: 2, bars: [1.1]};
const SQ: OpenOpts = {depth: 0.18, edge: 0.06, bar: 0.04, frame: C.white, cols: 1};
const MOD_UPPER: [number, number][] = [[4.6, 6.6], [7.5, 9.5], [10.4, 12.4]];

const A: P2 = [-2.19, 10.54], B: P2 = [8.87, 5.78];
const LEN = Math.hypot(B[0] - A[0], B[1] - A[1]);
const U: P2 = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN];
const N: P2 = [-U[1], U[0]];

// Geldmaat and Kema Vlees: open retail bays the live shop layer fills (plan 2026-12-17); Kema Vlees's red fascia is the
// tenant's, so it is no longer baked; the gallery fascia above stays
const W01_WINS: Win[] = [
  retailBay(3.05, 4.8, [0.1, 3.1]),
  retailBay(9.1, 4.8, [0.1, 3.1]),
];
for (const y of MOD_UPPER) {
  W01_WINS.push({s: 1.9, w: 2.3, y, o: {...MOD, depth: 0.45, cols: 3}});
  W01_WINS.push({s: 4.8, w: 1.35, y, o: MOD});
  for (const s of [7.25, 9.1, 10.95]) W01_WINS.push({s, w: 1.15, y, o: MOD});
}
for (const s of [1.1, 2.7, 4.8, 7.25, 9.1, 10.95]) {
  W01_WINS.push({s, w: 1.05, y: [13.3, 14.65], o: SQ});
}

const W01: Front = {
  tag: 'w01-157', a: A, b: B, n: N,
  segs: [{s: [0, LEN], bands: [[3.55, C.roof], [15.4, C.darkBrick], [99, C.roof]], wins: W01_WINS}],
  extra: (b, F) => {
    slab(b, F.f, LEN / 2, 3.85, LEN - 0.15, 0.55, 0.24, C.white, 0);
    for (const y of [4.45, 7.35, 10.25, 13.1, 15.25]) {
      slab(b, F.f, LEN / 2, y, LEN - 0.15, 0.12, 0.1, C.white, 0);
    }
  },
};

export function buildKinkerstraat182_184(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {
    src, fronts: [W01], wall: C.darkBrick, roof: C.roof, ledge: C.white, setbackAbove: 15.6,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    zoned: defaultRowZone(C.darkBrick, C.white, MOD_UPPER),
  });
}
