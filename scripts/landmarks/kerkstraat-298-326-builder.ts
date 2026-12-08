import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Frame, type Front, type P2, type Zone} from './hand-block-kit';
import source from './kerkstraat-298-326-footprints.json';
import {C, DOOR, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Kerkstraat 298-326 monumental historic row (11 panden, E -> W along Kerkstraat from Reguliersgracht).
 */
export function buildKerkstraat298326(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Close the 3DBAG-omitted vertical party/step gap between pand 6 (#312) and pand 7 (#316)
  let pNorth: number[] | null = null;
  let pSouth: number[] | null = null;
  for (const sf of src.surfaces) {
    for (const pt of sf.rings[0]) {
      if (Math.abs(pt[0] - 40.385) < 0.05 && Math.abs(pt[2] - (-0.271)) < 0.05 && Math.abs(pt[1] - 12.414) < 0.05) pNorth = pt;
      if (Math.abs(pt[0] - 38.951) < 0.05 && Math.abs(pt[2] - 5.988) < 0.05 && Math.abs(pt[1] - 12.414) < 0.05) pSouth = pt;
    }
  }
  if (pNorth && pSouth) {
    src.surfaces.push({
      type: 'WallSurface',
      rings: [[
        [pNorth[0], 0, pNorth[2]],
        [pSouth[0], 0, pSouth[2]],
        [pSouth[0], pSouth[1], pSouth[2]],
        [pNorth[0], pNorth[1], pNorth[2]],
      ]],
    });
    src.surfacePand.push(6);
  }

  const bandAt = (
    tools: BuildingTools,
    frame: Frame,
    s0: number,
    s1: number,
    y0: number,
    y1: number,
    dWall: number,
    out: number,
    col: typeof C[keyof typeof C],
  ) => {
    const a = s0 + 0.08, e = s1 - 0.08;
    const dBack = dWall - 0.35;
    const dFront = Math.max(0.24, dWall + out);
    if (e > a) slab(tools, frame, (a + e) / 2, y0, e - a, y1 - y0, dFront - dBack, col, dBack);
  };

  const trimGable = (
    tools: BuildingTools,
    frame: Frame,
    sc: number,
    yEave: number,
    w: number,
    yPeak: number,
    dWall: number,
    hoist: boolean,
  ) => {
    const bw = 0.44;
    const h = Math.max(0.8, yPeak - yEave - 0.55);
    const dBack = dWall - 0.35;
    const dFront = Math.max(0.26, dWall + 0.26);
    slab(tools, frame, sc - w / 2, yEave, bw, h, dFront - dBack, C.stone, dBack);
    slab(tools, frame, sc + w / 2, yEave, bw, h, dFront - dBack, C.stone, dBack);
    slab(tools, frame, sc, yPeak - 0.42, Math.min(1.55, w * 0.46), 0.48, dFront - dBack, C.stone, dBack);
    if (hoist) slab(tools, frame, sc, yPeak + 0.05, 0.16, 0.16, 1.15, C.walnut, dBack);
  };

  const warehouseBays: number[] = [];
  for (let s = 13.8; s <= 42.5; s += 3.55) warehouseBays.push(s);

  const fNorth: Front = {
    tag: 'w01-13',
    a: [95.83, 11.73],
    b: [-0.26, -10.56],
    n: norm2(0.2259, -0.9741),
    ownEdge: true,
    segs: [
      // #326 dark charcoal 3-bay klokgevel (s 0..4.20)
      {
        s: [0, 4.20],
        bands: [[1.05, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 0.75, w: 0.85, y: [0.35, 2.75], o: DOOR(C.dark)},
          {s: 1.95, w: 0.85, y: [0.35, 2.75], o: DOOR(C.dark)},
          {s: 3.35, w: 1.25, y: [0.55, 2.75], o: SASH(2)},
          ...[0.85, 2.10, 3.35].flatMap(s => [
            {s, w: 0.85, y: [3.45, 5.75] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [6.45, 8.65] as [number, number], o: SASH(2)},
          ]),
          {s: 2.10, w: 1.05, y: [9.45, 11.05], o: SASH(2)},
        ],
      },
      // #324 tall brown-brick klokgevel "ANNO 1673" (s 4.20..8.59)
      {
        s: [4.20, 8.59],
        bands: [[0.90, C.plinth], [99, C.brick]],
        wins: [
          {s: 6.35, w: 3.45, y: [0.45, 3.65], o: SHOP(4)},
          ...[5.05, 6.40, 7.75].map(s => ({s, w: 0.95, y: [4.45, 6.85] as [number, number], o: SASH(2)})),
          {s: 6.40, w: 2.35, y: [7.55, 8.95], o: SASH(3)},
          {s: 6.40, w: 1.05, y: [9.85, 11.25], o: {...DOOR(C.dark), bars: []}},
        ],
      },
      // #322 narrow hoist tower w/ stacked dark-green double loading doors (s 8.65..10.95)
      {
        s: [8.65, 10.95],
        bands: [[99, C.brick]],
        wins: [
          {s: 9.80, w: 1.45, y: [0.65, 2.95], o: {...DOOR(C.dark), bars: [1.80]}},
          {s: 9.80, w: 1.45, y: [3.45, 5.75], o: {...DOOR(C.dark), bars: [1.80]}},
          {s: 9.80, w: 1.45, y: [6.25, 8.55], o: {...DOOR(C.dark), bars: [1.80]}},
          {s: 9.80, w: 1.45, y: [9.15, 11.35], o: {...DOOR(C.dark), bars: [1.75]}},
        ],
      },
      // #320B-#320 huge olive-grey-brown warehouse/depot (s 11.54..44.06)
      {
        s: [11.54, 44.06],
        bands: [[99, C.plinth]],
        wins: [
          ...warehouseBays.map(s =>
            Math.abs(s - 25.0) < 1.8
              ? {s: 25.0, w: 1.15, y: [0.55, 2.75] as [number, number], o: {...DOOR(C.dark), bars: [1.75]}}
              : Math.abs(s - 35.6) < 1.8
                ? {s: 35.6, w: 1.05, y: [0.35, 2.55] as [number, number], o: {...DOOR(C.dark), bars: [1.75]}}
                : {s, w: 0.90, y: [0.75, 2.15] as [number, number], o: SASH(1)},
          ),
          ...warehouseBays.flatMap(s => [
            {s, w: 0.90, y: [3.65, 5.15] as [number, number], o: SASH(1)},
            {s, w: 0.90, y: [6.35, 7.85] as [number, number], o: SASH(1)},
          ]),
        ],
      },
      // #318-#316 twin 3-bay brown-brick houses (s 44.06..56.73)
      {
        s: [44.06, 56.73],
        bands: [[1.05, C.plinth], [7.45, C.brick], [99, C.stone]],
        wins: [
          {s: 45.55, w: 1.15, y: [1.25, 3.65], o: SASH(2)},
          {s: 47.45, w: 1.15, y: [1.15, 3.65], o: DOOR(C.dark)},
          {s: 49.55, w: 1.15, y: [1.25, 3.65], o: SASH(2)},
          {s: 51.65, w: 1.15, y: [1.15, 3.65], o: DOOR(C.dark)},
          {s: 53.75, w: 1.15, y: [1.25, 3.65], o: SASH(2)},
          {s: 55.65, w: 1.05, y: [1.25, 3.65], o: SASH(2)},
          ...[45.55, 47.45, 49.55, 51.65, 53.75, 55.65].flatMap(s => [
            {s, w: 1.10, y: [4.35, 6.75] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.85, 9.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #312 reddish-brown 19th-c workshop (s 56.73..67.18)
      {
        s: [56.73, 67.18],
        bands: [[0.85, C.plinth], [99, C.red]],
        wins: [
          {s: 58.15, w: 1.25, y: [0.35, 3.35], o: DOOR(C.dark)},
          {s: 60.45, w: 1.45, y: [0.75, 3.25], o: SHOP(2)},
          {s: 63.05, w: 1.45, y: [0.75, 3.25], o: SHOP(2)},
          {s: 65.55, w: 1.45, y: [0.75, 3.25], o: SHOP(2)},
          {s: 59.55, w: 2.95, y: [5.25, 8.15], o: SHOP(4)},
          {s: 64.55, w: 2.95, y: [5.25, 8.15], o: SHOP(4)},
        ],
      },
      // #310-#302 row of 2-storey dark charcoal-black historic cottages (s 67.25..88.40)
      {
        s: [67.25, 88.40],
        bands: [[0.75, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 69.25, w: 1.25, y: [0.55, 3.45], o: DOOR(C.dark)},
          {s: 69.25, w: 1.45, y: [4.25, 6.65], o: SASH(2)},
          {s: 73.25, w: 2.35, y: [0.55, 3.35], o: SHOP(3)},
          {s: 75.55, w: 0.90, y: [0.45, 3.35], o: DOOR(C.dark)},
          {s: 77.65, w: 0.90, y: [0.45, 3.35], o: DOOR(C.dark)},
          {s: 79.95, w: 2.35, y: [0.55, 3.35], o: SHOP(3)},
          {s: 82.85, w: 0.90, y: [0.45, 3.35], o: DOOR(C.dark)},
          {s: 85.15, w: 1.85, y: [0.55, 3.35], o: SHOP(2)},
          {s: 87.35, w: 0.90, y: [0.45, 3.35], o: DOOR(C.dark)},
          ...[73.25, 75.35, 77.65, 79.95, 82.85, 85.15, 87.35].map(s => ({
            s,
            w: 1.15,
            y: [4.25, 6.65] as [number, number],
            o: SASH(2),
          })),
        ],
      },
      // #300 tall brown-brick 3-bay klokgevel (s 88.40..94.48)
      {
        s: [88.40, 94.48],
        bands: [[1.10, C.plinth], [99, C.brick]],
        wins: [
          {s: 89.65, w: 1.10, y: [1.20, 3.35], o: SASH(2)},
          {s: 91.45, w: 1.10, y: [1.20, 3.35], o: SASH(2)},
          {s: 93.25, w: 1.15, y: [1.15, 3.45], o: DOOR(C.dark)},
          ...[89.65, 91.45, 93.25].flatMap(s => [
            {s, w: 1.05, y: [4.05, 6.25] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [6.85, 8.85] as [number, number], o: SASH(2)},
          ]),
          {s: 91.45, w: 1.35, y: [9.55, 10.85], o: SASH(2)},
        ],
      },
      // #298 dark charcoal 3-bay klokgevel (s 94.48..98.64)
      {
        s: [94.48, 98.64],
        bands: [[1.10, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 95.60, w: 1.35, y: [1.15, 3.45], o: DOOR(C.red)},
          {s: 97.55, w: 1.25, y: [1.20, 3.35], o: SASH(2)},
          ...[95.25, 96.55, 97.85].flatMap(s => [
            {s, w: 0.90, y: [4.05, 6.25] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [6.85, 8.85] as [number, number], o: SASH(2)},
          ]),
          {s: 96.55, w: 1.85, y: [9.45, 10.55], o: SASH(3)},
        ],
      },
    ],
    extra: (tools, F) => {
      const f0: Frame = {origin: fNorth.a, tangent: F.f.tangent, n: F.f.n};
      // #326, #324 klokgevels & #322 hoist lintels
      trimGable(tools, f0, 2.10, 9.15, 3.00, 12.45, -0.03, true);
      trimGable(tools, f0, 6.40, 9.45, 3.00, 13.45, 0.05, false);
      bandAt(tools, f0, 4.20, 8.59, 4.05, 4.38, 0.05, 0.24, C.stone);
      for (const y of [3.05, 5.85, 8.65]) bandAt(tools, f0, 8.65, 10.95, y, y + 0.35, 0.05, 0.24, C.stone);
      slab(tools, f0, 9.80, 11.95, 0.16, 0.16, 1.15, C.walnut, -0.25);
      // #320 warehouse "1607" plaque, wood stoop at s ~25 & eaves cornice + 9 roof dormers behind eaves
      bandAt(tools, f0, 33.90, 35.00, 4.65, 6.05, 0.14, 0.24, C.stone);
      slab(tools, f0, 25.00, 0.00, 2.25, 0.65, 1.25, C.walnut, 0.02);
      bandAt(tools, f0, 11.54, 44.06, 8.75, 9.35, 0.14, 0.26, C.stone);
      for (let s = 14.5; s <= 41.5; s += 3.35) slab(tools, f0, s, 9.85, 1.35, 1.35, 0.70, C.stone, -1.55);
      // #318-#316 white cornice & two attic hoist beams
      bandAt(tools, f0, 44.06, 56.73, 7.15, 7.55, 0.02, 0.26, C.stone);
      bandAt(tools, f0, 44.06, 56.73, 9.45, 10.05, 0.02, 0.28, C.stone);
      slab(tools, f0, 47.45, 10.15, 0.16, 0.16, 1.15, C.walnut, -0.25);
      slab(tools, f0, 52.85, 10.15, 0.16, 0.16, 1.15, C.walnut, -0.25);
      // #312 workshop horizontal dark slate & white stone bands + dormers behind eaves
      for (const y of [3.95, 8.55]) bandAt(tools, f0, 56.73, 67.18, y, y + 0.35, -0.02, 0.26, C.charcoal);
      bandAt(tools, f0, 56.73, 67.18, 9.25, 9.85, -0.02, 0.28, C.stone);
      slab(tools, f0, 59.55, 10.15, 1.75, 1.55, 0.70, C.stone, -1.65);
      slab(tools, f0, 64.55, 10.15, 1.75, 1.55, 0.70, C.stone, -1.65);
      // #310 baroque carved white portal pilasters/lintels (well clear of wall d=-0.04!) & row eaves
      bandAt(tools, f0, 67.85, 68.45, 0.45, 6.85, -0.04, 0.26, C.stone);
      bandAt(tools, f0, 70.05, 70.65, 0.45, 6.85, -0.04, 0.26, C.stone);
      bandAt(tools, f0, 67.85, 70.65, 3.55, 4.15, -0.04, 0.28, C.stone);
      bandAt(tools, f0, 67.85, 70.65, 6.70, 7.20, -0.04, 0.28, C.stone);
      bandAt(tools, f0, 67.25, 88.40, 7.35, 8.05, -0.10, 0.28, C.stone);
      for (const s of [69.25, 74.55, 79.95, 85.15]) {
        slab(tools, f0, s, 8.35, 1.65, 1.65, 0.70, C.stone, -1.65);
        slab(tools, f0, s, 10.05, 0.16, 0.16, 1.15, C.walnut, -1.65);
      }
      // #300 & #298 twin klokgevels (tuck scrolls within sloped bell cheeks & frame #298 double portal)
      trimGable(tools, f0, 91.45, 9.55, 2.35, 13.05, -0.19, true);
      trimGable(tools, f0, 96.55, 9.55, 2.05, 13.15, -0.19, true);
      bandAt(tools, f0, 94.65, 94.92, 1.15, 3.55, -0.19, 0.24, C.stone);
      bandAt(tools, f0, 96.22, 96.50, 1.15, 3.55, -0.19, 0.24, C.stone);
      bandAt(tools, f0, 94.65, 96.50, 3.45, 3.82, -0.19, 0.26, C.stone);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w, 3.2, 2.8);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: [4.25, 6.45], pitch: 2.8, w: 1.00, o: SASH(2)}];
    if (w.yt > 9.8) rows.push({y: [7.35, 9.45], pitch: 2.8, w: 0.95, o: SASH(2)});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fNorth],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
