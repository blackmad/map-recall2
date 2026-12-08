import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Frame, type Front, type P2, type Zone} from './hand-block-kit';
import source from './kerkstraat-246-266-footprints.json';
import {C, DOOR, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Kerkstraat 246-266 north frontage (9 panden, E -> W from Vijzelgracht corner westwards).
 */
export function buildKerkstraat246266(_w: number, _d: number, b: BuildingTools) {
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

  const fNorth: Front = {
    tag: 'w01-13',
    a: [62.04, 10.85],
    b: [-2.00, -3.90],
    n: norm2(0.2244, -0.9745),
    ownEdge: true,
    segs: [
      // #266 wide 6-bay brown-brick depot (s 0..12.65)
      {
        s: [0, 12.65],
        bands: [[3.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 0.95, w: 0.95, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 3.65, w: 3.15, y: [0.25, 2.75], o: SHOP(3)},
          {s: 8.15, w: 3.15, y: [0.25, 2.75], o: SHOP(3)},
          {s: 11.45, w: 0.95, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...[1.25, 3.15, 5.15, 7.25, 9.25, 11.25].flatMap(s => [
            {s, w: 1.15, y: [3.95, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.25, 9.55] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [10.35, 12.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #264 brown-brick 2-bay house (s 12.65..18.91)
      {
        s: [12.65, 18.91],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 13.75, w: 1.15, y: [1.35, 3.75], o: SASH(2)},
          {s: 15.65, w: 1.15, y: [1.35, 3.75], o: SASH(2)},
          {s: 17.55, w: 0.95, y: [1.35, 3.75], o: DOOR(C.dark)},
          ...[13.75, 15.65, 17.55].flatMap(s => [
            {s, w: 1.10, y: [4.45, 6.95] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.75, 9.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #262-#260 white-plastered 2-bay & brown-brick 2-bay (s 19.95..26.57)
      {
        s: [19.95, 26.57],
        bands: [[1.15, C.plinth], [99, C.stone]],
        wins: [
          {s: 20.95, w: 0.90, y: [1.25, 3.55], o: DOOR(C.dark)},
          {s: 22.25, w: 1.05, y: [1.25, 3.55], o: SASH(2)},
          {s: 24.15, w: 0.90, y: [1.25, 3.55], o: DOOR(C.dark)},
          {s: 25.55, w: 1.05, y: [1.25, 3.55], o: SASH(2)},
          ...[20.95, 22.25, 24.15, 25.55].flatMap(s => [
            {s, w: 0.95, y: [4.35, 6.65] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.35, 9.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #256 wide 5-bay brown-brick cornice house (s 27.28..37.56)
      {
        s: [27.28, 37.56],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 28.45, w: 1.15, y: [1.35, 3.55], o: SASH(2)},
          {s: 30.35, w: 1.15, y: [1.35, 3.55], o: SASH(2)},
          {s: 32.15, w: 0.95, y: [1.25, 3.55], o: DOOR(C.dark)},
          {s: 33.85, w: 1.15, y: [1.35, 3.55], o: SASH(2)},
          {s: 35.65, w: 1.15, y: [1.35, 3.55], o: SASH(2)},
          {s: 36.85, w: 0.90, y: [1.25, 3.55], o: DOOR(C.dark)},
          ...[28.45, 30.35, 32.15, 33.95, 35.85].flatMap(s => [
            {s, w: 1.10, y: [4.45, 7.05] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.85, 10.25] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [11.05, 12.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #252 brown-brick stepped gable (trapgevel) with arched corbel frieze (s 37.56..42.36)
      {
        s: [37.56, 42.36],
        bands: [[3.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 38.65, w: 1.15, y: [0.85, 2.55], o: SASH(2)},
          {s: 40.95, w: 0.95, y: [0.35, 2.75], o: DOOR(C.dark)},
          ...[38.45, 39.95, 41.35].flatMap(s => [
            {s, w: 1.00, y: [3.95, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.45, 9.75] as [number, number], o: SASH(2)},
          ]),
          {s: 39.95, w: 1.15, y: [11.95, 13.55], o: SASH(2)},
        ],
      },
      // #250-#248 dark charcoal 3-bay house w/ crisp white keystones & bands (s 42.36..50.53)
      {
        s: [42.36, 50.53],
        bands: [[1.20, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 43.75, w: 1.35, y: [1.35, 4.15], o: SASH(2)},
          {s: 45.85, w: 1.35, y: [1.35, 4.15], o: SASH(2)},
          {s: 48.25, w: 1.05, y: [1.35, 4.15], o: DOOR(C.dark)},
          ...[43.75, 45.85, 48.25].flatMap(s => [
            {s, w: 1.25, y: [4.95, 7.85] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [8.55, 10.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #246B dark charcoal 3-bay w/ white keystones & cream pilastered shopfront (s 51.42..59.17)
      {
        s: [51.42, 59.17],
        bands: [[3.25, C.stone], [99, C.charcoal]],
        wins: [
          {s: 52.35, w: 0.90, y: [0.35, 2.85], o: DOOR(C.dark)},
          {s: 54.95, w: 2.65, y: [0.35, 2.85], o: SHOP(2)},
          {s: 57.75, w: 0.90, y: [0.35, 2.85], o: DOOR(C.dark)},
          ...[52.65, 55.05, 57.45].flatMap(s => [
            {s, w: 1.15, y: [3.95, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.15, 9.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #246-H west end dark brick 3-bay house (s 60.08..65.72)
      {
        s: [60.08, 65.72],
        bands: [[3.15, C.brick], [99, C.charcoal]],
        wins: [
          {s: 61.45, w: 1.00, y: [0.45, 2.85], o: DOOR(C.dark)},
          {s: 63.35, w: 1.35, y: [0.85, 2.85], o: SASH(2)},
          ...[61.45, 63.85].flatMap(s => [
            {s, w: 1.25, y: [3.95, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [7.35, 9.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      const f0: Frame = {origin: fNorth.a, tangent: F.f.tangent, n: F.f.n};
      // #266 stone lintel & top cornice
      bandAt(tools, f0, 0.00, 12.65, 3.25, 3.55, 0.00, 0.26, C.plinth);
      bandAt(tools, f0, 0.00, 12.65, 13.05, 13.75, 0.00, 0.28, C.stone);
      // #256 deep white bracketed cornice
      bandAt(tools, f0, 27.28, 37.56, 14.35, 15.25, 0.03, 0.28, C.stone);
      // #252 stepped gable coping & corbel frieze
      bandAt(tools, f0, 37.56, 42.36, 10.65, 11.15, 0.01, 0.26, C.stone);
      bandAt(tools, f0, 38.95, 40.95, 14.25, 15.15, 0.01, 0.26, C.stone);
      // #250-#248 white keystones, stringcourses & bracketed cornice
      for (const y of [4.15, 8.05]) bandAt(tools, f0, 42.36, 50.53, y, y + 0.22, -0.01, 0.24, C.stone);
      for (const s of [43.75, 45.85, 48.25]) for (const y of [7.85, 10.65]) bandAt(tools, f0, s - 0.16, s + 0.16, y, y + 0.34, -0.01, 0.24, C.stone);
      bandAt(tools, f0, 42.36, 50.53, 11.15, 11.95, -0.01, 0.28, C.stone);
      // #246B white keystones & top cornice
      for (const y of [6.55, 9.25]) bandAt(tools, f0, 51.42, 59.17, y, y + 0.22, -0.05, 0.24, C.stone);
      bandAt(tools, f0, 51.42, 59.17, 9.55, 10.15, -0.05, 0.28, C.stone);
      // #246-H white lintel band
      bandAt(tools, f0, 60.08, 65.72, 3.15, 3.45, -0.06, 0.24, C.stone);
      bandAt(tools, f0, 60.08, 65.72, 9.85, 10.45, -0.06, 0.26, C.stone);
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
    ledge: C.brick,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
