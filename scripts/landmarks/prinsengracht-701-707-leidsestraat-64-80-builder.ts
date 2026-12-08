import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './prinsengracht-701-707-leidsestraat-64-80-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, RIBBON, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Prinsengracht 701-707 / Leidsestraat 64-80 (9 panden, 1722-1910):
 * Prinsengracht-Leidsestraat-Kerkstraat corner block (RM 4383-4384, GM 209055).
 */
export function buildPrinsengracht701707Leidsestraat6480(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Prinsengracht 701-707 (SW, deg=227, L=30.63): p=0 (#701), p=1 (#703-705), p=2 (#705A), p=3 (#707)
  const fPrinsen: Front = {
    tag: 'w02-227',
    a: [-19.04, 13.89],
    b: [1.69, 36.44],
    n: norm2(-0.7361, 0.6768),
    ownEdge: true,
    segs: [
      {
        // #701 (p=0, s=0..6.00, yt=15.90): brown brick 3-bay
        s: [0, 6.00],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 4.95, w: 0.90, y: [0.35, 3.05], o: DOOR(C.dark)},
          ...[1.15, 3.05].map(s => ({s, w: 1.05, y: [1.45, 3.85] as [number, number], o: SASH(2)})),
          ...[1.15, 3.05, 4.95].flatMap(s => [
            {s, w: 1.05, y: [4.85, 7.65] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [8.65, 11.25] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [12.15, 14.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #703-705 Mederij Magazijnen (p=1, s=6.00..17.88, yt=16.68): 6-bay 1905 brick warehouse
        s: [6.00, 17.88],
        bands: [[3.55, C.brick], [99, C.brick]],
        wins: [
          {s: 6.75, w: 0.85, y: [0.35, 2.95], o: DOOR(C.dark)},
          {s: 8.95, w: 2.35, y: [0.25, 3.05], o: SHOP(2)},
          {s: 13.55, w: 3.10, y: [0.25, 2.95], o: SHOP(3)},
          {s: 16.95, w: 0.90, y: [0.35, 2.95], o: DOOR(C.dark)},
          ...[7.10, 9.00, 10.90, 12.90, 14.80, 16.70].flatMap(s => [
            {s, w: 1.25, y: [4.55, 7.55] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [8.65, 11.45] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [12.75, 14.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #705A (p=2, s=17.88..21.96, splits at 19.37..19.66): brown brick 2-bay with bell gable
        s: [17.88, 21.96],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 18.62, w: 0.85, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 20.60, w: 1.35, y: [0.45, 2.85], o: SHOP(2)},
          ...[18.62, 20.60].flatMap(s => [
            {s, w: 1.05, y: [4.25, 6.95] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.85, 10.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #707 (p=3, s=21.96..30.63, st=15.09, yt=17.98): 1771 corner house
        s: [21.96, 30.63],
        bands: [[3.35, C.charcoal], [99, C.red]],
        wins: [
          {s: 23.18, w: 1.15, y: [0.35, 3.05], o: DOOR(C.dark)},
          {s: 28.05, w: 2.80, y: [0.35, 3.05], o: SHOP(3)},
          ...[23.18, 26.85, 29.25].flatMap(s => [
            {s, w: 1.15, y: [4.35, 7.25] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [8.35, 11.15] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [12.15, 14.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 6.00, 15.20, 15.85, C.stone, 4);
      slab(tools, F.f, 11.94, 3.45, 11.75, 0.45, 0.22, C.stone); // MEDERIJ MAGAZIJNEN stone frieze
      slab(tools, F.f, 8.20, 8.45, 2.90, 0.65, 0.45, C.dark); // 2nd floor wrought-iron balcony
      drawCornice(tools, F, 6.00, 17.88, 15.85, 16.65, C.stone, 9);
      drawGableTrim(tools, F, 19.85, 12.00, 3.40, 14.85, C.stone, true);
      drawStoop(tools, F, 23.18, 1.65, 0.65, 1.05, true);
      slab(tools, F.f, 28.05, 8.25, 4.20, 0.55, 0.45, C.dark); // #707 balcony
      drawGableTrim(tools, F, 26.30, 15.09, 4.40, 17.85, C.stone, true);
    },
  };

  // Leidsestraat 80-64 (SE, deg=143, L=47.09): p=3 (#80) .. p=7 (#64)
  const fLeidse: Front = {
    tag: 'w01-143',
    a: [3.36, 36.59],
    b: [40.93, 8.19],
    n: norm2(0.6029, 0.7978),
    ownEdge: true,
    segs: [
      {
        // #80 (p=3, s=0..6.04, split at 3.52): red-brown brick corner
        s: [0, 6.04],
        bands: [[3.35, C.charcoal], [99, C.red]],
        wins: [
          {s: 1.76, w: 2.10, y: [0.35, 3.05], o: SHOP(2)},
          {s: 4.78, w: 1.55, y: [0.35, 3.05], o: SHOP(2)},
          ...[1.76, 4.78].flatMap(s => [
            {s, w: 1.15, y: [4.25, 7.15] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [8.25, 10.95] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [11.95, 14.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #78 (p=4, s=6.03..12.00, st=13.96, yt=19.18): tall red-brown brick with stone bays
        s: [6.03, 12.00],
        bands: [[3.45, C.charcoal], [99, C.red]],
        wins: [
          {s: 9.01, w: 4.20, y: [0.30, 3.10], o: SHOP(3)},
          ...[7.15, 9.01, 10.85].flatMap(s => [
            {s, w: 1.15, y: [4.35, 7.35] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [8.45, 11.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #76 (p=1, s=12.00..24.27, split at 16.52..17.28): brown brick + white cantilevered concrete bay
        s: [12.00, 16.52],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 14.26, w: 3.10, y: [0.30, 2.95], o: SHOP(3)},
          ...[13.05, 14.26, 15.45].flatMap(s => [
            {s, w: 0.85, y: [4.15, 6.85] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [7.75, 10.25] as [number, number], o: SASH(2)},
            {s, w: 0.80, y: [11.15, 13.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        s: [17.28, 24.27],
        bands: [[3.35, C.charcoal], [99, C.stone]],
        wins: [
          {s: 20.77, w: 5.10, y: [0.30, 3.05], o: SHOP(3)},
          {s: 20.77, w: 4.80, y: [3.95, 7.15], o: RIBBON(3, 1)},
          {s: 20.77, w: 4.80, y: [8.15, 11.15], o: RIBBON(3, 1)},
        ],
      },
      {
        // #70-72 (p=5, s=24.74..33.69, split at 30.08..31.59): 5-bay brown brick over dark shopfront
        s: [24.74, 33.69],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: [
          {s: 27.40, w: 4.10, y: [0.30, 3.05], o: SHOP(3)},
          ...[25.60, 26.85, 28.10, 29.35, 32.60].flatMap(s => [
            {s, w: 0.85, y: [4.25, 6.95] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [7.85, 10.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #68 (p=6, s=35.02..38.13, yt=14.97): tall narrow 3-bay brown brick
        s: [35.02, 38.13],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 36.57, w: 2.10, y: [0.30, 2.95], o: SHOP(2)},
          ...[35.65, 36.57, 37.50].flatMap(s => [
            {s, w: 0.58, y: [4.25, 6.95] as [number, number], o: SASH(1)},
            {s, w: 0.58, y: [7.85, 10.35] as [number, number], o: SASH(1)},
            {s, w: 0.58, y: [11.25, 13.45] as [number, number], o: SASH(1)},
          ]),
        ],
      },
      {
        // #64 (p=7, s=39.42..47.09, yt=17.10): white modernist corner store
        s: [39.42, 47.09],
        bands: [[3.55, C.stone], [99, C.stone]],
        wins: [
          {s: 43.25, w: 5.60, y: [0.25, 3.15], o: SHOP(3)},
          ...[40.65, 43.25, 45.85].flatMap(s => [
            {s, w: 1.95, y: [4.05, 7.35] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.95, y: [8.25, 11.45] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.95, y: [12.35, 15.25] as [number, number], o: RIBBON(2, 1)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 6.04, 15.85, 16.55, C.stone, 4);
      drawGableTrim(tools, F, 9.01, 13.96, 4.20, 18.85, C.stone, true);
      drawCornice(tools, F, 12.00, 16.52, 13.30, 13.95, C.stone, 4);
      slab(tools, F.f, 20.77, 12.50, 6.90, 0.55, 0.75, C.plinth); // cantilevered concrete canopy
      drawCornice(tools, F, 24.74, 30.08, 12.05, 12.60, C.stone, 5);
      drawCornice(tools, F, 35.02, 38.13, 14.35, 14.95, C.stone, 3);
      drawCornice(tools, F, 39.42, 47.09, 16.45, 17.05, C.stone, 6);
    },
  };

  // Kerkstraat 44-42 (NE, deg=46, L=21.79): p=7 (#64/44) .. p=8 (#42)
  const fKerk: Front = {
    tag: 'w03-46',
    a: [41.08, 6.21],
    b: [25.83, -9.35],
    n: norm2(0.7142, -0.6999),
    ownEdge: true,
    segs: [
      {
        // #44 / #64 corner (p=7, s=0..19.04, splits at 10.08, 12.88, 16.44)
        s: [0, 10.08],
        bands: [[3.55, C.stone], [99, C.stone]],
        wins: [
          ...[1.75, 5.05, 8.35].map(s => ({s, w: 2.15, y: [0.30, 3.15] as [number, number], o: SHOP(2)})),
          ...[1.75, 5.05, 8.35].flatMap(s => [
            {s, w: 2.15, y: [4.05, 7.35] as [number, number], o: RIBBON(2, 1)},
            {s, w: 2.15, y: [8.25, 11.45] as [number, number], o: RIBBON(2, 1)},
            {s, w: 2.15, y: [12.35, 15.25] as [number, number], o: RIBBON(2, 1)},
          ]),
        ],
      },
      {
        s: [10.08, 19.04],
        bands: [[99, C.stone]],
        wins: [
          {s: 11.45, w: 1.55, y: [0.35, 2.85], o: DOOR(C.dark)},
          {s: 14.65, w: 1.15, y: [0.35, 2.85], o: DOOR(C.dark)},
          {s: 17.75, w: 1.15, y: [0.35, 2.85], o: DOOR(C.dark)},
          ...[11.45, 14.65, 17.75].flatMap(s => [
            {s, w: 1.35, y: [4.05, 6.35] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [7.25, 9.15] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [10.05, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #42 (p=8, s=19.50..21.79, st=12.33): charcoal Amistad Hotel entrance
        s: [19.50, 21.79],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: [
          {s: 20.64, w: 1.45, y: [0.30, 2.95], o: SHOP(2)},
          {s: 20.64, w: 1.35, y: [4.25, 6.95], o: SASH(2)},
          {s: 20.64, w: 1.30, y: [7.95, 10.45], o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 10.08, 16.45, 17.05, C.stone, 6);
      drawCornice(tools, F, 10.08, 19.04, 13.20, 13.80, C.stone, 5);
      drawCornice(tools, F, 19.50, 21.79, 11.75, 12.30, C.stone, 2);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || w.yb > 0.5 || w.len < 2.8 || w.yt < 5.0;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: [0.8, 3.2], pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}},
      {y: [4.2, 6.8], pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 10.2) rows.push({y: [7.8, 9.8], pitch: 2.8, w: 0.95, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fPrinsen, fLeidse, fKerk],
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
