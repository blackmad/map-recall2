import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './keizersgracht-476-496-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Keizersgracht 476-496 (10 panden, 1664-1905):
 * Monumental canal row along Keizersgracht (RM 2619-2625, GM 208010).
 */
export function buildKeizersgracht476496(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Keizersgracht 496-476 (NE, deg=43, L=61.78): p=9 (#494-496) .. p=0 (#476)
  const fKeizer: Front = {
    tag: 'w01-44',
    a: [54.69, 28.52],
    b: [9.82, -13.94],
    n: norm2(0.6874, -0.7263),
    ownEdge: true,
    segs: [
      {
        // #494-496 (p=9, s=0..9.72, yt=15.17): 4-bay red-brown brick over stone plinth
        s: [0, 9.72],
        bands: [[1.45, C.plinth], [99, C.red]],
        wins: [
          {s: 1.40, w: 1.00, y: [1.65, 4.10], o: DOOR(C.dark)},
          {s: 8.30, w: 1.00, y: [1.65, 4.10], o: DOOR(C.dark)},
          ...[3.70, 6.00].map(s => ({s, w: 1.15, y: [1.75, 4.25] as [number, number], o: SASH(2)})),
          ...[1.40, 3.70, 6.00, 8.30].flatMap(s => [
            {s, w: 1.15, y: [5.15, 8.10] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [9.05, 11.65] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [12.40, 14.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #492 (p=8, s=9.72..15.32, splits at 11.22 & 14.27, st=14.43): 3-bay dark charcoal
        s: [9.72, 15.32],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 10.47, w: 0.90, y: [1.55, 3.90], o: DOOR(C.dark)},
          {s: 12.75, w: 1.15, y: [1.65, 4.10], o: SASH(2)},
          {s: 12.75, w: 1.15, y: [5.00, 7.65], o: SASH(2)},
          {s: 12.75, w: 1.10, y: [8.55, 10.95], o: SASH(2)},
          {s: 12.75, w: 1.05, y: [11.80, 13.70], o: SASH(2)},
          ...[10.47, 14.78].flatMap(s => [
            {s, w: 0.65, y: [5.00, 7.65] as [number, number], o: SASH(1)},
            {s, w: 0.65, y: [8.55, 10.95] as [number, number], o: SASH(1)},
            {s, w: 0.65, y: [11.80, 13.70] as [number, number], o: SASH(1)},
          ]),
        ],
      },
      {
        // #490 (p=7, s=15.32..18.77, split at 16.42, st=12.66): narrow 2-bay dark charcoal with neck gable
        s: [15.32, 18.77],
        bands: [[1.20, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 15.87, w: 0.65, y: [1.45, 3.65], o: DOOR(C.dark)},
          {s: 17.60, w: 1.05, y: [1.55, 3.85], o: SASH(2)},
          ...[15.87, 17.60].flatMap(s => [
            {s, w: s < 16.4 ? 0.65 : 1.00, y: [4.80, 7.25] as [number, number], o: SASH(s < 16.4 ? 1 : 2)},
            {s, w: s < 16.4 ? 0.65 : 0.95, y: [8.20, 10.40] as [number, number], o: SASH(s < 16.4 ? 1 : 2)},
          ]),
        ],
      },
      {
        // #488 (p=6, s=18.77..24.39, split at 20.01, st=12.27): 3-bay dark charcoal with right stoop & neck gable
        s: [18.77, 24.39],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 19.39, w: 0.72, y: [1.55, 4.15], o: SASH(2)},
          {s: 21.10, w: 1.05, y: [1.55, 4.15], o: SASH(2)},
          {s: 23.25, w: 1.00, y: [1.45, 4.10], o: DOOR(C.dark)},
          ...[19.39, 21.10, 23.25].flatMap(s => [
            {s, w: s < 20.0 ? 0.72 : 1.05, y: [5.00, 7.65] as [number, number], o: SASH(s < 20.0 ? 1 : 2)},
            {s, w: s < 20.0 ? 0.72 : 1.00, y: [8.55, 10.85] as [number, number], o: SASH(s < 20.0 ? 1 : 2)},
          ]),
        ],
      },
      {
        // #486 (p=5, s=24.39..32.00, split at 25.90, st=11.01): left souterrain entrance + 3-bay stoop & neck gable
        s: [24.39, 32.00],
        bands: [[1.30, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 25.15, w: 0.95, y: [0.25, 2.95], o: DOOR(C.dark)},
          {s: 25.15, w: 0.95, y: [4.25, 6.75], o: SASH(2)},
          {s: 25.15, w: 0.90, y: [7.65, 9.85], o: SASH(2)},
          {s: 27.15, w: 1.05, y: [1.50, 4.25], o: DOOR(C.dark)},
          ...[28.95, 30.80].map(s => ({s, w: 1.15, y: [1.55, 4.25] as [number, number], o: SASH(2)})),
          ...[27.15, 28.95, 30.80].flatMap(s => [
            {s, w: 1.10, y: [5.05, 7.55] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [8.40, 10.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #484 (p=4, s=32.00..39.53, split at 33.13, yt=18.18): 3-bay brown brick, right stoop, tall cornice
        s: [32.00, 39.53],
        bands: [[1.40, C.plinth], [99, C.brick]],
        wins: [
          {s: 32.56, w: 0.70, y: [1.60, 4.25], o: SASH(2)},
          {s: 34.45, w: 1.15, y: [1.60, 4.25], o: SASH(2)},
          {s: 36.45, w: 1.15, y: [1.60, 4.25], o: SASH(2)},
          {s: 38.35, w: 1.05, y: [1.50, 4.25], o: DOOR(C.dark)},
          ...[32.56, 34.45, 36.45, 38.35].flatMap(s => [
            {s, w: s < 33.1 ? 0.70 : 1.10, y: [5.15, 8.05] as [number, number], o: SASH(s < 33.1 ? 1 : 2)},
            {s, w: s < 33.1 ? 0.70 : 1.05, y: [9.00, 11.65] as [number, number], o: SASH(s < 33.1 ? 1 : 2)},
            {s, w: s < 33.1 ? 0.65 : 1.00, y: [12.55, 14.80] as [number, number], o: SASH(s < 33.1 ? 1 : 2)},
          ]),
        ],
      },
      {
        // #482 (p=3, s=39.53..46.93, splits at 41.04, 42.07, 43.24, 44.77, 46.14): stepped brown brick
        s: [39.53, 46.93],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          ...[40.28, 42.65, 44.00, 45.45].map(s => ({s, w: 0.75, y: [1.45, 2.55] as [number, number], o: SASH(1)})),
          ...[40.28, 42.65, 44.00, 45.45].flatMap(s => [
            {s, w: 0.78, y: [4.25, 7.10] as [number, number], o: SASH(2)},
            {s, w: 0.75, y: [8.10, 10.65] as [number, number], o: SASH(2)},
            {s, w: 0.72, y: [11.60, 13.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #480 (p=2, s=46.93..51.87, st=14.85, yt=18.29): 3-bay dark charcoal
        s: [46.93, 51.87],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 47.90, w: 0.90, y: [1.45, 3.90], o: DOOR(C.dark)},
          ...[49.40, 50.90].map(s => ({s, w: 0.95, y: [1.55, 4.00] as [number, number], o: SASH(2)})),
          ...[47.90, 49.40, 50.90].flatMap(s => [
            {s, w: 0.95, y: [4.95, 7.65] as [number, number], o: SASH(2)},
            {s, w: 0.92, y: [8.60, 11.10] as [number, number], o: SASH(2)},
            {s, w: 0.88, y: [11.95, 14.00] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #478 (p=1, s=51.87..56.86, splits at 52.71, 53.39, 54.26): brown brick 3-bay
        s: [51.87, 56.86],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 55.55, w: 1.00, y: [1.50, 3.95], o: DOOR(C.dark)},
          {s: 55.55, w: 1.00, y: [4.95, 7.65], o: SASH(2)},
          {s: 55.55, w: 0.95, y: [8.55, 11.05], o: SASH(2)},
          {s: 55.55, w: 0.90, y: [11.65, 12.90], o: SASH(2)},
        ],
      },
      {
        // #476 (p=0, s=56.86..61.78, yt=14.46): dark charcoal 3-bay
        s: [56.86, 61.78],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 57.80, w: 0.90, y: [1.45, 3.95], o: DOOR(C.dark)},
          ...[59.35, 60.85].map(s => ({s, w: 0.95, y: [1.55, 4.00] as [number, number], o: SASH(2)})),
          ...[57.80, 59.35, 60.85].flatMap(s => [
            {s, w: 0.95, y: [4.95, 7.65] as [number, number], o: SASH(2)},
            {s, w: 0.92, y: [8.55, 11.00] as [number, number], o: SASH(2)},
            {s, w: 0.88, y: [11.80, 13.70] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 9.72, 14.55, 15.15, C.stone, 7);
      drawStoop(tools, F, 10.47, 1.45, 1.20, 1.05, true);
      drawGableTrim(tools, F, 12.75, 14.40, 3.10, 17.05, C.stone, false);
      drawGableTrim(tools, F, 17.05, 12.66, 3.10, 14.95, C.stone, true);
      drawStoop(tools, F, 23.25, 1.75, 1.20, 1.15, true);
      drawGableTrim(tools, F, 22.15, 12.27, 3.80, 16.45, C.stone, true);
      slab(tools, F.f, 25.15, 3.15, 1.35, 0.45, 0.16, C.stone); // MELLINA sign plate
      drawStoop(tools, F, 27.15, 1.85, 1.20, 1.20, true);
      drawGableTrim(tools, F, 28.95, 11.01, 4.10, 16.20, C.stone, true);
      drawStoop(tools, F, 38.35, 1.75, 1.20, 1.15, true);
      drawCornice(tools, F, 32.00, 39.53, 17.25, 18.10, C.stone, 6);
      drawCornice(tools, F, 46.93, 51.87, 14.25, 14.85, C.stone, 4);
      drawStoop(tools, F, 55.55, 1.65, 1.20, 1.15, true);
      drawGableTrim(tools, F, 55.00, 13.12, 2.80, 15.65, C.stone, false);
      drawStoop(tools, F, 57.80, 1.65, 1.20, 1.15, true);
      drawCornice(tools, F, 56.86, 61.78, 13.85, 14.45, C.stone, 4);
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
    fronts: [fKeizer],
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
