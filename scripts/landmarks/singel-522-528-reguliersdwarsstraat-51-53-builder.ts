import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './singel-522-528-reguliersdwarsstraat-51-53-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, isBlockedAlongWall, norm2, prepareEnsembleShell, R1, R2, RG, RIBBON, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Singel 522-528, Openhartsteeg 1, Geelvinckssteeg 2-30 & Reguliersdwarsstraat 51-53H (12 pands
 * anchored at BAG 0363100012168476 Singel 522A).
 */
export function buildSingel522528Reguliersdwarsstraat5153(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fSingel: Front = {
    tag: 'w01-13',
    a: [14.44, -2.32],
    b: [-1.05, -5.49],
    n: norm2(3.17, -15.49),
    ownEdge: true,
    segs: [
      // #528H (p3, s 0..2.20)
      {
        s: [0, 2.20],
        bands: [[3.35, C.charcoal], [99, C.stone]],
        wins: [
          {s: 1.10, w: 1.30, y: [0.25, 2.95], o: SHOP(2)},
          {s: 1.10, w: 1.10, y: [4.05, 6.55], o: SASH(2)},
          {s: 1.10, w: 1.10, y: [7.35, 9.75], o: SASH(2)},
        ],
      },
      // #526H (p2, s 2.55..6.97, st=9.28, yt=13.25)
      {
        s: [2.55, 6.97],
        bands: [[3.25, C.stone], [99, C.charcoal]],
        wins: [
          {s: 4.10, w: 1.85, y: [0.25, 2.85], o: SHOP(2)},
          {s: 5.95, w: 0.90, y: [0.20, 2.85], o: DOOR(C.dark)},
          ...[3.70, 5.80].flatMap(s => [
            {s, w: 1.15, y: [4.05, 6.55] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.25, 8.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #524H (p1, s 6.97..11.39, st=13.15, yt=17.90): brown brick neck gable
      {
        s: [6.97, 11.39],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 8.60, w: 2.10, y: [0.25, 2.95], o: SHOP(2)},
          {s: 10.40, w: 0.90, y: [0.20, 2.95], o: DOOR(C.dark)},
          ...[8.10, 10.25].flatMap(s => [
            {s, w: 1.15, y: [4.15, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.55, 9.95] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [10.65, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #522A Q&Q Company (p0, s 11.39..15.81, st=14.71, yt=15.43)
      {
        s: [11.39, 15.81],
        bands: [[6.45, C.plinth], [99, C.stone]],
        wins: [
          {s: 13.00, w: 2.15, y: [0.25, 2.65], o: SHOP(2)},
          {s: 14.80, w: 0.90, y: [0.20, 2.65], o: DOOR(C.dark)},
          {s: 13.60, w: 3.40, y: [3.95, 5.95], o: RIBBON(3, 1)},
          ...[12.50, 14.70].flatMap(s => [
            {s, w: 1.15, y: [7.15, 9.75] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [10.65, 13.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 2.55, 6.97, 8.65, 9.25, C.stone, 3);
      drawGableTrim(tools, F, 9.18, 13.15, 3.60, 17.50, C.stone, true);
      // Q&Q white shopfront fascia
      slab(tools, F.f, 13.60, 2.85, 4.30, 0.85, 0.24, C.stone, -0.06);
      drawCornice(tools, F, 11.39, 15.81, 13.95, 14.65, C.stone, 3);
    },
  };

  // Geelvinckssteeg East side (Singel 528H flank + Geelvinckssteeg 2H-10)
  const fGeelvinckN: Front = {
    tag: 'w02-103',
    a: [13.95, 8.53],
    b: [16.28, -1.87],
    n: norm2(10.40, 2.33),
    ownEdge: true,
    segs: [
      {
        s: [0, 10.66],
        bands: [[3.25, C.charcoal], [99, C.stone]],
        wins: [
          {s: 8.20, w: 2.40, y: [0.25, 2.95], o: SHOP(2)},
          {s: 3.00, w: 1.25, y: [0.45, 2.85], o: SASH(2)},
          ...[2.4, 5.4, 8.4].flatMap(s => [
            {s, w: 1.15, y: [4.05, 6.55] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.25, 9.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 10.66, 9.55, 10.15, C.stone, 5);
    },
  };

  const fGeelvinckS: Front = {
    tag: 'w02-103',
    a: [9.56, 28.11],
    b: [13.95, 8.53],
    n: norm2(19.58, 4.39),
    segs: [
      {
        s: [0, 20.06],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [2.2, 6.0, 9.8, 13.5, 17.5].flatMap(s => [
          {s, w: 1.20, y: [0.45, 2.85] as [number, number], o: SASH(2)},
          {s, w: 1.15, y: [4.05, 6.55] as [number, number], o: SASH(2)},
          {s, w: 1.10, y: [7.35, 9.55] as [number, number], o: SASH(2)},
        ]),
      },
    ],
  };

  // Openhartsteeg 1 West alley (w03-283)
  const fOpenhart: Front = {
    tag: 'w03-283',
    a: [-3.28, 4.59],
    b: [-5.17, 13.16],
    n: norm2(-8.57, -1.89),
    segs: [
      {
        s: [0, 8.78],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [2.0, 4.8, 7.2].flatMap(s => [
          {s, w: 1.15, y: [0.45, 2.75] as [number, number], o: SASH(2)},
          {s, w: 1.15, y: [4.05, 6.55] as [number, number], o: SASH(2)},
          {s, w: 1.10, y: [7.35, 9.75] as [number, number], o: SASH(2)},
        ]),
      },
    ],
  };

  // Reguliersdwarsstraat 51-53H & Geelvinckssteeg 30 South front (w04-194)
  const fReguliers: Front = {
    tag: 'w04-194',
    a: [-9.03, 31.37],
    b: [5.71, 34.81],
    n: norm2(-3.44, 14.74),
    ownEdge: true,
    segs: [
      // #51 (p11, s 0..4.40, st=7.78, yt=11.07): brown brick bell gable
      {
        s: [0, 4.40],
        bands: [[3.15, C.stone], [99, C.brick]],
        wins: [
          {s: 1.45, w: 1.85, y: [0.25, 2.85], o: SHOP(2)},
          {s: 3.45, w: 0.90, y: [0.20, 2.85], o: DOOR(C.dark)},
          ...[1.25, 3.15].map(s => ({s, w: 1.15, y: [4.15, 6.75] as [number, number], o: SASH(2)})),
        ],
      },
      // #53H (p10, s 4.40..8.94, st=7.50, yt=11.10): dark charcoal bell gable w/ Juliet rails
      {
        s: [4.40, 8.94],
        bands: [[3.15, C.stone], [99, C.charcoal]],
        wins: [
          {s: 5.95, w: 2.15, y: [0.25, 2.85], o: SHOP(2)},
          {s: 7.95, w: 0.90, y: [0.20, 2.85], o: DOOR(C.dark)},
          ...[5.65, 7.65].map(s => ({s, w: 1.15, y: [4.15, 6.75] as [number, number], o: SASH(2)})),
        ],
      },
      // Geelvinckssteeg 30 corner (p9, s 8.94..15.14, yt=10.21..12.36)
      {
        s: [8.94, 15.14],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: [
          {s: 12.00, w: 3.80, y: [0.25, 2.85], o: SHOP(3)},
          ...[10.10, 12.20, 14.00].flatMap(s => [
            {s, w: 1.15, y: [4.15, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.45, 9.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawGableTrim(tools, F, 2.20, 7.75, 3.60, 10.90, C.stone, true);
      for (const s of [5.65, 7.65]) slab(tools, F.f, s, 4.15, 1.25, 0.72, 0.22, C.charcoal, -0.06);
      drawGableTrim(tools, F, 6.67, 7.50, 3.60, 10.90, C.stone, true);
      drawCornice(tools, F, 8.94, 15.14, 9.65, 10.20, C.stone, 4);
    },
  };

  // Alley South return (w05-195)
  const fAlleyReturn: Front = {
    tag: 'w05-195',
    a: [-5.49, 17.28],
    b: [10.87, 22.18],
    n: norm2(-4.90, 16.36),
    segs: [
      {
        s: [0, 17.08],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: [2.0, 5.5, 8.8, 12.5, 15.2].flatMap(s => [
          {s, w: 1.25, y: [3.95, 6.55] as [number, number], o: SASH(2)},
          {s, w: 1.20, y: [7.35, 9.65] as [number, number], o: SASH(2)},
        ]),
      },
    ],
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: RG, pitch: 2.5, w: 0.95, o: {...SASH(2), depth: 0.16}},
      {y: R1, pitch: 2.5, w: 0.95, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.5, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fSingel, fGeelvinckN, fGeelvinckS, fOpenhart, fReguliers, fAlleyReturn],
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
