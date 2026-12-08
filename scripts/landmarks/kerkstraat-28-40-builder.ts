import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './kerkstraat-28-40-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Kerkstraat 28-40 (7 panden, 1670-2016):
 * Trio of 17th-century neck/bell gables (#34-38, RM 2883-2885) flanked by #32 stepped gable and #28-30 & #40A.
 */
export function buildKerkstraat2840(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Kerkstraat 40A-28 (NE, deg=46, L=37.13): p=6 (#40A) .. p=0 (#28-30)
  const fKerk: Front = {
    tag: 'w01-46',
    a: [30.10, 15.21],
    b: [4.11, -11.31],
    n: norm2(0.7141, -0.7000),
    ownEdge: true,
    segs: [
      {
        // #40A (p=6, s=0..5.47, yt=9.31): pale grey-blue stucco 2-bay
        s: [0, 5.47],
        bands: [[1.15, C.plinth], [99, C.plinth]],
        wins: [
          {s: 1.15, w: 0.90, y: [0.30, 2.75], o: DOOR(C.dark)},
          {s: 3.55, w: 1.85, y: [0.35, 2.80], o: SHOP(2)},
          ...[1.35, 3.85].flatMap(s => [
            {s, w: 1.05, y: [3.65, 5.85] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [6.55, 8.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #38 (p=5, s=5.47..9.59, st=10.06, yt=12.76): charcoal 2-bay with bell gable & stoop
        s: [5.47, 9.59],
        bands: [[3.55, C.stone], [99, C.charcoal]],
        wins: [
          {s: 6.45, w: 0.85, y: [0.85, 3.30], o: DOOR(C.dark)},
          {s: 8.35, w: 1.35, y: [1.15, 3.30], o: SASH(2)},
          ...[6.45, 8.35].flatMap(s => [
            {s, w: 1.05, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.55, 9.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #36 (p=4, s=9.60..13.69, st=7.47, yt=10.98): charcoal 2-bay with neck gable & stoop
        s: [9.60, 13.69],
        bands: [[3.55, C.stone], [99, C.charcoal]],
        wins: [
          {s: 12.65, w: 0.85, y: [0.85, 3.30], o: DOOR(C.dark)},
          {s: 10.75, w: 1.45, y: [1.15, 3.30], o: SASH(2)},
          ...[10.75, 12.65].map(s => ({s, w: 1.05, y: [4.25, 6.75] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #34 (p=3, s=13.68..17.88, st=7.33, yt=10.99): charcoal 2-bay with neck gable & blue shutters
        s: [13.68, 17.88],
        bands: [[3.55, C.stone], [99, C.charcoal]],
        wins: [
          {s: 16.85, w: 0.85, y: [0.65, 3.15], o: DOOR(C.dark)},
          {s: 14.95, w: 1.45, y: [1.05, 3.20], o: SASH(2)},
          ...[14.95, 16.85].map(s => ({s, w: 1.05, y: [4.25, 6.75] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #32 (p=2, s=17.88..24.42, st=12.74, yt=17.69): tall red-brown brick Neo-Renaissance stepped gable
        s: [17.88, 24.42],
        bands: [[3.45, C.plinth], [99, C.red]],
        wins: [
          {s: 19.05, w: 1.15, y: [0.30, 3.05], o: DOOR(C.dark)},
          ...[21.15, 23.25].map(s => ({s, w: 1.10, y: [0.85, 3.25] as [number, number], o: SASH(2)})),
          ...[19.05, 21.15, 23.25].flatMap(s => [
            {s, w: 1.10, y: [4.35, 7.25] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [8.25, 10.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #28-30 (p=0, s=24.42..37.13, gap 28.17..33.68): brown brick
        s: [24.42, 37.13],
        bands: [[3.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 26.25, w: 1.15, y: [0.35, 3.05], o: DOOR(C.dark)},
          {s: 26.25, w: 1.10, y: [4.35, 7.15], o: SASH(2)},
          {s: 26.25, w: 1.05, y: [8.15, 10.75], o: SASH(2)},
          {s: 35.40, w: 1.25, y: [0.45, 3.05], o: SHOP(2)},
          {s: 35.40, w: 1.15, y: [4.35, 7.15], o: SASH(2)},
          {s: 35.40, w: 1.10, y: [8.15, 10.75], o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 5.47, 8.75, 9.30, C.stone, 4);
      drawStoop(tools, F, 6.45, 1.55, 0.75, 1.00, true);
      drawGableTrim(tools, F, 7.53, 10.06, 3.40, 12.65, C.stone, true);
      drawStoop(tools, F, 12.65, 1.55, 0.75, 1.00, true);
      drawGableTrim(tools, F, 11.65, 7.47, 3.40, 10.90, C.stone, true);
      drawGableTrim(tools, F, 15.78, 7.33, 3.40, 10.90, C.stone, true);
      drawGableTrim(tools, F, 21.15, 12.74, 4.40, 17.55, C.stone, true);
      drawCornice(tools, F, 24.42, 28.17, 11.75, 12.30, C.stone, 3);
      drawCornice(tools, F, 33.68, 37.13, 11.75, 12.25, C.stone, 3);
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
    fronts: [fKerk],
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
