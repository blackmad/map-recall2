import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './rembrandtplein-4-14-reguliersdwarsstraat-121-133-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, isBlockedAlongWall, norm2, prepareEnsembleShell, R1, R2, R3, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Rembrandtplein 4-14 & Reguliersdwarsstraat 121-133 (10 contiguous panden anchored at BAG 0363100012180162):
 *  - Rembrandtplein E front (S->N, s=0..33.32):
 *      #8-14 Hotel Atlanta (p2, s=0..21.55) 4-storey curved dark charcoal front;
 *      #6 (p1, s=22.56..27.27) dark charcoal 3-bay house;
 *      #4 (p0, s=27.26..33.32) brown brick 3-bay corner house.
 *  - Korte Reguliersdwarsstraat NW front (NE->SW, s=0..48.15):
 *      #4/1 flank (p0), #8-14 flank (p2), #3 (p3), p4, #7-9 (p5), #121 corner (p6).
 *  - Reguliersdwarsstraat S front (W->E, s=0..45.22):
 *      #121 (p6), #125 (p5), p4, #129 (p7), #131 (p8), #133 (p9), #14 corner (p2).
 */
export function buildRembrandtplein414Reguliersdwarsstraat121133(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fRembrandt: Front = {
    tag: 'w02-88',
    a: [4.58, 30.36],
    b: [3.45, -2.94],
    n: norm2(0.999, -0.034),
    ownEdge: true,
    segs: [
      // #8-14 Hotel Atlanta (p2, s=0..21.55)
      {
        s: [0, 21.55],
        bands: [[3.55, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 3.6, w: 4.55, y: [0.25, 3.05], o: SHOP(4)},
          {s: 10.6, w: 5.55, y: [0.25, 3.05], o: SHOP(4)},
          {s: 17.8, w: 4.85, y: [0.25, 3.05], o: SHOP(4)},
          ...[2.0, 4.6, 7.2, 9.8, 12.4, 15.0, 17.6, 20.0].flatMap(s => [
            {s, w: 1.15, y: [4.35, 6.95] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.85, 10.35] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [11.25, 13.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #6 (p1, s=22.56..27.27)
      {
        s: [22.56, 27.27],
        bands: [[3.45, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 24.90, w: 3.15, y: [0.25, 2.95], o: SHOP(3)},
          ...[23.5, 24.9, 26.3].flatMap(s => [
            {s, w: 0.90, y: [4.35, 6.95] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.85, 10.25] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [11.15, 13.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #4 corner (p0, s=27.26..33.32)
      {
        s: [27.26, 33.32],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 30.30, w: 4.15, y: [0.25, 2.95], o: SHOP(3)},
          ...[28.45, 30.30, 32.15].flatMap(s => [
            {s, w: 1.05, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.65, 9.95] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [10.85, 12.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.20, 21.45, 14.55, 15.25, C.stone, 7);
      drawCornice(tools, F, 22.65, 27.15, 15.85, 16.50, C.stone, 3);
      drawCornice(tools, F, 27.35, 33.20, 14.45, 15.10, C.stone, 3);
    },
  };

  const fKorteRegDw: Front = {
    tag: 'w05-336',
    a: [3.19, -3.91],
    b: [-40.79, 15.70],
    n: norm2(-0.407, -0.913),
    ownEdge: true,
    segs: [
      // #4/KRegDw 1 (p0, s=0..9.75)
      {
        s: [0, 9.75],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 4.85, w: 5.15, y: [0.25, 2.95], o: SHOP(4)},
          ...[1.8, 4.85, 7.9].flatMap(s => [
            {s, w: 1.15, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.65, 9.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #8-14 flank (p2, s=10.06..20.91)
      {
        s: [10.06, 20.91],
        bands: [[3.25, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 15.50, w: 6.15, y: [0.25, 2.85], o: SHOP(4)},
          ...[12.2, 15.5, 18.8].flatMap(s => [
            {s, w: 1.15, y: [4.15, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.55, 9.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #3 + p4 + #7-9 (p3+p4+p5, s=20.91..40.78)
      {
        s: [20.91, 40.78],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 23.5, w: 3.15, y: [0.25, 2.85], o: SHOP(3)},
          {s: 28.8, w: 2.65, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 36.0, w: 5.15, y: [0.25, 2.85], o: SHOP(4)},
          ...[22.8, 25.0, 28.8, 33.2, 36.0, 38.8].flatMap(s => [
            {s, w: 1.05, y: [4.15, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.45, 9.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #121 corner (p6, s=40.78..48.15)
      {
        s: [40.78, 48.15],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 44.45, w: 4.85, y: [0.25, 2.85], o: SHOP(4)},
          ...[42.4, 44.45, 46.5].map(s => ({s, w: 0.95, y: [4.05, 5.95] as [number, number], o: SASH(2)})),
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
      slab(tools, F.f, 4.85, 3.45, 2.25, 0.70, 0.44, C.walnut, -0.22);
      corniceIn(0.20, 9.65, 11.85, 12.40, 4);
      corniceIn(10.15, 20.80, 10.15, 10.65, 4);
      drawCornice(tools, F, 21.00, 40.65, 8.65, 9.15, C.stone, 6);
      drawCornice(tools, F, 40.85, 48.05, 6.15, 6.60, C.stone, 3);
    },
  };

  const fRegDw: Front = {
    tag: 'w01-193',
    a: [-39.30, 21.16],
    b: [4.72, 31.50],
    n: norm2(-0.229, 0.973),
    ownEdge: true,
    segs: [
      // #121 + #125 + p4 (p6+p5+p4, s=0..19.86)
      {
        s: [0, 19.86],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 12.6, w: 4.15, y: [0.25, 2.85], o: SHOP(3)},
          {s: 18.0, w: 2.35, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...[11.2, 14.0, 18.0].flatMap(s => [
            {s, w: 1.05, y: [4.15, 6.55] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.45, 9.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #129 (p7, s=20.60..26.14)
      {
        s: [20.60, 26.14],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 21.85, w: 0.95, y: [1.25, 3.65], o: DOOR(C.dark)},
          {s: 24.15, w: 1.15, y: [1.35, 3.65], o: SASH(2)},
          ...[21.85, 24.15].map(s => ({s, w: 1.05, y: [4.65, 7.15] as [number, number], o: SASH(2)})),
        ],
      },
      // #131 (p8, s=26.14..31.66)
      {
        s: [26.14, 31.66],
        bands: [[3.25, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 28.90, w: 3.65, y: [0.25, 2.85], o: SHOP(3)},
          ...[27.4, 28.9, 30.4].flatMap(s => [
            {s, w: 0.95, y: [4.15, 6.55] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.45, 9.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #133 + #14 corner (p9+p2, s=31.66..45.22)
      {
        s: [31.66, 45.22],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 33.8, w: 2.95, y: [0.25, 2.95], o: SHOP(3)},
          {s: 40.6, w: 5.55, y: [0.25, 2.95], o: SHOP(4)},
          ...[32.8, 34.8, 37.8, 40.6, 43.4].flatMap(s => [
            {s, w: 1.05, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.65, 9.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 9.35, 19.75, 9.35, 9.85, C.stone, 4);
      drawGableTrim(tools, F, 23.35, 7.65, 2.60, 12.10, C.stone, true);
      drawCornice(tools, F, 26.25, 31.55, 10.95, 11.50, C.stone, 3);
      drawCornice(tools, F, 31.75, 45.10, 14.05, 14.70, C.stone, 5);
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
    fronts: [fRembrandt, fKorteRegDw, fRegDw],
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
