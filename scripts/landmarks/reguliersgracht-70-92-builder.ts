import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Frame, type Front, type P2, type Zone} from './hand-block-kit';
import source from './reguliersgracht-70-92-footprints.json';
import {C, DOOR, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Reguliersgracht 70-92 west canal bank row (12 panden from Prinsengracht 1049 corner north to Kerkstraat 328).
 */
export function buildReguliersgracht7092(_w: number, _d: number, b: BuildingTools) {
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
    const bw = 0.44;
    const h = Math.max(0.8, yPeak - yEave - 0.6);
    const dBack = dWall - 0.35;
    const dFront = Math.max(0.24, dWall + 0.26);
    slab(tools, frame, sc - w / 2, yEave, bw, h, dFront - dBack, C.stone, dBack);
    slab(tools, frame, sc + w / 2, yEave, bw, h, dFront - dBack, C.stone, dBack);
    slab(tools, frame, sc, yPeak - 0.45, Math.min(1.55, w * 0.46), 0.48, dFront - dBack, C.stone, dBack);
    if (hoist) slab(tools, frame, sc, yPeak + 0.05, 0.16, 0.16, 1.05, C.walnut, dBack);
  };

  const fEast: Front = {
    tag: 'w01-88',
    a: [8.83, 60.60],
    b: [6.47, -1.92],
    n: norm2(0.9993, -0.0378),
    ownEdge: true,
    segs: [
      // #92 Prinsengracht 1049 corner klokgevel (s 0..4.27)
      {
        s: [0, 4.27],
        bands: [[2.95, C.stone], [99, C.red]],
        wins: [
          {s: 0.75, w: 0.85, y: [0.35, 2.55], o: {...DOOR(C.dark), bars: [1.80]}},
          {s: 2.65, w: 2.45, y: [0.45, 2.55], o: {...SHOP(2), bars: [1.80]}},
          {s: 1.25, w: 1.25, y: [3.45, 5.45], o: SASH(2)},
          {s: 2.95, w: 1.25, y: [3.45, 5.45], o: SASH(2)},
          {s: 2.10, w: 1.35, y: [6.05, 7.65], o: SASH(2)},
          {s: 2.10, w: 0.95, y: [8.15, 9.25], o: {...DOOR(C.dark), bars: []}},
        ],
      },
      // #90 slate-grey 3-bay house w/ slate-grey ground shopfront (s 4.27..9.41)
      {
        s: [4.27, 9.41],
        bands: [[3.05, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 5.05, w: 0.90, y: [0.35, 2.75], o: DOOR(C.dark)},
          {s: 6.45, w: 1.15, y: [0.65, 2.75], o: SASH(2)},
          {s: 8.15, w: 1.15, y: [0.65, 2.75], o: SASH(2)},
          ...[5.15, 6.75, 8.35].flatMap(s => [
            {s, w: 1.05, y: [3.65, 6.25] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [6.95, 9.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #88 dark charcoal 2-bay house (s 9.41..13.60)
      {
        s: [9.41, 13.60],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 10.65, w: 1.15, y: [1.35, 3.65], o: SASH(2)},
          {s: 12.35, w: 1.15, y: [1.35, 3.65], o: SASH(2)},
          ...[10.65, 12.35].flatMap(s => [
            {s, w: 1.05, y: [4.35, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.35, 9.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #86 & #84 brown-brick 2-bay houses (s 13.60..22.01)
      {
        s: [13.60, 22.01],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 15.05, w: 1.15, y: [1.35, 3.55], o: SASH(2)},
          {s: 16.75, w: 1.15, y: [1.35, 3.55], o: SASH(2)},
          {s: 18.85, w: 1.15, y: [1.35, 3.75], o: SASH(2)},
          {s: 20.65, w: 1.15, y: [1.35, 3.75], o: SASH(2)},
          ...[15.05, 16.75, 18.85, 20.65].flatMap(s => [
            {s, w: 1.05, y: [4.35, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.35, 9.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #82 warehouse-neck gable (s 22.01..28.33)
      {
        s: [22.01, 28.33],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 23.05, w: 1.05, y: [1.35, 2.95], o: SASH(2)},
          {s: 25.05, w: 1.55, y: [1.35, 2.95], o: SASH(2)},
          {s: 27.25, w: 0.95, y: [1.25, 3.65], o: DOOR(C.dark)},
          {s: 25.05, w: 1.45, y: [3.65, 6.25], o: DOOR(C.dark)},
          {s: 25.05, w: 1.45, y: [6.85, 9.35], o: DOOR(C.dark)},
          {s: 25.05, w: 1.35, y: [9.85, 11.45], o: SASH(2)},
          {s: 25.05, w: 0.95, y: [11.95, 13.05], o: {...DOOR(C.dark), bars: []}},
          ...[23.25, 26.85].flatMap(s => [
            {s, w: 0.70, y: [4.45, 5.75] as [number, number], o: SASH(1)},
            {s, w: 0.70, y: [7.25, 8.55] as [number, number], o: SASH(1)},
          ]),
        ],
      },
      // #80 brown-brick 2-bay house (s 28.33..34.48)
      {
        s: [28.33, 34.48],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 29.55, w: 1.25, y: [1.45, 4.15], o: SASH(2)},
          {s: 31.35, w: 1.25, y: [1.45, 4.15], o: SASH(2)},
          {s: 33.15, w: 0.95, y: [1.45, 4.15], o: DOOR(C.dark)},
          ...[29.55, 31.35, 33.15].flatMap(s => [
            {s, w: 1.15, y: [4.85, 7.25] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.95, 9.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #78 wide 4-bay brown brick w/ cream shopfront (s 34.48..43.77)
      {
        s: [34.48, 43.77],
        bands: [[3.15, C.stone], [99, C.brick]],
        wins: [
          {s: 36.15, w: 2.35, y: [0.45, 2.85], o: SHOP(2)},
          {s: 39.25, w: 2.45, y: [0.35, 2.85], o: SHOP(2)},
          {s: 42.35, w: 1.00, y: [0.35, 2.85], o: DOOR(C.dark)},
          ...[35.85, 37.95, 40.05, 42.05].flatMap(s => [
            {s, w: 1.25, y: [3.75, 6.25] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [6.85, 9.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #76 dark charcoal spout gable (s 43.77..47.93)
      {
        s: [43.77, 47.93],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 45.25, w: 1.55, y: [1.55, 3.85], o: SASH(3)},
          {s: 47.15, w: 0.90, y: [1.55, 3.85], o: DOOR(C.dark)},
          ...[44.95, 46.85].map(s => ({s, w: 1.15, y: [4.45, 6.75] as [number, number], o: SASH(2)})),
          {s: 45.85, w: 1.25, y: [7.25, 9.05], o: SASH(2)},
          {s: 45.85, w: 0.95, y: [9.65, 11.05], o: {...DOOR(C.dark), bars: []}},
        ],
      },
      // #74 brown-brick halsgevel (s 47.93..52.38)
      {
        s: [47.93, 52.38],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 49.05, w: 1.10, y: [1.35, 3.65], o: SASH(2)},
          {s: 51.05, w: 1.10, y: [1.35, 3.65], o: SASH(2)},
          ...[49.05, 51.05].flatMap(s => [
            {s, w: 1.05, y: [4.35, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.35, 9.25] as [number, number], o: SASH(2)},
          ]),
          {s: 50.05, w: 1.15, y: [9.85, 11.15], o: SASH(2)},
        ],
      },
      // #72 slate-blue-grey 2-bay house w/ white keystones & mansard (s 52.38..57.23)
      {
        s: [52.38, 57.23],
        bands: [[3.15, C.stone], [99, C.charcoal]],
        wins: [
          {s: 53.75, w: 1.45, y: [0.35, 2.75], o: SHOP(2)},
          {s: 55.95, w: 0.95, y: [0.35, 2.75], o: DOOR(C.dark)},
          ...[53.65, 55.85].flatMap(s => [
            {s, w: 1.25, y: [3.85, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [7.25, 9.55] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [10.25, 12.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #70 brown-brick 3-bay corner house w/ white timber shopfront (s 57.23..62.57)
      {
        s: [57.23, 62.57],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 58.25, w: 1.25, y: [0.45, 2.75], o: SASH(2)},
          {s: 59.95, w: 0.95, y: [0.35, 2.75], o: DOOR(C.dark)},
          {s: 61.55, w: 1.25, y: [0.45, 2.75], o: SASH(2)},
          ...[58.15, 59.95, 61.55].flatMap(s => [
            {s, w: 1.15, y: [4.05, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.55, 10.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      const f0: Frame = {origin: fEast.a, tangent: F.f.tangent, n: F.f.n};
      // #92 klokgevel scrolls & shop lintel
      bandAt(tools, f0, 0.00, 4.27, 2.95, 3.25, 0.07, 0.24, C.stone);
      trimGable(tools, f0, 2.10, 6.15, 2.75, 10.15, 0.07, false);
      // #90 shop lintel & white cornice; #88 cornice
      bandAt(tools, f0, 4.27, 9.41, 3.05, 3.30, 0.06, 0.24, C.stone);
      bandAt(tools, f0, 4.27, 9.41, 10.15, 10.95, 0.06, 0.26, C.stone);
      bandAt(tools, f0, 9.41, 13.60, 10.15, 10.85, 0.08, 0.26, C.stone);
      // #82 warehouse shutters & rounded crest
      for (const y0 of [3.65, 6.85]) {
        bandAt(tools, f0, 23.75, 24.22, y0, y0 + 2.35, -0.03, 0.24, C.dark);
        bandAt(tools, f0, 25.88, 26.35, y0, y0 + 2.35, -0.03, 0.24, C.dark);
      }
      trimGable(tools, f0, 25.05, 9.55, 3.30, 13.75, -0.03, true);
      // #78 white shopfront lintel & eaves frieze
      bandAt(tools, f0, 34.48, 43.77, 3.05, 3.35, -0.07, 0.26, C.stone);
      bandAt(tools, f0, 34.48, 43.77, 9.25, 9.95, -0.07, 0.28, C.stone);
      // #76 spout gable scrolls & hoist
      trimGable(tools, f0, 45.85, 7.65, 3.00, 12.05, 0.03, true);
      // #74 halsgevel & triangular pediment
      trimGable(tools, f0, 50.05, 9.25, 3.00, 11.75, 0.02, true);
      // #72 keystones & cornice
      for (const s of [53.65, 55.85]) for (const y of [6.45, 9.55, 12.15]) bandAt(tools, f0, s - 0.16, s + 0.16, y, y + 0.34, -0.02, 0.24, C.stone);
      bandAt(tools, f0, 52.38, 57.23, 12.45, 13.15, -0.02, 0.28, C.stone);
      // #70 Kerkstraat corner white cornice
      bandAt(tools, f0, 57.23, 62.57, 3.45, 3.75, 0.05, 0.26, C.stone);
      bandAt(tools, f0, 57.23, 62.57, 11.25, 12.05, 0.05, 0.28, C.stone);
    },
  };

  // Prinsengracht 1049 return wall on #92 south edge (len ~7.2m)
  const fSouth: Front = {
    tag: 'w03-193',
    a: [0.80, 58.95],
    b: [8.00, 60.58],
    n: norm2(-0.2210, 0.9753),
    ownEdge: true,
    segs: [
      {
        s: [0, 7.38],
        bands: [[2.95, C.stone], [99, C.red]],
        wins: [
          {s: 2.25, w: 1.25, y: [0.45, 2.55], o: SASH(2)},
          {s: 4.55, w: 1.25, y: [0.45, 2.55], o: SASH(2)},
          {s: 6.35, w: 0.90, y: [0.35, 2.65], o: DOOR(C.dark)},
          ...[2.25, 5.15].flatMap(s => [
            {s, w: 1.15, y: [3.45, 5.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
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
    fronts: [fEast, fSouth],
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
