import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './herengracht-553-561-thorbeckeplein-18-28-footprints.json';
import {C, DOOR, drawCornice, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Herengracht 553-561 & Thorbeckeplein 18-28 (9 contiguous panden anchored at BAG 0363100012179630):
 *  - Herengracht S canal front (W->E, s=0..30.57):
 *      #553 (p0, s=0..7.32) warm brown brick 3-bay house with stone stoop & cream doorway surround;
 *      #555 (p1, s=8.02..14.65) brown brick 3-bay house with sandstone pilastered ground storey;
 *      #559 (p2, s=14.65..22.25) brown brick 3-bay house with stone souterrain & stoop;
 *      #561 (p3, s=22.73..30.57) red-brown brick corner house with cream doorway & cornice.
 *  - Thorbeckeplein E front (S->N, s=0..39.17):
 *      #561 flank (p3, s=0..8.63), #28 (p4, s=8.63..12.11), #24-26 (p5, s=13.12..21.30),
 *      #22 (p6, s=21.30..25.88), #20 (p7, s=25.88..32.17), #18 (p8, s=32.17..39.17).
 */
export function buildHerengracht553561Thorbeckeplein1828(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fHeren: Front = {
    tag: 'w01-193',
    a: [-9.08, 8.50],
    b: [20.71, 15.35],
    n: norm2(-0.224, 0.975),
    ownEdge: true,
    segs: [
      // #553 (p0, s=0..7.32)
      {
        s: [0, 7.32],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.45, w: 0.95, y: [1.45, 4.15], o: DOOR(C.dark)},
          {s: 3.70, w: 0.95, y: [1.55, 4.15], o: SASH(2)},
          {s: 5.95, w: 0.95, y: [1.55, 4.15], o: SASH(2)},
          ...[1.45, 3.70, 5.95].flatMap(s => [
            {s, w: 0.95, y: [5.05, 7.85] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [8.75, 11.15] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [12.05, 13.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #555 (p1, s=8.02..14.65)
      {
        s: [8.02, 14.65],
        bands: [[4.15, C.stone], [99, C.brick]],
        wins: [
          ...[9.35, 11.45, 13.45].flatMap(s => [
            {s, w: 1.35, y: [0.65, 3.55] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [4.85, 7.85] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [8.75, 10.95] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [11.85, 13.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #559 (p2, s=14.65..22.25)
      {
        s: [14.65, 22.25],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 16.05, w: 0.95, y: [1.35, 3.95], o: DOOR(C.dark)},
          {s: 18.45, w: 0.95, y: RG, o: SASH(2)},
          {s: 20.85, w: 0.95, y: RG, o: SASH(2)},
          ...[16.05, 18.45, 20.85].flatMap(s => [
            {s, w: 0.95, y: R1, o: SASH(2)},
            {s, w: 0.95, y: R2, o: SASH(2)},
            {s, w: 0.90, y: R3, o: SASH(2)},
          ]),
        ],
      },
      // #561 corner (p3, s=22.73..30.57)
      {
        s: [22.73, 30.57],
        bands: [[1.15, C.plinth], [99, C.red]],
        wins: [
          {s: 24.30, w: 1.05, y: [0.45, 3.25], o: SASH(2)},
          {s: 26.65, w: 1.05, y: [0.45, 3.25], o: SASH(2)},
          {s: 29.00, w: 0.95, y: [0.35, 3.25], o: DOOR(C.dark)},
          ...[24.30, 26.65, 29.00].flatMap(s => [
            {s, w: 1.05, y: [4.25, 6.95] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.85, 10.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawStoop(tools, F, 1.45, 2.00, 1.35, 1.30);
      slab(tools, F.f, 1.45, 4.15, 1.35, 0.40, 0.24, C.stone, -0.06);
      drawCornice(tools, F, 0.15, 7.20, 16.55, 17.25, C.stone, 4);
      drawCornice(tools, F, 8.10, 14.55, 14.05, 14.70, C.stone, 4);
      drawStoop(tools, F, 16.05, 1.90, 1.25, 1.25);
      drawCornice(tools, F, 14.75, 22.15, 13.30, 13.95, C.stone, 4);
      drawCornice(tools, F, 22.80, 30.45, 10.85, 11.50, C.stone, 4);
    },
  };

  const fThorbecke: Front = {
    tag: 'w02-87',
    a: [20.73, 14.68],
    b: [18.94, -24.45],
    n: norm2(0.999, -0.046),
    ownEdge: true,
    segs: [
      // #561 flank (p3, s=0..8.63)
      {
        s: [0, 8.63],
        bands: [[1.15, C.plinth], [99, C.red]],
        wins: [
          ...[1.8, 4.3, 6.8].flatMap(s => [
            {s, w: 1.15, y: [0.55, 3.25] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [4.25, 6.95] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.85, 10.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #28 (p4, s=8.63..12.11)
      {
        s: [8.63, 12.11],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 10.35, w: 2.35, y: [0.25, 2.85], o: SHOP(2)},
          ...[9.55, 11.15].flatMap(s => [
            {s, w: 0.88, y: [4.05, 6.45] as [number, number], o: SASH(2)},
            {s, w: 0.88, y: [7.25, 9.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #24-26 (p5, s=13.12..21.30)
      {
        s: [13.12, 21.30],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: [
          {s: 17.20, w: 6.15, y: [0.25, 3.05], o: SHOP(4)},
          ...[14.4, 16.3, 18.2, 20.1].flatMap(s => [
            {s, w: 1.05, y: [4.25, 6.55] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.35, 9.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #22 (p6, s=21.30..25.88)
      {
        s: [21.30, 25.88],
        bands: [[3.45, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 23.60, w: 3.25, y: [0.25, 2.95], o: SHOP(3)},
          ...[22.35, 23.60, 24.85].flatMap(s => [
            {s, w: 0.88, y: [4.25, 6.65] as [number, number], o: SASH(2)},
            {s, w: 0.88, y: [7.55, 9.75] as [number, number], o: SASH(2)},
            {s, w: 0.82, y: [10.45, 12.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #20 (p7, s=25.88..32.17)
      {
        s: [25.88, 32.17],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 29.00, w: 4.55, y: [0.25, 2.95], o: SHOP(3)},
          ...[27.1, 29.0, 30.9].flatMap(s => [
            {s, w: 1.05, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.65, 9.85] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [10.65, 12.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #18 (p8, s=32.17..39.17)
      {
        s: [32.17, 39.17],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: [
          {s: 35.65, w: 4.95, y: [0.25, 2.95], o: SHOP(4)},
          ...[33.5, 35.65, 37.8].flatMap(s => [
            {s, w: 1.05, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.65, 9.85] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [10.65, 12.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.15, 8.50, 10.35, 10.90, C.stone, 4);
      drawCornice(tools, F, 8.70, 12.00, 9.85, 10.35, C.stone, 2);
      slab(tools, F.f, 17.20, 3.25, 7.60, 0.45, 0.95, C.charcoal, -0.10);
      drawCornice(tools, F, 13.20, 21.20, 10.25, 10.80, C.stone, 4);
      drawCornice(tools, F, 21.40, 25.75, 12.20, 12.75, C.stone, 3);
      drawCornice(tools, F, 25.95, 32.05, 12.85, 13.45, C.stone, 3);
      drawCornice(tools, F, 32.25, 39.05, 12.65, 13.25, C.stone, 3);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w)
    || (w.n[0] < -0.85 && w.cx < -4.0)
    || (w.n[1] < -0.85 && w.cz < -20.0);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 13.0) rows.push({y: R3, pitch: 2.7, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fHeren, fThorbecke],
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
