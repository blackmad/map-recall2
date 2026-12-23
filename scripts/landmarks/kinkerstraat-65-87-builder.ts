import type {BuildingTools} from './cultural-builders';
import {slab, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, retailBay, type Front, type P2, type Src, type Win, type Zone} from './hand-block-kit';
import source from './kinkerstraat-65-87-footprints.json';

/**
 * Kinkerstraat 65-87 (10 BAG panden, 1893): stepped-gable fronts (65, 67), dark neo-renaissance 69-73 (Vitaminstore), and
 * the 7-pand mezzanine-shop & bracketed-frieze row (75-87).
 *
 * Measured on rectified Gemeente Amsterdam panoramas (CC BY 4.0, scripts/landmarks/kinkerstraat-65-87-brief.md &
 * docs/images/kinkerstraat/kinker-65-87-sheet.jpg):
 *  - Continuous Kinkerstraat front from [27.59, -22.22] to [-24.76, 2.22] (57.77 m, spanning w01-335 + w07-335):
 *    - 65 (s 0..6.5) & 67 (s 6.5..12.6): red-brown brick, 2-3 axes of T-windows, stepped brick gables with white coping.
 *    - 69-73 (s 12.6..30.2, 17.6 m): dark brown-grey brick, 9 axes of T-windows, white bands & keystones, pointed left gable
 *      and two roof dormers.
 *    - 75-87 (s 30.2..57.8, 7 pands): warm red-orange brick, shopfront + mezzanine window storey (y 3.7-5.1 m), two upper
 *      T-window storeys under keystones, bold white bracketed frieze cornice, and 7 pediment dormers.
 */
const rawSrc = source as unknown as Src;
/** Extend 3DBAG wall feet (< 1.5 m above median datum) down to y = 0 so every shopfront stands on a full street wall. */
const src: Src = {
  ...rawSrc,
  surfaces: rawSrc.surfaces.map(s => {
    if (s.type !== 'WallSurface') return s;
    return {...s, rings: s.rings.map(r => r.map(p => (p[1] < 1.5 ? [p[0], 0, p[2]] : p)))};
  }),
};
const C = {
  brick: 'brick', redBrick: 'ochre', darkBrick: 'greyBrick', white: 'stone',
  frame: 'frame', dark: 'dark', roof: 'slate',
} as const satisfies Record<string, Col>;

const TWIN: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2, bars: [1.35]};
const MEZZ: OpenOpts = {depth: 0.18, edge: 0.06, bar: 0.05, frame: C.frame, cols: 2};

const A: P2 = [27.59, -22.22], B: P2 = [-24.76, 2.22];
const LEN = Math.hypot(B[0] - A[0], B[1] - A[1]);
const U: P2 = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN];
const N: P2 = [-U[1], U[0]];

function gableCrown(b: BuildingTools, F: FR, c: number, w: number, y0: number, h: number, col: Col, stepped: boolean) {
  const tiers = stepped ? 4 : 5;
  for (let i = 0; i < tiers; i++) {
    const f0 = i / tiers, f1 = (i + 1) / tiers;
    const tw = w * (1 - f0 * 0.78), ty = y0 + f0 * h, th = (f1 - f0) * h;
    slab(b, F.f, c, ty, tw, th, 0.36, col, -0.24);
    slab(b, F.f, c, ty + th - 0.08, tw + 0.14, 0.12, 0.42, C.white, -0.24);
  }
  slab(b, F.f, c, y0 + h, 0.42, 0.42, 0.4, C.white, -0.24);
  slab(b, F.f, c, y0 + 0.35, 1.0, 1.3, 0.08, C.white, 0.18);
  slab(b, F.f, c, y0 + 0.45, 0.78, 1.1, 0.06, C.roof, 0.26);
}

function dormer(b: BuildingTools, F: FR, c: number, y0: number) {
  slab(b, F.f, c, y0, 1.55, 1.8, 0.9, C.white, -0.65);
  slab(b, F.f, c, y0 + 1.8, 1.85, 0.22, 1.05, C.white, -0.65);
  slab(b, F.f, c, y0 + 2.02, 1.05, 0.3, 0.95, C.white, -0.65);
  slab(b, F.f, c, y0 + 0.2, 1.0, 1.35, 0.08, C.roof, 0.25);
}

const AXES_65_67 = [1.8, 4.4, 8.2, 10.8];
const AXES_69_73 = [14.1, 16.0, 17.9, 19.9, 21.8, 23.7, 25.6, 27.5, 29.2];
const MEZZ_PANDS = [32.0, 36.0, 40.2, 44.3, 48.4, 52.8, 56.2];
const AXES_75_87 = MEZZ_PANDS.flatMap(c => [c - 1.1, c + 1.1]);

const UPPER_3: [number, number][] = [[4.4, 6.45], [7.4, 9.35], [10.3, 12.15]];
const UPPER_2_MEZZ: [number, number][] = [[6.3, 8.4], [9.4, 11.5]];

const W01_WINS: Win[] = [
  // Ground shopfronts (kept inside each pand's own wall piece)
  retailBay(3.2, 4.8, [0.1, 3.35]),
  retailBay(9.5, 4.4, [0.1, 3.35]),
  retailBay(16.8, 7.2, [0.1, 3.35]),
  retailBay(25.6, 7.6, [0.1, 3.35]),
  // the shopfronts are open retail bays the live shop layer fills (plan 2026-12-17); 75's and 87's red frames were the
  // tenants'. The mezzanine windows above are architecture and stay
  ...MEZZ_PANDS.map(c => retailBay(c, 3.2, [0.1, 3.25])),
  // Mezzanine windows on 75-87 (y 3.8..5.2 m)
  ...MEZZ_PANDS.flatMap(c => [
    {s: c - 0.9, w: 1.35, y: [3.85, 5.2] as [number, number], o: MEZZ, across: true},
    {s: c + 0.9, w: 1.35, y: [3.85, 5.2] as [number, number], o: MEZZ, across: true},
  ]),
  // Upper T-windows
  ...AXES_65_67.flatMap(s => UPPER_3.map(y => ({s, w: 1.1, y, o: TWIN, across: true}))),
  ...AXES_69_73.flatMap(s => UPPER_3.map(y => ({s, w: 1.05, y, o: TWIN, across: true}))),
  ...AXES_75_87.flatMap(s => UPPER_2_MEZZ.map(y => ({s, w: 1.05, y, o: TWIN, across: true}))),
];

const W01: Front = {
  tag: 'w01-335', a: A, b: B, n: N,
  segs: [
    {s: [0, 12.6], bands: [[3.7, C.roof], [99, C.brick]], wins: W01_WINS},
    {s: [12.6, 30.2], bands: [[3.7, C.roof], [13.0, C.darkBrick], [99, C.white]], wins: W01_WINS},
    {s: [30.2, LEN], bands: [[3.6, C.roof], [12.75, C.redBrick], [99, C.white]], wins: W01_WINS},
  ],
  extra: (b, F) => {
    // White sill/impost courses on 69-73
    for (const y of [4.35, 7.35, 10.25, 12.2]) slab(b, F.f, 21.4, y, 17.4, 0.12, 0.06, C.white, 0);
    // White keystones over windows on 69-73 and 75-87
    for (const s of AXES_69_73) for (const y of UPPER_3) slab(b, F.f, s, y[1] + 0.05, 0.24, 0.32, 0.08, C.white, 0);
    for (const s of AXES_75_87) for (const y of UPPER_2_MEZZ) slab(b, F.f, s, y[1] + 0.05, 0.24, 0.32, 0.08, C.white, 0);
    // Mezzanine lintel band across 75-87
    slab(b, F.f, 44.0, 5.35, 27.4, 0.16, 0.1, C.white, 0);
    // Bold white bracketed frieze cornice across 69-87
    slab(b, F.f, 35.2, 13.75, 45.0, 0.28, 0.35, C.white, 0);
    for (let s = 31.0; s < 57.2; s += 2.1) slab(b, F.f, s, 13.15, 0.18, 0.6, 0.22, C.white, 0);
    // Stepped brick gables on 65 and 67, pointed gable on 69
    gableCrown(b, F, 3.2, 4.6, 13.9, 3.2, C.brick, true);
    gableCrown(b, F, 9.5, 4.4, 13.9, 3.2, C.brick, true);
    gableCrown(b, F, 15.6, 4.4, 13.9, 3.3, C.darkBrick, false);
    // Dormers on 71-73 and 75-87
    for (const c of [21.8, 27.2, ...MEZZ_PANDS]) dormer(b, F, c, 14.0);
  },
};

function zone(g: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null {
  if (g.yb > 13.5) return {bands: [[99, C.brick]], rows: []};
  const ys: [number, number][] = [[1.1, 2.7], ...UPPER_3].filter(y => y[1] < g.yt - 0.35);
  const wins: Win[] = [];
  if (g.len >= 2.2) {
    const n = Math.max(1, Math.floor((g.len - 0.6) / 2.6));
    const p = (g.len - 0.6) / n;
    for (let k = 0; k < n; k++) {
      const s = 0.3 + (k + 0.5) * p, w = Math.min(1.1, p - 0.7);
      for (const y of ys) wins.push({s, w, y, o: TWIN});
    }
  }
  return {bands: [[99, C.brick]], rows: [], wins};
}

export function buildKinkerstraat65_87(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {sidesFollowFront: true,
    src, fronts: [W01], wall: C.brick, roof: C.roof, ledge: C.white, setbackAbove: 14.6,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    zoned: g => zone(g),
  });
}
