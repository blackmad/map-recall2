import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './reguliersbreestraat-38-46-korte-reguliersdwarsstraat-4-14-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, isBlockedAlongWall, norm2, prepareEnsembleShell, R1, R2, R3, RIBBON, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Reguliersbreestraat 38-46 & Korte Reguliersdwarsstraat 4-14 (13 contiguous panden anchored at BAG 0363100012179883):
 *  - Reguliersbreestraat N/NE front (E->W, s=0..36.22): #46/Rem 2 (p5), #46 (p4), #44 (p3), #42 Abraham (p2), #40 (p1), #38 (p0).
 *  - Schapensteeg W/NW alley front (N->S, s=0..49.46): #38 flank (p0), Schap 1-7 (p6,p7,p9), KRegDw 10-14 (p10,p11,p12).
 *  - Korte Reguliersdwarsstraat S/SE front (W->E, s=0..59.44): #14 (p12), #12 (p11), #10 (p10), #4/Rem 2 (p5).
 */
export function buildReguliersbreestraat3846KorteReguliersdwarsstraat414(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fRegBre: Front = {
    tag: 'w05-25',
    a: [32.10, 9.67],
    b: [-0.60, -5.92],
    n: norm2(0.430, -0.903),
    ownEdge: true,
    segs: [
      // Rem 2 / #46 corner (p5, s=0..7.22)
      {
        s: [0, 7.22],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 3.60, w: 4.85, y: [0.25, 2.95], o: SHOP(4)},
          ...[1.35, 3.60, 5.85].flatMap(s => [
            {s, w: 1.05, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.65, 9.85] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [10.65, 12.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #46 (p4, s=7.66..12.92)
      {
        s: [7.66, 12.92],
        bands: [[3.25, C.stone], [99, C.stone]],
        wins: [
          {s: 10.29, w: 3.55, y: [0.25, 2.85], o: SHOP(3)},
          ...[8.65, 10.29, 11.95].flatMap(s => [
            {s, w: 0.95, y: [4.15, 6.45] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.25, 9.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #44 (p3, s=12.92..18.19)
      {
        s: [12.92, 18.19],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 15.55, w: 3.55, y: [0.25, 2.85], o: SHOP(3)},
          ...[13.90, 15.55, 17.20].flatMap(s => [
            {s, w: 0.95, y: [4.15, 6.45] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.25, 9.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #42 Abraham (p2, s=18.19..25.04)
      {
        s: [18.19, 25.04],
        bands: [[6.45, C.stone], [99, C.brick]],
        wins: [
          {s: 21.60, w: 4.15, y: [0.25, 5.55], o: SHOP(3)},
          ...[19.65, 21.60, 23.55].flatMap(s => [
            {s, w: 1.05, y: [7.25, 9.85] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [10.75, 13.15] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [14.05, 16.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #40 (p1, s=25.30..30.69)
      {
        s: [25.30, 30.69],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 28.00, w: 3.65, y: [0.25, 2.95], o: SHOP(3)},
          ...[26.35, 28.00, 29.65].flatMap(s => [
            {s, w: 0.95, y: [4.25, 6.65] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.45, 9.65] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [10.45, 12.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #38 (p0, s=31.27..36.22)
      {
        s: [31.27, 36.22],
        bands: [[3.25, C.charcoal], [99, C.stone]],
        wins: [
          {s: 33.75, w: 3.35, y: [0.25, 2.85], o: SHOP(3)},
          ...[32.25, 33.75, 35.25].flatMap(s => [
            {s, w: 0.88, y: [4.15, 6.45] as [number, number], o: SASH(2)},
            {s, w: 0.88, y: [7.15, 9.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      slab(tools, F.f, 3.60, 3.15, 6.20, 0.45, 0.35, C.red, -0.06);
      drawCornice(tools, F, 0.15, 7.10, 13.85, 14.45, C.stone, 3);
      drawCornice(tools, F, 7.75, 18.10, 9.55, 10.05, C.stone, 4);
      slab(tools, F.f, 21.60, 6.45, 3.20, 0.25, 0.85, C.stone, -0.08);
      drawCornice(tools, F, 18.30, 24.95, 17.55, 18.25, C.stone, 3);
      drawCornice(tools, F, 25.40, 30.60, 12.55, 13.10, C.stone, 3);
      drawGableTrim(tools, F, 33.75, 9.35, 2.80, 11.00, C.stone, false);
    },
  };

  const fSchapensteeg: Front = {
    tag: 'w04-298',
    a: [-0.78, -6.14],
    b: [-22.55, 38.27],
    n: norm2(-0.898, -0.440),
    ownEdge: true,
    segs: [
      // #38 flank & Schapensteeg 1-7 (p0, p6, p7, p9)
      {
        s: [0, 33.04],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          ...[3.5, 9.5, 15.0, 26.2, 30.5].flatMap(s => [
            {s, w: 1.05, y: [0.35, 2.85] as [number, number], o: DOOR(C.dark)},
            {s, w: 1.05, y: [4.15, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.25, 9.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // KRegDw 10-14 west flanks (p10, p11, p12)
      {
        s: [33.04, 49.46],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          ...[35.4, 39.8, 46.8].flatMap(s => [
            {s, w: 1.05, y: [0.35, 2.85] as [number, number], o: DOOR(C.tile)},
            {s, w: 1.05, y: [4.15, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.25, 9.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.20, 49.20, 9.25, 9.75, C.stone, 8);
    },
  };

  const fKorteRegDw: Front = {
    tag: 'w03-157',
    a: [-22.95, 39.01],
    b: [31.82, 15.89],
    n: norm2(0.389, 0.921),
    ownEdge: true,
    segs: [
      // #14 (p12, s=0..9.09)
      {
        s: [0, 9.09],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 4.55, w: 4.15, y: [0.25, 2.85], o: SHOP(3)},
          ...[2.2, 4.55, 6.9].flatMap(s => [
            {s, w: 1.05, y: [4.15, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.15, 9.15] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [9.85, 11.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #12 (p11, s=9.09..15.26)
      {
        s: [9.09, 15.26],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 12.15, w: 4.15, y: [0.25, 2.85], o: SHOP(3)},
          ...[10.4, 12.15, 13.9].flatMap(s => [
            {s, w: 1.00, y: [4.15, 6.55] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.35, 8.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #10 (p10, s=15.26..21.18)
      {
        s: [15.26, 21.18],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 16.75, w: 0.90, y: [1.35, 3.65], o: DOOR(C.dark)},
          {s: 19.35, w: 1.25, y: [1.35, 3.65], o: SASH(2)},
          ...[16.75, 19.35].map(s => ({s, w: 1.05, y: [4.65, 7.15] as [number, number], o: SASH(2)})),
        ],
      },
      // #4 / Rem 2 (p5, s=26.67..59.44)
      {
        s: [26.67, 54.46],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 31.5, w: 4.85, y: [0.25, 2.95], o: SHOP(4)},
          {s: 39.5, w: 4.85, y: [0.25, 2.95], o: SHOP(4)},
          {s: 48.5, w: 5.55, y: [0.25, 2.95], o: SHOP(4)},
          ...[28.8, 32.8, 36.8, 40.8, 44.8, 48.8, 52.5].flatMap(s => [
            {s, w: 1.15, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.65, 9.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        s: [54.46, 59.44],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 57.50, w: 2.35, y: [0.25, 2.95], o: SHOP(2)},
          {s: 57.50, w: 1.55, y: [4.15, 6.25], o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.20, 8.95, 11.75, 12.30, C.stone, 3);
      drawCornice(tools, F, 9.20, 15.15, 8.65, 9.15, C.stone, 3);
      drawCornice(tools, F, 15.35, 21.05, 8.20, 8.70, C.stone, 2);
      slab(tools, F.f, 40.50, 3.15, 26.00, 0.45, 0.75, C.red, -0.08);
      drawCornice(tools, F, 26.80, 54.35, 10.85, 11.45, C.stone, 8);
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
    fronts: [fRegBre, fSchapensteeg, fKorteRegDw],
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
