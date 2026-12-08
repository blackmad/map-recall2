import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './nieuwe-spiegelstraat-23-41-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Nieuwe Spiegelstraat 23-41 & Kerkstraat 155-163 corner antiques/gallery quarter
 * (12 contiguous pands anchored at BAG 0363100012176069).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/nieuwe-spiegelstraat-23-41-brief.md & per-pand crops:
 *  - Nieuwe Spiegelstraat W-North (#23 balustraded balcony, #25-#27 white stucco & awning,
 *    #29 Neo-Renaissance red-brick stepped gable Jaski, #31 walnut stained-glass shopfront);
 *  - Nieuwe Spiegelstraat W-South (#33-#35 brick townhouses w/ tall hoist dormers,
 *    #37 timber shopfront Episode, #39 charcoal w/ green awning, #41 Stach keystone corner & #157);
 *  - Kerkstraat S (#157 red-framed shopfront, #155 triangular dormer gable,
 *    #159 1-storey shopfront + terrace rail, #161-#163 wide shopfronts).
 */
export function buildNieuweSpiegelstraat2341(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fWestNorth: Front = {
    tag: 'w05-282',
    a: [-4.43, -6.33],
    b: [-19.56, 21.12],
    n: norm2(-0.8756, -0.4831),
    ownEdge: true,
    segs: [
      // #23 (pand 0, s 0..5.22) — dark charcoal 3-bay, shopfront & central classical balcony
      {
        s: [0, 5.22],
        bands: [[0.50, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 1.05, w: 1.55, y: [0.60, 2.85], o: SHOP(1)},
          {s: 2.60, w: 0.95, y: [0.55, 2.95], o: DOOR(C.dark)},
          {s: 4.15, w: 1.55, y: [0.60, 2.85], o: SHOP(1)},
          ...[1.05, 2.60, 4.15].flatMap(s => [
            {s, w: 1.05, y: [3.85, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.55, 9.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #25 (pand 1, s 5.88..10.45) — white-stuccoed 2-bay, shop canopy
      {
        s: [5.88, 10.45],
        bands: [[0.50, C.plinth], [99, C.stone]],
        wins: [
          {s: 7.45, w: 2.25, y: [0.60, 3.05], o: SHOP(2)},
          {s: 9.55, w: 0.90, y: [0.55, 2.95], o: DOOR(C.dark)},
          ...[7.15, 9.25].flatMap(s => [
            {s, w: 1.15, y: [3.95, 6.55] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.35, 9.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #27 (pand 2 N half, s 10.45..15.01) — white-stuccoed 2-bay w/ striped awning
      {
        s: [10.45, 15.01],
        bands: [[0.50, C.plinth], [99, C.stone]],
        wins: [
          {s: 12.70, w: 3.10, y: [0.60, 3.05], o: SHOP(3)},
          ...[11.75, 13.75].flatMap(s => [
            {s, w: 1.15, y: [3.95, 6.55] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.35, 9.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #29 (pand 2 S half, s 15.01..21.67) — Jaski red-brown brick Neo-Renaissance stepped gable
      {
        s: [15.01, 21.67],
        bands: [[3.35, C.charcoal], [99, C.red]],
        wins: [
          {s: 15.85, w: 0.90, y: [0.45, 2.85], o: DOOR(C.walnut)},
          {s: 18.35, w: 2.85, y: [0.55, 2.85], o: SHOP(2)},
          {s: 20.85, w: 0.90, y: [0.45, 2.85], o: DOOR(C.walnut)},
          ...[16.25, 18.35, 20.45].flatMap(s => [
            {s, w: 1.15, y: [4.15, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.55, 9.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #31 (pand 3, s 21.67..27.93) — dark brown brick over walnut double-height shopfront
      {
        s: [21.67, 27.93],
        bands: [[5.45, C.walnut], [99, C.brick]],
        wins: [
          {s: 22.65, w: 0.95, y: [0.45, 2.85], o: DOOR(C.walnut)},
          {s: 24.95, w: 2.75, y: [0.55, 2.85], o: SHOP(2)},
          {s: 27.05, w: 0.90, y: [0.45, 2.85], o: DOOR(C.walnut)},
          ...[22.65, 24.80, 26.95].map(s => ({s, w: 1.25, y: [3.25, 5.15] as [number, number], o: SASH(2)})),
          ...[22.65, 24.80, 26.95].flatMap(s => [
            {s, w: 1.15, y: [6.05, 8.75] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [9.45, 11.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // #23 central projecting classical balustraded balcony, arched pediment & cornice
      slab(tools, F.f, 2.60, 3.65, 1.55, 0.95, 0.72, C.stone, -0.16);
      slab(tools, F.f, 2.60, 6.75, 1.65, 0.45, 0.48, C.stone, -0.16);
      drawCornice(tools, F, 0, 5.22, 10.25, 11.25, C.stone, 4, 2.60);
      slab(tools, F.f, 2.60, 11.25, 1.55, 1.35, 0.78, C.stone, -0.45);
      // #25 canopy, console cornice & dormer
      slab(tools, F.f, 9.55, 2.95, 1.25, 0.38, 0.65, C.dark, -0.16);
      drawCornice(tools, F, 5.88, 10.45, 10.05, 10.95, C.stone, 4, 8.15);
      slab(tools, F.f, 8.15, 10.95, 1.35, 1.20, 0.78, C.stone, -0.45);
      // #27 striped shop awning & cornice
      slab(tools, F.f, 12.70, 2.85, 3.55, 0.65, 0.95, C.dark, -0.16);
      drawCornice(tools, F, 10.45, 15.01, 10.05, 10.95, C.stone, 4);
      // #29 Jaski stepped gable crest & blind arch trim
      slab(tools, F.f, 18.35, 2.95, 6.45, 0.42, 0.34, C.dark, -0.16);
      drawGableTrim(tools, F, 18.35, 10.05, 3.65, 13.75, C.stone, false);
      // #31 walnut frieze, dentil cornice & dormer
      drawCornice(tools, F, 21.67, 27.93, 12.15, 13.25, C.stone, 6, 24.80);
      slab(tools, F.f, 24.80, 13.25, 1.55, 1.35, 0.78, C.stone, -0.45);
    },
  };

  const fWestSouth: Front = {
    tag: 'w02-299',
    a: [-17.95, 18.11],
    b: [-36.32, 50.91],
    n: norm2(-0.8725, -0.4886),
    ownEdge: true,
    segs: [
      // #33-#35 (pand 4, s 0..9.54) — brown-red brick over pale stone shopfronts
      {
        s: [0, 9.54],
        bands: [[3.25, C.stone], [99, C.red]],
        wins: [
          {s: 0.95, w: 0.85, y: [0.45, 2.85], o: DOOR(C.dark)},
          {s: 2.35, w: 1.55, y: [0.55, 2.85], o: SHOP(1)},
          {s: 4.55, w: 2.15, y: [0.55, 2.85], o: SHOP(2)},
          {s: 6.85, w: 1.55, y: [0.55, 2.85], o: SHOP(1)},
          {s: 8.65, w: 0.85, y: [0.45, 2.85], o: DOOR(C.dark)},
          ...[1.35, 3.45, 6.05, 8.25].flatMap(s => [
            {s, w: 1.15, y: [4.05, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.65, 9.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #37 (pand 5, s 9.54..17.39) — red-brown brick 3-bay over oak/walnut shopfront
      {
        s: [9.54, 17.39],
        bands: [[3.15, C.walnut], [99, C.red]],
        wins: [
          {s: 10.55, w: 0.90, y: [0.45, 2.75], o: DOOR(C.red)},
          {s: 12.85, w: 2.95, y: [0.55, 2.75], o: SHOP(2)},
          {s: 15.65, w: 1.55, y: [0.55, 2.75], o: SHOP(1)},
          ...[11.05, 13.45, 15.85].flatMap(s => [
            {s, w: 1.25, y: [3.95, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [7.45, 9.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #39 (pand 6, s 17.39..25.24) — dark charcoal over dark stone shopfront & awning
      {
        s: [17.39, 25.24],
        bands: [[3.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 19.65, w: 2.85, y: [0.55, 2.75], o: SHOP(2)},
          {s: 23.25, w: 2.45, y: [0.55, 2.75], o: SHOP(2)},
          ...[19.15, 21.55, 23.85].flatMap(s => [
            {s, w: 1.25, y: [4.05, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [7.65, 9.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #41 / Kerkstraat 159 corner (pand 7, s 25.47..32.01) — dark charcoal Stach keystone corner
      {
        s: [25.47, 32.01],
        bands: [[0.55, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 26.85, w: 0.95, y: [0.65, 3.05], o: DOOR(C.dark)},
          {s: 29.45, w: 2.75, y: [0.75, 3.25], o: SHOP(2)},
          ...[27.25, 30.25].flatMap(s => [
            {s, w: 1.35, y: [4.35, 7.35] as [number, number], o: SASH(2)},
            {s, w: 1.30, y: [8.15, 10.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Kerkstraat 157 W flank (pand 8, s 32.01..37.59) — dark charcoal w/ corner shopfront
      {
        s: [32.01, 37.59],
        bands: [[3.25, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 34.45, w: 2.95, y: [0.55, 2.85], o: SHOP(2)},
          ...[33.55, 36.15].flatMap(s => [
            {s, w: 1.25, y: [4.05, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [7.55, 9.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 9.54, 10.45, 11.45, C.stone, 4, 2.35);
      slab(tools, F.f, 2.35, 11.45, 1.55, 1.35, 0.78, C.stone, -0.45);
      slab(tools, F.f, 7.15, 11.45, 1.55, 1.35, 0.78, C.stone, -0.45);
      slab(tools, F.f, 13.45, 2.95, 7.25, 0.45, 0.90, C.red, -0.16);
      drawCornice(tools, F, 9.54, 17.39, 9.95, 10.75, C.stone, 4);
      slab(tools, F.f, 21.25, 2.95, 7.15, 0.48, 0.95, C.dark, -0.16);
      // #41 Stach white horizontal keystone & stringcourse bands + awning
      for (const by of [2.15, 3.65, 7.55]) {
        slab(tools, F.f, 28.74, by, 6.30, 0.28, 0.30, C.stone, -0.16);
      }
      slab(tools, F.f, 30.25, 2.95, 2.65, 0.55, 0.95, C.dark, -0.16);
      drawCornice(tools, F, 25.47, 37.59, 10.75, 11.55, C.stone, 6);
    },
  };

  // Kerkstraat South (#157 -> #155 -> #159 terrace -> #161 -> #163)
  const fSouthKerk: Front = {
    tag: 'w01-192',
    a: [-34.90, 52.68],
    b: [-9.76, 58.20],
    n: norm2(-0.2145, 0.9767),
    ownEdge: true,
    segs: [
      // #157 (pand 8, s 0..4.12) — dark charcoal over red-framed corner shopfront
      {
        s: [0, 4.12],
        bands: [[3.45, C.red], [99, C.charcoal]],
        wins: [
          {s: 1.25, w: 0.90, y: [0.45, 2.95], o: DOOR(C.red)},
          {s: 2.85, w: 1.45, y: [0.55, 2.85], o: SHOP(1)},
          {s: 2.05, w: 2.45, y: [4.25, 6.85], o: SASH(3)},
          {s: 2.05, w: 2.45, y: [7.55, 9.75], o: SASH(3)},
        ],
      },
      // #155 (pand 9, s 4.94..7.46) — dark charcoal 2-bay, triangular shingled dormer
      {
        s: [4.94, 7.46],
        bands: [[3.25, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 5.55, w: 0.80, y: [0.40, 2.65], o: DOOR(C.dark)},
          {s: 6.75, w: 0.95, y: [0.50, 2.65], o: SHOP(1)},
          ...[5.65, 6.85].flatMap(s => [
            {s, w: 0.90, y: [3.95, 6.45] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [7.15, 9.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #159 (pand 7, s 7.46..15.42) — taller left red-door bay (7.46..10.81) + 1-storey shopfront/terrace (10.81..15.42)
      {
        s: [7.46, 15.42],
        bands: [[3.45, C.red], [99, C.charcoal]],
        wins: [
          {s: 8.65, w: 1.45, y: [0.45, 2.95], o: DOOR(C.red)},
          {s: 10.15, w: 0.85, y: [0.45, 2.85], o: DOOR(C.red)},
          {s: 12.15, w: 0.95, y: [0.45, 2.85], o: DOOR(C.dark)},
          {s: 14.05, w: 1.95, y: [0.55, 2.85], o: SHOP(2)},
          ...[8.45, 9.95].flatMap(s => [
            {s, w: 0.95, y: [4.15, 6.65] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.35, 9.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #161 (pand 10, s 15.42..19.29) — dark charcoal 2-bay over white shopfront
      {
        s: [15.42, 19.29],
        bands: [[3.45, C.stone], [99, C.charcoal]],
        wins: [
          {s: 16.35, w: 0.90, y: [0.45, 2.85], o: DOOR(C.dark)},
          {s: 18.05, w: 1.75, y: [0.55, 2.85], o: SHOP(2)},
          ...[16.45, 18.25].flatMap(s => [
            {s, w: 1.15, y: [4.15, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.45, 9.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #163 (pand 11, s 19.29..27.08) — warm red-brown brick 4-bay over white shopfront
      {
        s: [19.29, 27.08],
        bands: [[3.45, C.stone], [99, C.red]],
        wins: [
          {s: 20.15, w: 0.90, y: [0.45, 2.85], o: DOOR(C.dark)},
          {s: 22.85, w: 3.15, y: [0.55, 2.85], o: SHOP(3)},
          {s: 25.85, w: 1.35, y: [0.45, 2.85], o: DOOR(C.dark)},
          ...[20.35, 22.15, 24.05, 25.95].flatMap(s => [
            {s, w: 1.20, y: [4.25, 6.95] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.65, 9.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // #157 square dormer + #155 sharp triangular dormer gable + #159 terrace railing + #161-#163 cornices
      drawCornice(tools, F, 0, 4.12, 10.15, 10.85, C.stone, 2);
      drawCornice(tools, F, 4.94, 7.46, 9.65, 10.35, C.stone, 2);
      slab(tools, F.f, 6.20, 10.35, 1.45, 1.65, 0.78, C.charcoal, -0.45);
      // 1-storey terrace parapet rail over #159 (s 10.81..15.42, yt=5.4)
      slab(tools, F.f, 13.10, 4.95, 4.20, 0.75, 0.30, C.walnut, -0.16);
      drawCornice(tools, F, 15.42, 27.08, 10.55, 11.45, C.stone, 6);
    },
  };

  // Leave interior blocked walls, elevated rooftop walls, and external N (#21) & E (#165) party walls plain
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w) || w.yb > 0.8
    || (w.n[1] < -0.75 && w.cz < -2)
    || (w.n[0] > 0.90 && w.cx > -8);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: RG, pitch: 2.6, w: 0.95, o: {...SASH(2), depth: 0.16}},
      {y: R1, pitch: 2.6, w: 0.95, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 10.0) rows.push({y: R2, pitch: 2.6, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fWestNorth, fWestSouth, fSouthKerk],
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
