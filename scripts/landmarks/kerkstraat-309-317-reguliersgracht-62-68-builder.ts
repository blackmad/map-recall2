import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './kerkstraat-309-317-reguliersgracht-62-68-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Kerkstraat 309-317 + Reguliersgracht 62-68 (9 panden L-corner block).
 *
 * Read from Gemeente Amsterdam panoramas (w01-87..w08-103 2025):
 *  - Kerkstraat N side (deg=193, W->E #309..#317 & #68 side wing, len=35.8 m):
 *      * #309-311 (pands 0-1, s=0..11.20): warm brown brick (C.brick) over continuous white glazed shopfront;
 *      * #313, #315, #317 (pands 2-4, s=11.20..24.10): dark charcoal brick (C.charcoal) with black doors,
 *        Juliet balconies, wrought-iron ground guards & white cornice/gables;
 *      * #68 Kerkstraat corner wing (pand 5, s=24.10..35.80): curved dark charcoal brick over grey souterrain,
 *        attic frieze lights & deep white cornice.
 *  - Reguliersgracht W side (deg=87-88, S->N #68..#62, len=19.2 m):
 *      * #68 (pand 5, s=0..5.6): dark charcoal 3-bay canal corner;
 *      * #66 (pand 6, s=5.6..10.3): dark charcoal 2-bay over stone plinth + cornice;
 *      * #64, #62 (pands 7-8, s=10.3..19.2): warm red-brown brick (C.red) with stone plinths, stone window
 *        bands, white keystones & neck/bell gables.
 */
export function buildKerkstraat309317Reguliersgracht6268(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fKerk: Front = {
    tag: 'w02-193',
    a: [-4.20, 6.71],
    b: [30.66, 14.85],
    n: norm2(-0.2200, 0.9755),
    ownEdge: true,
    segs: [
      {
        // #309 (p=0, yt=14.11)
        s: [0, 5.66],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 1.25, w: 1.00, y: [0.30, 3.00], o: DOOR(C.dark)},
          {s: 3.65, w: 2.45, y: [0.40, 2.95], o: SHOP(3)},
          ...[1.35, 3.00, 4.55].map(s => ({s, w: 1.05, y: [4.10, 6.85] as [number, number], o: SASH(2)})),
          ...[1.35, 3.00, 4.55].map(s => ({s, w: 1.00, y: [7.95, 10.45] as [number, number], o: SASH(2)})),
          ...[1.35, 3.00, 4.55].map(s => ({s, w: 0.95, y: [11.35, 13.05] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #311 (p=1, yt=10.89)
        s: [5.66, 11.20],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 7.45, w: 2.35, y: [0.40, 2.95], o: SHOP(3)},
          {s: 9.95, w: 1.00, y: [0.30, 3.00], o: DOOR(C.dark)},
          ...[6.95, 9.75].map(s => ({s, w: 1.15, y: [4.10, 6.85] as [number, number], o: SASH(2)})),
          ...[6.95, 9.75].map(s => ({s, w: 1.05, y: [7.85, 9.85] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #313 door sub-seg
        s: [11.20, 13.70],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 12.60, w: 1.00, y: [0.30, 3.00], o: DOOR(C.dark)},
          {s: 12.75, w: 1.15, y: [3.90, 6.55], o: SASH(2)},
          {s: 12.75, w: 1.05, y: [7.45, 9.45], o: SASH(2)},
        ],
      },
      {
        s: [13.70, 16.50],
        bands: [[1.05, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 14.85, w: 1.25, y: [1.20, 3.00], o: SASH(2)},
          {s: 14.95, w: 1.15, y: [3.90, 6.55], o: SASH(2)},
          {s: 14.95, w: 1.05, y: [7.45, 9.45], o: SASH(2)},
        ],
      },
      {
        // #315 door sub-seg
        s: [16.50, 18.35],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 17.55, w: 0.95, y: [0.30, 2.95], o: DOOR(C.dark)},
          {s: 17.55, w: 1.00, y: [3.85, 6.25], o: SASH(2)},
          {s: 17.55, w: 0.95, y: [7.05, 8.80], o: SASH(2)},
        ],
      },
      {
        s: [18.35, 20.25],
        bands: [[0.85, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 19.25, w: 1.05, y: [1.05, 2.95], o: SASH(2)},
          {s: 19.25, w: 1.00, y: [3.85, 6.25], o: SASH(2)},
          {s: 19.25, w: 0.95, y: [7.05, 8.80], o: SASH(2)},
        ],
      },
      {
        // #317 door sub-seg
        s: [20.25, 22.10],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 21.30, w: 0.95, y: [0.30, 2.95], o: DOOR(C.dark)},
          {s: 21.30, w: 1.00, y: [3.85, 6.35], o: SASH(2)},
          {s: 21.30, w: 0.95, y: [7.15, 9.15], o: SASH(2)},
        ],
      },
      {
        s: [22.10, 24.05],
        bands: [[0.85, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 23.00, w: 1.05, y: [1.05, 2.95], o: SASH(2)},
          {s: 23.00, w: 1.00, y: [3.85, 6.35], o: SASH(2)},
          {s: 23.00, w: 0.95, y: [7.15, 9.15], o: SASH(2)},
        ],
      },
      {
        // #68 Kerkstraat curved wing door sub-seg
        s: [24.05, 26.25],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 25.35, w: 1.05, y: [0.30, 3.05], o: DOOR(C.dark)},
          {s: 25.45, w: 1.40, y: [4.25, 6.65], o: SASH(2)},
          {s: 25.45, w: 1.35, y: [7.35, 8.65], o: SASH(2)},
        ],
      },
      {
        // #68 Kerkstraat curved wing (p=5, stepTop=9.38)
        s: [26.25, 35.80],
        bands: [[1.25, C.plinth], [99, C.charcoal]],
        wins: [
          ...[27.45, 30.25, 33.15].map(s => ({s, w: 1.45, y: [1.35, 3.45] as [number, number], o: SASH(2)})),
          ...[27.95, 30.55, 33.25].map(s => ({s, w: 1.40, y: [4.25, 6.65] as [number, number], o: SASH(2)})),
          ...[27.95, 30.55, 33.25].map(s => ({s, w: 1.35, y: [7.35, 8.65] as [number, number], o: SASH(2)})),
        ],
      },
    ],
    extra: (tools, F) => {
      const off = (F.f.origin[0] - fKerk.a[0]) * fKerk.n[0] + (F.f.origin[1] - fKerk.a[1]) * fKerk.n[1];
      const oAt = (d: number) => d - off - 0.08;
      drawCornice(tools, F, 0, 5.66, 13.35, 14.08, C.stone, 4);
      drawCornice(tools, F, 5.66, 11.20, 10.25, 10.85, C.stone, 4);
      drawCornice(tools, F, 11.20, 16.50, 9.85, 10.45, C.stone, 4);
      slab(tools, F.f, 17.55, 3.85, 1.05, 0.28, 0.14, C.dark, oAt(-0.14));
      drawCornice(tools, F, 16.50, 20.25, 9.15, 9.68, C.stone, 3);
      drawCornice(tools, F, 20.25, 24.05, 9.95, 10.50, C.stone, 3);
      drawCornice(tools, F, 24.05, 35.80, 8.75, 9.35, C.stone, 8);
    },
  };

  // Reguliersgracht E canal front (p=5..8, S->N from y=14.25 down to z=-4.54)
  const fRegul: Front = {
    tag: 'w01-87',
    a: [31.56, 14.25],
    b: [30.68, -4.54],
    n: norm2(0.9989, -0.0463),
    ownEdge: true,
    segs: [
      {
        // #68 canal corner (p=5, yt=13.72)
        s: [0, 5.60],
        bands: [[1.25, C.plinth], [99, C.charcoal]],
        wins: [
          ...[1.35, 3.85].map(s => ({s, w: 1.25, y: [1.35, 3.75] as [number, number], o: SASH(2)})),
          ...[1.35, 3.85].map(s => ({s, w: 1.25, y: [4.65, 7.35] as [number, number], o: SASH(2)})),
          ...[1.35, 3.85].map(s => ({s, w: 1.20, y: [8.25, 10.55] as [number, number], o: SASH(2)})),
          ...[1.35, 3.85].map(s => ({s, w: 1.15, y: [11.35, 12.75] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #66 door sub-seg
        s: [5.60, 7.80],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 6.95, w: 1.00, y: [1.30, 4.10], o: DOOR(C.dark)},
          {s: 6.95, w: 1.15, y: [6.25, 9.05], o: SASH(2)},
          {s: 6.95, w: 1.10, y: [9.95, 12.25], o: SASH(2)},
        ],
      },
      {
        s: [7.80, 10.30],
        bands: [[2.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 9.05, w: 1.15, y: [2.45, 5.35], o: SASH(2)},
          {s: 9.05, w: 1.05, y: [0.35, 1.55], o: SASH(2)},
          {s: 9.05, w: 1.15, y: [6.25, 9.05], o: SASH(2)},
          {s: 9.05, w: 1.10, y: [9.95, 12.25], o: SASH(2)},
        ],
      },
      {
        // #64 door sub-seg (narrow 2.06m wall at s=10.90..12.96)
        s: [10.85, 11.95],
        bands: [[99, C.red]],
        wins: [
          {s: 11.40, w: 0.80, y: [1.20, 3.95], o: DOOR(C.dark)},
          {s: 11.40, w: 0.80, y: [6.05, 8.85], o: SASH(2)},
          {s: 11.40, w: 0.80, y: [9.75, 12.15], o: SASH(2)},
        ],
      },
      {
        s: [11.95, 13.00],
        bands: [[1.95, C.plinth], [99, C.red]],
        wins: [
          {s: 12.45, w: 0.80, y: [2.35, 5.15], o: SASH(2)},
          {s: 12.45, w: 0.80, y: [6.05, 8.85], o: SASH(2)},
          {s: 12.45, w: 0.80, y: [9.75, 12.15], o: SASH(2)},
        ],
      },
      {
        // #62 door sub-seg
        s: [14.30, 16.40],
        bands: [[99, C.red]],
        wins: [
          {s: 15.60, w: 1.05, y: [1.35, 4.25], o: DOOR(C.dark)},
          {s: 15.60, w: 1.15, y: [6.25, 9.15], o: SASH(2)},
          {s: 15.60, w: 1.10, y: [10.05, 12.55], o: SASH(2)},
        ],
      },
      {
        s: [16.40, 18.85],
        bands: [[2.05, C.plinth], [99, C.red]],
        wins: [
          {s: 17.55, w: 1.15, y: [2.45, 5.35], o: SASH(2)},
          {s: 17.55, w: 1.05, y: [0.35, 1.55], o: SASH(2)},
          {s: 17.55, w: 1.15, y: [6.25, 9.15], o: SASH(2)},
          {s: 17.55, w: 1.10, y: [10.05, 12.55], o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 5.60, 13.00, 13.70, C.stone, 4);
      drawStoop(tools, F, 6.95, 1.75, 1.25, 1.15, true);
      drawCornice(tools, F, 5.60, 10.30, 13.45, 14.15, C.stone, 4);
      drawStoop(tools, F, 11.45, 1.65, 1.15, 1.10, true);
      drawCornice(tools, F, 10.30, 14.30, 13.45, 14.15, C.stone, 3, 12.30);
      drawStoop(tools, F, 15.60, 1.75, 1.30, 1.15, true);
      drawCornice(tools, F, 14.30, 18.85, 14.80, 15.60, C.stone, 4);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || w.yb > 0.5 || w.len < 2.8 || w.yt < 5.0;

  const colorAt = (cx: number, cz: number) =>
    cz < 4.0 ? C.red
    : cx < 9.0 ? C.brick
    : C.charcoal;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: [0.8, 3.2], pitch: 2.7, w: 1.00, o: {...SASH(2), depth: 0.16}},
      {y: [4.2, 6.8], pitch: 2.7, w: 1.00, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 10.4) rows.push({y: [7.8, 9.9], pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, colorAt(w.cx, w.cz)]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fKerk, fRegul],
    wall: C.charcoal,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.charcoal,
    wallFor: w => colorAt(w.cx, w.cz),
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
