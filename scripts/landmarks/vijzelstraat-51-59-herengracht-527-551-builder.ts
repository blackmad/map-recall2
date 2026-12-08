import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './vijzelstraat-51-59-herengracht-527-551-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, RIBBON, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Vijzelstraat 51-59 & Herengracht 527-551 (10 contiguous panden anchored at BAG 0363100012168180):
 *  - Herengracht S canal front (W->E, s=0..126.21):
 *      #527 (p3, s=0..15.11): brown brick 5-bay patrician house with stone souterrain, stoop & cornice;
 *      #529 (p4, s=15.11..22.29): rusticated grey sandstone 3-bay mansion with arched walnut portal & balcony;
 *      #537 (p5, s=22.29..59.39): wide brown brick complex with stone souterrain & deep cornice;
 *      #539-541 (p6, s=59.39..89.03): sandstone classical facade #539 + brown brick #541;
 *      #543 (p7, s=89.03..103.91): grey sandstone pilastered mansion with stoop & balcony;
 *      #545-551 (p8+p9, s=103.91..126.21): red-brick & sandstone Jugendstil facade with arched canopy portal & curved pediment.
 *  - Vijzelstraat W front (N->S, s=0..23.06):
 *      #51 (p0, s=0..6.28), #55A dark charcoal (p1, s=6.28..10.40), #55B bell gable (p1, s=10.40..14.55), #57-59 (p2, s=14.55..23.06).
 */
export function buildVijzelstraat5159Herengracht527551(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fHeren: Front = {
    tag: 'w01-193',
    a: [1.32, 41.98],
    b: [124.46, 69.66],
    n: norm2(-0.219, 0.976),
    ownEdge: true,
    segs: [
      // #527 (p3, s=0..15.11)
      {
        s: [0, 15.11],
        bands: [[2.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 2.35, w: 1.15, y: [2.15, 5.25], o: DOOR(C.dark)},
          ...[5.25, 8.15, 11.05, 13.75].map(s => ({s, w: 1.15, y: [2.45, 5.15] as [number, number], o: SASH(2)})),
          ...[2.35, 5.25, 8.15, 11.05, 13.75].flatMap(s => [
            {s, w: 1.15, y: [6.05, 8.85] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [9.65, 11.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #529 (p4, s=15.11..22.29)
      {
        s: [15.11, 22.29],
        bands: [[2.05, C.plinth], [99, C.stone]],
        wins: [
          {s: 18.70, w: 1.45, y: [1.55, 4.95], o: DOOR(C.walnut)},
          ...[16.40, 21.00].map(s => ({s, w: 1.25, y: [2.25, 4.95] as [number, number], o: SASH(2)})),
          ...[16.40, 18.70, 21.00].flatMap(s => [
            {s, w: 1.25, y: [5.95, 8.65] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [9.45, 11.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #537 (p5, s=22.29..59.39)
      {
        s: [22.29, 59.39],
        bands: [[2.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 40.80, w: 1.45, y: [2.15, 5.25], o: DOOR(C.dark)},
          ...[24.6, 28.6, 32.6, 36.6, 45.0, 49.0, 53.0, 57.0].map(s => ({s, w: 1.25, y: [2.45, 5.25] as [number, number], o: SASH(2)})),
          ...[24.6, 28.6, 32.6, 36.6, 40.8, 45.0, 49.0, 53.0, 57.0].flatMap(s => [
            {s, w: 1.25, y: [6.25, 9.25] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [10.15, 12.75] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [13.55, 15.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #539-541 (p6, s=59.39..89.03)
      {
        s: [59.39, 74.20],
        bands: [[2.15, C.plinth], [99, C.stone]],
        wins: [
          {s: 66.80, w: 1.35, y: [2.15, 5.15], o: DOOR(C.dark)},
          ...[61.4, 64.1, 69.5, 72.2].map(s => ({s, w: 1.20, y: [2.35, 5.15] as [number, number], o: SASH(2)})),
          ...[61.4, 64.1, 66.8, 69.5, 72.2].flatMap(s => [
            {s, w: 1.20, y: [6.05, 8.95] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [9.85, 12.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        s: [74.20, 89.03],
        bands: [[2.15, C.plinth], [99, C.brick]],
        wins: [
          ...[76.2, 79.4, 82.6, 85.8].flatMap(s => [
            {s, w: 1.35, y: [2.45, 5.45] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [6.45, 9.55] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [10.45, 12.65] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [13.55, 15.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #543 (p7, s=89.03..103.91)
      {
        s: [89.03, 103.91],
        bands: [[2.15, C.plinth], [99, C.stone]],
        wins: [
          {s: 96.45, w: 1.35, y: [2.15, 5.25], o: DOOR(C.dark)},
          ...[91.0, 93.7, 99.2, 101.9].map(s => ({s, w: 1.25, y: [2.45, 5.25] as [number, number], o: SASH(2)})),
          ...[91.0, 93.7, 96.45, 99.2, 101.9].flatMap(s => [
            {s, w: 1.25, y: [6.15, 9.15] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [10.05, 12.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #545-551 (p8+p9, s=103.91..126.21)
      {
        s: [103.91, 111.50],
        bands: [[2.35, C.plinth], [99, C.red]],
        wins: [
          ...[105.6, 107.7, 109.8].flatMap(s => [
            {s, w: 1.25, y: [3.15, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [7.65, 11.15] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [12.15, 14.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        s: [111.50, 118.79],
        bands: [[2.35, C.plinth], [99, C.stone]],
        wins: [
          {s: 115.15, w: 1.65, y: [0.25, 4.95], o: DOOR(C.walnut)},
          ...[113.0, 117.3].map(s => ({s, w: 1.25, y: [3.15, 6.75] as [number, number], o: SASH(2)})),
          ...[113.0, 115.15, 117.3].flatMap(s => [
            {s, w: 1.25, y: [7.65, 11.15] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [12.15, 14.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        s: [118.79, 126.21],
        bands: [[2.35, C.plinth], [99, C.red]],
        wins: [
          ...[120.6, 122.6, 124.6].flatMap(s => [
            {s, w: 1.25, y: [3.15, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [7.65, 11.15] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [12.15, 14.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // #527 stoop & cornice (seated -0.18 m into recessed front)
      drawStoop(tools, F, 2.35, 2.20, 1.85, 1.35);
      slab(tools, F.f, 7.60, 12.90, 14.80, 0.65, 0.50, C.stone, -0.18);
      for (let k = 0; k < 5; k++) slab(tools, F.f, 0.20 + (k + 0.5) * (14.80 / 5), 12.52, 0.22, 0.42, 0.42, C.stone, -0.18);
      // #529 balcony & cornice (seated -0.18 m into recessed front)
      slab(tools, F.f, 18.70, 5.55, 2.80, 0.22, 0.95, C.stone, -0.18);
      slab(tools, F.f, 18.70, 5.77, 2.80, 0.80, 0.10, C.walnut, 0.64);
      slab(tools, F.f, 18.70, 13.15, 7.00, 0.60, 0.50, C.stone, -0.18);
      for (let k = 0; k < 4; k++) slab(tools, F.f, 15.20 + (k + 0.5) * (7.00 / 4), 12.77, 0.22, 0.42, 0.42, C.stone, -0.18);
      // #537 double stoop & cornice
      drawStoop(tools, F, 40.80, 3.40, 1.85, 1.45);
      drawCornice(tools, F, 22.40, 59.25, 15.80, 16.55, C.stone, 10);
      // #539 stoop, balcony & cornice; #541 cornice
      drawStoop(tools, F, 66.80, 2.60, 1.85, 1.35);
      slab(tools, F.f, 66.80, 5.75, 2.40, 0.22, 0.80, C.stone, -0.10);
      drawCornice(tools, F, 59.50, 74.10, 12.80, 13.45, C.stone, 5);
      drawCornice(tools, F, 74.30, 88.90, 16.40, 17.15, C.stone, 5);
      // #543 stoop, balcony & cornice
      drawStoop(tools, F, 96.45, 2.80, 1.85, 1.40);
      slab(tools, F.f, 96.45, 5.75, 2.80, 0.22, 0.85, C.stone, -0.10);
      drawCornice(tools, F, 89.15, 103.80, 14.35, 15.05, C.stone, 5);
      // #545-551 sandstone canopy portal, cornice & curved center pediment
      slab(tools, F.f, 115.15, 5.15, 3.20, 0.55, 1.15, C.stone, -0.12);
      drawCornice(tools, F, 104.00, 126.10, 18.25, 19.05, C.stone, 8);
      slab(tools, F.f, 115.15, 19.05, 5.40, 1.25, 0.42, C.stone, -0.12);
    },
  };

  const fVijzel: Front = {
    tag: 'w03-283',
    a: [-11.29, -6.23],
    b: [-16.22, 16.31],
    n: norm2(-0.977, -0.215),
    ownEdge: true,
    segs: [
      // #51 (p0, s=0..6.28)
      {
        s: [0, 6.28],
        bands: [[3.25, C.charcoal], [99, C.red]],
        wins: [
          {s: 3.14, w: 4.10, y: [0.25, 2.85], o: SHOP(3)},
          ...[1.35, 3.14, 4.95].flatMap(s => [
            {s, w: 1.05, y: [4.15, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.45, 9.75] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [10.45, 12.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #55A charcoal (p1, s=6.28..10.40)
      {
        s: [6.28, 10.40],
        bands: [[3.25, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 8.34, w: 3.15, y: [0.25, 2.85], o: SHOP(3)},
          {s: 8.34, w: 2.95, y: [4.05, 6.35], o: RIBBON(3, 1)},
          ...[7.15, 8.34, 9.55].flatMap(s => [
            {s, w: 0.90, y: [7.25, 9.45] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [10.25, 12.25] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [13.05, 14.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #55B bell gable (p1, s=10.40..14.55)
      {
        s: [10.40, 14.55],
        bands: [[5.95, C.stone], [99, C.brick]],
        wins: [
          {s: 12.48, w: 3.15, y: [0.25, 2.75], o: SHOP(3)},
          {s: 12.48, w: 3.15, y: [3.45, 5.45], o: RIBBON(3, 1)},
          ...[11.45, 13.50].flatMap(s => [
            {s, w: 1.05, y: [6.85, 9.05] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [9.95, 11.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #57-59 (p2, s=14.55..23.06)
      {
        s: [14.55, 23.06],
        bands: [[3.35, C.walnut], [99, C.red]],
        wins: [
          {s: 15.65, w: 1.05, y: [0.25, 2.85], o: DOOR(C.walnut)},
          {s: 19.65, w: 4.85, y: [0.35, 2.85], o: SHOP(4)},
          ...[16.2, 18.8, 21.4].flatMap(s => [
            {s, w: 1.25, y: [4.25, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [7.65, 9.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.15, 6.20, 12.95, 13.55, C.stone, 3);
      drawCornice(tools, F, 6.35, 10.30, 14.95, 15.55, C.charcoal, 2, 8.34);
      drawGableTrim(tools, F, 12.48, 12.25, 3.20, 14.50, C.stone, true);
      drawCornice(tools, F, 14.65, 22.95, 10.75, 11.35, C.stone, 4);
    },
  };

  // Herengracht 527 Vijzelstraat return (p3, len=25.82 m)
  const fHer527West: Front = {
    tag: 'w03-283-her527',
    a: [7.05, 16.67],
    b: [1.35, 41.85],
    n: norm2(-0.975, -0.221),
    ownEdge: true,
    segs: [
      {
        s: [0, 25.82],
        bands: [[2.15, C.plinth], [99, C.brick]],
        wins: [
          ...[3.5, 8.2, 13.0, 17.8, 22.4].flatMap(s => [
            {s, w: 1.15, y: [2.45, 5.15] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [6.05, 8.85] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [9.65, 11.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.20, 25.60, 12.90, 13.55, C.stone, 6);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w)
    || (w.n[1] < -0.85 && w.cz < -2.0)
    || (w.n[0] > 0.85 && w.cx > 123.0);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.8, w: 0.95, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 13.0) rows.push({y: R3, pitch: 2.8, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fHeren, fVijzel, fHer527West],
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
