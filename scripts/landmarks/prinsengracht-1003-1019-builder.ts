import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Frame, type Front, type P2, type Zone} from './hand-block-kit';
import source from './prinsengracht-1003-1019-footprints.json';
import {C, DOOR, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Prinsengracht 1003-1019 canal frontage (10 panden including GM 207046 Prinsengracht 1011-1017 quartet).
 */
export function buildPrinsengracht10031019(_w: number, _d: number, b: BuildingTools) {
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
  ) => {
    const bw = 0.46;
    const h = Math.max(0.8, yPeak - yEave - 0.6);
    const dBack = dWall - 0.35;
    const dFront = Math.max(0.24, dWall + 0.26);
    slab(tools, frame, sc - w / 2, yEave, bw, h, dFront - dBack, C.stone, dBack);
    slab(tools, frame, sc + w / 2, yEave, bw, h, dFront - dBack, C.stone, dBack);
    slab(tools, frame, sc, yPeak - 0.45, Math.min(1.60, w * 0.46), 0.50, dFront - dBack, C.stone, dBack);
  };

  const fSouth: Front = {
    tag: 'w01-193',
    a: [-4.15, 5.34],
    b: [51.66, 18.26],
    n: norm2(-0.2256, 0.9742),
    ownEdge: true,
    segs: [
      // #1003 (s 0..4.82)
      {
        s: [0, 4.82],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 0.95, w: 0.95, y: [1.35, 3.65], o: DOOR(C.dark)},
          {s: 2.45, w: 1.00, y: [1.35, 3.65], o: SASH(2)},
          {s: 3.95, w: 1.00, y: [1.35, 3.65], o: SASH(2)},
          ...[0.95, 2.45, 3.95].flatMap(s => [
            {s, w: 0.95, y: [4.35, 6.75] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.45, 9.55] as [number, number], o: SASH(2)},
          ]),
          {s: 2.45, w: 1.15, y: [10.35, 11.75], o: SASH(2)},
        ],
      },
      // #1005 klokgevel (s 4.82..9.65; left stoop d=+1.22 on 4.82..6.21)
      {
        s: [4.82, 9.65],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 5.52, w: 0.90, y: [1.55, 3.95], o: DOOR(C.dark)},
          {s: 7.25, w: 1.00, y: [1.45, 3.75], o: SASH(2)},
          {s: 8.75, w: 1.00, y: [1.45, 3.75], o: SASH(2)},
          ...[7.25, 8.75].flatMap(s => [
            {s, w: 0.95, y: [4.55, 6.95] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.65, 9.75] as [number, number], o: SASH(2)},
          ]),
          ...[4.55, 7.65].map(y0 => ({s: 5.52, w: 0.85, y: [y0, y0 + 2.05] as [number, number], o: SASH(2)})),
          {s: 7.95, w: 1.15, y: [10.55, 12.05], o: SASH(2)},
        ],
      },
      // #1007 klokgevel (s 9.65..14.46; right stoop d=+1.17 on 13.07..14.46)
      {
        s: [9.65, 14.46],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 10.65, w: 1.00, y: [1.45, 3.75], o: SASH(2)},
          {s: 12.15, w: 1.00, y: [1.45, 3.75], o: SASH(2)},
          {s: 13.76, w: 0.90, y: [1.55, 3.95], o: DOOR(C.dark)},
          ...[10.65, 12.15, 13.45].flatMap(s => [
            {s, w: 0.95, y: [4.55, 6.95] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.65, 9.75] as [number, number], o: SASH(2)},
          ]),
          {s: 11.45, w: 1.15, y: [10.55, 12.05], o: SASH(2)},
        ],
      },
      // #1009 halsgevel with crossed wheel fanlight (s 14.46..20.19)
      {
        s: [14.46, 20.19],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 15.65, w: 0.95, y: [1.45, 3.85], o: DOOR(C.dark)},
          {s: 17.35, w: 1.10, y: [1.45, 3.85], o: SASH(2)},
          {s: 19.05, w: 1.10, y: [1.45, 3.85], o: SASH(2)},
          ...[15.65, 17.35, 19.05].flatMap(s => [
            {s, w: 1.00, y: [4.55, 6.95] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.65, 9.75] as [number, number], o: SASH(2)},
          ]),
          {s: 17.35, w: 1.25, y: [10.55, 12.15], o: SASH(2)},
        ],
      },
      // #1011-#1017 GM 207046 quartet (s 20.19..45.23)
      {
        s: [20.19, 45.23],
        bands: [[4.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 21.45, w: 1.25, y: [1.15, 3.45], o: SASH(2)},
          {s: 23.35, w: 1.25, y: [1.15, 3.45], o: SASH(2)},
          {s: 25.35, w: 1.10, y: [0.85, 3.45], o: DOOR(C.dark)},
          ...[21.45, 23.35, 25.35].flatMap(s => [
            {s, w: 1.20, y: [4.65, 7.65] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [8.45, 11.15] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [12.35, 14.85] as [number, number], o: SASH(2)},
          ]),
          {s: 27.65, w: 1.10, y: [0.85, 3.45], o: DOOR(C.dark)},
          {s: 29.65, w: 1.25, y: [1.15, 3.45], o: SASH(2)},
          {s: 31.65, w: 1.25, y: [1.15, 3.45], o: SASH(2)},
          ...[27.65, 29.65, 31.65].flatMap(s => [
            {s, w: 1.20, y: [4.65, 7.65] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [8.45, 11.15] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [12.35, 14.85] as [number, number], o: SASH(2)},
          ]),
          {s: 33.95, w: 1.25, y: [1.15, 3.45], o: SASH(2)},
          {s: 35.85, w: 1.25, y: [1.15, 3.45], o: SASH(2)},
          {s: 37.85, w: 1.15, y: [0.85, 3.45], o: DOOR(C.dark)},
          ...[33.95, 35.85, 37.85].flatMap(s => [
            {s, w: 1.20, y: [4.65, 7.65] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [8.45, 11.15] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [12.35, 14.85] as [number, number], o: SASH(2)},
          ]),
          {s: 40.15, w: 1.25, y: [1.15, 3.45], o: SASH(2)},
          {s: 42.15, w: 1.25, y: [1.15, 3.45], o: SASH(2)},
          {s: 44.05, w: 1.10, y: [0.85, 3.45], o: DOOR(C.dark)},
          ...[40.15, 42.15, 44.05].flatMap(s => [
            {s, w: 1.20, y: [4.65, 7.65] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [8.45, 11.15] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [12.35, 14.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #1019 & #1019A-H twin houses (s 45.23..57.28)
      {
        s: [45.23, 57.28],
        bands: [[2.15, C.plinth], [99, C.red]],
        wins: [
          {s: 46.55, w: 1.20, y: [2.35, 4.75], o: SASH(2)},
          {s: 48.35, w: 1.20, y: [2.35, 4.75], o: SASH(2)},
          {s: 50.35, w: 1.00, y: [1.15, 3.85], o: DOOR(C.walnut)},
          {s: 52.15, w: 1.00, y: [1.15, 3.85], o: DOOR(C.walnut)},
          {s: 54.05, w: 1.20, y: [2.35, 4.75], o: SASH(2)},
          {s: 55.85, w: 1.20, y: [2.35, 4.75], o: SASH(2)},
          ...[46.55, 48.35, 50.25, 52.25, 54.05, 55.85].flatMap(s => [
            {s, w: 1.15, y: [5.75, 8.65] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [9.55, 12.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      const f0: Frame = {origin: fSouth.a, tangent: F.f.tangent, n: F.f.n};
      // #1005, #1007, #1009 gable trims
      trimGable(tools, f0, 7.95, 9.85, 3.00, 12.85, 0.03);
      trimGable(tools, f0, 11.45, 9.95, 3.00, 13.05, 0.01);
      trimGable(tools, f0, 17.35, 10.15, 3.50, 13.45, -0.04);
      // #1011-#1017 stone ground cornice, stringcourse & modillion cornice (wall d ranges -0.03..-0.19)
      bandAt(tools, f0, 20.19, 45.23, 4.10, 4.35, -0.02, 0.28, C.plinth);
      bandAt(tools, f0, 20.19, 45.23, 11.45, 11.95, -0.02, 0.28, C.stone);
      bandAt(tools, f0, 20.19, 45.23, 15.65, 16.35, -0.02, 0.30, C.stone);
      // White architraves on central 1F windows & upper keystones
      for (const sc of [23.35, 29.65, 35.85, 42.15]) {
        bandAt(tools, f0, sc - 0.85, sc + 0.85, 7.65, 8.05, -0.02, 0.26, C.stone);
        bandAt(tools, f0, sc - 0.22, sc + 0.22, 11.15, 11.42, -0.02, 0.26, C.stone);
        bandAt(tools, f0, sc - 0.22, sc + 0.22, 14.85, 15.18, -0.02, 0.26, C.stone);
      }
      // #1019-#1019A twin modillion cornice (below 14.30 wall top) & Corinthian double-arched portico frame
      bandAt(tools, f0, 49.40, 53.10, 3.95, 4.45, -0.06, 0.34, C.stone);
      bandAt(tools, f0, 49.35, 49.82, 0.00, 4.10, -0.06, 0.30, C.stone);
      bandAt(tools, f0, 51.02, 51.48, 0.00, 4.10, -0.06, 0.30, C.stone);
      bandAt(tools, f0, 52.68, 53.15, 0.00, 4.10, -0.06, 0.30, C.stone);
      bandAt(tools, f0, 45.23, 57.28, 13.35, 14.05, -0.06, 0.30, C.stone);
      // Curved projecting iron balcony (#1019A)
      bandAt(tools, f0, 53.30, 54.80, 5.45, 5.75, -0.06, 0.42, C.dark);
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
