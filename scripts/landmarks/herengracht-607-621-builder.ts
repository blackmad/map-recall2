import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './herengracht-607-621-footprints.json';
import {C, DOOR, drawCornice, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Herengracht 607-621 (8 contiguous panden anchored at BAG 0363100012182432):
 *  - Herengracht S canal front (W->E, s=0..64.31):
 *      #607 (p0, s=0..5.47) brown brick corner house with white portal;
 *      #609 (p1, s=5.47..16.92) warm brown brick 5-bay mansion with sandstone souterrain & arched portal;
 *      #611 (p2, s=17.42..23.23) dark brown 3-bay house with stone stoop & white surround;
 *      #613 (p3, s=23.23..29.23) brown brick 3-bay house with stone stoop;
 *      #615 (p4, s=29.23..39.81) cream-plastered 4-bay patrician house with double stoop;
 *      #617 (p5, s=39.81..44.15) red-brown 2-bay house with stoop;
 *      #619 (p6, s=44.15..58.90) dark brown 5-bay mansion with blue-grey souterrain & double stoop;
 *      #621 (p7, s=58.90..64.31) dark brown 3-bay house with white-barred ground windows.
 *  - Utrechtsestraat W flank (N->S, s=0..24.15):
 *      #607 / Utr 11 (p0, s=0..24.15) white-framed 2-storey shopfronts & brown brick upper.
 */
export function buildHerengracht607621(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fHeren: Front = {
    tag: 'w03-163',
    a: [-0.10, 8.31],
    b: [61.52, -10.11],
    n: norm2(0.286, 0.958),
    ownEdge: true,
    segs: [
      // #607 corner (p0, s=0..5.47)
      {
        s: [0, 5.47],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.55, w: 0.95, y: [1.35, 4.15], o: DOOR(C.dark)},
          {s: 3.85, w: 1.25, y: [1.55, 4.15], o: SASH(2)},
          ...[1.55, 3.85].flatMap(s => [
            {s, w: 1.15, y: [5.15, 7.95] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [8.85, 11.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #609 (p1, s=5.47..16.92)
      {
        s: [5.47, 16.92],
        bands: [[2.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 11.20, w: 1.25, y: [0.35, 3.65], o: DOOR(C.dark)},
          ...[7.1, 9.1, 13.3, 15.3].map(s => ({s, w: 1.10, y: [2.25, 4.95] as [number, number], o: SASH(2)})),
          ...[7.1, 9.1, 11.2, 13.3, 15.3].flatMap(s => [
            {s, w: 1.10, y: [5.95, 8.95] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [9.85, 12.35] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [13.25, 15.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #611 (p2, s=17.42..23.23)
      {
        s: [17.42, 23.23],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 18.65, w: 0.95, y: [1.35, 4.15], o: DOOR(C.dark)},
          {s: 20.35, w: 0.95, y: RG, o: SASH(2)},
          {s: 22.05, w: 0.95, y: RG, o: SASH(2)},
          ...[18.65, 20.35, 22.05].flatMap(s => [
            {s, w: 0.95, y: [4.95, 7.85] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [8.75, 11.25] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [12.15, 14.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #613 (p3, s=23.23..29.23)
      {
        s: [23.23, 29.23],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 24.45, w: 0.95, y: [1.35, 4.15], o: DOOR(C.dark)},
          {s: 26.25, w: 0.95, y: RG, o: SASH(2)},
          {s: 28.05, w: 0.95, y: RG, o: SASH(2)},
          ...[24.45, 26.25, 28.05].flatMap(s => [
            {s, w: 0.95, y: [4.95, 7.85] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [8.75, 11.25] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [12.15, 14.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #615 cream patrician house (p4, s=29.23..39.81)
      {
        s: [29.23, 39.81],
        bands: [[1.45, C.plinth], [99, C.stone]],
        wins: [
          {s: 34.50, w: 1.15, y: [1.45, 4.25], o: DOOR(C.dark)},
          ...[30.7, 32.6, 38.3].map(s => ({s, w: 1.05, y: [1.55, 4.25] as [number, number], o: SASH(2)})),
          ...[30.7, 32.6, 34.5, 38.3].flatMap(s => [
            {s, w: 1.05, y: [5.15, 8.05] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [8.95, 11.55] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [12.45, 14.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #617 (p5, s=39.81..44.15)
      {
        s: [39.81, 44.15],
        bands: [[1.35, C.plinth], [99, C.red]],
        wins: [
          {s: 40.95, w: 0.95, y: [1.35, 4.15], o: DOOR(C.dark)},
          {s: 42.95, w: 0.95, y: RG, o: SASH(2)},
          ...[40.95, 42.95].flatMap(s => [
            {s, w: 0.95, y: [5.05, 7.95] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [8.85, 11.45] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [12.35, 14.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #619 (p6, s=44.15..58.90)
      {
        s: [44.15, 58.90],
        bands: [[1.95, C.plinth], [99, C.brick]],
        wins: [
          {s: 51.50, w: 1.25, y: [1.95, 4.85], o: DOOR(C.dark)},
          ...[46.0, 48.7, 54.3, 57.0].map(s => ({s, w: 1.20, y: [2.05, 4.85] as [number, number], o: SASH(2)})),
          ...[46.0, 48.7, 51.5, 54.3, 57.0].flatMap(s => [
            {s, w: 1.20, y: [5.75, 8.75] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [9.65, 12.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #621 (p7, s=58.90..64.31)
      {
        s: [58.90, 64.31],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 60.05, w: 0.95, y: [1.35, 4.05], o: DOOR(C.dark)},
          {s: 61.65, w: 0.95, y: RG, o: SASH(2)},
          {s: 63.25, w: 0.95, y: RG, o: SASH(2)},
          ...[60.05, 61.65, 63.25].flatMap(s => [
            {s, w: 0.95, y: [4.95, 7.75] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [8.65, 11.15] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [12.05, 14.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawStoop(tools, F, 1.55, 1.90, 1.35, 1.25);
      slab(tools, F.f, 1.55, 4.20, 1.40, 0.42, 0.24, C.stone, -0.06);
      drawCornice(tools, F, 0.15, 5.35, 11.45, 12.10, C.stone, 3);
      drawCornice(tools, F, 5.55, 16.80, 15.55, 16.20, C.stone, 5);
      drawStoop(tools, F, 18.65, 1.85, 1.35, 1.25);
      drawCornice(tools, F, 17.50, 23.15, 15.55, 16.20, C.stone, 3);
      drawStoop(tools, F, 24.45, 1.85, 1.35, 1.25);
      drawCornice(tools, F, 23.30, 29.15, 15.25, 15.90, C.stone, 3);
      drawStoop(tools, F, 34.50, 3.00, 1.45, 1.40);
      drawCornice(tools, F, 29.35, 39.70, 16.45, 17.15, C.stone, 5);
      drawStoop(tools, F, 40.95, 1.85, 1.35, 1.25);
      drawCornice(tools, F, 39.90, 44.05, 16.65, 17.30, C.stone, 2);
      drawStoop(tools, F, 51.50, 3.20, 1.85, 1.40);
      slab(tools, F.f, 51.50, 4.90, 1.55, 0.45, 0.24, C.stone, -0.06);
      drawCornice(tools, F, 44.25, 58.80, 14.05, 14.75, C.stone, 6);
      drawCornice(tools, F, 59.00, 64.20, 15.05, 15.70, C.stone, 3);
    },
  };

  const fUtrechts: Front = {
    tag: 'w06-343',
    a: [-7.45, -14.56],
    b: [-0.58, 8.59],
    n: norm2(-0.959, 0.285),
    ownEdge: true,
    segs: [
      {
        s: [0, 24.15],
        bands: [[6.45, C.stone], [99, C.brick]],
        wins: [
          {s: 3.10, w: 3.65, y: [0.25, 3.25], o: SHOP(3)},
          {s: 8.60, w: 3.65, y: [0.25, 3.25], o: SHOP(3)},
          {s: 14.50, w: 3.65, y: [0.25, 3.25], o: SHOP(3)},
          {s: 20.50, w: 3.65, y: [0.25, 3.25], o: SHOP(3)},
          ...[3.1, 8.6, 14.5, 20.5].map(s => ({s, w: 3.55, y: [3.85, 5.95] as [number, number], o: SHOP(4)})),
          ...[2.2, 5.2, 8.2, 11.2, 14.2, 17.2, 20.2, 22.8].map(s => ({s, w: 1.25, y: [7.55, 10.45] as [number, number], o: SASH(2)})),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.15, 24.00, 11.45, 12.10, C.stone, 7);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || (w.n[0] > 0.85 && w.cx > 57.5);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 13.0) rows.push({y: R3, pitch: 2.7, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fHeren, fUtrechts],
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
