import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './prinsengracht-809-815-footprints.json';
import {C, DOOR, drawCornice, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Prinsengracht 809-815 (4 canal houses: #809 1660 RM 4410, #811 1716, #813 1655 RM 4411, #815 1655 RM 4412).
 *
 * Read from Gemeente Amsterdam panoramas (w01-103..w06-102 2024-2025):
 *  - #809 (pand 0, W s=0..4.05, yt=8.71): brown brick (C.brick) 2-bay over grey-blue plinth + shop/door + cornice.
 *  - #811 (pand 1, s=4.05..9.20, yt=8.74): warm red-brown brick (C.red) 2-bay over cream shopfront (C.stone)
 *    with right panelled door + lanterns + curved cornice & dormer.
 *  - #813 (pand 2, s=9.20..14.40, yt=8.04..10.53): brown brick (C.brick) 2-bay over blue-grey plinth (C.plinth)
 *    with left stoop/door + basement shutter + cornice.
 *  - #815 (pand 3, E s=14.40..21.50, yt=11.35): dark charcoal brick (C.charcoal) 2-bay over pale grey stoop
 *    plinth + tall white-trimmed sashes + cornice.
 */
export function buildPrinsengracht809815(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  const fCanal: Front = {
    tag: 'w02-193',
    a: [-2.54, 1.78],
    b: [18.37, 6.58],
    n: norm2(-0.2228, 0.9749),
    ownEdge: true,
    segs: [
      {
        // #809 (p=0, yt=8.71)
        s: [0, 4.05],
        bands: [[2.90, C.stone], [99, C.brick]],
        wins: [
          {s: 1.45, w: 1.45, y: [0.40, 2.65], o: SHOP(2)},
          {s: 3.15, w: 0.95, y: [0.25, 2.65], o: DOOR(C.dark)},
          ...[1.15, 2.90].map(s => ({s, w: 0.95, y: [3.65, 5.75] as [number, number], o: SASH(2)})),
          ...[1.15, 2.90].map(s => ({s, w: 0.90, y: [6.45, 7.80] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #811 (p=1, yt=8.74)
        s: [4.05, 9.20],
        bands: [[3.05, C.stone], [99, C.red]],
        wins: [
          {s: 5.75, w: 2.35, y: [0.45, 2.75], o: SHOP(3)},
          {s: 8.05, w: 1.05, y: [0.25, 2.80], o: DOOR(C.stone)},
          ...[5.40, 7.80].map(s => ({s, w: 1.20, y: [3.65, 5.85] as [number, number], o: SASH(2)})),
          ...[5.40, 7.80].map(s => ({s, w: 1.10, y: [6.45, 7.85] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #813 (p=2, door sub-seg + window bay)
        s: [9.20, 11.45],
        bands: [[99, C.brick]],
        wins: [
          {s: 10.45, w: 1.00, y: [1.30, 4.10], o: DOOR(C.dark)},
          {s: 10.45, w: 1.15, y: [5.55, 7.45], o: SASH(2)},
        ],
      },
      {
        s: [11.45, 14.40],
        bands: [[2.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 12.65, w: 1.35, y: [2.40, 4.95], o: SASH(2)},
          {s: 12.65, w: 1.25, y: [0.35, 1.55], o: SASH(2)},
          {s: 12.65, w: 1.15, y: [5.55, 7.45], o: SASH(2)},
        ],
      },
      {
        // #815 (p=3, door sub-seg + window bay)
        s: [14.40, 18.85],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 17.85, w: 1.05, y: [1.20, 3.85], o: DOOR(C.dark)},
          {s: 17.85, w: 1.15, y: [5.95, 8.20], o: SASH(2)},
          {s: 17.85, w: 1.10, y: [8.85, 10.35], o: SASH(2)},
        ],
      },
      {
        s: [18.85, 21.50],
        bands: [[1.95, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 19.85, w: 1.35, y: [2.35, 5.10], o: SASH(2)},
          {s: 19.85, w: 1.20, y: [0.35, 1.45], o: SASH(2)},
          {s: 19.85, w: 1.15, y: [5.95, 8.20], o: SASH(2)},
          {s: 19.85, w: 1.10, y: [8.85, 10.35], o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 4.05, 8.10, 8.68, C.stone, 3);
      for (const ls of [4.45, 7.20]) slab(tools, F.f, ls, 2.35, 0.20, 0.35, 0.36, C.dark, -0.12);
      drawCornice(tools, F, 4.05, 9.20, 8.15, 8.70, C.stone, 4);
      drawStoop(tools, F, 10.45, 1.75, 1.25, 1.15, true);
      drawCornice(tools, F, 9.20, 14.20, 7.55, 8.02, C.stone, 3);
      drawStoop(tools, F, 17.85, 1.75, 1.15, 1.15, true);
      drawCornice(tools, F, 16.50, 21.50, 10.65, 11.30, C.stone, 4);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || w.yb > 0.5 || w.len < 2.8 || w.yt < 5.0;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const col = w.cx > 12.0 ? C.charcoal : w.cx > 1.5 && w.cx < 6.8 ? C.red : C.brick;
    const rows: Zone['rows'] = [
      {y: [0.8, 3.0], pitch: 2.7, w: 1.00, o: {...SASH(2), depth: 0.16}},
      {y: [3.8, 6.0], pitch: 2.7, w: 1.00, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 9.4) rows.push({y: [6.8, 8.6], pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, col]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    wallFor: w => (w.cx > 12.0 ? C.charcoal : w.cx > 1.5 && w.cx < 6.8 ? C.red : C.brick),
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
