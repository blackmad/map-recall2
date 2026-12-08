import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './herengracht-623-627-amstel-202-212-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Herengracht 623-627 & Amstel 202-212 (9 contiguous panden anchored at BAG 0363100012171569):
 *  - Herengracht S canal front (W->E, s=0..20.82):
 *      #623 (p0, s=0..5.33), #625 (p1, s=5.33..10.05), #627 (p2, s=10.05..20.82) brown brick with cantilevered white oriels.
 *  - Amstel E riverfront (S->N, s=0..35.88):
 *      #212 (p2, s=0..10.57), #210 (p3, s=11.65..15.40), #208 (p0, s=16.12..21.10), #206 (p4, s=21.80..29.25), #202-204 (p5+p6, s=29.25..35.88).
 *  - Amstelstraat N front (E->W):
 *      #202 corner & #34 & #24-28 (p6+p7+p8).
 */
export function buildHerengracht623627Amstel202212(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fHeren: Front = {
    tag: 'w03-163',
    a: [-3.15, 15.37],
    b: [16.83, 9.50],
    n: norm2(0.282, 0.959),
    ownEdge: true,
    segs: [
      // #623 (p0, s=0..5.33)
      {
        s: [0, 5.33],
        bands: [[2.15, C.stone], [99, C.brick]],
        wins: [
          {s: 1.25, w: 0.90, y: [0.35, 3.15], o: DOOR(C.dark)},
          {s: 3.55, w: 1.45, y: [0.65, 2.95], o: SASH(2)},
          {s: 3.55, w: 1.85, y: [4.25, 6.95], o: SASH(2)},
          ...[1.65, 3.85].map(s => ({s, w: 1.15, y: [7.95, 10.65] as [number, number], o: SASH(2)})),
        ],
      },
      // #625 (p1, s=5.33..10.05)
      {
        s: [5.33, 10.05],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 6.75, w: 1.05, y: [0.35, 3.65], o: DOOR(C.dark)},
          {s: 8.75, w: 1.05, y: [1.55, 4.25], o: SASH(2)},
          ...[6.75, 8.75].flatMap(s => [
            {s, w: 1.05, y: [5.15, 7.95] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [8.85, 11.45] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [12.35, 14.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #627 / Amstel 212 (p2, s=10.05..20.82)
      {
        s: [10.05, 20.82],
        bands: [[2.15, C.stone], [99, C.brick]],
        wins: [
          {s: 11.45, w: 1.05, y: [0.35, 3.65], o: DOOR(C.dark)},
          {s: 14.25, w: 1.35, y: [2.45, 5.55], o: SASH(2)},
          {s: 17.25, w: 1.35, y: [2.45, 5.55], o: SASH(2)},
          {s: 19.65, w: 1.15, y: [2.45, 5.35], o: SASH(2)},
          ...[11.45, 14.25, 17.25, 19.65].flatMap(s => [
            {s, w: 1.25, y: [6.85, 9.65] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [10.65, 12.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // Twin projecting white box oriels (#623 & #627)
      slab(tools, F.f, 3.30, 7.45, 3.40, 3.15, 0.95, C.stone, -0.10);
      drawCornice(tools, F, 0.15, 5.25, 11.15, 11.75, C.stone, 3);
      drawCornice(tools, F, 5.40, 9.95, 16.95, 17.65, C.stone, 3);
      slab(tools, F.f, 15.80, 6.75, 4.65, 3.15, 0.95, C.stone, -0.10);
      drawCornice(tools, F, 10.15, 20.70, 13.75, 14.45, C.stone, 5);
    },
  };

  const fAmstel: Front = {
    tag: 'w01-73',
    a: [16.62, 8.78],
    b: [6.36, -25.60],
    n: norm2(0.958, -0.286),
    ownEdge: true,
    segs: [
      // Amstel 212 (p2, s=0..10.57)
      {
        s: [0, 10.57],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 8.65, w: 1.45, y: [0.35, 3.95], o: DOOR(C.dark)},
          ...[2.0, 4.5].map(s => ({s, w: 1.15, y: [1.55, 4.35] as [number, number], o: SASH(2)})),
          ...[2.0, 4.5, 7.0, 9.3].flatMap(s => [
            {s, w: 1.15, y: [5.35, 8.15] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [9.15, 11.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Amstel 210 cream clapboard (p3, s=11.65..15.40)
      {
        s: [11.65, 15.40],
        bands: [[1.15, C.plinth], [99, C.stone]],
        wins: [
          {s: 12.40, w: 0.90, y: [1.15, 3.65], o: DOOR(C.dark)},
          {s: 14.15, w: 1.05, y: [1.35, 3.65], o: SASH(2)},
          ...[12.40, 14.15].flatMap(s => [
            {s, w: 0.95, y: [4.55, 7.15] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [8.05, 10.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Amstel 208 cream clapboard (p0, s=16.12..21.10)
      {
        s: [16.12, 21.10],
        bands: [[1.15, C.plinth], [99, C.stone]],
        wins: [
          {s: 19.95, w: 0.95, y: [0.35, 3.45], o: DOOR(C.walnut)},
          {s: 17.25, w: 1.05, y: [1.35, 3.65], o: SASH(2)},
          {s: 18.60, w: 1.05, y: [1.35, 3.65], o: SASH(2)},
          ...[17.25, 18.60, 19.95].flatMap(s => [
            {s, w: 1.00, y: [4.55, 7.15] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [8.05, 10.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Amstel 206 brown brick (p4, s=21.80..29.25)
      {
        s: [21.80, 29.25],
        bands: [[3.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 23.15, w: 1.25, y: [0.35, 2.85], o: SHOP(1)},
          {s: 25.55, w: 1.25, y: [0.35, 2.85], o: SHOP(1)},
          {s: 27.95, w: 1.25, y: [0.35, 2.85], o: DOOR(C.dark)},
          ...[23.15, 25.55, 27.95].flatMap(s => [
            {s, w: 1.05, y: [3.95, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.25, 9.45] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [10.35, 12.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Amstel 202-204 (p5+p6, s=29.25..35.88)
      {
        s: [29.25, 35.88],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 30.50, w: 1.45, y: [0.25, 2.85], o: SHOP(2)},
          {s: 32.57, w: 0.95, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 34.60, w: 1.55, y: [0.25, 2.85], o: SHOP(2)},
          ...[30.65, 32.55, 34.45].flatMap(s => [
            {s, w: 1.05, y: [4.15, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.45, 9.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // #212 projecting white oriel, canopy & balcony
      slab(tools, F.f, 2.65, 6.75, 3.65, 2.85, 0.95, C.stone, -0.10);
      slab(tools, F.f, 7.65, 4.25, 3.85, 0.28, 0.95, C.stone, -0.10);
      slab(tools, F.f, 8.65, 3.45, 1.85, 0.65, 0.85, C.charcoal, -0.10);
      drawCornice(tools, F, 0.15, 10.45, 13.75, 14.45, C.stone, 4);
      // #210 & #208 stoop, cornice, coping & dormers
      drawStoop(tools, F, 12.40, 1.65, 1.10, 1.15);
      drawCornice(tools, F, 11.75, 21.00, 10.85, 11.45, C.stone, 5);
      slab(tools, F.f, 13.53, 13.20, 3.74, 0.20, 0.44, C.stone, -0.18);
      slab(tools, F.f, 18.60, 11.55, 2.25, 1.65, 0.45, C.stone, -0.10);
      // #206 cornice & pedimented loft dormer
      drawCornice(tools, F, 21.90, 29.15, 12.65, 13.35, C.stone, 4);
      drawGableTrim(tools, F, 25.55, 13.35, 2.40, 15.85, C.stone, true);
      drawCornice(tools, F, 29.35, 35.75, 9.85, 10.45, C.stone, 3);
    },
  };

  // Amstelstraat N front: east part (#202 corner, #34, #28) & west part (#24-26)
  const fAmstelstraatE: Front = {
    tag: 'w02-343',
    a: [4.85, -26.68],
    b: [-22.92, -22.81],
    n: norm2(-0.138, -0.990),
    ownEdge: true,
    segs: [
      // #202 corner (p6, s=0..12.94)
      {
        s: [0, 12.94],
        bands: [[3.45, C.charcoal], [99, C.stone]],
        wins: [
          {s: 3.15, w: 3.85, y: [0.25, 2.95], o: SHOP(3)},
          {s: 9.45, w: 4.55, y: [0.25, 2.95], o: SHOP(4)},
          ...[2.0, 5.0, 8.0, 11.0].flatMap(s => [
            {s, w: 1.15, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.65, 9.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #34 (p7, s=13.39..20.86)
      {
        s: [13.39, 20.86],
        bands: [[3.55, C.charcoal], [99, C.stone]],
        wins: [
          {s: 17.12, w: 5.25, y: [0.25, 3.05], o: SHOP(4)},
          ...[14.75, 17.12, 19.50].flatMap(s => [
            {s, w: 1.15, y: [4.35, 6.95] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.85, 10.25] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [11.15, 13.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #28 east wing (p8, s=21.45..28.03)
      {
        s: [21.45, 28.03],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 24.75, w: 4.65, y: [0.25, 3.05], o: SHOP(4)},
          ...[22.75, 24.75, 26.75].flatMap(s => [
            {s, w: 1.15, y: [4.35, 6.95] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.85, 10.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      slab(tools, F.f, 6.475, 10.05, 12.65, 0.60, 0.56, C.stone, -0.24);
      for (let k = 0; k < 5; k++) slab(tools, F.f, 0.15 + (k + 0.5) * (12.65 / 5), 9.67, 0.22, 0.42, 0.48, C.stone, -0.24);
      slab(tools, F.f, 17.10, 14.45, 7.30, 0.70, 0.56, C.stone, -0.24);
      for (let k = 0; k < 3; k++) slab(tools, F.f, 13.45 + (k + 0.5) * (7.30 / 3), 14.07, 0.22, 0.42, 0.48, C.stone, -0.24);
      drawCornice(tools, F, 21.55, 27.95, 12.25, 12.95, C.stone, 3);
    },
  };

  const fAmstelstraatW: Front = {
    tag: 'w02-343-w',
    a: [-23.10, -24.21],
    b: [-45.82, -25.64],
    n: norm2(0.063, -0.998),
    ownEdge: true,
    segs: [
      // #24-26 (p8, s=0..22.77)
      {
        s: [0, 22.77],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 3.6, w: 4.55, y: [0.25, 3.05], o: SHOP(4)},
          {s: 9.6, w: 4.55, y: [0.25, 3.05], o: SHOP(4)},
          {s: 15.6, w: 4.55, y: [0.25, 3.05], o: SHOP(4)},
          {s: 20.4, w: 2.35, y: [0.25, 3.05], o: DOOR(C.dark)},
          ...[2.2, 5.2, 8.2, 11.2, 14.2, 17.2, 20.2].flatMap(s => [
            {s, w: 1.25, y: [4.35, 6.95] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [7.85, 10.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.20, 22.60, 12.45, 13.10, C.stone, 7);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || (w.n[0] < -0.85 && w.cz > -1.0 && w.cx < -1.0);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 13.0) rows.push({y: R3, pitch: 2.7, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fHeren, fAmstel, fAmstelstraatE, fAmstelstraatW],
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
