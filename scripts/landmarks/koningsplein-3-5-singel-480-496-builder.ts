import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, longBand, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './koningsplein-3-5-singel-480-496-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, isBlockedAlongWall, norm2, prepareEnsembleShell, R1, R2, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Koningsplein 3-5, Singel 480-496 & Reguliersdwarsstraat 7-21 (13 contiguous pands anchored at
 * BAG 0363100012176254 Koningsplein 5).
 */
export function buildKoningsplein35Singel480496(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Singel East chord (#496H -> #494 -> #492A -> #490, s 0..18.25)
  const fSingelE: Front = {
    tag: 'w04-16',
    a: [62.03, 1.97],
    b: [44.50, -3.12],
    n: norm2(5.09, -17.53),
    ownEdge: true,
    segs: [
      // #496H (p9, s 0..4.46, st=14.13, yt=17.45): brown brick neck gable
      {
        s: [0, 4.46],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 2.20, w: 2.80, y: [0.25, 2.95], o: SHOP(3)},
          ...[1.05, 2.25, 3.45].flatMap(s => [
            {s, w: 0.85, y: [4.15, 6.75] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [7.55, 10.05] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [10.85, 13.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #494 (p8, s 4.46..9.16, yt=13.15): red brick w/ stone bands & blue canopy
      {
        s: [4.46, 9.16],
        bands: [[3.25, C.plinth], [99, C.red]],
        wins: [
          {s: 6.80, w: 3.10, y: [0.25, 2.95], o: SHOP(3)},
          ...[5.85, 7.75].flatMap(s => [
            {s, w: 1.25, y: [4.25, 6.95] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [7.85, 10.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #492A (p7, s 9.15..13.74, yt=15.30): dark charcoal w/ blue shopfront & white cornice
      {
        s: [9.15, 13.74],
        bands: [[3.25, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 11.45, w: 3.00, y: [0.25, 2.95], o: SHOP(3)},
          ...[10.15, 11.45, 12.75].flatMap(s => [
            {s, w: 0.90, y: [4.15, 6.75] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.55, 10.05] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [10.85, 13.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #490 (p6, s 13.73..18.25, st=10.89, yt=14.40): 1882 red-brick & stone-banded stepped gable
      {
        s: [13.73, 18.25],
        bands: [[3.25, C.stone], [99, C.red]],
        wins: [
          {s: 15.95, w: 3.10, y: [0.25, 2.95], o: SHOP(3)},
          ...[14.95, 17.00].flatMap(s => [
            {s, w: 1.20, y: [4.15, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [7.65, 10.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawGableTrim(tools, F, 2.23, 14.10, 3.60, 17.20, C.stone, true);
      for (const yB of [4.85, 6.25, 8.45, 9.85]) slab(tools, F.f, 6.80, yB, 4.50, 0.20, 0.20, C.stone, -0.06);
      drawCornice(tools, F, 4.46, 9.16, 12.15, 13.10, C.stone, 4, 6.80);
      drawCornice(tools, F, 9.15, 13.74, 14.25, 15.25, C.stone, 4, 11.45);
      for (const yB of [4.85, 6.25, 8.45, 9.85]) slab(tools, F.f, 15.98, yB, 4.30, 0.22, 0.20, C.stone, -0.06);
      drawGableTrim(tools, F, 15.98, 10.90, 3.60, 14.20, C.stone, true);
    },
  };

  // Singel West bend (#488 -> #486 -> #484 -> #480, s 0..22.86)
  const fSingelW: Front = {
    tag: 'w04-16',
    a: [44.50, -3.12],
    b: [25.02, -15.09],
    n: norm2(11.97, -19.48),
    ownEdge: true,
    segs: [
      {
        s: [0, 5.53],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [2.2, 4.3].flatMap(s => [
          {s, w: 1.05, y: [4.15, 6.85] as [number, number], o: SASH(2)},
          {s, w: 1.05, y: [7.65, 10.25] as [number, number], o: SASH(2)},
          {s, w: 1.00, y: [11.05, 13.15] as [number, number], o: SASH(2)},
        ]),
      },
      {
        s: [5.53, 10.38],
        bands: [[3.25, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 7.95, w: 2.95, y: [0.25, 2.85], o: SHOP(2)},
          ...[6.75, 9.15].flatMap(s => [
            {s, w: 1.05, y: [4.15, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.65, 10.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        s: [10.38, 16.58],
        bands: [[3.25, C.stone], [99, C.red]],
        wins: [
          {s: 13.50, w: 3.60, y: [0.25, 2.95], o: SHOP(3)},
          ...[12.25, 14.95].flatMap(s => [
            {s, w: 1.15, y: [4.15, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.65, 10.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        s: [16.58, 22.86],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 19.70, w: 4.10, y: [0.25, 2.95], o: SHOP(3)},
          ...[18.00, 19.70, 21.40].flatMap(s => [
            {s, w: 1.05, y: [4.15, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.55, 10.05] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [10.85, 12.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 5.53, 10.38, 12.15, 12.85, C.stone, 3);
      drawGableTrim(tools, F, 13.50, 12.40, 3.80, 16.10, C.stone, true);
      drawCornice(tools, F, 16.58, 22.86, 12.25, 12.85, C.stone, 4);
    },
  };

  // Koningsplein NE (p1 #3, s 0..11.44) & NW (p1 #3 + p0 #5, s 0..19.62)
  const fKoningsNE: Front = {
    tag: 'w05-32',
    a: [15.43, -4.64],
    b: [8.46, -13.65],
    n: norm2(9.01, -6.97),
    ownEdge: true,
    segs: [
      {
        s: [0, 11.44],
        bands: [[3.85, C.charcoal], [99, C.red]],
        wins: [
          {s: 5.70, w: 5.40, y: [0.25, 3.25], o: SHOP(4)},
          ...[1.8, 4.4, 7.0, 9.6].flatMap(s => [
            {s, w: 1.25, y: [4.65, 7.65] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [8.55, 11.45] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [12.35, 14.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 11.44, 15.15, 16.00, C.stone, 6);
    },
  };

  const fKoningsNW: Front = {
    tag: 'w01-296',
    a: [8.17, -13.56],
    b: [-8.96, -3.99],
    n: norm2(-9.57, -17.13),
    ownEdge: true,
    segs: [
      // #3 (p1, s 0..6.26, yt=16.08)
      {
        s: [0, 6.26],
        bands: [[3.85, C.charcoal], [99, C.red]],
        wins: [
          {s: 3.10, w: 4.10, y: [0.25, 3.25], o: SHOP(3)},
          ...[1.75, 4.45].flatMap(s => [
            {s, w: 1.25, y: [4.65, 7.65] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [8.55, 11.45] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [12.35, 14.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #5 (p0, s 6.26..19.62): brown brick over stone & dark shopfronts
      {
        s: [6.26, 19.62],
        bands: [[3.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 9.25, w: 3.80, y: [0.25, 3.25], o: SHOP(3)},
          {s: 14.30, w: 3.10, y: [0.25, 3.25], o: SHOP(2)},
          ...[7.75, 10.65, 13.80].flatMap(s => [
            {s, w: 1.25, y: [4.65, 7.55] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [8.45, 11.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 6.26, 15.15, 16.02, C.stone, 4);
      slab(tools, F.f, 9.25, 8.15, 2.25, 0.20, 0.85, C.stone, -0.06);
      slab(tools, F.f, 9.25, 8.35, 2.25, 0.72, 0.12, C.charcoal, 0.65);
    },
  };

  // Reguliersdwarsstraat 7-13 (p0, p2, s 0..33.18)
  const fReguliersW: Front = {
    tag: 'w02-213',
    a: [-10.67, -2.63],
    b: [16.96, 15.74],
    n: norm2(-18.37, 27.63),
    ownEdge: true,
    segs: [
      {
        s: [0, 26.00],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: [
          ...[3.5, 8.0, 14.5, 19.5].map(s => ({s, w: 3.20, y: [0.25, 2.95] as [number, number], o: SHOP(3)})),
          ...[2.2, 4.9, 7.6, 11.5, 14.8, 19.2, 23.8].flatMap(s => [
            {s, w: 1.20, y: [4.25, 6.95] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [7.85, 10.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        s: [26.00, 33.18],
        bands: [[3.45, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 31.40, w: 2.50, y: [0.25, 2.85], o: SHOP(2)},
          ...[30.50, 32.30].flatMap(s => [
            {s, w: 1.05, y: [4.05, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.15, 8.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      longBand(tools, F, 10.0, 22.5, 3.15, 3.45, 0.95, C.red);
      drawCornice(tools, F, 0, 9.28, 10.85, 11.40, C.stone, 5);
    },
  };

  // Reguliersdwarsstraat 13H-21 (p10, p11, p12, s 0..34.07)
  const fReguliersE: Front = {
    tag: 'w07-213',
    a: [16.96, 15.75],
    b: [45.58, 34.24],
    n: norm2(-18.49, 28.62),
    ownEdge: true,
    segs: [
      {
        s: [0, 16.56],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: [
          ...[2.8, 7.5, 14.45].map(s => ({s, w: 3.10, y: [0.25, 2.95] as [number, number], o: SHOP(3)})),
          ...[2.2, 5.2, 8.2, 14.45].flatMap(s => [
            {s, w: 1.20, y: [4.15, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.65, 10.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        s: [17.78, 24.74],
        bands: [[3.25, C.charcoal], [99, C.stone]],
        wins: [
          {s: 21.25, w: 5.40, y: [0.25, 2.95], o: SHOP(4)},
        ],
      },
      {
        s: [24.74, 34.07],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 27.10, w: 2.85, y: [0.25, 2.85], o: SHOP(2)},
          ...[26.1, 28.1].map(s => ({s, w: 1.05, y: [3.65, 5.15] as [number, number], o: SASH(2)})),
        ],
      },
    ],
    extra: (tools, F) => {
      longBand(tools, F, 17.90, 24.55, 3.05, 3.40, 1.05, C.charcoal);
    },
  };

  // Singel 496H Sint Jorisstraat West flank (w03-116)
  const fEastAlley: Front = {
    tag: 'w03-116',
    a: [54.52, 18.48],
    b: [62.03, 1.97],
    n: norm2(16.51, 7.51),
    segs: [
      {
        s: [0, 18.14],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [2.2, 6.2, 11.2, 15.2].flatMap(s => [
          {s, w: 1.15, y: [4.15, 6.75] as [number, number], o: SASH(2)},
          {s, w: 1.10, y: [7.55, 9.95] as [number, number], o: SASH(2)},
        ]),
      },
    ],
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: RG, pitch: 2.6, w: 0.95, o: {...SASH(2), depth: 0.16}},
      {y: R1, pitch: 2.6, w: 0.95, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.6, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fSingelE, fSingelW, fKoningsNE, fKoningsNW, fReguliersW, fReguliersE, fEastAlley],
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
