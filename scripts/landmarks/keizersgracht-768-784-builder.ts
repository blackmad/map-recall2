import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, longBand, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './keizersgracht-768-784-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Keizersgracht 768-784 canal row (9 contiguous Rijksmonumenten RM 2738-2746 anchored at
 * BAG 0363100012178798).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/keizersgracht-768-784-brief.md & span crops:
 *  - Keizersgracht S canal front (44.2 m, E->W from #784 at s=0 to #768 at s=44.2):
 *     * #784 (pand 8, s 0..5.88): 3-bay brown-grey brick house with ashlar souterrain plinth &
 *       sandstone scrolled neck/bell gable;
 *     * #782 (pand 7, s 5.88..11.84): 3-bay dark charcoal brick house with smooth plinth,
 *       Juliet rail at 2nd floor center & sandstone neck/bell gable;
 *     * #780 (pand 6, s 11.84..17.78): 3-bay dark charcoal house with projecting white classical
 *       pedimented doorway & circular spoked fanlight over high stone stoop + bell gable;
 *     * #778 (pand 5, s 17.78..23.71): 3-bay dark charcoal house with grey plinth & bell gable;
 *     * #776 (pand 4, s 23.71..27.35): 2-bay dark charcoal house with white plinth & 4-console
 *       white cornice + arched dormer;
 *     * #774 (pand 3, s 27.35..31.01): 2-bay brown brick house with white plinth & 4-console
 *       white cornice + arched dormer;
 *     * #772 (pand 2, s 31.01..35.15): 2-bay red-brown brick house with grey plinth & dentil cornice;
 *     * #770 (pand 1, s 35.15..38.90): 2-bay brown brick house with grey plinth & white cornice;
 *     * #768 (pand 0, s 39.47..44.24): 2-bay brown brick house with white cornice & attic dormer.
 */
export function buildKeizersgracht768784(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc);

  const fCanal: Front = {
    tag: 'w02-343',
    a: [38.70, -17.08],
    b: [-3.61, -4.15],
    n: norm2(-0.2924, -0.9563),
    ownEdge: true,
    segs: [
      // #784 (pand 8, s 0..5.88)
      {
        s: [0, 5.88],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 0.98, w: 0.85, y: [0.15, 1.10], o: DOOR(C.dark)},
          ...[2.94, 4.90].map(s => ({s, w: 0.85, y: [0.15, 1.05] as [number, number], o: SASH(2)})),
          ...[0.98, 2.94, 4.90].flatMap(s => [RG, R1, R2, R3].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      // #782 (pand 7, s 5.88..11.84)
      {
        s: [5.88, 11.84],
        bands: [[1.20, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 10.85, w: 0.85, y: [0.15, 1.10], o: DOOR(C.dark)},
          ...[6.88, 8.86].map(s => ({s, w: 0.85, y: [0.15, 1.05] as [number, number], o: SASH(2)})),
          ...[6.88, 8.86, 10.85].flatMap(s => [RG, R1, R2, R3].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      // #780 (pand 6, s 11.84..17.78)
      {
        s: [11.84, 17.78],
        bands: [[1.25, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 12.90, w: 0.90, y: [0.15, 1.12], o: DOOR(C.dark)},
          ...[14.85, 16.75].map(s => ({s, w: 0.85, y: [0.15, 1.05] as [number, number], o: SASH(2)})),
          {s: 12.90, w: 0.95, y: [1.45, 4.10], o: DOOR(C.dark)},
          ...[14.85, 16.75].map(s => ({s, w: 0.90, y: RG, o: SASH(2)})),
          ...[12.90, 14.85, 16.75].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      // #778 (pand 5, s 17.78..23.71)
      {
        s: [17.78, 23.71],
        bands: [[1.25, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 22.65, w: 0.85, y: [0.15, 1.10], o: DOOR(C.dark)},
          ...[18.85, 20.75].map(s => ({s, w: 0.85, y: [0.15, 1.05] as [number, number], o: SASH(2)})),
          ...[18.85, 20.75, 22.65].flatMap(s => [RG, R1, R2, R3].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      // #776 (pand 4, s 23.71..27.35)
      {
        s: [23.71, 27.35],
        bands: [[1.20, C.stone], [99, C.charcoal]],
        wins: [
          {s: 24.65, w: 0.85, y: [0.15, 1.10], o: DOOR(C.dark)},
          {s: 26.40, w: 0.85, y: [0.15, 1.05], o: SASH(2)},
          ...[24.65, 26.40].flatMap(s => [RG, R1, R2].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      // #774 (pand 3, s 27.35..31.01)
      {
        s: [27.35, 31.01],
        bands: [[1.20, C.stone], [99, C.brick]],
        wins: [
          {s: 28.25, w: 0.85, y: [0.15, 1.05], o: SASH(2)},
          {s: 30.05, w: 0.85, y: [0.15, 1.10], o: DOOR(C.dark)},
          ...[28.25, 30.05].flatMap(s => [RG, R1, R2].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      // #772 (pand 2, s 31.01..35.15)
      {
        s: [31.01, 35.15],
        bands: [[1.20, C.plinth], [99, C.red]],
        wins: [
          {s: 32.10, w: 0.88, y: [0.15, 1.10], o: DOOR(C.dark)},
          {s: 34.05, w: 0.88, y: [0.15, 1.05], o: SASH(2)},
          ...[32.10, 34.05].flatMap(s => [RG, R1, R2, R3].map(y => ({s, w: 0.88, y, o: SASH(2)}))),
        ],
      },
      // #770 (pand 1, s 35.15..38.90)
      {
        s: [35.15, 38.90],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          ...[36.15, 37.90].flatMap(s => [[0.15, 1.05] as [number, number], RG, R1, R2].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      // #768 (pand 0, s 39.47..44.24)
      {
        s: [39.47, 44.24],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          ...[40.65, 42.95].flatMap(s => [[0.15, 1.05] as [number, number], RG, R1, R2, R3].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      // #784..#778 sandstone neck/bell gable scrolls, loft windows & hoist beams
      for (const [sg, yb, yp] of [[2.94, 13.75, 17.85], [8.86, 13.55, 17.75], [14.85, 13.55, 17.75], [20.75, 13.55, 17.65]] as const) {
        drawGableTrim(tools, F, sg, yb, 2.55, yp, C.stone);
      }
      // #782 Juliet balcony rail on 2nd floor center
      slab(tools, F.f, 8.86, 7.45, 0.95, 0.55, 0.08, C.walnut, 0.05);
      // #780 grand stone stoop + classical pedimented white doorway surround
      drawStoop(tools, F, 12.90, 2.25, 1.35, 1.35);
      slab(tools, F.f, 12.90, 4.10, 1.45, 0.42, 0.34, C.stone, -0.22);
      slab(tools, F.f, 12.22, 1.45, 0.20, 2.75, 0.24, C.stone, -0.18);
      slab(tools, F.f, 13.58, 1.45, 0.20, 2.75, 0.24, C.stone, -0.18);
      // #776 & #774 deep 4-console white cornices & arched dormers
      drawCornice(tools, F, 23.71, 27.35, 11.75, 12.75, C.stone, 4);
      drawCornice(tools, F, 27.35, 31.01, 11.75, 12.75, C.stone, 4);
      slab(tools, F.f, 25.50, 13.10, 1.25, 1.15, 0.55, C.stone, -0.45);
      slab(tools, F.f, 29.15, 13.10, 1.25, 1.15, 0.55, C.stone, -0.45);
      // #772, #770, #768 crowning cornices
      drawCornice(tools, F, 31.01, 35.15, 13.85, 14.65, C.stone, 5);
      drawCornice(tools, F, 35.15, 38.90, 12.40, 13.20, C.stone, 4);
      drawCornice(tools, F, 39.47, 44.24, 14.30, 15.10, C.stone, 4);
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
