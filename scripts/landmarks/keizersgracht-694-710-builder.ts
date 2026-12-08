import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, longBand, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './keizersgracht-694-710-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Keizersgracht 694-710 canal row (8 contiguous Rijksmonumenten RM 2705-2713 anchored at
 * BAG 0363100012167486).
 *
 * Read from rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/keizersgracht-694-710-brief.md & span crops:
 *  - Keizersgracht S canal front (66.9 m, E->W from #710 at s=0 to #694 at s=66.9):
 *     * #710 (pand 7, s 0..5.82): brown 3-bay spout/neck gable with cream ashlar ground plinth & oval oculi;
 *     * #708 (pand 6, s 5.82..13.11): dark charcoal 3-bay with classical doorway, oculi & sandstone neck gable;
 *     * #706 (pand 5, s 13.11..27.99): wide 6-bay brown-brick facade with grey plinth, cornice & attic balustrade;
 *     * #704 & #702 (pand 4 & 3, s 27.99..42.83): twin 3-bay brown-brick houses with right stoops & sandstone neck gables;
 *     * #698-700 (pand 2, s 42.83..57.68): wide brown-brick 6-bay house with grey stone ground plinth & deep cornice;
 *     * #696 (pand 1, s 57.68..63.38): brown 3-bay house with white cornice & right stoop;
 *     * #694 (pand 0, s 63.38..66.92): narrow dark charcoal 2-bay house with white cornice & dormer.
 */
export function buildKeizersgracht694710(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fCanal: Front = {
    tag: 'w01-13',
    a: [66.19, 4.38],
    b: [0.94, -10.48],
    n: norm2(0.2221, -0.9750),
    ownEdge: true,
    segs: [
      {
        s: [0, 5.82],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 0.98, w: 0.85, y: [0.20, 2.75], o: DOOR(C.dark)},
          ...[2.91, 4.82].map(s => ({s, w: 0.85, y: [0.65, 2.70] as [number, number], o: SASH(2)})),
          ...[0.98, 2.91, 4.82].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      {
        s: [5.82, 13.11],
        bands: [[1.30, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 7.05, w: 0.90, y: [0.15, 1.12], o: DOOR(C.dark)},
          ...[9.46, 11.85].map(s => ({s, w: 0.88, y: [0.15, 1.05] as [number, number], o: SASH(2)})),
          {s: 7.05, w: 0.95, y: [1.45, 4.05], o: DOOR(C.dark)},
          ...[9.46, 11.85].map(s => ({s, w: 0.95, y: RG, o: SASH(2)})),
          ...[7.05, 9.46, 11.85].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      {
        s: [13.11, 27.99],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          ...[14.40, 16.90, 19.40, 21.85, 24.35, 26.75].flatMap(s => [
            {s, w: 0.95, y: [0.20, 1.05] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: RG, o: SASH(2)},
            {s, w: 1.00, y: R1, o: SASH(2)},
            {s, w: 0.95, y: R2, o: SASH(2)},
          ]),
        ],
      },
      {
        s: [27.99, 35.40],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 34.15, w: 0.90, y: [0.15, 1.12], o: DOOR(C.dark)},
          ...[29.25, 31.70].map(s => ({s, w: 0.90, y: [0.15, 1.05] as [number, number], o: SASH(2)})),
          {s: 34.15, w: 0.95, y: [1.40, 4.05], o: DOOR(C.dark)},
          ...[29.25, 31.70].map(s => ({s, w: 0.95, y: RG, o: SASH(2)})),
          ...[29.25, 31.70, 34.15].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      {
        s: [35.40, 42.83],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 41.55, w: 0.90, y: [0.15, 1.12], o: DOOR(C.dark)},
          ...[36.65, 39.10].map(s => ({s, w: 0.90, y: [0.15, 1.05] as [number, number], o: SASH(2)})),
          {s: 41.55, w: 0.95, y: [1.40, 4.05], o: DOOR(C.dark)},
          ...[36.65, 39.10].map(s => ({s, w: 0.95, y: RG, o: SASH(2)})),
          ...[36.65, 39.10, 41.55].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      {
        s: [42.83, 57.68],
        bands: [[3.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 49.40, w: 0.95, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...[44.20, 46.80, 52.00, 54.45, 56.60].map(s => ({s, w: 0.95, y: [0.65, 2.75] as [number, number], o: SASH(2)})),
          ...[44.20, 46.80, 49.40, 52.00, 54.45, 56.60].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      {
        s: [57.68, 63.38],
        bands: [[1.30, C.plinth], [99, C.brick]],
        wins: [
          {s: 62.30, w: 0.85, y: [0.15, 1.10], o: DOOR(C.dark)},
          ...[58.75, 60.53].map(s => ({s, w: 0.85, y: [0.15, 1.05] as [number, number], o: SASH(2)})),
          ...[58.75, 60.53, 62.30].flatMap(s => [RG, R1, R2].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      {
        s: [63.38, 66.92],
        bands: [[1.25, C.plinth], [99, C.charcoal]],
        wins: [
          ...[64.35, 65.95].flatMap(s => [[0.15, 1.05] as [number, number], RG, R1, R2].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      // #710 gable + oculi + hoist + stoop
      drawStoop(tools, F, 0.98, 1.80, 1.25, 1.20);
      drawGableTrim(tools, F, 2.91, 12.80, 2.55, 17.35, C.stone);
      // #708 classical doorway + sandstone neck gable + twin oculi
      drawStoop(tools, F, 7.05, 1.95, 1.25, 1.25);
      slab(tools, F.f, 7.05, 4.05, 1.40, 0.35, 0.28, C.stone, -0.18);
      drawGableTrim(tools, F, 9.46, 12.75, 2.65, 18.55, C.stone);
      // #706 stringcourses, dentil cornice & attic balustrade
      longBand(tools, F, 13.15, 27.95, 6.80, 7.05, 0.14, C.stone);
      longBand(tools, F, 13.15, 27.95, 9.60, 9.85, 0.14, C.stone);
      drawCornice(tools, F, 13.11, 27.99, 12.40, 13.20, C.stone, 8);
      longBand(tools, F, 23.24, 24.68, 15.10, 15.95, 0.24, C.stone);
      // #704 & #702 sandstone neck gables + stoops
      drawStoop(tools, F, 34.15, 1.95, 1.25, 1.25);
      drawGableTrim(tools, F, 31.70, 13.40, 2.65, 19.35, C.stone);
      drawStoop(tools, F, 41.55, 1.95, 1.25, 1.25);
      drawGableTrim(tools, F, 39.10, 13.60, 2.65, 19.45, C.stone);
      // #698-700 cornice + #696 & #694 cornices & dormers
      drawCornice(tools, F, 42.83, 57.68, 13.25, 14.05, C.stone, 8);
      drawStoop(tools, F, 62.30, 1.85, 1.25, 1.25);
      drawCornice(tools, F, 57.68, 63.38, 10.65, 11.30, C.stone, 4);
      drawCornice(tools, F, 63.38, 66.92, 10.45, 11.00, C.stone, 3);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: RG, pitch: 2.6, w: 0.95, o: {...SASH(2), depth: 0.16}},
      {y: R1, pitch: 2.6, w: 0.95, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.6, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal],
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
