import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './reguliersdwarsstraat-33-49-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, isBlockedAlongWall, norm2, prepareEnsembleShell, R1, R2, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Reguliersdwarsstraat 33-49 & Sint Jorisstraat 7 (10 contiguous pands anchored at
 * BAG 0363100012175563 Sint Jorisstraat 7H).
 */
export function buildReguliersdwarsstraat3349(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fStreet: Front = {
    tag: 'w01-193',
    a: [-5.51, 11.45],
    b: [45.49, 23.10],
    n: norm2(-11.65, 51.00),
    ownEdge: true,
    segs: [
      // #33H (p1, s 0..4.91, st=4.67 / upper yt=13.67): corner brown-brick house
      {
        s: [0, 4.91],
        bands: [[3.15, C.stone], [99, C.brick]],
        wins: [
          {s: 2.45, w: 3.10, y: [0.25, 2.80], o: SHOP(3)},
          ...[1.35, 3.55].flatMap(s => [
            {s, w: 1.05, y: [6.05, 8.45] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [9.25, 11.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #35 (p2, s 4.91..10.03, st=6.64, yt=11.09): brown brick spout/bell gable
      {
        s: [4.91, 10.03],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: [
          {s: 7.45, w: 3.20, y: [0.25, 2.85], o: SHOP(3)},
          ...[6.15, 8.75].map(s => ({s, w: 1.15, y: [3.85, 6.15] as [number, number], o: SASH(2)})),
        ],
      },
      // #37 (p3, s 10.03..19.52, st=10.20, yt=11.31): 4-bay brown brick under deep white cornice
      {
        s: [10.03, 19.52],
        bands: [[3.25, C.red], [99, C.brick]],
        wins: [
          {s: 14.75, w: 6.40, y: [0.25, 2.95], o: SHOP(4)},
          ...[11.45, 13.65, 15.85, 18.05].flatMap(s => [
            {s, w: 1.20, y: [3.95, 6.55] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.25, 9.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #39H (p4, s 19.52..23.90, st=11.27, yt=14.84): tall narrow 3-bay red-brick stepped gable
      {
        s: [19.52, 23.90],
        bands: [[3.25, C.charcoal], [99, C.red]],
        wins: [
          {s: 21.70, w: 2.95, y: [0.25, 2.95], o: SHOP(2)},
          ...[20.55, 21.70, 22.85].flatMap(s => [
            {s, w: 0.78, y: [3.95, 6.65] as [number, number], o: SASH(2)},
            {s, w: 0.78, y: [7.35, 9.75] as [number, number], o: SASH(2)},
            {s, w: 0.72, y: [10.15, 11.10] as [number, number], o: {...SASH(2), bars: [0.48]}},
          ]),
        ],
      },
      // #41 Bar Blend (p5, s 23.90..29.50, st=10.07, yt=14.06): brown brick bell gable w/ canopy
      {
        s: [23.90, 29.50],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 26.70, w: 3.90, y: [0.25, 2.95], o: SHOP(3)},
          ...[25.00, 26.70, 28.40].flatMap(s => [
            {s, w: 1.05, y: [3.95, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.15, 9.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #43H (p6, s 29.50..35.10, st=11.12, yt=15.10): 3-bay brown brick gable house
      {
        s: [29.50, 35.10],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 32.30, w: 3.90, y: [0.25, 2.95], o: SHOP(3)},
          ...[30.65, 32.30, 33.95].flatMap(s => [
            {s, w: 1.05, y: [3.95, 6.55] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.25, 9.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #45H (p7, s 35.10..40.71, yt=9.37): 2-storey red-brown brick w/ crenellated parapet
      {
        s: [35.10, 40.71],
        bands: [[3.15, C.charcoal], [99, C.red]],
        wins: [
          {s: 37.90, w: 3.90, y: [0.25, 2.90], o: SHOP(3)},
          ...[36.30, 37.90, 39.50].map(s => ({s, w: 1.05, y: [4.05, 6.75] as [number, number], o: SASH(2)})),
        ],
      },
      // #47 (p8, s 41.13..46.51, st=8.32, yt=12.41): dark charcoal 1752 bell gable
      {
        s: [41.13, 46.51],
        bands: [[3.15, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 43.80, w: 3.60, y: [0.25, 2.85], o: SHOP(3)},
          ...[42.75, 44.85].map(s => ({s, w: 1.15, y: [3.95, 6.65] as [number, number], o: SASH(2)})),
        ],
      },
      // #49 (p9, s 46.51..52.31, st=7.79, yt=12.57): brown brick 3-bay bell gable
      {
        s: [46.51, 52.31],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: [
          {s: 49.40, w: 3.90, y: [0.25, 2.85], o: SHOP(3)},
          ...[47.70, 49.40, 51.10].map(s => ({s, w: 1.05, y: [3.95, 6.55] as [number, number], o: SASH(2)})),
        ],
      },
    ],
    extra: (tools, F) => {
      drawGableTrim(tools, F, 7.45, 6.65, 3.80, 10.90, C.stone, true);
      drawCornice(tools, F, 10.03, 19.52, 9.55, 10.20, C.stone, 5);
      drawGableTrim(tools, F, 21.70, 11.25, 3.40, 14.65, C.stone, true);
      // Bar Blend projecting dark canopy + bell gable trim
      slab(tools, F.f, 26.70, 3.15, 5.20, 0.28, 1.10, C.charcoal, -0.06);
      drawGableTrim(tools, F, 26.70, 10.05, 4.20, 13.85, C.stone, true);
      drawGableTrim(tools, F, 32.30, 11.10, 4.20, 14.85, C.stone, true);
      // #45H balcony rail + stepped brick crenellations
      slab(tools, F.f, 37.90, 4.05, 1.25, 0.75, 0.20, C.charcoal, -0.06);
      for (const cs of [35.75, 37.90, 40.05]) slab(tools, F.f, cs, 8.65, 1.10, 0.72, 0.24, C.red, -0.06);
      // #47 & #49 bell gable trims + black canopy
      drawGableTrim(tools, F, 43.80, 8.30, 4.00, 12.15, C.stone, false);
      slab(tools, F.f, 49.40, 3.15, 5.30, 0.28, 1.05, C.charcoal, -0.06);
      drawGableTrim(tools, F, 49.40, 7.80, 4.20, 12.35, C.stone, true);
    },
  };

  // Sint Jorisstraat 7H West corner flank (w03-287)
  const fWest: Front = {
    tag: 'w03-287',
    a: [-1.35, -2.29],
    b: [-5.31, 10.78],
    n: norm2(-13.07, -3.96),
    ownEdge: true,
    segs: [
      {
        s: [0, 13.66],
        bands: [[3.15, C.stone], [99, C.brick]],
        wins: [
          {s: 6.50, w: 1.10, y: [0.20, 2.75], o: DOOR(C.dark)},
          ...[2.4, 9.2, 11.8].map(s => ({s, w: 1.40, y: [0.35, 2.75] as [number, number], o: SHOP(2)})),
          ...[2.4, 5.5, 8.8, 11.8].flatMap(s => [
            {s, w: 1.15, y: [3.95, 6.55] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.25, 9.65] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [10.45, 12.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 4.56, 13.66, 12.75, 13.50, C.stone, 5);
    },
  };

  // #49 East flank (w04-101)
  const fEast: Front = {
    tag: 'w04-101',
    a: [45.49, 23.10],
    b: [47.78, 11.44],
    n: norm2(11.66, 2.29),
    segs: [
      {
        s: [0, 11.88],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: [2.2, 5.8, 9.4].flatMap(s => [
          {s, w: 1.25, y: [0.45, 2.75] as [number, number], o: SASH(2)},
          {s, w: 1.25, y: [3.95, 6.55] as [number, number], o: SASH(2)},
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
    fronts: [fStreet, fWest, fEast],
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
