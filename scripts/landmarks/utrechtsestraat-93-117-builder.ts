import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './utrechtsestraat-93-117-footprints.json';

/**
 * Utrechtsestraat 93-117 shopping-street ensemble (12 contiguous panden, RM 5826, 5827, 5828,
 * 5829, 5830 anchored at BAG 0363100012178783).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/utrechtsestraat-93-117-brief.md:
 *  - Utrechtsestraat West front (w01-257, 60.2 m, N -> S):
 *     * #93-95 (s 0..10.1, RM 5826): charcoal-brick corner duo with white timber shopfronts;
 *     * #97 (s 9.9..14.7, RM 5827): dark brown-brick facade with white shopfront & bell gable;
 *     * #99 (s 14.7..20.4): red-brown brick house over dark pui crowned by deep timber chalet gable;
 *     * #101-103 (s 21.0..31.4): brown-brick modern block over charcoal steel shopfront with 4
 *       projecting curved concrete & steel balconies;
 *     * #105 (s 31.9..35.9): cream-stuccoed house over dark shopfront with 1st-floor balcony;
 *     * #107-109 (s 35.7..44.8, RM 5828): tall brown-brick 2-bay gable houses over dark shopfronts;
 *     * #111 (s 44.6..48.6, RM 5829): brick neck gable with paired oval medallions & red loft shutter;
 *     * #113 (s 48.5..52.3, RM 5830): white-plastered 2-bay klokgevel;
 *     * #115 (s 52.1..56.0): warm brown-brick 2-bay house with pedimented hoist dormer;
 *     * #117 (s 55.9..59.8): brown-brick Prinsengracht corner with 3-storey cream stone pier.
 *  - Kerkstraat 336 North return (w02-347, 11.5 m) & Prinsengracht 1055B South return (w03-166, 10.3 m).
 */
const C = {
  brick: 'brick',
  red: 'red',
  charcoal: 'greyBrick',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  walnut: 'bronze',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (cols = 2, bars: number[] = [1.05]): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars});
const DOOR = (back: Col = C.walnut, barY = 1.95): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: barY > 0 ? [barY] : [], back});
const SHOP = (cols = 3, barY = 1.95): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: barY > 0 ? [barY] : []});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

export function buildUtrechtsestraat93117(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  // Clean tiny <8 cm top planarity drift & mid-edge collinear vertices on #107 (p6) and #109 (p7)
  // street walls so buildHandBlock detects their stepTop / rect and populates their windows cleanly.
  const fixedSurfs = raw0.surfaces.map((f, idx) => {
    const p = raw0.surfacePand[idx];
    if (f.type !== 'WallSurface' || (p !== 6 && p !== 7)) return f;
    const r = f.rings[0], foot = r.filter(pt => pt[1] < 0.55);
    if (foot.length !== 2) return f;
    const dx = foot[1][0] - foot[0][0], dz = foot[1][2] - foot[0][2], L = Math.hypot(dx, dz) || 1;
    if (L < 3.5) return f;
    const tx = dx / L, tz = dz / L, nx = tz, nz = -tx;
    if (Math.abs(nx) < 0.7) return f;
    const off = foot[0][0] * nx + foot[0][2] * nz;
    if (r.some(pt => Math.abs(pt[0] * nx + pt[2] * nz - off) > 0.12)) return f;
    const snapped = r.map(pt => {
      const cur = pt[0] * nx + pt[2] * nz, dOff = off - cur;
      const t = (pt[0] - foot[0][0]) * tx + (pt[2] - foot[0][2]) * tz;
      const tClamp = Math.abs(t) < 0.09 ? 0 : Math.abs(t - L) < 0.09 ? L : t;
      return [foot[0][0] + tx * tClamp + nx * off - nx * (foot[0][0] * nx + foot[0][2] * nz) + (pt[0] - pt[0]) + dOff * nx - dOff * nx,
        pt[1] < 0.55 ? 0 : pt[1],
        pt[2]] as number[];
    });
    // Actually project cleanly onto the exact foot line (origin foot[0], tangent [tx, tz]):
    const clean = r.map(pt => {
      const t = (pt[0] - foot[0][0]) * tx + (pt[2] - foot[0][2]) * tz;
      const tc = Math.abs(t) < 0.09 ? 0 : Math.abs(t - L) < 0.09 ? L : t;
      return [foot[0][0] + tx * tc, pt[1] < 0.55 ? 0 : pt[1], foot[0][2] + tz * tc];
    }).filter((pt, k, arr) => {
      if (p === 7 && k > 0 && k < arr.length - 1) {
        const prev = arr[k - 1], next = arr[k + 1];
        if (Math.hypot(pt[0] - prev[0], pt[2] - prev[2]) < 0.02 && Math.hypot(pt[0] - next[0], pt[2] - next[2]) < 0.02) return false;
      }
      return true;
    });
    void snapped;
    return {...f, rings: [clean]};
  });
  // 3DBAG omits the coplanar party walls between p4 (#101-103) and p5 (#105) across x=5.54..13.18,
  // leaving a 35.0 m open roof/ground gap where the roofs step 7-11 cm. Close both shells watertight.
  const fixedWithParty = [
    ...fixedSurfs,
    {type: 'WallSurface', rings: [[[5.54, 0, 29.74], [13.18, 0, 27.9], [13.18, 14.04, 27.9], [5.54, 14.03, 29.74]]]},
    {type: 'WallSurface', rings: [[[12.48, 0, 28.07], [5.88, 0, 29.66], [5.88, 14.14, 29.66], [12.48, 14.1, 28.07]]]},
  ];
  const fixedPands = [...raw0.surfacePand, 4, 5];

  const feet = fixedWithParty.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, fixedPands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never, 0.02) as never};

  const fWest: Front = {
    tag: 'w01-257',
    a: [-4.09, -0.22],
    b: [8.27, 58.65],
    n: norm2(-0.9787, 0.2055),
    ownEdge: true,
    segs: [
      // #93 (p0, s 0..4.79, yt=12.16)
      {
        s: [0, 4.79],
        bands: [[3.25, C.stone], [99, C.charcoal]],
        wins: [
          {s: 1.45, w: 1.65, y: [0.25, 2.75], o: SHOP(2)},
          {s: 3.60, w: 1.05, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...[1.35, 3.55].flatMap(s => [
            {s, w: 1.05, y: [3.85, 6.25] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.05, 9.25] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [9.95, 11.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #95 (p1, s 4.79..10.08; seam at 7.66..7.82)
      {
        s: [4.79, 10.08],
        bands: [[3.25, C.stone], [99, C.charcoal]],
        wins: [
          {s: 6.15, w: 1.65, y: [0.25, 2.75], o: SHOP(2)},
          {s: 8.95, w: 1.05, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...[6.15, 8.95].flatMap(s => [
            {s, w: 1.15, y: [3.85, 6.25] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.05, 9.25] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [9.95, 11.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #97 bell gable (p2, s 10.08..14.66; segments 9.92..11.07, 11.06..13.47 step=10.09, 13.48..14.66)
      {
        s: [10.08, 14.66],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 12.25, w: 1.55, y: [0.25, 2.75], o: SHOP(2)},
          {s: 14.05, w: 0.85, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...[12.25].flatMap(s => [
            {s, w: 1.35, y: [3.85, 6.25] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [7.05, 9.25] as [number, number], o: SASH(2)},
          ]),
          ...[10.50, 14.08].flatMap(s => [
            {s, w: 0.65, y: [3.85, 6.25] as [number, number], o: {...SASH(1), edge: 0.06}},
            {s, w: 0.65, y: [7.05, 9.25] as [number, number], o: {...SASH(1), edge: 0.06}},
          ]),
        ],
      },
      // #99 chalet gable (p3, s 14.66..20.50, yt=14.64)
      {
        s: [14.66, 20.50],
        bands: [[3.15, C.charcoal], [99, C.red]],
        wins: [
          {s: 15.85, w: 0.95, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 18.25, w: 1.95, y: [0.25, 2.75], o: SHOP(3)},
          ...[15.85, 17.55, 19.25].flatMap(s => [
            {s, w: 1.05, y: [3.85, 6.25] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.05, 9.35] as [number, number], o: SASH(2)},
          ]),
          ...[16.45, 18.65].map(s => ({s, w: 1.05, y: [11.55, 13.35] as [number, number], o: SASH(2)})),
        ],
      },
      // #101-103 1980s curved-balcony block (p4, s 21.01..31.40, yt=10.57)
      {
        s: [21.01, 31.40],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: [
          ...[22.50, 24.90, 27.30, 29.70].flatMap((s, k) => [
            {s, w: k === 1 ? 1.05 : 1.75, y: [0.25, 2.75] as [number, number], o: k === 1 ? DOOR(C.dark) : SHOP(2)},
            {s, w: 1.65, y: [3.65, 5.75] as [number, number], o: SASH(2)},
            {s, w: 1.65, y: [6.75, 8.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #105 cream stucco house (p5, s 31.40..35.92)
      {
        s: [31.40, 35.92],
        bands: [[3.25, C.charcoal], [99, C.stone]],
        wins: [
          {s: 32.85, w: 0.95, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 34.90, w: 1.45, y: [0.25, 2.85], o: SHOP(2)},
          ...[32.85, 34.90].flatMap(s => [
            {s, w: 1.05, y: [3.95, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.25, 9.45] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [10.15, 11.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #107 (p6, s 35.92..40.20, step=9.68) & #109 (p7, s 40.20..44.58, yt=14.21)
      {
        s: [35.92, 40.20],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: [
          {s: 36.85, w: 1.45, y: [0.25, 2.75], o: SHOP(2)},
          {s: 38.80, w: 0.95, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...[36.85, 38.80].flatMap(s => [
            {s, w: 1.05, y: [3.85, 6.25] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.05, 9.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        s: [40.20, 44.58],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: [
          {s: 41.60, w: 0.95, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 43.45, w: 1.45, y: [0.25, 2.75], o: SHOP(2)},
          ...[41.60, 43.45].flatMap(s => [
            {s, w: 1.05, y: [3.85, 6.25] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.05, 9.25] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [10.05, 11.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #111 neck gable (p8, s 44.58..48.64, step=7.68..8.00)
      {
        s: [44.58, 48.64],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: [
          {s: 45.75, w: 1.35, y: [0.25, 2.75], o: SHOP(2)},
          {s: 47.65, w: 0.95, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...[45.75, 47.65].map(s => ({s, w: 1.05, y: [3.85, 6.35] as [number, number], o: SASH(2)})),
        ],
      },
      // #113 white klokgevel (p9, s 48.64..52.30, step=9.07)
      {
        s: [48.64, 52.30],
        bands: [[3.15, C.plinth], [99, C.stone]],
        wins: [
          {s: 50.25, w: 0.95, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 51.55, w: 1.05, y: [0.25, 2.75], o: SHOP(2)},
          ...[50.25, 51.55].flatMap(s => [
            {s, w: 0.90, y: [3.85, 6.25] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [6.95, 8.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #115 pediment dormer (p10, s 52.30..56.00, step=9.07)
      {
        s: [52.30, 56.00],
        bands: [[3.15, C.stone], [99, C.brick]],
        wins: [
          {s: 53.20, w: 1.25, y: [0.25, 2.75], o: SHOP(2)},
          {s: 55.00, w: 0.95, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...[53.20, 55.00].flatMap(s => [
            {s, w: 1.00, y: [3.85, 6.25] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [6.95, 8.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #117 / Prinsengracht 1055B corner (p11, s 56.00..60.16, yt=13.97)
      {
        s: [56.00, 60.16],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 56.85, w: 1.35, y: [0.25, 2.85], o: SHOP(2)},
          {s: 58.35, w: 0.95, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...[56.85, 58.35].flatMap(s => [
            {s, w: 0.95, y: [3.95, 6.45] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.25, 9.55] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [10.35, 12.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // Note F.f sits at avg(d) ~ +0.02 across the street curve; each segment sets its own [backD, frontD].
      const box = (s0: number, s1: number, y0: number, y1: number, backD: number, frontD: number, col: Col) =>
        slab(tools, F.f, (s0 + s1) / 2, y0, s1 - s0, y1 - y0, frontD - backD, col, backD);
      // #93 & #95 cornices (rel d ~ +0.50)
      box(0.10, 4.70, 11.65, 12.10, 0.35, 0.85, C.stone);
      // #97 bell gable scroll & hoist beam (rel d ~ +0.38)
      box(11.35, 11.75, 10.10, 12.00, 0.25, 0.62, C.stone);
      box(12.75, 13.15, 10.10, 12.00, 0.25, 0.62, C.stone);
      box(11.45, 13.05, 12.00, 12.45, 0.25, 0.65, C.stone);
      slab(tools, F.f, 12.25, 11.95, 0.16, 0.16, 1.35, C.walnut, 0.25);
      // #99 deep timber chalet gable overhang (rel d ~ +0.20)
      box(14.70, 20.30, 10.75, 11.20, 0.10, 0.95, C.walnut);
      box(14.70, 20.30, 14.15, 14.60, 0.10, 0.95, C.walnut);
      // #101-103 4 projecting curved-look balconies (rel d ~ -0.02)
      for (const sb of [23.50, 28.90]) {
        for (const yb of [3.45, 6.55]) {
          box(sb - 1.35, sb + 1.35, yb, yb + 0.22, -0.15, 0.85, C.stone);
          box(sb - 1.30, sb + 1.30, yb + 0.22, yb + 0.95, 0.72, 0.85, C.charcoal);
        }
      }
      // #105 iron balcony & cornice (rel d ~ -0.12)
      box(33.15, 34.55, 3.65, 4.45, -0.22, 0.38, C.charcoal);
      // #111 neck gable stone scrolls, oval medallions & red loft shutter (rel d ~ -0.34)
      box(45.55, 45.95, 7.90, 9.95, -0.45, -0.10, C.stone);
      box(47.45, 47.85, 7.90, 9.95, -0.45, -0.10, C.stone);
      box(45.95, 47.45, 8.05, 9.75, -0.45, -0.16, C.red);
      box(45.50, 47.90, 9.95, 10.40, -0.45, -0.08, C.stone);
      // #113 white klokgevel crest & #115 pediment dormer (rel d ~ -0.42..-0.48)
      box(49.55, 51.85, 9.10, 10.85, -0.52, -0.20, C.stone);
      box(53.25, 54.85, 9.10, 10.95, -0.58, -0.25, C.stone);
      slab(tools, F.f, 54.05, 10.75, 0.16, 0.16, 1.35, C.walnut, -0.55);
      // #117 chamfered pale stone corner pier & cornice (rel d ~ -0.56)
      box(59.15, 59.70, 3.25, 13.75, -0.70, -0.38, C.stone);
      box(56.05, 59.70, 13.30, 13.85, -0.70, -0.35, C.stone);
    },
  };

  // North Kerkstraat 336 flank of #93 (11.45 m)
  const fNorth: Front = {
    tag: 'w02-347',
    a: [6.36, -3.05],
    b: [-4.77, -0.35],
    n: norm2(-0.2358, -0.9718),
    ownEdge: true,
    segs: [
      {
        s: [0, 8.05],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 1.65, w: 1.00, y: [0.30, 2.75], o: DOOR(C.dark)},
          {s: 4.15, w: 1.25, y: [0.35, 2.75], o: SASH(2)},
          {s: 6.55, w: 1.25, y: [0.35, 2.75], o: SASH(2)},
          ...[1.65, 4.15, 6.55].flatMap(s => [
            {s, w: 1.05, y: [3.85, 6.25] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.05, 9.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        s: [8.05, 11.45],
        bands: [[3.25, C.stone], [99, C.charcoal]],
        wins: [
          {s: 8.90, w: 1.15, y: [0.25, 2.75], o: SHOP(2)},
          {s: 10.65, w: 0.95, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...[8.90, 10.65].flatMap(s => [
            {s, w: 0.95, y: [3.85, 6.25] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.05, 9.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      slab(tools, F.f, 4.00, 8.85, 7.80, 0.45, 0.35, C.stone, -0.15);
      slab(tools, F.f, 10.65, 13.65, 0.16, 0.16, 1.35, C.walnut, -0.45);
    },
  };

  // South Prinsengracht 1055B flank of #117 (10.28 m)
  const fSouth: Front = {
    tag: 'w03-166',
    a: [9.76, 58.27],
    b: [19.71, 55.70],
    n: norm2(0.2503, 0.9682),
    ownEdge: true,
    segs: [{
      s: [0, 10.28],
      bands: [[3.25, C.stone], [99, C.brick]],
      wins: [
        {s: 1.55, w: 1.35, y: [0.25, 2.85], o: SHOP(2)},
        {s: 3.95, w: 0.95, y: [0.25, 2.85], o: DOOR(C.dark)},
        {s: 6.45, w: 1.35, y: [0.35, 2.85], o: SASH(2)},
        {s: 8.85, w: 1.05, y: [0.35, 2.85], o: SASH(2)},
        ...[1.55, 3.95, 6.45, 8.85].flatMap(s => [
          {s, w: 1.00, y: [3.95, 6.45] as [number, number], o: SASH(2)},
          {s, w: 1.00, y: [7.25, 9.55] as [number, number], o: SASH(2)},
          {s, w: 0.95, y: [10.35, 12.25] as [number, number], o: SASH(2)},
        ]),
      ],
    }],
    extra: (tools, F) => {
      for (const yl of [6.55, 9.65, 12.35]) slab(tools, F.f, 5.14, yl, 9.80, 0.22, 0.35, C.stone, -0.15);
      slab(tools, F.f, 5.14, 13.55, 9.90, 0.55, 0.40, C.stone, -0.15);
    },
  };

  // Rear / inner-court walls face +x (+n[0] > 0.7)
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 3.6 || w.yt - w.yb < 3.0 || w.n[0] < 0.75;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: [3.85, 6.15], pitch: 2.8, w: 1.05, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 9.2) rows.push({y: [6.95, 9.05], pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fWest, fNorth, fSouth],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 11.0,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
