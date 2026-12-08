import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Frame, type Front, type P2, type Zone} from './hand-block-kit';
import source from './prinsengracht-1021-1047-footprints.json';
import {C, DOOR, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Prinsengracht 1021-1047 canal frontage (10 panden including De Vergulde & De Silvere Arend warehouses).
 */
export function buildPrinsengracht10211047(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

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
    const dFront = Math.max(0.26, dWall + out);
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
    const bw = 0.46;
    const h = Math.max(0.8, yPeak - yEave - 0.6);
    const dBack = dWall - 0.35;
    const dFront = Math.max(0.26, dWall + 0.28);
    slab(tools, frame, sc - w / 2, yEave, bw, h, dFront - dBack, C.stone, dBack);
    slab(tools, frame, sc + w / 2, yEave, bw, h, dFront - dBack, C.stone, dBack);
    slab(tools, frame, sc, yPeak - 0.45, Math.min(1.65, w * 0.46), 0.50, dFront - dBack, C.stone, dBack);
    if (hoist) slab(tools, frame, sc, yPeak + 0.05, 0.16, 0.16, 1.15, C.walnut, dBack);
  };

  const fSouth: Front = {
    tag: 'w02-193',
    a: [-4.06, 8.61],
    b: [58.39, 23.12],
    n: norm2(-0.2263, 0.9741),
    ownEdge: true,
    segs: [
      // #1021 (s 0..4.73)
      {
        s: [0, 4.73],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 0.95, w: 0.95, y: [1.35, 3.75], o: SASH(2)},
          {s: 2.35, w: 0.95, y: [1.35, 3.75], o: SASH(2)},
          {s: 3.85, w: 0.95, y: [1.35, 3.75], o: DOOR(C.dark)},
          ...[0.95, 2.35, 3.85].flatMap(s => [
            {s, w: 0.90, y: [4.55, 6.95] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.75, 9.95] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [10.65, 12.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #1023 cornice house + shared stoop left door (s 5.46..8.56)
      {
        s: [5.46, 8.56],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 6.15, w: 0.85, y: [1.45, 3.85], o: SASH(2)},
          {s: 7.20, w: 0.85, y: [1.45, 3.85], o: SASH(2)},
          {s: 8.12, w: 0.72, y: [1.45, 3.85], o: {...DOOR(C.dark), bars: [1.85]}},
          ...[6.15, 7.20, 8.12].flatMap(s => [
            {s, w: 0.75, y: [4.65, 7.15] as [number, number], o: SASH(2)},
            {s, w: 0.75, y: [7.95, 10.15] as [number, number], o: SASH(2)},
            {s, w: 0.75, y: [10.95, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #1025 floral-scroll halsgevel + shared stoop right door (s 9.35..14.25)
      {
        s: [9.35, 14.25],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 9.85, w: 0.78, y: [1.45, 3.85], o: {...DOOR(C.dark), bars: [1.85]}},
          {s: 11.45, w: 1.00, y: [1.45, 3.85], o: SASH(2)},
          {s: 13.05, w: 1.00, y: [1.45, 3.85], o: SASH(2)},
          ...[10.05, 11.55, 13.05].flatMap(s => [
            {s, w: 0.90, y: [4.65, 7.15] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.95, 10.15] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [10.95, 12.65] as [number, number], o: SASH(2)},
          ]),
          {s: 11.55, w: 1.15, y: [13.55, 15.15], o: SASH(2)},
        ],
      },
      // #1029A De Vergulde & De Silvere Arend warehouses & flanking brick bays (s 15.01..37.51)
      {
        s: [15.01, 37.51],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 16.45, w: 1.35, y: [1.15, 2.75], o: SASH(2)},
          {s: 19.05, w: 1.35, y: [1.15, 2.75], o: SASH(2)},
          {s: 21.85, w: 0.85, y: [0.55, 2.85], o: {...DOOR(C.dark), bars: [1.85]}},
          ...[16.45, 19.05].flatMap(s => [
            {s, w: 1.35, y: [3.65, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [7.65, 9.75] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [10.65, 12.55] as [number, number], o: SASH(2)},
          ]),
          // De Vergulde Arend loading stack (s ~24.4)
          {s: 24.40, w: 1.45, y: [0.35, 2.85], o: DOOR(C.dark)},
          {s: 24.40, w: 1.45, y: [3.65, 5.95], o: SASH(2)},
          {s: 24.40, w: 1.45, y: [6.75, 9.05], o: SASH(2)},
          {s: 24.40, w: 1.45, y: [9.85, 12.15], o: SASH(2)},
          {s: 24.40, w: 1.45, y: [12.95, 15.15], o: SASH(2)},
          {s: 26.85, w: 0.85, y: [0.55, 2.85], o: {...DOOR(C.dark), bars: [1.85]}},
          {s: 26.85, w: 0.85, y: [3.65, 6.75], o: SASH(2)},
          // Middle brick bays (28.5..32.1)
          {s: 29.25, w: 1.35, y: [1.15, 2.75], o: SASH(2)},
          {s: 31.25, w: 1.35, y: [1.15, 2.75], o: SASH(2)},
          ...[29.25, 31.25].flatMap(s => [
            {s, w: 1.35, y: [3.65, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [7.65, 9.75] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [10.65, 12.55] as [number, number], o: SASH(2)},
          ]),
          // De Silvere Arend loading stack (s ~34.5)
          {s: 34.45, w: 1.45, y: [0.35, 2.85], o: DOOR(C.dark)},
          {s: 34.45, w: 1.45, y: [3.65, 5.95], o: SASH(2)},
          {s: 34.45, w: 1.45, y: [6.75, 9.05], o: SASH(2)},
          {s: 34.45, w: 1.45, y: [9.85, 12.15], o: SASH(2)},
          {s: 34.45, w: 1.45, y: [12.95, 14.95], o: SASH(2)},
        ],
      },
      // #1037 dark charcoal-brown 3-bay halsgevel (s 37.51..41.86)
      {
        s: [37.51, 41.86],
        bands: [[1.20, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 38.55, w: 1.15, y: [1.35, 3.65], o: SASH(2)},
          {s: 40.75, w: 0.90, y: [1.35, 3.85], o: DOOR(C.dark)},
          ...[38.35, 39.65, 40.95].flatMap(s => [
            {s, w: 0.85, y: [4.55, 6.95] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [7.65, 9.75] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [10.45, 12.15] as [number, number], o: SASH(2)},
          ]),
          {s: 39.65, w: 1.05, y: [12.85, 14.15], o: SASH(2)},
        ],
      },
      // #1039 slate-black 3-bay halsgevel with white ground base (s 41.86..46.19)
      {
        s: [41.86, 46.19],
        bands: [[2.55, C.stone], [99, C.charcoal]],
        wins: [
          {s: 42.85, w: 0.90, y: [0.35, 2.35], o: {...DOOR(C.dark), bars: [1.65]}},
          {s: 44.65, w: 1.15, y: [0.75, 2.25], o: SASH(2)},
          ...[42.75, 44.05, 45.25].flatMap(s => [
            {s, w: 0.95, y: [3.25, 6.15] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [6.85, 9.25] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [10.05, 11.75] as [number, number], o: SASH(2)},
          ]),
          {s: 44.05, w: 1.05, y: [12.65, 13.95], o: SASH(2)},
        ],
      },
      // #1041 brown-brick 3-bay halsgevel (s 46.19..50.52)
      {
        s: [46.19, 50.52],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 47.05, w: 0.90, y: [1.35, 3.65], o: {...DOOR(C.dark), bars: [1.90]}},
          {s: 48.35, w: 0.95, y: [1.35, 3.65], o: SASH(2)},
          {s: 49.65, w: 0.95, y: [1.35, 3.65], o: SASH(2)},
          ...[47.05, 48.35, 49.65].flatMap(s => [
            {s, w: 0.85, y: [4.45, 6.85] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [7.65, 9.85] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [10.55, 12.25] as [number, number], o: SASH(2)},
          ]),
          {s: 48.35, w: 1.05, y: [12.95, 14.25], o: SASH(2)},
        ],
      },
      // #1043 brown-brick 3-bay w/ deep bracketed white cornice & stoop (s 50.52..56.60)
      {
        s: [50.52, 56.60],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 51.33, w: 0.90, y: [1.55, 4.05], o: DOOR(C.dark)},
          {s: 53.55, w: 1.15, y: [1.55, 4.05], o: SASH(2)},
          {s: 55.45, w: 1.15, y: [1.55, 4.05], o: SASH(2)},
          ...[51.33, 53.55, 55.45].flatMap(s => [
            {s, w: 0.95, y: [4.85, 7.55] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [8.35, 10.65] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [11.35, 13.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #1045 narrow 3-bay brown-brick halsgevel (s 56.60..61.24)
      {
        s: [56.60, 61.24],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 57.55, w: 0.95, y: [1.35, 3.85], o: SASH(2)},
          {s: 58.95, w: 0.95, y: [1.35, 3.85], o: SASH(2)},
          {s: 60.25, w: 0.90, y: [1.35, 3.85], o: DOOR(C.dark)},
          ...[57.55, 58.95, 60.25].flatMap(s => [
            {s, w: 0.90, y: [4.65, 7.15] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.95, 10.15] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [10.85, 12.65] as [number, number], o: SASH(2)},
          ]),
          {s: 58.95, w: 1.05, y: [13.35, 14.75], o: SASH(2)},
        ],
      },
      // #1047 brown-brick 3-bay klokgevel w/ white ground shopfront/door (s 61.24..64.11)
      {
        s: [61.24, 64.11],
        bands: [[2.95, C.stone], [99, C.brick]],
        wins: [
          {s: 62.15, w: 1.15, y: [0.40, 2.65], o: {...SHOP(2), bars: [1.85]}},
          {s: 63.45, w: 0.80, y: [0.35, 2.65], o: {...DOOR(C.dark), bars: [1.85]}},
          ...[61.85, 62.65, 63.45].flatMap(s => [
            {s, w: 0.65, y: [3.65, 6.25] as [number, number], o: SASH(2)},
            {s, w: 0.65, y: [6.95, 9.25] as [number, number], o: SASH(2)},
          ]),
          {s: 62.65, w: 1.75, y: [10.15, 11.45], o: SASH(3)},
        ],
      },
    ],
    extra: (tools, F) => {
      const f0: Frame = {origin: fSouth.a, tangent: F.f.tangent, n: F.f.n};
      // #1021 white cornice
      bandAt(tools, f0, 0.00, 4.73, 14.85, 15.65, -0.12, 0.28, C.stone);
      // #1023 cornice & #1025 floral halsgevel + shared double portal pilasters & lintel (never over doors!)
      bandAt(tools, f0, 5.46, 8.56, 15.75, 16.55, -0.06, 0.28, C.stone);
      trimGable(tools, f0, 11.55, 13.05, 3.50, 16.75, 0.00, true);
      bandAt(tools, f0, 7.45, 7.75, 1.35, 4.00, -0.03, 0.26, C.stone);
      bandAt(tools, f0, 8.75, 9.22, 1.35, 4.00, -0.03, 0.26, C.stone);
      bandAt(tools, f0, 10.25, 10.55, 1.35, 4.00, -0.03, 0.26, C.stone);
      bandAt(tools, f0, 7.45, 10.55, 3.92, 4.35, -0.03, 0.28, C.stone);
      // De Vergulde Arend (open terracotta shutters) & De Silvere Arend (open white shutters) + pediment
      for (const y0 of [3.65, 6.75, 9.85, 12.95]) {
        bandAt(tools, f0, 22.80, 23.62, y0, y0 + 2.20, 0.17, 0.26, C.red);
        bandAt(tools, f0, 25.18, 25.80, y0, y0 + 2.20, 0.17, 0.26, C.red);
      }
      for (const y0 of [3.65, 6.75, 9.85, 12.95]) {
        bandAt(tools, f0, 32.85, 33.65, y0, y0 + 2.20, 0.01, 0.26, C.stone);
        bandAt(tools, f0, 35.22, 35.80, y0, y0 + 2.20, 0.01, 0.26, C.stone);
      }
      bandAt(tools, f0, 15.01, 22.56, 13.95, 14.45, 0.16, 0.26, C.stone);
      bandAt(tools, f0, 26.23, 32.72, 13.95, 14.45, 0.06, 0.26, C.stone);
      bandAt(tools, f0, 23.30, 25.50, 16.95, 17.75, 0.17, 0.28, C.stone);
      slab(tools, f0, 24.40, 18.05, 0.18, 0.18, 1.35, C.walnut, -0.35);
      bandAt(tools, f0, 33.45, 35.45, 15.65, 16.45, 0.01, 0.28, C.stone);
      slab(tools, f0, 34.45, 17.15, 0.18, 0.18, 1.25, C.walnut, -0.35);
      // #1037, #1039, #1041 halsgevels
      trimGable(tools, f0, 39.65, 12.35, 3.00, 14.85, -0.01, true);
      trimGable(tools, f0, 44.05, 12.15, 3.00, 14.85, -0.02, true);
      trimGable(tools, f0, 48.35, 12.45, 3.00, 14.95, -0.03, true);
      // #1043 deep bracketed white cornice & hoist
      bandAt(tools, f0, 50.52, 56.60, 14.35, 15.45, -0.01, 0.34, C.stone);
      slab(tools, f0, 53.55, 15.60, 0.18, 0.18, 1.25, C.walnut, -0.25);
      // #1045 tall halsgevel & #1047 klokgevel
      trimGable(tools, f0, 58.95, 12.85, 3.10, 15.85, -0.03, true);
      trimGable(tools, f0, 62.65, 11.75, 2.30, 14.75, -0.08, true);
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
    fronts: [fSouth],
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
