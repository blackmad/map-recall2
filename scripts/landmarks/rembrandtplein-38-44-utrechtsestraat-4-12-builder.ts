import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './rembrandtplein-38-44-utrechtsestraat-4-12-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, isBlockedAlongWall, norm2, prepareEnsembleShell, R1, R2, R3, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Rembrandtplein 38-44 & Utrechtsestraat 4-12 (8 contiguous panden anchored at BAG 0363100012178855):
 *  - Rembrandtplein S front (E->W, s=0..25.79):
 *      #44 (p2, s=0..13.38) 5-storey red-brown corner building with stone 1st-floor balcony fascia;
 *      #42 (p1, s=13.41..22.04) brown brick 4-bay Indrapura front with dark glazed cafe pui;
 *      #38 (p0, s=22.04..25.79) brown brick 2-bay house.
 *  - Utrechtsestraat E front (S->N, s=0..22.94):
 *      #12 (p7, s=0..4.16), #10 (p6, s=4.16..8.99), #8 (p5, s=9.93..12.62), #6 (p4, s=13.55..18.16), #4 (p3, s=18.16..22.94).
 */
export function buildRembrandtplein3844Utrechtsestraat412(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fRembrandt: Front = {
    tag: 'w01-348',
    a: [21.76, -11.20],
    b: [-3.45, -5.77],
    n: norm2(-0.210, -0.978),
    ownEdge: true,
    segs: [
      // #44 (p2, s=0..13.38)
      {
        s: [0, 13.38],
        bands: [[3.45, C.charcoal], [99, C.red]],
        wins: [
          {s: 2.65, w: 3.15, y: [0.25, 3.05], o: SHOP(3)},
          {s: 6.70, w: 2.35, y: [0.25, 3.05], o: DOOR(C.dark)},
          {s: 10.75, w: 3.15, y: [0.25, 3.05], o: SHOP(3)},
          ...[1.75, 4.25, 6.70, 9.15, 11.65].flatMap(s => [
            {s, w: 1.15, y: [4.55, 7.15] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [8.05, 10.55] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [11.45, 13.75] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [14.65, 16.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #42 Indrapura (p1, s=13.41..22.04)
      {
        s: [13.41, 22.04],
        bands: [[3.55, C.charcoal], [99, C.brick]],
        wins: [
          {s: 17.72, w: 6.55, y: [0.25, 3.15], o: SHOP(5)},
          ...[14.75, 16.75, 18.75, 20.75].flatMap(s => [
            {s, w: 1.05, y: [4.45, 6.95] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.85, 10.25] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [11.05, 12.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #38 (p0, s=22.04..25.79)
      {
        s: [22.04, 25.79],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: [
          {s: 23.90, w: 2.55, y: [0.25, 2.95], o: SHOP(2)},
          ...[22.95, 24.85].flatMap(s => [
            {s, w: 0.90, y: [4.35, 6.75] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.55, 9.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      slab(tools, F.f, 6.70, 3.65, 12.60, 0.75, 0.35, C.stone, -0.10);
      drawCornice(tools, F, 0.20, 13.25, 17.85, 18.55, C.stone, 5);
      drawCornice(tools, F, 13.50, 21.95, 13.15, 13.80, C.stone, 4);
      drawCornice(tools, F, 22.15, 25.65, 10.35, 10.90, C.stone, 2);
    },
  };

  const fUtrechts: Front = {
    tag: 'w02-77',
    a: [40.98, 21.78],
    b: [35.85, -0.58],
    n: norm2(0.975, -0.224),
    ownEdge: true,
    segs: [
      // #12 (p7, s=0..4.16)
      {
        s: [0, 4.16],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 2.08, w: 2.75, y: [0.25, 2.85], o: SHOP(2)},
          ...[1.15, 3.00].flatMap(s => [
            {s, w: 0.90, y: [3.95, 6.25] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [6.85, 8.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #10 (p6, s=4.16..8.99)
      {
        s: [4.16, 8.99],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: [
          {s: 6.55, w: 3.35, y: [0.25, 2.95], o: SHOP(3)},
          ...[5.10, 6.55, 8.00].flatMap(s => [
            {s, w: 0.95, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.65, 9.95] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [10.75, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #8 (p5, s=9.93..12.62)
      {
        s: [9.93, 12.62],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 11.28, w: 1.95, y: [0.25, 2.95], o: SHOP(2)},
          ...[10.60, 11.95].flatMap(s => [
            {s, w: 0.78, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 0.78, y: [7.65, 9.95] as [number, number], o: SASH(2)},
            {s, w: 0.75, y: [10.75, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #6 (p4, s=13.55..18.16)
      {
        s: [13.55, 18.16],
        bands: [[3.35, C.charcoal], [99, C.red]],
        wins: [
          {s: 15.85, w: 3.15, y: [0.25, 2.95], o: SHOP(3)},
          ...[14.45, 15.85, 17.25].flatMap(s => [
            {s, w: 0.88, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 0.88, y: [7.65, 9.95] as [number, number], o: SASH(2)},
            {s, w: 0.82, y: [10.75, 12.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #4 corner (p3, s=18.16..22.94)
      {
        s: [18.16, 22.94],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: [
          {s: 20.55, w: 3.35, y: [0.25, 2.95], o: SHOP(3)},
          ...[19.15, 20.55, 21.95].flatMap(s => [
            {s, w: 0.90, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.65, 9.95] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [10.75, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawGableTrim(tools, F, 2.08, 8.65, 2.40, 11.80, C.stone, false);
      drawCornice(tools, F, 4.25, 8.90, 13.75, 14.35, C.stone, 3);
      drawCornice(tools, F, 10.00, 12.55, 14.55, 15.15, C.stone, 2);
      for (const yB of [7.15, 10.35]) slab(tools, F.f, 15.85, yB, 4.30, 0.20, 0.18, C.stone, -0.08);
      drawCornice(tools, F, 13.65, 18.05, 12.95, 13.55, C.stone, 3);
      drawCornice(tools, F, 18.25, 22.85, 14.35, 14.95, C.stone, 3);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || (w.n[1] > 0.85 && w.cz > 19.0);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 13.0) rows.push({y: R3, pitch: 2.7, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fRembrandt, fUtrechts],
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
