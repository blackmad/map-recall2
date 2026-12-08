import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './kerkstraat-245-255-footprints.json';
import {C, DOOR, drawCornice, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Kerkstraat 245-255 (4 panden on North side of Kerkstraat near Vijzelstraat, RM 2854).
 *
 * Read from Gemeente Amsterdam panoramas (w01-192, w02-103, w03-283 & spot/k245_s, k249 2023-2025):
 *  - #245 (pand 0, W s=0..19.0, yt=14.51/stepTop=8.63/13.14): buff-brown brick (C.brick) with cream
 *    sandstone window bands & diamond patterned frieze under projecting console cornice + white shopfront.
 *  - #249 (pand 1, s=22.9..25.6, yt=13.53): dark charcoal (C.charcoal) over white shopfront.
 *  - #251-253 (pand 2, s=27.0..36.8, stepTop=8.13 yt=8.46): 4-bay brown brick (C.brick) coach house with
 *    twin white round-arched carriage portals flanking central stoop doorway, deep cornice & twin dormers.
 *  - #255 (pand 3, E s=36.8..40.3, yt=8.51): 2-bay brown brick (C.brick) matching #251-253.
 */
export function buildKerkstraat245255(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  const fKerk: Front = {
    tag: 'w02-103',
    a: [-11.08, 5.74],
    b: [28.77, 14.41],
    n: norm2(-0.2156, 0.9765),
    ownEdge: true,
    segs: [
      {
        // #245 W (s=0..6.30, yt=14.51)
        s: [0, 6.30],
        bands: [[3.15, C.stone], [99, C.brick]],
        wins: [
          {s: 1.35, w: 1.05, y: [0.35, 3.00], o: DOOR(C.dark)},
          {s: 4.15, w: 2.35, y: [0.45, 2.95], o: SHOP(3)},
          ...[1.35, 3.15, 4.95].map(s => ({s, w: 1.05, y: [3.95, 6.55] as [number, number], o: SASH(2)})),
          ...[1.35, 3.15, 4.95].map(s => ({s, w: 1.00, y: [7.65, 10.10] as [number, number], o: SASH(2)})),
          ...[1.35, 3.15, 4.95].map(s => ({s, w: 0.95, y: [11.15, 12.95] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #245 Mid (s=6.30..11.65, stepTop=8.63)
        s: [6.30, 11.65],
        bands: [[3.15, C.stone], [99, C.brick]],
        wins: [
          {s: 8.15, w: 1.95, y: [0.45, 2.95], o: SHOP(2)},
          {s: 10.45, w: 0.95, y: [0.30, 2.95], o: DOOR(C.dark)},
          ...[8.15, 10.25].map(s => ({s, w: 1.05, y: [3.95, 6.55] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #245 E (s=11.65..19.20, yt=13.14)
        s: [11.65, 19.20],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 14.35, w: 0.95, y: [0.45, 3.10], o: DOOR(C.dark)},
          {s: 16.55, w: 1.85, y: [0.65, 3.05], o: SASH(2)},
          ...[14.45, 16.65].map(s => ({s, w: 1.15, y: [4.10, 6.75] as [number, number], o: SASH(2)})),
          ...[14.45, 16.65].map(s => ({s, w: 1.10, y: [7.85, 10.35] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #249 (p=1, s=22.90..26.00, yt=13.53)
        s: [22.90, 26.00],
        bands: [[3.15, C.stone], [99, C.charcoal]],
        wins: [
          {s: 24.45, w: 1.85, y: [0.35, 2.95], o: SHOP(2)},
          {s: 24.45, w: 1.15, y: [4.05, 6.65], o: SASH(2)},
          {s: 24.45, w: 1.10, y: [7.65, 10.05], o: SASH(2)},
        ],
      },
      {
        // #251-253 (p=2, s=27.00..36.85, stepTop=8.13, no plinth seam crossing twin carriage portals)
        s: [27.00, 36.85],
        bands: [[99, C.brick]],
        wins: [
          {s: 29.05, w: 2.35, y: [0.25, 3.25], o: DOOR(C.dark)},
          {s: 31.95, w: 1.05, y: [0.85, 3.30], o: DOOR(C.dark)},
          {s: 34.80, w: 2.35, y: [0.25, 3.25], o: DOOR(C.dark)},
          ...[28.45, 30.25, 32.05, 33.85, 35.65].map(s => ({s, w: 1.05, y: [4.25, 6.85] as [number, number], o: SASH(3)})),
        ],
      },
      {
        // #255 (p=3, s=36.85..40.80, yt=8.51)
        s: [36.85, 40.80],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 37.90, w: 1.00, y: [0.35, 3.10], o: DOOR(C.dark)},
          {s: 39.65, w: 1.05, y: [0.75, 3.10], o: SASH(2)},
          ...[37.90, 39.65].map(s => ({s, w: 1.00, y: [4.25, 6.85] as [number, number], o: SASH(2)})),
        ],
      },
    ],
    extra: (tools, F) => {
      // #245 sandstone bands + console cornice
      for (const y of [3.15, 7.10]) slab(tools, F.f, 3.15, y, 6.10, 0.22, 0.14, C.stone);
      drawCornice(tools, F, 0, 6.30, 13.75, 14.45, C.stone, 5);
      drawCornice(tools, F, 11.65, 19.20, 12.40, 13.10, C.stone, 4);
      // #249 cornice
      drawCornice(tools, F, 22.90, 26.00, 12.80, 13.50, C.stone, 2);
      // #251-253 twin white arched carriage portal surrounds + central stoop + deep cornice
      for (const cs of [29.05, 34.80]) {
        slab(tools, F.f, cs, 3.25, 2.75, 0.45, 0.22, C.stone);
      }
      drawStoop(tools, F, 31.95, 1.55, 0.75, 0.95, true);
      drawCornice(tools, F, 27.00, 40.80, 7.55, 8.15, C.stone, 10);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || w.yb > 0.5 || w.len < 2.8 || w.yt < 5.0;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const isDark = w.cx > 11.5 && w.cx < 15.0;
    const rows: Zone['rows'] = [
      {y: [0.8, 3.0], pitch: 2.7, w: 1.00, o: {...SASH(2), depth: 0.16}},
      {y: [4.0, 6.4], pitch: 2.7, w: 1.00, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 9.8) rows.push({y: [7.4, 9.6], pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, isDark ? C.charcoal : C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fKerk],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    wallFor: w => (w.cx > 11.5 && w.cx < 15.0 ? C.charcoal : C.brick),
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
