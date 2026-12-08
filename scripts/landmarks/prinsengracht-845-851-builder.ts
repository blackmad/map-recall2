import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './prinsengracht-845-851-footprints.json';
import {C, DOOR, drawCornice, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Prinsengracht 845-851 (4 canal houses 1710-1730, GM 4425-4428).
 *
 * Read from Gemeente Amsterdam panoramas (w01-102, w02-283, w03-193, w04-283 2024-2025):
 *  - #845 (pand 0, W s=0..5.05, stepTop=9.84 yt=14.24): 3-bay dark charcoal brick (C.charcoal) over pale
 *    blue-grey souterrain plinth (C.plinth, 0..2.35m) with left black door, lantern & twin basement windows,
 *    cornice & neck gable with hoist.
 *  - #847 (pand 1, s=5.05..10.15, stepTop=9.84 yt=14.45): 3-bay brown brick (C.brick) over grey souterrain
 *    plinth, left stone stoop + tall door, twin upper tiers & stepped white cornice/neck gable.
 *  - #849 (pand 2, s=10.15..15.30, stepTop=9.76 yt=14.38): 3-bay brown brick (C.brick) over grey souterrain,
 *    central stone stoop + dark carved door & gold wreath medallion, stepped white cornice/neck gable.
 *  - #851 (pand 3, E s=15.30..21.50, stepTop=12.43..13.62): 3-bay brown brick (C.brick) with arched radial
 *    fanlight doorway + stone stoop, green shutters at outer sashes & raised white cornice.
 */
export function buildPrinsengracht845851(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  const fCanal: Front = {
    tag: 'w03-193',
    a: [-9.53, 17.71],
    b: [11.31, 22.67],
    n: norm2(-0.2256, 0.9742),
    ownEdge: true,
    segs: [
      {
        // #845 (p=0, stepTop=9.84)
        s: [0, 5.05],
        bands: [[2.45, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 0.95, w: 0.95, y: [0.20, 2.25], o: {...DOOR(C.dark), bars: [1.75]}},
          {s: 2.55, w: 0.90, y: [0.55, 1.95], o: SASH(2)},
          {s: 4.10, w: 0.90, y: [0.55, 1.95], o: SASH(2)},
          ...[0.95, 2.55, 4.10].map(s => ({s, w: 0.95, y: [2.95, 5.65] as [number, number], o: SASH(2)})),
          ...[0.95, 2.55, 4.10].map(s => ({s, w: 0.95, y: [6.45, 8.65] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #847 door sub-seg
        s: [5.05, 6.80],
        bands: [[99, C.brick]],
        wins: [
          {s: 6.05, w: 0.95, y: [1.30, 4.10], o: DOOR(C.dark)},
          {s: 6.05, w: 0.95, y: [6.00, 8.65], o: SASH(2)},
        ],
      },
      {
        // #847 E bays
        s: [6.80, 10.15],
        bands: [[2.15, C.plinth], [99, C.brick]],
        wins: [
          ...[7.60, 9.15].map(s => ({s, w: 0.95, y: [2.45, 5.10] as [number, number], o: SASH(2)})),
          ...[7.60, 9.15].map(s => ({s, w: 0.90, y: [0.35, 1.55] as [number, number], o: SASH(2)})),
          ...[7.60, 9.15].map(s => ({s, w: 0.95, y: [6.00, 8.65] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #849 W bay
        s: [10.15, 11.95],
        bands: [[2.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 11.15, w: 0.95, y: [2.45, 5.15], o: SASH(2)},
          {s: 11.15, w: 0.90, y: [0.35, 1.55], o: SASH(2)},
          {s: 11.15, w: 0.95, y: [6.05, 8.60], o: SASH(2)},
        ],
      },
      {
        // #849 center door sub-seg
        s: [11.95, 13.50],
        bands: [[99, C.brick]],
        wins: [
          {s: 12.72, w: 1.00, y: [1.45, 4.35], o: DOOR(C.dark)},
          {s: 12.72, w: 0.95, y: [6.05, 8.60], o: SASH(2)},
        ],
      },
      {
        // #849 E bay
        s: [13.50, 15.30],
        bands: [[2.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 14.30, w: 0.95, y: [2.45, 5.15], o: SASH(2)},
          {s: 14.30, w: 0.90, y: [0.35, 1.55], o: SASH(2)},
          {s: 14.30, w: 0.95, y: [6.05, 8.60], o: SASH(2)},
        ],
      },
      {
        // #851 W bay (inside 16.05..19.05)
        s: [15.30, 17.55],
        bands: [[1.95, C.plinth], [99, C.brick]],
        wins: [
          {s: 16.80, w: 0.90, y: [2.35, 5.10], o: SASH(2)},
          {s: 16.80, w: 0.85, y: [0.35, 1.55], o: SASH(2)},
          {s: 16.80, w: 0.90, y: [6.05, 8.65], o: SASH(2)},
          {s: 16.80, w: 0.85, y: [9.45, 11.35], o: SASH(2)},
        ],
      },
      {
        // #851 center door sub-seg (inside 16.05..19.05)
        s: [17.55, 19.05],
        bands: [[99, C.brick]],
        wins: [
          {s: 18.30, w: 1.00, y: [1.35, 4.25], o: DOOR(C.dark)},
          {s: 18.30, w: 0.90, y: [6.05, 8.65], o: SASH(2)},
          {s: 18.30, w: 0.85, y: [9.45, 11.35], o: SASH(2)},
        ],
      },
      {
        // #851 E bay (inside 19.05..21.35)
        s: [19.05, 21.50],
        bands: [[1.95, C.plinth], [99, C.brick]],
        wins: [
          {s: 20.15, w: 0.95, y: [2.35, 5.10], o: SASH(2)},
          {s: 20.15, w: 0.90, y: [0.35, 1.55], o: SASH(2)},
          {s: 20.15, w: 0.95, y: [6.05, 8.65], o: SASH(2)},
          {s: 20.15, w: 0.90, y: [9.45, 11.35], o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      // #845 lantern & cornice
      slab(tools, F.f, 1.70, 2.15, 0.22, 0.35, 0.30, C.dark);
      drawCornice(tools, F, 0, 5.05, 9.20, 9.80, C.stone, 4);
      // #847 stoop + cornice
      drawStoop(tools, F, 6.05, 1.75, 1.25, 1.15, true);
      drawCornice(tools, F, 5.05, 10.15, 9.20, 9.80, C.stone, 4);
      // #849 central stoop + pediment/door hood + gold wreath crest + cornice
      drawStoop(tools, F, 12.72, 1.85, 1.40, 1.25, true);
      slab(tools, F.f, 12.72, 4.40, 1.45, 0.25, 0.22, C.stone);
      slab(tools, F.f, 12.72, 3.85, 0.32, 0.32, 0.14, C.tile);
      drawCornice(tools, F, 10.15, 15.30, 9.15, 9.75, C.stone, 4);
      // #851 stoop + fanlight hood + shutters + cornice
      drawStoop(tools, F, 18.30, 1.75, 1.30, 1.20, true);
      slab(tools, F.f, 18.30, 4.30, 1.45, 0.30, 0.22, C.stone);
      drawCornice(tools, F, 16.05, 21.50, 11.75, 12.40, C.stone, 5);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) => {
    if (w.n[0] < -0.5 && w.cx < -6.5) return true; // party wall abutting #843
    if (w.n[0] > 0.5 && w.cx > 11.0) return true; // party wall abutting #853
    return isBlockedAlongWall(src.surfaces, w) || w.yb > 0.5 || w.len < 2.8 || w.yt < 5.0;
  };

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const isWest = w.cx < -4.5;
    const rows: Zone['rows'] = [
      {y: [0.8, 3.0], pitch: 2.7, w: 1.00, o: {...SASH(2), depth: 0.16}},
      {y: [3.8, 6.2], pitch: 2.7, w: 1.00, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 9.6) rows.push({y: [7.0, 9.0], pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, isWest ? C.charcoal : C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    wallFor: w => (w.cx < -4.5 ? C.charcoal : C.brick),
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
