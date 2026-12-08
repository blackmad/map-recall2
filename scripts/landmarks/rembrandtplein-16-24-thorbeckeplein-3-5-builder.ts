import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './rembrandtplein-16-24-thorbeckeplein-3-5-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, isBlockedAlongWall, norm2, prepareEnsembleShell, R1, R2, R3, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Rembrandtplein 16-24 & Thorbeckeplein 3-5 (6 contiguous panden anchored at BAG 0363100012171124):
 *  - Rembrandtplein S front (E->W, s=0..28.22):
 *      #24 (p3, s=0..7.30) dark charcoal 3-bay house;
 *      #22 (p2, s=7.49..14.76) brown brick 3-bay neck gable ("Prime");
 *      #18 (p1, s=15.84..24.93) curved grey-brown brick 3-bay house;
 *      #16 corner (p0, s=24.93..28.22) brown brick corner.
 *  - Thorbeckeplein W front (N->S, s=0..30.86):
 *      #16 flank (p0, s=0..11.99), #3 (p4, s=12.57..18.30), #5 (p5, s=18.30..30.86).
 */
export function buildRembrandtplein1624Thorbeckeplein35(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fRembrandt: Front = {
    tag: 'w09-348',
    a: [23.44, -12.18],
    b: [-4.22, -6.56],
    n: norm2(-0.199, -0.980),
    ownEdge: true,
    segs: [
      // #24 (p3, s=0..7.30)
      {
        s: [0, 7.30],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 3.65, w: 4.85, y: [0.25, 2.95], o: SHOP(4)},
          ...[1.35, 3.65, 5.95].flatMap(s => [
            {s, w: 1.05, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.65, 9.95] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [10.85, 12.85] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [13.75, 15.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #22 Prime (p2, s=7.49..14.76)
      {
        s: [7.49, 14.76],
        bands: [[3.75, C.charcoal], [99, C.brick]],
        wins: [
          {s: 11.12, w: 5.15, y: [0.25, 3.15], o: SHOP(4)},
          ...[8.85, 11.12, 13.40].flatMap(s => [
            {s, w: 1.15, y: [4.55, 7.15] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [8.05, 10.45] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [11.35, 13.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #18 (p1, s=15.84..24.93)
      {
        s: [15.84, 24.93],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: [
          {s: 20.38, w: 6.45, y: [0.25, 3.05], o: SHOP(4)},
          ...[17.5, 20.4, 23.3].flatMap(s => [
            {s, w: 1.35, y: [4.25, 6.95] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [7.85, 10.25] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [11.05, 12.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #16 corner (p0, s=24.93..28.22)
      {
        s: [24.93, 28.22],
        bands: [[3.35, C.stone], [99, C.red]],
        wins: [
          {s: 26.55, w: 2.35, y: [0.25, 2.95], o: SHOP(2)},
          ...[25.75, 27.35].flatMap(s => [
            {s, w: 0.88, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 0.88, y: [7.55, 9.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.15, 7.15, 16.75, 17.40, C.stone, 3);
      drawGableTrim(tools, F, 11.12, 14.35, 3.60, 18.60, C.stone, true);
      slab(tools, F.f, 11.12, 3.35, 6.40, 0.45, 0.85, C.charcoal, -0.10);
      drawCornice(tools, F, 15.95, 24.80, 13.35, 14.05, C.stone, 4);
      drawCornice(tools, F, 25.00, 28.10, 10.65, 11.20, C.stone, 2);
    },
  };

  const fThorbecke: Front = {
    tag: 'w02-266',
    a: [-5.13, -6.28],
    b: [-2.39, 24.46],
    n: norm2(-0.996, 0.089),
    ownEdge: true,
    segs: [
      // #16 west (p0, s=0..11.99)
      {
        s: [0, 11.99],
        bands: [[3.35, C.stone], [99, C.red]],
        wins: [
          {s: 2.45, w: 3.15, y: [0.25, 2.95], o: SHOP(3)},
          {s: 8.65, w: 4.55, y: [0.25, 2.95], o: SHOP(4)},
          ...[1.75, 4.35, 7.45, 10.15].flatMap(s => [
            {s, w: 1.15, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.65, 9.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #3 (p4, s=12.57..18.30)
      {
        s: [12.57, 18.30],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: [
          {s: 15.45, w: 3.85, y: [0.25, 2.95], o: SHOP(3)},
          ...[13.7, 15.45, 17.2].flatMap(s => [
            {s, w: 1.05, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.65, 9.95] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [10.85, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #5 The Bolster & De Heeren van Aemstel (p5, s=18.30..30.86)
      {
        s: [18.30, 23.30],
        bands: [[3.55, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 20.80, w: 3.45, y: [0.25, 3.05], o: DOOR(C.dark)},
          ...[19.55, 20.80, 22.05].flatMap(s => [
            {s, w: 0.85, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [7.65, 9.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        s: [23.30, 30.86],
        bands: [[3.55, C.charcoal], [99, C.brick]],
        wins: [
          {s: 27.10, w: 5.55, y: [0.25, 3.05], o: SHOP(4)},
          ...[24.45, 26.20, 27.95, 29.70].flatMap(s => [
            {s, w: 1.05, y: [4.35, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.75, 10.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.15, 11.85, 10.65, 11.20, C.stone, 4);
      drawCornice(tools, F, 12.65, 18.20, 14.55, 15.20, C.stone, 3);
      // Red awnings on Heeren van Aemstel #5
      for (const sA of [25.0, 27.1, 29.2]) slab(tools, F.f, sA, 3.10, 1.55, 0.55, 0.85, C.red, -0.08);
      drawCornice(tools, F, 18.40, 30.75, 11.55, 12.20, C.stone, 6);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || (w.n[1] > 0.85 && w.cz > 21.5);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 13.0) rows.push({y: R3, pitch: 2.7, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fRembrandt, fThorbecke],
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
