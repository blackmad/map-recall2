import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './vijzelstraat-31-37-reguliersdwarsstraat-87-107-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, isBlockedAlongWall, norm2, prepareEnsembleShell, R1, R2, R3, RIBBON, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Vijzelstraat 31-37 & Reguliersdwarsstraat 87-107 (13 contiguous panden anchored at BAG 0363100012179395):
 *  - Vijzelstraat W front (N->S, s=0..27.42): #29-31 Aurora (p3+p0), #33-35 (p2), #37 corner (p1).
 *  - Reguliersdwarsstraat S front (W->E, s=0..67.34): #37 flank (p1), #87 (p5), #89 (p6), #91 (p7), #93 (p8), #95 (p9), #99 (p10), #103-105 (p11), #107 (p12).
 */
export function buildVijzelstraat3137Reguliersdwarsstraat87107(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fVijzel: Front = {
    tag: 'w03-279',
    a: [-8.14, -16.08],
    b: [-12.31, 11.02],
    n: norm2(-0.988, -0.152),
    ownEdge: true,
    segs: [
      // Aurora north Neo-Renaissance (p3, s=0..8.66)
      {
        s: [0, 8.66],
        bands: [[3.45, C.red], [99, C.red]],
        wins: [
          {s: 4.33, w: 6.15, y: [0.25, 2.95], o: SHOP(4)},
          ...[1.75, 4.33, 6.90].flatMap(s => [
            {s, w: 1.35, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [7.65, 10.05] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [10.85, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Aurora neck gable + modern bay (p0+p2, s=8.66..22.49)
      {
        s: [8.66, 13.57],
        bands: [[3.45, C.red], [99, C.brick]],
        wins: [
          {s: 11.12, w: 3.45, y: [0.25, 2.95], o: SHOP(3)},
          ...[9.9, 12.3].flatMap(s => [
            {s, w: 0.95, y: [4.25, 6.65] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.55, 9.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        s: [13.57, 22.49],
        bands: [[3.45, C.red], [99, C.charcoal]],
        wins: [
          {s: 18.00, w: 6.15, y: [0.25, 2.95], o: SHOP(4)},
          ...[15.4, 18.0, 20.6].flatMap(s => [
            {s, w: 1.55, y: [4.25, 6.85] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.55, y: [7.75, 10.25] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.55, y: [11.05, 13.35] as [number, number], o: RIBBON(2, 1)},
          ]),
        ],
      },
      // #37 corner (p1, s=22.49..27.42)
      {
        s: [22.49, 27.42],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 24.95, w: 3.45, y: [0.25, 2.95], o: SHOP(3)},
          ...[23.85, 26.05].map(s => ({s, w: 1.05, y: [4.15, 6.55] as [number, number], o: SASH(2)})),
        ],
      },
    ],
    extra: (tools, F) => {
      for (const yB of [7.15, 10.35]) slab(tools, F.f, 4.33, yB, 8.10, 0.22, 0.18, C.stone, -0.08);
      drawCornice(tools, F, 0.15, 8.55, 12.75, 13.35, C.stone, 4);
      drawGableTrim(tools, F, 11.12, 10.25, 2.80, 13.95, C.stone, true);
      drawCornice(tools, F, 13.65, 22.40, 14.05, 14.70, C.stone, 4);
      drawCornice(tools, F, 22.55, 27.35, 8.15, 8.65, C.stone, 3);
    },
  };

  const fRegDw: Front = {
    tag: 'w01-192',
    a: [-11.63, 12.48],
    b: [54.23, 26.53],
    n: norm2(-0.209, 0.978),
    ownEdge: true,
    segs: [
      // #37 Reguliersdwarsstraat flank (p1, s=0..14.40)
      {
        s: [0, 14.40],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 2.35, w: 3.15, y: [0.25, 2.85], o: SHOP(3)},
          {s: 7.15, w: 3.15, y: [0.25, 2.85], o: SHOP(3)},
          {s: 11.95, w: 3.15, y: [0.25, 2.85], o: SHOP(3)},
          ...[1.8, 4.4, 7.0, 9.6, 12.2].map(s => ({s, w: 1.05, y: [4.15, 6.55] as [number, number], o: SASH(2)})),
        ],
      },
      // #87 (p5, s=16.30..19.57)
      {
        s: [16.30, 19.57],
        bands: [[3.35, C.red], [99, C.charcoal]],
        wins: [
          {s: 17.93, w: 2.35, y: [0.25, 2.95], o: SHOP(2)},
          ...[17.15, 18.70].flatMap(s => [
            {s, w: 0.88, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 0.88, y: [7.65, 9.95] as [number, number], o: SASH(2)},
            {s, w: 0.82, y: [10.85, 12.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #89 (p6, s=19.57..25.87)
      {
        s: [19.57, 25.87],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: [
          {s: 22.72, w: 4.15, y: [0.25, 2.95], o: SHOP(3)},
          ...[20.85, 22.72, 24.60].flatMap(s => [
            {s, w: 1.05, y: [4.25, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.55, 9.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #91 (p7, s=25.87..29.79)
      {
        s: [25.87, 29.79],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 27.83, w: 2.55, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...[26.90, 28.75].flatMap(s => [
            {s, w: 0.90, y: [4.15, 6.55] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.45, 9.65] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [10.45, 12.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #93 2004 infill (p8, s=30.82..38.44)
      {
        s: [30.82, 38.44],
        bands: [[3.35, C.plinth], [99, C.plinth]],
        wins: [
          {s: 34.63, w: 5.15, y: [0.25, 3.05], o: SHOP(4)},
          ...[32.15, 34.63, 37.10].flatMap(s => [
            {s, w: 1.35, y: [4.15, 6.85] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.35, y: [7.75, 10.35] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.35, y: [11.25, 13.35] as [number, number], o: RIBBON(2, 1)},
          ]),
        ],
      },
      // #95 (p9, s=38.44..44.68)
      {
        s: [38.44, 44.68],
        bands: [[3.35, C.charcoal], [99, C.red]],
        wins: [
          {s: 41.56, w: 4.15, y: [0.25, 2.95], o: SHOP(3)},
          ...[39.65, 41.56, 43.45].flatMap(s => [
            {s, w: 1.05, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.65, 9.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #99 2003 infill (p10, s=44.67..56.41)
      {
        s: [44.67, 56.41],
        bands: [[3.45, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 47.65, w: 3.85, y: [0.25, 3.05], o: SHOP(3)},
          {s: 53.45, w: 3.85, y: [0.25, 3.05], o: SHOP(3)},
          ...[46.2, 49.0, 51.8, 54.6].flatMap(s => [
            {s, w: 1.45, y: [4.15, 6.85] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.45, y: [7.75, 10.35] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.45, y: [11.25, 13.45] as [number, number], o: RIBBON(2, 1)},
          ]),
        ],
      },
      // #103-105 (p11, s=56.61..63.62)
      {
        s: [56.61, 63.62],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 60.10, w: 4.55, y: [0.25, 2.95], o: SHOP(3)},
          ...[57.8, 59.35, 60.9, 62.45].flatMap(s => [
            {s, w: 0.95, y: [4.25, 6.65] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.55, 9.75] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [10.45, 12.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #107 (p12, s=64.51..67.34)
      {
        s: [64.51, 67.34],
        bands: [[3.35, C.charcoal], [99, C.red]],
        wins: [
          {s: 65.92, w: 1.95, y: [0.25, 2.95], o: DOOR(C.dark)},
          ...[65.25, 66.60].flatMap(s => [
            {s, w: 0.78, y: [4.25, 6.65] as [number, number], o: SASH(2)},
            {s, w: 0.78, y: [7.55, 9.75] as [number, number], o: SASH(2)},
            {s, w: 0.75, y: [10.45, 12.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      const corniceIn = (s0: number, s1: number, y0: number, y1: number, consoles: number) => {
        slab(tools, F.f, (s0 + s1) / 2, y0, s1 - s0 - 0.08, y1 - y0, 0.56, C.stone, -0.24);
        for (let k = 0; k < consoles; k++) {
          slab(tools, F.f, s0 + (k + 0.5) * ((s1 - s0) / consoles), y0 - 0.38, 0.22, 0.42, 0.48, C.stone, -0.24);
        }
      };
      corniceIn(0.15, 14.30, 8.20, 8.70, 5);
      corniceIn(16.40, 19.45, 14.85, 15.45, 2);
      corniceIn(19.65, 25.75, 10.15, 10.70, 3);
      corniceIn(25.95, 29.70, 11.75, 12.25, 2);
      drawCornice(tools, F, 38.55, 44.55, 11.15, 11.70, C.stone, 3);
      drawCornice(tools, F, 56.70, 63.50, 11.75, 12.25, C.stone, 4);
      slab(tools, F.f, 60.10, 4.15, 2.85, 0.65, 0.32, C.walnut, -0.14);
      drawCornice(tools, F, 64.60, 67.25, 12.55, 13.10, C.stone, 2);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 13.0) rows.push({y: R3, pitch: 2.7, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fVijzel, fRegDw],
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
