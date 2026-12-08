import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Frame, type Front, type P2, type Zone} from './hand-block-kit';
import source from './prinsengracht-963-981-footprints.json';
import {C, DOOR, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Prinsengracht 963-981 canal frontage (10 contiguous panden between Vijzelstraat and Vijzelgracht).
 *
 * Measured against Gemeente Amsterdam rectified canal panos (CC BY 4.0) S_0..S_2:
 *  - #963A (s 0..6.01): brown-brick 3-bay w/ arched stone portal & 2-storey projecting centre bay
 *  - #965-H (s 6.01..12.22): brown-brick 3-bay w/ projecting right wing (d +1.10/+0.77) & spoke-fanlight door
 *  - #967 (s 12.22..17.32): tall dark-reddish brick 3-bay cornice house w/ arched dormer
 *  - #969 (s 17.32..22.30): brown-brick 3-bay halsgevel w/ sandstone scrolls & 3DBAG stoop (d +1.24)
 *  - #971 (s 22.30..27.35): brown-brick 3-bay cornice house w/ rounded-pediment hoist dormer
 *  - #973 (s 27.35..32.42): brown-brick spout/stepped neck gable w/ stone coping
 *  - #975 (s 32.42..37.48): brown-brick 3-bay halsgevel w/ white cornice & right classical door
 *  - #977-H (s 37.48..41.70): tall 4-storey brown brick w/ sandstone lintel bands & bracketed cornice
 *  - #979 (s 41.70..45.78): brown-brick 3-bay klokgevel w/ white door frame right
 *  - #981 (s 45.78..49.60): brown-brick 3-bay w/ rusticated grey stone ground porch (GM 207049) & cornice
 */
export function buildPrinsengracht963981(_w: number, _d: number, b: BuildingTools) {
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
    const dFront = Math.max(0.26, dWall + 0.26);
    slab(tools, frame, sc - w / 2, yEave, bw, h, dFront - dBack, C.stone, dBack);
    slab(tools, frame, sc + w / 2, yEave, bw, h, dFront - dBack, C.stone, dBack);
    slab(tools, frame, sc, yPeak - 0.45, Math.min(1.65, w * 0.46), 0.52, dFront - dBack, C.stone, dBack);
    if (hoist) slab(tools, frame, sc, yPeak + 0.05, 0.16, 0.16, 1.15, C.walnut, dBack);
  };

  const fSouth: Front = {
    tag: 'w02-193',
    a: [-4.75, 7.98],
    b: [43.61, 19.02],
    n: norm2(-0.2226, 0.9749),
    ownEdge: true,
    segs: [
      // #963A (s 0..6.01)
      {
        s: [0, 6.01],
        bands: [[1.15, C.plinth], [3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 1.40, w: 1.05, y: [1.30, 3.30], o: DOOR(C.dark)},
          {s: 3.15, w: 1.15, y: [1.30, 3.30], o: SASH(2)},
          {s: 4.85, w: 1.15, y: [1.30, 3.30], o: SASH(2)},
          ...[1.25, 3.00, 4.75].flatMap(s => [
            {s, w: 1.05, y: [4.25, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.55, 9.85] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [10.45, 12.25] as [number, number], o: SASH(2)},
          ]),
          {s: 3.00, w: 1.35, y: [13.25, 14.85], o: SASH(2)},
        ],
      },
      // #965-H (s 6.01..12.22; right wing 10.03..12.21 steps forward to d=+1.10/+0.77)
      {
        s: [6.01, 12.22],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 7.25, w: 1.15, y: [1.35, 3.65], o: SASH(2)},
          {s: 8.95, w: 1.15, y: [1.35, 3.65], o: SASH(2)},
          {s: 11.12, w: 1.05, y: [1.35, 3.65], o: DOOR(C.dark)},
          ...[7.25, 8.95].flatMap(s => [
            {s, w: 1.10, y: [4.45, 6.95] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.75, 9.95] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [10.55, 12.25] as [number, number], o: SASH(2)},
          ]),
          ...[4.45, 7.75, 10.55].map(y0 => ({s: 11.12, w: 1.05, y: [y0, y0 + 2.05] as [number, number], o: SASH(2)})),
        ],
      },
      // #967 (s 12.22..17.32)
      {
        s: [12.22, 17.32],
        bands: [[1.15, C.plinth], [99, C.red]],
        wins: [
          {s: 13.15, w: 0.95, y: [1.35, 3.65], o: DOOR(C.dark)},
          {s: 14.75, w: 1.05, y: [1.35, 3.65], o: SASH(2)},
          {s: 16.35, w: 1.05, y: [1.35, 3.65], o: SASH(2)},
          ...[13.15, 14.75, 16.35].flatMap(s => [
            {s, w: 1.00, y: [4.55, 7.05] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.85, 10.15] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [10.95, 12.95] as [number, number], o: SASH(2)},
          ]),
          {s: 14.75, w: 1.35, y: [15.45, 16.95], o: SASH(2)},
        ],
      },
      // #969 halsgevel (s 17.32..22.30)
      {
        s: [17.32, 22.30],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 18.45, w: 0.95, y: [1.45, 3.65], o: DOOR(C.dark)},
          {s: 19.95, w: 1.05, y: [1.45, 3.65], o: SASH(2)},
          {s: 21.35, w: 0.95, y: [1.65, 3.65], o: SASH(2)},
          ...[18.45, 19.85, 21.25].flatMap(s => [
            {s, w: 0.95, y: [4.35, 6.75] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.45, 9.55] as [number, number], o: SASH(2)},
          ]),
          {s: 19.85, w: 1.15, y: [10.15, 11.45], o: SASH(2)},
        ],
      },
      // #971 (s 22.30..27.35)
      {
        s: [22.30, 27.35],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 23.35, w: 1.05, y: [1.35, 3.65], o: SASH(2)},
          {s: 24.85, w: 1.05, y: [1.35, 3.65], o: SASH(2)},
          {s: 26.35, w: 0.95, y: [1.35, 3.65], o: DOOR(C.dark)},
          ...[23.35, 24.85, 26.35].flatMap(s => [
            {s, w: 1.00, y: [4.35, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.45, 9.65] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [10.35, 12.15] as [number, number], o: SASH(2)},
          ]),
          {s: 24.85, w: 1.35, y: [13.15, 14.75], o: SASH(2)},
        ],
      },
      // #973 spout/stepped gable (s 27.35..32.42)
      {
        s: [27.35, 32.42],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 28.45, w: 0.95, y: [1.35, 3.65], o: DOOR(C.dark)},
          {s: 29.95, w: 1.05, y: [1.35, 3.65], o: SASH(2)},
          {s: 31.45, w: 1.05, y: [1.35, 3.65], o: SASH(2)},
          ...[28.45, 29.95, 31.45].flatMap(s => [
            {s, w: 0.95, y: [4.35, 6.65] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.35, 9.35] as [number, number], o: SASH(2)},
          ]),
          {s: 29.95, w: 1.25, y: [10.15, 11.45], o: SASH(2)},
        ],
      },
      // #975 halsgevel (s 32.42..37.48)
      {
        s: [32.42, 37.48],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 33.45, w: 1.05, y: [1.35, 3.65], o: SASH(2)},
          {s: 34.95, w: 1.05, y: [1.35, 3.65], o: SASH(2)},
          {s: 36.45, w: 0.95, y: [1.35, 3.65], o: DOOR(C.dark)},
          ...[33.45, 34.95, 36.45].flatMap(s => [
            {s, w: 0.95, y: [4.35, 6.75] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.45, 9.55] as [number, number], o: SASH(2)},
          ]),
          {s: 34.95, w: 1.15, y: [10.25, 11.65], o: SASH(2)},
        ],
      },
      // #977-H tall 4-storey brick (s 37.48..41.70)
      {
        s: [37.48, 41.70],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 38.45, w: 0.95, y: [1.35, 3.65], o: DOOR(C.dark)},
          {s: 39.85, w: 1.00, y: [1.35, 3.65], o: SASH(2)},
          {s: 41.00, w: 0.95, y: [1.35, 3.65], o: SASH(2)},
          ...[38.35, 39.65, 40.95].flatMap(s => [
            {s, w: 0.90, y: [4.35, 6.65] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.35, 9.55] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [10.15, 12.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #979 klokgevel (s 41.70..45.78)
      {
        s: [41.70, 45.78],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 42.55, w: 0.95, y: [1.35, 3.65], o: SASH(2)},
          {s: 43.75, w: 0.95, y: [1.35, 3.65], o: SASH(2)},
          {s: 44.95, w: 0.90, y: [1.35, 3.65], o: DOOR(C.dark)},
          ...[42.55, 43.75, 44.95].flatMap(s => [
            {s, w: 0.90, y: [4.35, 6.75] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.45, 9.45] as [number, number], o: SASH(2)},
          ]),
          {s: 43.75, w: 1.15, y: [10.25, 11.75], o: SASH(2)},
        ],
      },
      // #981 GM 207049 rusticated ground porch (s 45.78..49.60)
      {
        s: [45.78, 49.60],
        bands: [[3.75, C.plinth], [99, C.brick]],
        wins: [
          {s: 46.65, w: 0.95, y: [0.35, 3.25], o: DOOR(C.dark)},
          {s: 48.25, w: 1.15, y: [0.65, 3.15], o: SASH(2)},
          ...[46.65, 48.35].flatMap(s => [
            {s, w: 1.05, y: [4.35, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.65, 10.05] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [10.65, 12.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      const f0: Frame = {origin: fSouth.a, tangent: F.f.tangent, n: F.f.n};
      bandAt(tools, f0, 0.00, 6.01, 3.55, 3.90, -0.14, 0.24, C.stone);
      bandAt(tools, f0, 0.00, 6.01, 12.55, 13.15, -0.14, 0.24, C.stone);
      // #965-H main wall cornice & projecting wing cornice (wing 10.03..12.21 at d=+0.77)
      bandAt(tools, f0, 6.01, 10.00, 12.75, 13.55, -0.11, 0.26, C.stone);
      bandAt(tools, f0, 10.06, 12.16, 12.75, 13.55, 0.77, 0.28, C.stone);
      // #967 deep bracketed white cornice & pediment dormer
      bandAt(tools, f0, 12.22, 17.32, 14.85, 15.65, -0.07, 0.28, C.stone);
      bandAt(tools, f0, 13.85, 15.65, 17.05, 17.45, -0.07, 0.28, C.stone);
      // #969 halsgevel scrolls
      trimGable(tools, f0, 19.85, 9.85, 3.50, 12.55, -0.01, false);
      // #971 cornice & curved hoist dormer
      bandAt(tools, f0, 22.30, 27.35, 12.45, 13.25, -0.01, 0.28, C.stone);
      bandAt(tools, f0, 24.00, 25.70, 14.85, 15.25, -0.01, 0.28, C.stone);
      slab(tools, f0, 24.85, 15.25, 0.16, 0.16, 1.05, C.walnut, -0.25);
      // #973 spout gable & hoist
      trimGable(tools, f0, 29.95, 9.65, 3.55, 12.95, -0.04, true);
      // #975 halsgevel
      trimGable(tools, f0, 34.95, 9.95, 3.50, 13.25, -0.06, false);
      // #977-H lintel bands & bracketed cornice
      for (const y of [6.85, 9.75]) bandAt(tools, f0, 37.48, 41.70, y, y + 0.18, -0.05, 0.24, C.stone);
      bandAt(tools, f0, 37.48, 41.70, 12.65, 13.45, -0.05, 0.28, C.stone);
      // #979 klokgevel scrolls & hoist
      trimGable(tools, f0, 43.75, 9.95, 3.10, 13.35, 0.05, true);
      // #981 stone porch cornice & top modillion cornice
      bandAt(tools, f0, 45.78, 49.60, 3.75, 4.10, -0.05, 0.28, C.plinth);
      bandAt(tools, f0, 45.78, 49.60, 12.25, 12.95, -0.05, 0.28, C.stone);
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
