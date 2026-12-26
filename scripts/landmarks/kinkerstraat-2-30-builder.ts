import type {BuildingTools} from './cultural-builders';
import {slab, type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, door, retailBay, shop, type Front, type P2, type Src, type Win} from './hand-block-kit';
import {blockedHead, defaultRowZone, gableCrown, pedimentDormer} from './kinkerstraat-row-kit';
import source from './kinkerstraat-2-30-footprints.json';

/**
 * Kinkerstraat 2-30 (16 contiguous BAG panden, 1888-1894): dark-painted 28, white-ground 26, tall dormered 22-24,
 * 9-pand neo-renaissance speklagen row (6-20) with pediment dormers, dark stepped gable at 4, and Cafecito white-ground corner at 2.
 * Measured from Gemeente Amsterdam panoramas (CC BY 4.0, 2024-12-11; docs/images/kinkerstraat/kinker-2-30-sheet.jpg).
 */
const src = source as unknown as Src;
const C = {
  brick: 'brick', lightBrick: 'ochre', darkBrick: 'greyBrick',
  white: 'stone', frame: 'frame', dark: 'dark', roof: 'slate',
} as const satisfies Record<string, Col>;

const TWIN: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2, bars: [1.35]};
const UPPER: [number, number][] = [[4.3, 6.4], [7.25, 9.25], [10.15, 12.1]];

const A: P2 = [-34.52, 24.09], B: P2 = [42.41, -7.99];
const LEN = Math.hypot(B[0] - A[0], B[1] - A[1]);
const U: P2 = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN];
const N: P2 = [-U[1], U[0]];

const PANDS: [number, number][] = [
  [0, 5.1], [5.1, 9.57], [11.32, 14.71], [15.53, 21.63], [21.63, 27.06],
  [27.06, 34.26], [34.85, 38.45], [38.45, 41.98], [42.67, 46.68], [46.68, 50.31],
  [50.31, 54.27], [54.27, 58.16], [59.3, 62.26], [63.24, 70.11], [70.11, 74.97], [74.97, 83.35],
];

const W01_WINS: Win[] = [];
const SPEK_AXES: number[] = [];
/** Pand 3 (158140, Kinkerstraat 26) is a dwelling (woonfunctie, no shop): its ground storey keeps the glazed pane. */
const RESIDENTIAL_GROUND = new Set([2]);
/** Fronts whose 2025 photo shows other glass and a stair door: bay [from, to] and home-door centres, metres along the front. */
const PHOTO_GROUND: Record<number, {bays: [number, number][]; doors?: number[]}> = {
  1: {bays: [[8.45, 11.0]]}, 7: {bays: [[40.3, 42.45]], doors: [39.46]}, 12: {bays: [[60.0, 62.18]], doors: [58.95]},
  13: {bays: [[62.96, 66.0], [66.92, 69.95]], doors: [66.46]},
};
PANDS.forEach(([s0, s1], i) => {
  const w = s1 - s0, c = (s0 + s1) / 2;
  // ordinary shopfronts: an open retail bay the live shop layer fills (plan 2026-12-17)
  const photo = PHOTO_GROUND[i];
  if (photo) W01_WINS.push(...photo.bays.map(([a, z]) => retailBay((a + z) / 2, z - a, [0.1, 3.35])), ...(photo.doors ?? []).map(d => door(d, i === 13 ? 0.66 : 0.78, C.dark, 3.15)));
  else W01_WINS.push(RESIDENTIAL_GROUND.has(i) ? shop(c, Math.max(2.0, w - 1.1), [0.1, 3.35], C.dark) : retailBay(c, Math.max(2.0, w - 1.1), [0.1, 3.35]));
  const n = w > 6.5 ? 4 : w > 4.5 ? 3 : 2;
  const pitch = (w - 0.8) / n;
  for (let k = 0; k < n; k++) {
    const s = s0 + 0.4 + (k + 0.5) * pitch;
    if (i >= 5 && i !== 14) SPEK_AXES.push(s);
    for (const y of UPPER) W01_WINS.push({s, w: Math.min(1.0, pitch - 0.48), y, o: TWIN});
  }
});

const W01: Front = {
  tag: 'w01-157', a: A, b: B, n: N,
  segs: [
    {s: [0, 5.1], bands: [[3.8, C.roof], [13.8, C.lightBrick], [99, C.roof]], wins: W01_WINS},
    {s: [5.1, 9.6], bands: [[3.8, C.roof], [13.8, C.roof], [99, C.roof]], wins: W01_WINS},
    {s: [9.6, 15.0], bands: [[3.8, C.white], [13.8, C.darkBrick], [99, C.roof]], wins: W01_WINS},
    {s: [15.0, 27.06], bands: [[3.8, C.roof], [14.6, C.brick], [99, C.roof]], wins: W01_WINS},
    {s: [27.06, 70.11], bands: [[3.9, C.roof], [14.3, C.brick], [99, C.roof]], wins: W01_WINS},
    {s: [70.11, 74.97], bands: [[3.8, C.roof], [14.2, C.darkBrick], [99, C.darkBrick]], wins: W01_WINS},
    {s: [74.97, LEN], bands: [[3.8, C.white], [13.8, C.brick], [99, C.roof]], wins: W01_WINS},
  ],
  extra: (b, F) => {
    // Cornices along the row
    slab(b, F.f, 7.4, 13.85, 14.6, 0.24, 0.28, C.white, 0);
    slab(b, F.f, 21.3, 14.65, 11.4, 0.26, 0.32, C.white, 0);
    slab(b, F.f, 48.6, 14.35, 42.9, 0.26, 0.32, C.white, 0);
    slab(b, F.f, 79.15, 13.85, 8.2, 0.24, 0.28, C.white, 0);
    // White speklagen & blocked heads across 6-20 (s 27.1..70.1) & Cafecito 2 (75.0..83.3)
    for (const y of [4.08, 7.04, 9.94]) {
      slab(b, F.f, 48.6, y, 42.6, 0.12, 0.09, C.white, 0);
      slab(b, F.f, 79.15, y, 8.1, 0.12, 0.09, C.white, 0);
    }
    for (const s of SPEK_AXES) for (const y of UPPER) blockedHead(b, F, s, 0.95, y[1], C.white);
    // Dormers on 22-30 & 6-20 + stepped dark gable on 4 (s=72.5)
    for (const c of [7.3, 13.0, 18.6, 24.3, 30.6, 36.6, 40.2, 44.7, 48.5, 52.3, 56.2, 60.8, 66.7]) {
      pedimentDormer(b, F, c, c < 15 ? 14.1 : 14.65, C.white, C.roof);
    }
    gableCrown(b, F, 72.5, 4.4, 14.3, 3.2, C.darkBrick, C.white, C.roof, true, 0.16);
  },
};

/**
 * The side-street return of the corner pand 157476 (Kinkerstraat 30, The Genius Worstenbroodje): 3DBAG wall 3, 7.46 m long,
 * facing west. The shop wraps the corner, so its ground storey takes the front's dark pui band and an open retail bay at
 * the corner end; the bay is 1.8 m deep so its void stays clear of the Kinkerstraat bay's (that one's left side stands
 * about 2.1 m in from this wall). The upper windows are the row zone's as before.
 */
const isCornerReturn = (g: {n: P2; cx: number; cz: number}) => g.n[0] * -U[0] + g.n[1] * -U[1] > 0.97 && Math.hypot(g.cx + 38.0, g.cz - 19.8) < 1.5;

export function buildKinkerstraat2_30(_w: number, _d: number, b: BuildingTools) {
  const rowZone = defaultRowZone(C.brick, C.frame, UPPER);
  buildHandBlock(b, {sidesFollowFront: true,
    src, fronts: [W01], wall: C.brick, roof: C.roof, ledge: C.white, setbackAbove: 17.5,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    zoned: g => {
      const z = rowZone(g);
      if (!z || !isCornerReturn(g)) return z;
      return {...z, bands: [[3.8, C.roof], [99, C.brick]], wins: [retailBay(g.len - 2.0, 3.4, [0.1, 3.35], {depth: 1.8}), ...(z.wins ?? [])]};
    },
  });
}
