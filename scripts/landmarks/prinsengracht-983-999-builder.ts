import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Frame, type Front, type P2, type Zone} from './hand-block-kit';
import source from './prinsengracht-983-999-footprints.json';
import {C, DOOR, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Prinsengracht 983-999 canal frontage (9 monumental panden from Vijzelgracht corner to warehouse #999).
 */
export function buildPrinsengracht983999(_w: number, _d: number, b: BuildingTools) {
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
    const bw = 0.48;
    const h = Math.max(0.8, yPeak - yEave - 0.6);
    const dBack = dWall - 0.35;
    const dFront = Math.max(0.26, dWall + 0.28);
    slab(tools, frame, sc - w / 2, yEave, bw, h, dFront - dBack, C.stone, dBack);
    slab(tools, frame, sc + w / 2, yEave, bw, h, dFront - dBack, C.stone, dBack);
    slab(tools, frame, sc, yPeak - 0.45, Math.min(1.75, w * 0.48), 0.52, dFront - dBack, C.stone, dBack);
    if (hoist) slab(tools, frame, sc, yPeak + 0.05, 0.16, 0.16, 1.15, C.walnut, dBack);
  };

  const fSouth: Front = {
    tag: 'w03-193',
    a: [-6.06, 5.80],
    b: [47.86, 17.87],
    n: norm2(-0.2186, 0.9758),
    ownEdge: true,
    segs: [
      // #983-2 dark charcoal brick + white pilastered doorway (s 0..7.62)
      {
        s: [0, 7.62],
        bands: [[1.20, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 1.55, w: 1.05, y: [1.35, 3.85], o: DOOR(C.dark)},
          {s: 3.80, w: 1.25, y: [1.45, 3.85], o: SASH(2)},
          {s: 6.15, w: 1.25, y: [1.45, 3.85], o: SASH(2)},
          ...[1.55, 3.80, 6.15].flatMap(s => [
            {s, w: 1.15, y: [4.55, 7.25] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [8.05, 10.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #985 slate-grey-black brick + white pilastered doorway (s 7.62..12.56)
      {
        s: [7.62, 12.56],
        bands: [[1.20, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 8.65, w: 0.95, y: [1.35, 3.85], o: DOOR(C.dark)},
          {s: 10.25, w: 1.15, y: [1.45, 3.85], o: SASH(2)},
          {s: 11.75, w: 1.05, y: [1.45, 3.85], o: SASH(2)},
          ...[8.65, 10.25, 11.75].flatMap(s => [
            {s, w: 1.05, y: [4.55, 7.25] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [8.05, 10.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #987-H brown brick cornice house (s 12.56..17.69)
      {
        s: [12.56, 17.69],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 13.65, w: 1.05, y: [1.35, 3.75], o: SASH(2)},
          {s: 15.15, w: 1.05, y: [1.35, 3.75], o: SASH(2)},
          {s: 16.65, w: 0.95, y: [1.35, 3.75], o: DOOR(C.dark)},
          ...[13.65, 15.15, 16.65].flatMap(s => [
            {s, w: 1.00, y: [4.55, 7.05] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.85, 10.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #989 tall 4-storey brown brick over grey stone souterrain (s 17.69..22.65)
      {
        s: [17.69, 22.65],
        bands: [[2.95, C.plinth], [99, C.brick]],
        wins: [
          {s: 18.75, w: 1.15, y: [0.35, 2.45], o: SASH(2)},
          {s: 20.65, w: 1.15, y: [0.35, 2.45], o: {...DOOR(C.dark), bars: [1.85]}},
          ...[18.75, 20.25, 21.65].flatMap(s => [
            {s, w: 1.00, y: [3.65, 6.25] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [6.95, 9.45] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [10.15, 12.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #991 brown-brick klokgevel w/ left door above stoop (s 22.65..27.70)
      {
        s: [22.65, 27.70],
        bands: [[1.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 23.45, w: 0.95, y: [1.65, 4.15], o: DOOR(C.dark)},
          {s: 25.25, w: 1.05, y: [1.55, 4.05], o: SASH(2)},
          {s: 26.85, w: 1.05, y: [1.55, 4.05], o: SASH(2)},
          ...[24.65, 25.95, 27.05].map(s => ({s, w: 0.90, y: [4.75, 7.15] as [number, number], o: SASH(2)})),
          ...[24.65, 25.95, 27.05].map(s => ({s, w: 0.90, y: [7.85, 9.95] as [number, number], o: SASH(2)})),
          {s: 25.80, w: 1.15, y: [10.65, 12.15], o: SASH(2)},
        ],
      },
      // #993-HV dark brown klokgevel w/ right door & carved scrolls (s 27.70..31.06)
      {
        s: [27.70, 31.06],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 28.45, w: 0.95, y: [1.55, 3.95], o: SASH(2)},
          {s: 29.95, w: 0.95, y: [1.55, 3.95], o: DOOR(C.dark)},
          ...[28.45, 30.05].flatMap(s => [
            {s, w: 0.90, y: [4.65, 6.95] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.65, 9.65] as [number, number], o: SASH(2)},
          ]),
          {s: 29.35, w: 1.05, y: [10.45, 11.85], o: SASH(2)},
        ],
      },
      // #995B wide brick spout-gable warehouse-house (s 31.06..37.77)
      {
        s: [31.06, 37.77],
        bands: [[2.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 32.02, w: 0.90, y: [0.35, 2.55], o: {...DOOR(C.dark), bars: [1.90]}},
          {s: 34.45, w: 1.35, y: [0.55, 2.15], o: SASH(2)},
          {s: 36.45, w: 1.35, y: [0.55, 2.15], o: SASH(2)},
          ...[33.55, 35.15, 36.75].flatMap(s => [
            {s, w: 1.05, y: [3.25, 6.15] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [6.85, 9.25] as [number, number], o: SASH(2)},
          ]),
          {s: 35.15, w: 1.25, y: [9.85, 11.45], o: SASH(2)},
        ],
      },
      // #997 dark charcoal 3-bay house w/ diamond fanlight (s 37.77..44.10)
      {
        s: [37.77, 44.10],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 39.15, w: 1.15, y: [1.55, 4.15], o: SASH(2)},
          {s: 40.75, w: 1.15, y: [1.55, 4.15], o: SASH(2)},
          {s: 42.95, w: 1.05, y: [1.65, 4.25], o: DOOR(C.dark)},
          ...[39.15, 40.75].flatMap(s => [
            {s, w: 1.10, y: [4.95, 7.65] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [8.55, 11.15] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [11.85, 13.45] as [number, number], o: SASH(2)},
          ]),
          ...[4.95, 8.55, 11.85].map(y0 => ({s: 42.95, w: 1.00, y: [y0, y0 + 2.25] as [number, number], o: SASH(2)})),
        ],
      },
      // #999 iconic brick warehouse w/ stacked green & open red-brown shutters (s 44.10..50.25)
      {
        s: [44.10, 50.25],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 47.15, w: 1.65, y: [0.35, 2.65], o: {...SHOP(2), bars: [1.95]}},
          {s: 47.15, w: 1.55, y: [3.15, 5.55], o: DOOR(C.red)},
          {s: 47.15, w: 1.55, y: [6.25, 8.55], o: DOOR(C.dark)},
          {s: 47.15, w: 1.55, y: [9.25, 11.55], o: DOOR(C.dark)},
          {s: 47.15, w: 1.55, y: [12.15, 14.45], o: DOOR(C.dark)},
          ...[45.25, 49.05].flatMap(s => [
            {s, w: 0.75, y: [3.45, 4.85] as [number, number], o: SASH(1)},
            {s, w: 0.75, y: [6.55, 7.75] as [number, number], o: SASH(1)},
            {s, w: 0.75, y: [9.55, 10.75] as [number, number], o: SASH(1)},
          ]),
        ],
      },
      // #999A right grey-brick klokgevel wing (s 50.25..55.25)
      {
        s: [50.25, 55.25],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 51.15, w: 0.95, y: [1.55, 3.85], o: DOOR(C.dark)},
          {s: 52.85, w: 1.05, y: [1.55, 3.85], o: SASH(2)},
          {s: 54.25, w: 1.05, y: [1.55, 3.85], o: SASH(2)},
          ...[51.35, 52.75, 54.15].flatMap(s => [
            {s, w: 0.95, y: [4.65, 7.05] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.75, 9.85] as [number, number], o: SASH(2)},
          ]),
          {s: 52.85, w: 1.15, y: [10.65, 12.15], o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      const f0: Frame = {origin: fSouth.a, tangent: F.f.tangent, n: F.f.n};
      // #983-2 & #985 flanking door pilasters + lintels & deep cornices
      bandAt(tools, f0, 0.72, 1.02, 1.35, 4.00, -0.19, 0.24, C.stone);
      bandAt(tools, f0, 2.08, 2.38, 1.35, 4.00, -0.19, 0.24, C.stone);
      bandAt(tools, f0, 0.72, 2.38, 3.92, 4.35, -0.19, 0.26, C.stone);
      bandAt(tools, f0, 0.00, 7.62, 10.85, 11.60, -0.19, 0.28, C.stone);
      bandAt(tools, f0, 7.85, 8.15, 1.35, 4.00, -0.22, 0.24, C.stone);
      bandAt(tools, f0, 9.15, 9.45, 1.35, 4.00, -0.22, 0.24, C.stone);
      bandAt(tools, f0, 7.85, 9.45, 3.92, 4.35, -0.22, 0.26, C.stone);
      bandAt(tools, f0, 7.62, 12.56, 10.85, 11.60, -0.22, 0.28, C.stone);
      // #987-H cornice
      bandAt(tools, f0, 12.56, 17.69, 11.65, 12.38, -0.23, 0.28, C.stone);
      // #989 eaves cornice & ground lintel
      bandAt(tools, f0, 17.69, 22.65, 2.95, 3.25, -0.19, 0.24, C.plinth);
      bandAt(tools, f0, 17.69, 22.65, 14.35, 15.15, -0.19, 0.28, C.stone);
      // #991 klokgevel scrolls & door lintel above stoop (door at 23.45, never cover glass!)
      trimGable(tools, f0, 25.80, 9.95, 3.05, 12.95, -0.10, true);
      bandAt(tools, f0, 22.70, 24.15, 4.20, 4.55, 1.12, 0.26, C.stone);
      // #993-HV scrolls & hoist
      trimGable(tools, f0, 29.35, 9.75, 2.60, 12.90, -0.07, true);
      // #995B segmental spout cap & ground lintel
      bandAt(tools, f0, 33.45, 36.85, 2.55, 2.85, -0.06, 0.24, C.plinth);
      trimGable(tools, f0, 35.15, 9.65, 3.75, 13.15, -0.06, true);
      // #997 bracketed cornice & door lintel above stoop (door at 42.95, never cover glass!)
      bandAt(tools, f0, 37.77, 44.10, 13.75, 14.55, -0.09, 0.28, C.stone);
      bandAt(tools, f0, 42.15, 43.75, 4.28, 4.65, 1.17, 0.26, C.stone);
      // #999 warehouse hoist beam, stone sills, & open reddish lower shutters flanking door
      slab(tools, f0, 47.15, 16.05, 0.18, 0.18, 1.25, C.walnut, -0.45);
      for (const y of [3.05, 6.15, 9.15, 12.05]) bandAt(tools, f0, 46.20, 48.10, y, y + 0.14, -0.10, 0.24, C.stone);
      bandAt(tools, f0, 45.55, 46.35, 3.15, 5.50, -0.10, 0.26, C.red);
      bandAt(tools, f0, 47.95, 48.75, 3.15, 5.50, -0.10, 0.26, C.red);
      // #999A klokgevel scrolls & hoist (wall right half is at d=-0.07)
      trimGable(tools, f0, 52.85, 9.95, 3.10, 13.25, -0.07, true);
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
