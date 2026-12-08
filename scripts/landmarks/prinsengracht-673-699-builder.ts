import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './prinsengracht-673-699-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Prinsengracht 673-699 (10 panden, 1715-1905):
 * Long monumental Prinsengracht canal row including the Zeven Provincien houses (#681-693, RM 4370-4377).
 */
export function buildPrinsengracht673699(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Prinsengracht 673-699 (SW, deg=227, L=88.04): p=0 (#673-675) .. p=9 (#697-699)
  const fPrinsen: Front = {
    tag: 'w02-227',
    a: [-14.10, 2.43],
    b: [45.53, 67.21],
    n: norm2(-0.7358, 0.6772),
    ownEdge: true,
    segs: [
      {
        // #673-675 (p=0, s=0..18.30, yt=19.17): 1860 mansion
        s: [0, 10.60],
        bands: [[2.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.75, w: 1.15, y: [0.35, 3.15], o: DOOR(C.dark)},
          ...[4.25, 6.75, 9.25].map(s => ({s, w: 1.35, y: [2.55, 5.75] as [number, number], o: SASH(2)})),
          ...[1.75, 4.25, 6.75, 9.25].flatMap(s => [
            {s, w: 1.30, y: [6.85, 9.95] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [11.05, 13.85] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [14.85, 17.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #675 wing + #677 (p=0,1, s=15.58..23.11)
        s: [15.58, 23.11],
        bands: [[1.65, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 16.95, w: 1.00, y: [1.75, 4.25], o: DOOR(C.dark)},
          {s: 21.25, w: 1.05, y: [1.75, 4.35], o: DOOR(C.dark)},
          ...[16.95, 21.25].flatMap(s => [
            {s, w: 1.10, y: [5.35, 8.25] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [9.35, 12.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #679 (p=2, s=24.56..30.36, yt=17.23): brown brick 3-bay
        s: [24.56, 30.36],
        bands: [[1.65, C.plinth], [99, C.brick]],
        wins: [
          {s: 25.65, w: 1.00, y: [1.65, 4.35], o: DOOR(C.dark)},
          ...[27.50, 29.30].map(s => ({s, w: 1.05, y: [1.85, 4.55] as [number, number], o: SASH(2)})),
          ...[25.65, 27.50, 29.30].flatMap(s => [
            {s, w: 1.05, y: [5.55, 8.45] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [9.45, 12.15] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [13.15, 15.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Seven Provinces 1715 row (#681-#693): p=3..8, s=30.35..68.64, st~14.5, yt~18.7
      ...[
        {s0: 30.35, s1: 35.66, col: C.charcoal, doorSide: 'L'},
        {s0: 35.67, s1: 40.95, col: C.brick, doorSide: 'R'},
        {s0: 40.95, s1: 45.64, col: C.charcoal, doorSide: 'L'},
        {s0: 46.28, s1: 52.72, col: C.brick, doorSide: 'C'},
        {s0: 52.72, s1: 58.02, col: C.charcoal, doorSide: 'C'},
        {s0: 58.02, s1: 63.44, col: C.charcoal, doorSide: 'L'},
        {s0: 63.45, s1: 68.64, col: C.brick, doorSide: 'R'},
      ].map(h => {
        const w = h.s1 - h.s0;
        const b0 = h.s0 + 0.18 * w, b1 = h.s0 + 0.50 * w, b2 = h.s0 + 0.82 * w;
        const doorS = h.doorSide === 'L' ? b0 : h.doorSide === 'R' ? b2 : b1;
        return {
          s: [h.s0, h.s1] as [number, number],
          bands: [[1.65, C.plinth], [99, h.col]] as [number, typeof C.brick][],
          wins: [
            {s: doorS, w: 1.05, y: [1.55, 4.45] as [number, number], o: DOOR(C.dark)},
            ...[b0, b1, b2].filter(s => s !== doorS).map(s => ({s, w: 1.05, y: [1.75, 4.55] as [number, number], o: SASH(2)})),
            ...[b0, b1, b2].flatMap(s => [
              {s, w: 1.05, y: [5.55, 8.65] as [number, number], o: SASH(2)},
              {s, w: 1.00, y: [9.65, 12.45] as [number, number], o: SASH(2)},
            ]),
          ],
        };
      }),
      {
        // #697-699 (p=9, s=68.63..88.04, split at 75.22): charcoal + brown brick over cream rusticated ground
        s: [68.63, 75.22],
        bands: [[3.55, C.stone], [99, C.charcoal]],
        wins: [
          ...[69.85, 71.90, 73.95].map(s => ({s, w: 1.10, y: [0.65, 2.75] as [number, number], o: SASH(2)})),
          ...[69.85, 71.90, 73.95].flatMap(s => [
            {s, w: 1.25, y: [4.55, 7.95] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [8.95, 11.75] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [12.65, 14.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        s: [75.22, 81.55],
        bands: [[3.55, C.stone], [99, C.charcoal]],
        wins: [
          {s: 76.45, w: 1.05, y: [0.35, 3.05], o: DOOR(C.walnut)},
          ...[78.40, 80.35].map(s => ({s, w: 1.15, y: [0.75, 2.85] as [number, number], o: SASH(2)})),
          ...[76.45, 78.40, 80.35].flatMap(s => [
            {s, w: 1.25, y: [4.55, 7.95] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [8.95, 11.75] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [12.65, 14.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        s: [81.55, 88.04],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          ...[82.75, 84.80].map(s => ({s, w: 1.15, y: [0.75, 2.85] as [number, number], o: SASH(2)})),
          {s: 86.85, w: 1.05, y: [0.35, 3.05], o: DOOR(C.dark)},
          ...[82.75, 84.80, 86.85].flatMap(s => [
            {s, w: 1.25, y: [4.55, 7.95] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [8.95, 11.75] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [12.65, 14.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 10.60, 18.25, 19.10, C.stone, 8);
      drawGableTrim(tools, F, 21.25, 14.47, 3.40, 17.65, C.stone, true);
      drawCornice(tools, F, 24.56, 30.36, 16.45, 17.20, C.stone, 4);
      for (const h of [
        {s0: 30.35, s1: 35.66, doorS: 30.35 + 0.18 * 5.31},
        {s0: 35.67, s1: 40.95, doorS: 35.67 + 0.82 * 5.28},
        {s0: 40.95, s1: 45.64, doorS: 40.95 + 0.18 * 4.69},
        {s0: 46.28, s1: 52.72, doorS: 46.28 + 0.50 * 6.44},
        {s0: 52.72, s1: 58.02, doorS: 52.72 + 0.50 * 5.30},
        {s0: 58.02, s1: 63.44, doorS: 58.02 + 0.18 * 5.42},
        {s0: 63.45, s1: 68.64, doorS: 63.45 + 0.82 * 5.19},
      ]) {
        drawStoop(tools, F, h.doorS, 1.75, 1.45, 1.15, true);
        // carved stone door surround + frieze
        slab(tools, F.f, h.doorS, 4.65, 1.65, 0.55, 0.24, C.stone);
        drawGableTrim(tools, F, (h.s0 + h.s1) / 2, 14.50, 3.80, 18.60, C.stone, true);
      }
      drawCornice(tools, F, 68.63, 75.22, 16.15, 17.05, C.stone, 6);
      drawCornice(tools, F, 75.22, 88.04, 15.40, 16.30, C.stone, 10, 78.40);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || w.yb > 0.5 || w.len < 2.8 || w.yt < 5.0 || Math.hypot(w.cx - 41.91, w.cz - 40.59) < 1.0;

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
    fronts: [fPrinsen],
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
