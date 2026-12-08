import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './thorbeckeplein-7-15-herengracht-563-569-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Thorbeckeplein 7-15 & Herengracht 563-569 (8 contiguous panden anchored at BAG 0363100012169161):
 *  - Thorbeckeplein W front (N->S, s=0..36.94):
 *      #7-9 (p0, s=0..12.54) dark brick cafe front with ground shopfronts;
 *      #11 (p1, s=13.43..18.71) cream-plastered 2-storey spout gable;
 *      #13 (p2, s=18.71..24.88) cream-plastered 3-bay house with red ground shopfront;
 *      #15 (p3, s=25.06..36.94) warm brown brick corner house.
 *  - Herengracht S canal front (W->E, s=0..36.05):
 *      #15 flank (p3, s=0..6.19) brown brick corner;
 *      #563 (p4, s=6.19..13.77) dark charcoal 3-bay house with stoop & cream oculus portal;
 *      #565 (p5, s=13.77..21.13) dark charcoal 3-bay house with double stoop & twin doors;
 *      #567 (p6, s=21.13..28.58) dark charcoal 3-bay house with blue-grey souterrain & stoop;
 *      #569 (p7, s=28.58..36.05) warm brown brick 3-bay house with rusticated sandstone ground floor.
 */
export function buildThorbeckeplein715Herengracht563569(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fThorbecke: Front = {
    tag: 'w01-266',
    a: [-11.27, -6.81],
    b: [-8.94, 30.05],
    n: norm2(-0.998, 0.063),
    ownEdge: true,
    segs: [
      // #7-9 (p0, s=0..12.54)
      {
        s: [0, 12.54],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: [
          {s: 3.15, w: 4.15, y: [0.25, 2.95], o: SHOP(3)},
          {s: 9.35, w: 4.15, y: [0.25, 2.95], o: SHOP(3)},
          ...[1.75, 4.45, 7.15, 9.85, 11.65].flatMap(s => [
            {s, w: 1.05, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.65, 9.95] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [10.75, 12.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #11 (p1, s=13.43..18.71)
      {
        s: [13.43, 18.71],
        bands: [[3.35, C.red], [99, C.stone]],
        wins: [
          {s: 16.05, w: 3.65, y: [0.25, 2.95], o: SHOP(3)},
          ...[14.75, 16.05, 17.35].flatMap(s => [
            {s, w: 0.90, y: [4.15, 6.45] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.15, 8.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #13 (p2, s=18.71..24.88)
      {
        s: [18.71, 24.88],
        bands: [[3.35, C.red], [99, C.stone]],
        wins: [
          {s: 21.80, w: 4.15, y: [0.25, 2.95], o: SHOP(3)},
          ...[20.0, 21.8, 23.6].flatMap(s => [
            {s, w: 0.95, y: [4.15, 6.55] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.35, 9.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #15 corner (p3, s=25.06..36.94)
      {
        s: [25.06, 36.94],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 28.40, w: 4.55, y: [0.25, 2.85], o: SHOP(4)},
          {s: 34.10, w: 3.85, y: [0.25, 2.85], o: SHOP(3)},
          ...[26.7, 29.2, 31.7, 34.2].flatMap(s => [
            {s, w: 1.05, y: [4.15, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.45, 9.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.15, 12.40, 13.25, 13.90, C.stone, 5);
      drawGableTrim(tools, F, 16.05, 8.95, 3.00, 10.65, C.stone, false);
      drawGableTrim(tools, F, 21.80, 9.15, 3.40, 11.25, C.stone, false);
      drawCornice(tools, F, 25.15, 36.80, 9.75, 10.30, C.stone, 5);
    },
  };

  const fHeren: Front = {
    tag: 'w02-164',
    a: [-8.64, 30.36],
    b: [25.87, 19.95],
    n: norm2(0.289, 0.957),
    ownEdge: true,
    segs: [
      // #15 Herengracht flank (p3, s=0..6.19)
      {
        s: [0, 6.19],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 3.10, w: 3.85, y: [0.25, 2.85], o: SHOP(3)},
          ...[1.75, 4.45].flatMap(s => [
            {s, w: 1.05, y: [4.15, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.45, 9.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #563 (p4, s=6.19..13.77)
      {
        s: [6.19, 13.77],
        bands: [[1.25, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 7.55, w: 1.15, y: RG, o: SASH(2)},
          {s: 9.95, w: 1.15, y: RG, o: SASH(2)},
          {s: 12.35, w: 0.95, y: [1.25, 3.95], o: DOOR(C.dark)},
          ...[7.55, 9.95, 12.35].flatMap(s => [
            {s, w: 1.10, y: R1, o: SASH(2)},
            {s, w: 1.05, y: R2, o: SASH(2)},
          ]),
        ],
      },
      // #565 (p5, s=13.77..21.13)
      {
        s: [13.77, 21.13],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 15.10, w: 0.95, y: RG, o: SASH(2)},
          {s: 16.95, w: 0.95, y: [1.35, 4.15], o: DOOR(C.dark)},
          {s: 18.25, w: 0.95, y: [1.35, 4.15], o: DOOR(C.dark)},
          {s: 20.00, w: 0.95, y: RG, o: SASH(2)},
          ...[15.10, 17.60, 20.00].flatMap(s => [
            {s, w: 1.05, y: [4.85, 7.65] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [8.45, 10.95] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [11.75, 13.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #567 (p6, s=21.13..28.58)
      {
        s: [21.13, 28.58],
        bands: [[2.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 22.45, w: 0.95, y: [2.15, 4.85], o: DOOR(C.dark)},
          {s: 24.85, w: 1.15, y: [2.25, 4.85], o: SASH(2)},
          {s: 27.25, w: 1.15, y: [2.25, 4.85], o: SASH(2)},
          ...[22.45, 24.85, 27.25].flatMap(s => [
            {s, w: 1.10, y: [5.65, 8.45] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [9.25, 11.65] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [12.35, 14.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #569 (p7, s=28.58..36.05)
      {
        s: [28.58, 36.05],
        bands: [[3.65, C.stone], [99, C.brick]],
        wins: [
          {s: 29.85, w: 1.05, y: [0.35, 3.15], o: DOOR(C.dark)},
          {s: 32.30, w: 1.15, y: [0.75, 3.15], o: SASH(2)},
          {s: 34.75, w: 1.15, y: [0.75, 3.15], o: SASH(2)},
          ...[29.85, 32.30, 34.75].flatMap(s => [
            {s, w: 1.10, y: [4.35, 7.15] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.95, 10.45] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [11.25, 13.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.15, 6.05, 9.75, 10.30, C.stone, 3);
      drawStoop(tools, F, 12.35, 1.90, 1.25, 1.25);
      slab(tools, F.f, 12.35, 4.05, 1.45, 0.45, 0.24, C.stone, -0.06);
      drawCornice(tools, F, 6.25, 13.65, 11.35, 11.95, C.stone, 4);
      drawStoop(tools, F, 17.60, 3.10, 1.35, 1.40);
      drawCornice(tools, F, 13.85, 21.05, 14.95, 15.65, C.stone, 4);
      drawStoop(tools, F, 22.45, 2.00, 1.95, 1.30);
      slab(tools, F.f, 22.45, 4.95, 1.45, 0.45, 0.24, C.stone, -0.06);
      drawCornice(tools, F, 21.25, 28.45, 14.15, 14.75, C.stone, 4);
      drawCornice(tools, F, 28.65, 35.95, 13.75, 14.35, C.stone, 4);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w)
    || (w.n[1] < -0.85 && w.cz < -5.5)
    || (w.n[0] > 0.85 && w.cx > 20.0);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 13.0) rows.push({y: R3, pitch: 2.7, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fThorbecke, fHeren],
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
