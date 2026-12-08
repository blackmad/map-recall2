import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './leidsegracht-29-39-keizersgracht-464-474-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Leidsegracht 29-39 / Keizersgracht 464-474 (10 panden, 1666-1936):
 * Corner ensemble at Leidsegracht & Keizersgracht (GM 200389, GM 208061 De Zwaan, RM 2617-2618, RM 3328-3330).
 */
export function buildLeidsegracht2939Keizersgracht464474(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Leidsegracht 29-39 (NW, deg=330, L=36.95): p=0 (#29) .. p=5 (#39)
  const fLeidse: Front = {
    tag: 'w01-330',
    a: [-0.15, -3.32],
    b: [-32.16, 15.13],
    n: norm2(-0.4993, -0.8664),
    ownEdge: true,
    segs: [
      {
        // #29 (p=0, s=0..5.79, yt=14.29): red-brown brick over white shopfront
        s: [0, 5.79],
        bands: [[3.45, C.stone], [99, C.red]],
        wins: [
          {s: 2.15, w: 2.10, y: [0.25, 3.10], o: SHOP(2)},
          {s: 4.95, w: 0.90, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...[1.25, 2.90, 4.65].flatMap(s => [
            {s, w: 0.92, y: [4.25, 6.90] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.80, 10.15] as [number, number], o: SASH(2)},
            {s, w: 0.86, y: [11.00, 12.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #31 (p=1, s=5.78..11.81, split at 7.90, yt=15.72): warm brown brick 3-bay
        s: [5.78, 11.81],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 6.84, w: 0.90, y: [1.35, 3.65], o: DOOR(C.dark)},
          ...[9.05, 10.75].map(s => ({s, w: 1.05, y: [1.40, 3.70] as [number, number], o: SASH(2)})),
          ...[6.84, 9.05, 10.75].flatMap(s => [
            {s, w: 1.02, y: [4.55, 7.25] as [number, number], o: SASH(2)},
            {s, w: 0.98, y: [8.15, 10.45] as [number, number], o: SASH(2)},
            {s, w: 0.92, y: [11.30, 13.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #33 (p=2, s=12.15..18.46, yt=13.79): red-brown brick over dark banded rusticated plinth
        s: [12.15, 18.46],
        bands: [[3.65, C.charcoal], [99, C.red]],
        wins: [
          {s: 17.25, w: 0.95, y: [0.30, 3.05], o: DOOR(C.dark)},
          ...[13.35, 15.30].map(s => ({s, w: 1.15, y: [0.95, 3.25] as [number, number], o: SASH(2)})),
          ...[13.35, 15.30, 17.25].flatMap(s => [
            {s, w: 1.12, y: [4.45, 7.20] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [8.15, 10.50] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #35 (p=3, s=18.46..24.50, split at 20.71, yt=18.15..19.64): tall 4-storey charcoal brick
        s: [18.46, 24.50],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 19.58, w: 0.95, y: [0.30, 2.75], o: DOOR(C.dark)},
          ...[21.75, 23.45].map(s => ({s, w: 1.05, y: [1.55, 4.15] as [number, number], o: SASH(2)})),
          ...[19.58, 21.75, 23.45].flatMap(s => [
            {s, w: 1.05, y: [5.00, 7.85] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [8.80, 11.35] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [12.30, 14.40] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #37 (p=4, s=24.50..30.67, split at 27.66 & 29.41, st=10.07): charcoal brick with white pui & neck gable
        s: [24.50, 30.67],
        bands: [[4.05, C.stone], [99, C.charcoal]],
        wins: [
          {s: 25.45, w: 0.95, y: [1.35, 3.65], o: DOOR(C.dark)},
          {s: 26.85, w: 1.00, y: [1.50, 3.70], o: SASH(2)},
          {s: 28.55, w: 1.00, y: [1.50, 3.70], o: SASH(2)},
          ...[25.60, 26.85, 29.95].flatMap(s => [
            {s, w: 0.95, y: [4.75, 7.15] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.85, 9.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #39 (p=5, s=30.67..36.95, st=9.58, yt=15.17): charcoal brick 3-bay with spout gable & stoop
        s: [30.67, 36.95],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 31.85, w: 0.95, y: [1.45, 3.85], o: DOOR(C.dark)},
          ...[33.80, 35.65].map(s => ({s, w: 1.05, y: [1.55, 3.90] as [number, number], o: SASH(2)})),
          ...[31.85, 33.80, 35.65].flatMap(s => [
            {s, w: 1.00, y: [4.75, 7.10] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.75, 9.40] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 5.79, 13.70, 14.25, C.stone, 4);
      drawCornice(tools, F, 5.78, 11.81, 15.05, 15.70, C.stone, 4, 8.80);
      for (const y of [1.20, 2.05, 2.90, 3.65]) slab(tools, F.f, 15.30, y, 6.20, 0.10, 0.10, C.stone);
      drawCornice(tools, F, 12.15, 18.46, 13.20, 13.75, C.stone, 4);
      drawCornice(tools, F, 18.46, 24.50, 17.40, 18.10, C.stone, 5, 21.50);
      drawStoop(tools, F, 25.45, 1.75, 1.25, 1.15, true);
      drawGableTrim(tools, F, 27.58, 10.10, 3.90, 15.10, C.stone, true);
      drawStoop(tools, F, 31.85, 1.75, 1.30, 1.15, true);
      drawGableTrim(tools, F, 33.81, 9.60, 3.80, 14.90, C.stone, true);
    },
  };

  // Keizersgracht 474-464 (NE, deg=44, L=34.83): p=9 (#474) .. p=0 (#464)
  const fKeizer: Front = {
    tag: 'w02-44',
    a: [26.42, 20.92],
    b: [1.29, -3.20],
    n: norm2(0.6926, -0.7214),
    ownEdge: true,
    segs: [
      {
        // #474 De Zwaan (p=9, s=0..7.37, yt=17.39): 3-bay charcoal brick, light plinth, right stoop
        s: [0, 7.37],
        bands: [[2.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 1.35, w: 1.15, y: [0.35, 1.70], o: SASH(2)},
          {s: 3.70, w: 1.15, y: [0.35, 1.70], o: SASH(2)},
          {s: 6.00, w: 1.10, y: [2.25, 5.45], o: DOOR(C.dark)},
          ...[1.35, 3.70].map(s => ({s, w: 1.25, y: [2.55, 5.80] as [number, number], o: SASH(2)})),
          ...[1.35, 3.70, 6.00].flatMap(s => [
            {s, w: 1.20, y: [6.80, 9.75] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [10.75, 13.30] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [14.15, 15.70] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #472 (p=8, s=7.37..14.75, splits at 8.13 & 13.93, yt=18.08): 3-bay charcoal brick, left stoop
        s: [7.37, 14.75],
        bands: [[2.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 9.25, w: 1.10, y: [2.25, 5.45], o: DOOR(C.dark)},
          ...[11.05, 12.90].map(s => ({s, w: 1.20, y: [0.35, 1.70] as [number, number], o: SASH(2)})),
          ...[11.05, 12.90].map(s => ({s, w: 1.25, y: [2.55, 5.75] as [number, number], o: SASH(2)})),
          ...[9.25, 11.05, 12.90].flatMap(s => [
            {s, w: 1.20, y: [6.80, 9.75] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [10.75, 13.30] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [14.20, 16.10] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #470 (p=7, s=14.75..22.20, splits at 16.30 & 20.61, st=14.69): warm brown brick 2-bay + side door
        s: [14.75, 22.20],
        bands: [[4.30, C.stone], [99, C.brick]],
        wins: [
          {s: 15.52, w: 0.90, y: [0.35, 3.25], o: DOOR(C.dark)},
          ...[17.55, 19.55].map(s => ({s, w: 1.10, y: [0.85, 3.45] as [number, number], o: SASH(2)})),
          ...[17.55, 19.55].flatMap(s => [
            {s, w: 1.10, y: [5.05, 7.65] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [8.55, 10.85] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [11.75, 13.70] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #466-468 (p=6, s=22.20..29.67, splits at 26.26 & 28.67): dark charcoal 2-bay + right step
        s: [22.20, 29.67],
        bands: [[1.20, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 23.25, w: 0.90, y: [0.35, 2.85], o: DOOR(C.dark)},
          {s: 25.05, w: 1.05, y: [1.35, 3.70], o: SASH(2)},
          ...[23.25, 25.05].flatMap(s => [
            {s, w: 1.05, y: [4.55, 7.15] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [8.00, 10.35] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [11.15, 13.10] as [number, number], o: SASH(2)},
          ]),
          {s: 27.45, w: 1.05, y: [1.35, 3.70], o: SASH(2)},
          {s: 27.45, w: 1.05, y: [4.55, 7.15], o: SASH(2)},
          {s: 27.45, w: 1.00, y: [8.00, 10.10], o: SASH(2)},
        ],
      },
      {
        // #464 (p=0, s=29.67..34.82, st=14.35, yt=17.06): red-brown corner house with white ground shopfront & bell gable
        s: [29.67, 34.82],
        bands: [[3.65, C.stone], [99, C.red]],
        wins: [
          {s: 30.50, w: 0.95, y: [0.30, 2.95], o: DOOR(C.dark)},
          ...[32.15, 33.85].map(s => ({s, w: 1.15, y: [0.55, 3.25] as [number, number], o: SHOP(2)})),
          ...[30.85, 32.35, 33.85].flatMap(s => [
            {s, w: 1.00, y: [4.55, 7.50] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [8.55, 11.20] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [12.00, 13.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawStoop(tools, F, 6.00, 2.05, 2.05, 1.35, true);
      drawCornice(tools, F, 0, 7.37, 16.35, 17.35, C.stone, 6);
      drawStoop(tools, F, 9.25, 2.05, 2.05, 1.35, true);
      drawCornice(tools, F, 7.37, 14.75, 16.95, 18.00, C.stone, 6);
      drawCornice(tools, F, 16.30, 20.61, 13.95, 14.65, C.stone, 3, 18.45);
      drawCornice(tools, F, 22.20, 26.26, 13.45, 14.05, C.stone, 3, 24.20);
      drawGableTrim(tools, F, 32.25, 14.35, 3.80, 16.95, C.stone, true);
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
    fronts: [fLeidse, fKeizer],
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
