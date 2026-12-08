import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './herengracht-466-474-footprints.json';
import {C, DOOR, drawCornice, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Herengracht 466-474 (5 monumental canal houses + Nieuwe Spiegelstraat 1 corner, RM 1861-1865).
 *
 * Read from Gemeente Amsterdam panoramas (w01-13, w02-103, w03-299 & spot/h466_c, h470_e, h470_w):
 *  - #474 (pand 4, E s=0..7.45, yt=18.25): 3-bay dark brown brick (C.brick) over grey plinth, ornate
 *    sandstone center bay with carved pilasters, stoop, doorway & roof crest.
 *  - #472 (pand 3, s=7.45..22.31, yt=14.92): 5-bay dark brown brick (C.brick) over grey plinth, double
 *    stone stoop, carved Ionic portico & roof crest.
 *  - #470 (pand 2, s=22.31..37.20, yt=16.84..17.39): 5-bay brown brick (C.brick) over pale rusticated stone
 *    plinth, central ground-level porticoed doorway, iron balcony guards on 1st floor & deep bracketed cornice.
 *  - #468 (pand 1, s=37.20..51.83, yt=15.58): 5-bay white-plastered neoclassical (C.stone) over grey plinth,
 *    central entrance + 6-console cornice.
 *  - #466 (pand 0, s=51.83..72.20 + Nieuwe Spiegelstraat 1 W flank): 6-bay white-buff sandstone (C.stone)
 *    corner palace with rusticated basement & wrought-iron grilles, 4-bay central triangular pediment, and
 *    Nieuwe Spiegelstraat 1 corner return wing.
 */
export function buildHerengracht466474(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fHeren: Front = {
    tag: 'w01-13',
    a: [72.72, 6.51],
    b: [2.31, -9.55],
    n: norm2(0.2221, -0.9750),
    ownEdge: true,
    segs: [
      {
        // #474 W wing
        s: [0, 2.65],
        bands: [[2.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.35, w: 1.25, y: [0.35, 1.65], o: SASH(2)},
          {s: 1.35, w: 1.35, y: [2.65, 6.20], o: SASH(2)},
          {s: 1.35, w: 1.35, y: [7.20, 10.25], o: SASH(2)},
          {s: 1.35, w: 1.30, y: [11.20, 13.70], o: SASH(2)},
          {s: 1.35, w: 1.25, y: [14.55, 16.45], o: SASH(2)},
        ],
      },
      {
        // #474 center door bay (no plinth seam)
        s: [2.65, 4.80],
        bands: [[99, C.brick]],
        wins: [
          {s: 3.72, w: 1.55, y: [2.35, 5.55], o: DOOR(C.dark)},
          {s: 3.72, w: 1.35, y: [7.20, 10.25], o: SASH(2)},
          {s: 3.72, w: 1.30, y: [11.20, 13.70], o: SASH(2)},
          {s: 3.72, w: 1.25, y: [14.55, 16.45], o: SASH(2)},
        ],
      },
      {
        // #474 E wing
        s: [4.80, 7.45],
        bands: [[2.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 6.10, w: 1.25, y: [0.35, 1.65], o: SASH(2)},
          {s: 6.10, w: 1.35, y: [2.65, 6.20], o: SASH(2)},
          {s: 6.10, w: 1.35, y: [7.20, 10.25], o: SASH(2)},
          {s: 6.10, w: 1.30, y: [11.20, 13.70], o: SASH(2)},
          {s: 6.10, w: 1.25, y: [14.55, 16.45], o: SASH(2)},
        ],
      },
      {
        // #472 W wing
        s: [7.45, 13.80],
        bands: [[2.15, C.plinth], [99, C.brick]],
        wins: [
          ...[9.15, 11.80].map(s => ({s, w: 1.40, y: [0.35, 1.65] as [number, number], o: SASH(2)})),
          ...[9.15, 11.80].map(s => ({s, w: 1.45, y: [2.60, 6.20] as [number, number], o: SASH(2)})),
          ...[9.15, 11.80].map(s => ({s, w: 1.40, y: [7.25, 10.15] as [number, number], o: SASH(2)})),
          ...[9.15, 11.80].map(s => ({s, w: 1.35, y: [11.15, 13.35] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #472 center door bay
        s: [13.80, 15.95],
        bands: [[99, C.brick]],
        wins: [
          {s: 14.88, w: 1.65, y: [2.15, 5.15], o: DOOR(C.dark)},
          {s: 14.88, w: 1.55, y: [5.30, 6.45], o: SASH(2)},
          {s: 14.88, w: 1.40, y: [7.25, 10.15], o: SASH(2)},
          {s: 14.88, w: 1.35, y: [11.15, 13.35], o: SASH(2)},
        ],
      },
      {
        // #472 E wing
        s: [15.95, 22.31],
        bands: [[2.15, C.plinth], [99, C.brick]],
        wins: [
          ...[17.95, 20.60].map(s => ({s, w: 1.40, y: [0.35, 1.65] as [number, number], o: SASH(2)})),
          ...[17.95, 20.60].map(s => ({s, w: 1.45, y: [2.60, 6.20] as [number, number], o: SASH(2)})),
          ...[17.95, 20.60].map(s => ({s, w: 1.40, y: [7.25, 10.15] as [number, number], o: SASH(2)})),
          ...[17.95, 20.60].map(s => ({s, w: 1.35, y: [11.15, 13.35] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #470 (p=2, 14.89m, yt=16.84..17.39)
        s: [22.31, 37.20],
        bands: [[3.25, C.plinth], [99, C.brick]],
        wins: [
          ...[24.10, 26.85, 32.65, 35.40].map(s => ({s, w: 1.35, y: [0.40, 2.75] as [number, number], o: SASH(2)})),
          {s: 29.75, w: 1.65, y: [0.25, 3.05], o: DOOR(C.dark)},
          ...[24.10, 26.85, 29.75, 32.65, 35.40].map(s => ({s, w: 1.45, y: [4.00, 7.65] as [number, number], o: SASH(2)})),
          ...[24.10, 26.85, 29.75, 32.65, 35.40].map(s => ({s, w: 1.40, y: [8.85, 11.80] as [number, number], o: SASH(2)})),
          ...[24.10, 26.85, 29.75, 32.65, 35.40].map(s => ({s, w: 1.35, y: [12.90, 14.85] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #468 W wing
        s: [37.20, 43.35],
        bands: [[2.15, C.plinth], [99, C.stone]],
        wins: [
          ...[38.95, 41.60].map(s => ({s, w: 1.40, y: [0.35, 1.65] as [number, number], o: SASH(2)})),
          ...[38.95, 41.60].map(s => ({s, w: 1.50, y: [2.65, 6.25] as [number, number], o: SASH(2)})),
          ...[38.95, 41.60].map(s => ({s, w: 1.45, y: [7.30, 10.30] as [number, number], o: SASH(2)})),
          ...[38.95, 41.60].map(s => ({s, w: 1.40, y: [11.35, 13.65] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #468 center door bay
        s: [43.35, 45.65],
        bands: [[99, C.stone]],
        wins: [
          {s: 44.50, w: 1.75, y: [1.95, 5.45], o: DOOR(C.dark)},
          {s: 44.50, w: 1.45, y: [7.30, 10.30], o: SASH(2)},
          {s: 44.50, w: 1.40, y: [11.35, 13.65], o: SASH(2)},
        ],
      },
      {
        // #468 E wing
        s: [45.65, 51.83],
        bands: [[2.15, C.plinth], [99, C.stone]],
        wins: [
          ...[47.40, 50.05].map(s => ({s, w: 1.40, y: [0.35, 1.65] as [number, number], o: SASH(2)})),
          ...[47.40, 50.05].map(s => ({s, w: 1.50, y: [2.65, 6.25] as [number, number], o: SASH(2)})),
          ...[47.40, 50.05].map(s => ({s, w: 1.45, y: [7.30, 10.30] as [number, number], o: SASH(2)})),
          ...[47.40, 50.05].map(s => ({s, w: 1.40, y: [11.35, 13.65] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #466 (p=0, bays aligned inside 54.34..59.05, 60.06..66.11, 66.66..72.20 seams)
        s: [54.34, 72.20],
        bands: [[3.75, C.plinth], [99, C.stone]],
        wins: [
          ...[55.65, 57.75, 61.45, 64.55, 68.10, 70.65].map(s => ({s, w: 1.35, y: [0.65, 3.15] as [number, number], o: SASH(2)})),
          ...[55.65, 57.75, 61.45, 64.55, 68.10, 70.65].map(s => ({s, w: 1.40, y: [4.45, 8.20] as [number, number], o: SASH(2)})),
          ...[55.65, 57.75, 61.45, 64.55, 68.10, 70.65].map(s => ({s, w: 1.35, y: [9.40, 12.60] as [number, number], o: SASH(2)})),
          ...[55.65, 57.75, 61.45, 64.55, 68.10, 70.65].map(s => ({s, w: 1.30, y: [13.75, 15.85] as [number, number], o: SASH(2)})),
        ],
      },
    ],
    extra: (tools, F) => {
      // #474 stoop + flanking pilasters & lintel + cornice
      drawStoop(tools, F, 3.72, 2.15, 2.25, 1.45, true);
      for (const ds of [-1.05, 1.05]) slab(tools, F.f, 3.72 + ds, 2.25, 0.32, 3.45, 0.24, C.stone);
      slab(tools, F.f, 3.72, 5.65, 2.45, 0.32, 0.26, C.stone);
      drawCornice(tools, F, 0, 7.45, 17.30, 18.20, C.stone, 5);
      // #472 double stoop + Ionic doorway + cornice
      drawStoop(tools, F, 14.88, 3.80, 2.15, 1.65, true);
      for (const ds of [-1.05, 1.05]) slab(tools, F.f, 14.88 + ds, 2.15, 0.34, 4.50, 0.28, C.stone);
      slab(tools, F.f, 14.88, 6.60, 2.55, 0.28, 0.35, C.stone);
      drawCornice(tools, F, 7.45, 22.31, 14.00, 14.90, C.stone, 10);
      // #470 pilasters at doorway + Juliet balcony guards + deep console cornice
      for (const ds of [-1.05, 1.05]) slab(tools, F.f, 29.75 + ds, 0, 0.32, 3.25, 0.26, C.stone);
      for (const bs of [24.10, 26.85, 29.75, 32.65, 35.40]) slab(tools, F.f, bs, 4.00, 1.55, 0.55, 0.14, C.dark);
      drawCornice(tools, F, 22.31, 37.20, 15.85, 16.80, C.stone, 12);
      // #468 stoop + cornice
      drawStoop(tools, F, 44.50, 3.30, 1.95, 1.55, true);
      drawCornice(tools, F, 37.20, 51.83, 14.65, 15.55, C.stone, 8);
      // #466 iron basement sill bars + sandstone dentil cornice + central pediment
      for (const gs of [55.75, 58.50, 61.25, 64.00, 66.75, 69.50]) {
        slab(tools, F.f, gs, 0.65, 1.45, 0.22, 0.14, C.dark);
      }
      drawCornice(tools, F, 54.34, 72.20, 16.40, 17.25, C.stone, 14);
      slab(tools, F.f, 62.60, 17.25, 10.60, 1.65, 0.30, C.stone);
    },
  };

  // Nieuwe Spiegelstraat 1 W return wing of #466 (split at 0..7.61 and 9.25..12.40 around setback niche)
  const fSpiegelW: Front = {
    tag: 'w03-299',
    a: [-2.72, -3.99],
    b: [-8.84, 6.87],
    n: norm2(-0.8782, -0.4783),
    ownEdge: true,
    segs: [
      {
        s: [0, 7.61],
        bands: [[3.75, C.plinth], [99, C.stone]],
        wins: [
          {s: 1.85, w: 1.45, y: [0.35, 3.25], o: DOOR(C.dark)},
          ...[4.25, 6.45].map(s => ({s, w: 1.45, y: [0.55, 3.25] as [number, number], o: SHOP(2)})),
          ...[1.85, 4.25, 6.45].map(s => ({s, w: 1.30, y: [4.45, 7.90] as [number, number], o: SASH(2)})),
          ...[1.85, 4.25, 6.45].map(s => ({s, w: 1.25, y: [9.10, 12.10] as [number, number], o: SASH(2)})),
          ...[1.85, 4.25, 6.45].map(s => ({s, w: 1.20, y: [13.20, 15.05] as [number, number], o: SASH(2)})),
        ],
      },
      {
        s: [9.25, 12.40],
        bands: [[3.75, C.plinth], [99, C.stone]],
        wins: [
          {s: 10.85, w: 1.45, y: [0.55, 3.25], o: SHOP(2)},
          {s: 10.85, w: 1.30, y: [4.45, 7.90], o: SASH(2)},
          {s: 10.85, w: 1.25, y: [9.10, 12.10], o: SASH(2)},
          {s: 10.85, w: 1.20, y: [13.20, 15.05], o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 7.61, 15.30, 15.90, C.stone, 5);
      drawCornice(tools, F, 9.25, 12.40, 15.30, 15.90, C.stone, 2);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || w.yb > 0.5 || w.len < 2.8 || w.yt < 8.0;

  const colorAtX = (cx: number) => (cx < 36.3 ? C.stone : C.brick);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const col = colorAtX(w.cx);
    const rows: Zone['rows'] = [
      {y: [2.2, 5.2], pitch: 2.9, w: 1.15, o: {...SASH(2), depth: 0.16}},
      {y: [6.4, 9.2], pitch: 2.9, w: 1.15, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 12.0) rows.push({y: [10.2, 12.4], pitch: 2.9, w: 1.05, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, col]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fHeren, fSpiegelW],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    wallFor: w => colorAtX(w.cx),
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
