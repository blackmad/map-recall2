import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './reguliersgracht-40-60-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Reguliersgracht 40-60 & Keizersgracht 712-714 corner canal ensemble (12 contiguous panden,
 * 8 Rijksmonumenten RM 2714-2715, 4928-4933, anchored at BAG 0363100012171024).
 *
 * Read from rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/reguliersgracht-40-60-brief.md & span crops:
 *  - Reguliersgracht W canal front (57.5 m, S->N from #60 at s=0 to K714 at s=57.5):
 *     * #60 & #58b (pand 11..10, s 0..7.72): brown and charcoal brick with curved white doorway hood & stone stoop;
 *     * #56-58 (pand 9, s 7.72..11.43): charcoal 3-bay with stone stoop & white cornice;
 *     * #54 (pand 8, s 11.43..15.15): red-brown brick with dark garage doors, projecting upper bay & neck gable;
 *     * #52 (pand 7, s 15.15..19.05): charcoal brick with white 4-bay ground shopframe & twin dormers;
 *     * #50 (pand 6, s 19.05..25.50): tall 1735 charcoal warehouse with white double shutters, pointed gable & hoist;
 *     * #48-#40 (pand 5..2, s 25.50..50.71) & K714 east flank (pand 0, s 50.71..57.48): brown and charcoal canal houses.
 *  - Keizersgracht 712-714 N return (7.6 m, E->W): paired 5-bay brown brick with central white doorways & dentil cornice.
 */
export function buildReguliersgracht4060(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fReg: Front = {
    tag: 'w01-88',
    a: [3.58, 55.39],
    b: [2.34, -2.07],
    n: norm2(0.9998, -0.0216),
    ownEdge: true,
    segs: [
      {
        s: [0, 3.93],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          ...[1.05, 2.85].flatMap(s => [[0.20, 1.05] as [number, number], RG, R1, R2].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      {
        s: [3.93, 7.72],
        bands: [[1.25, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 6.75, w: 0.85, y: [1.35, 3.85], o: DOOR(C.dark)},
          {s: 5.05, w: 0.85, y: RG, o: SASH(2)},
          ...[5.05, 6.75].flatMap(s => [R1, R2].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      {
        s: [7.72, 11.43],
        bands: [[1.25, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 8.65, w: 0.85, y: [1.35, 3.85], o: DOOR(C.dark)},
          {s: 10.45, w: 0.85, y: RG, o: SASH(2)},
          ...[8.65, 10.45].flatMap(s => [R1, R2].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      {
        s: [11.43, 15.15],
        bands: [[99, C.red]],
        wins: [
          {s: 13.30, w: 2.05, y: [0.25, 2.75], o: SHOP(2)},
          {s: 13.30, w: 1.95, y: [4.15, 6.45], o: SASH(3)},
          ...[12.35, 14.25].flatMap(s => [R2, R3].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      {
        s: [15.15, 19.05],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: [
          {s: 16.05, w: 0.85, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 17.85, w: 1.75, y: [0.35, 2.75], o: SHOP(3)},
          ...[16.15, 17.95].flatMap(s => [R1, R2].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
      {
        s: [19.05, 25.50],
        bands: [[1.25, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 20.15, w: 0.85, y: [0.15, 1.05], o: SASH(2)},
          {s: 22.30, w: 1.65, y: [1.35, 3.85], o: DOOR(C.stone)},
          {s: 24.40, w: 0.85, y: RG, o: SASH(2)},
          ...[22.30, 24.40].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
      {
        s: [25.50, 31.71],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 26.65, w: 0.85, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 29.45, w: 2.15, y: [0.25, 2.75], o: SHOP(3)},
          ...[26.85, 29.65].flatMap(s => [R1, R2].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      {
        s: [31.71, 38.05],
        bands: [[99, C.brick]],
        wins: [
          ...[33.10, 36.50].flatMap(s => [[0.45, 2.85] as [number, number], R1, R2].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
      {
        s: [38.05, 44.35],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 39.25, w: 0.90, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 42.35, w: 1.65, y: [0.45, 2.75], o: SASH(2)},
          ...[39.55, 42.65].flatMap(s => [R1, R2].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
      {
        s: [44.35, 57.48],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          ...[45.85, 49.15, 52.45, 55.75].flatMap(s => [RG, R1].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      // #60-#56 stoops & cornices (account for street curve d=+0.36 at s=0..+0.15 at s=15)
      drawStoop(tools, F, 6.75, 1.80, 1.20, 1.15);
      drawStoop(tools, F, 8.65, 1.80, 1.20, 1.15);
      slab(tools, F.f, 1.96, 9.55, 3.80, 0.55, 0.34, C.stone, 0.28);
      slab(tools, F.f, 9.55, 8.45, 3.55, 0.45, 0.34, C.stone, 0.20);
      // #54 projecting bay & neck gable (d=+0.15)
      slab(tools, F.f, 13.30, 3.80, 2.30, 0.45, 0.55, C.stone, 0.08);
      drawGableTrim(tools, F, 13.30, 11.40, 2.15, 13.70, C.stone, false);
      // #52 cornice & #50 white loading shutters + gable hoist (d=-0.03)
      drawCornice(tools, F, 15.15, 19.04, 10.65, 11.15, C.stone, 3);
      slab(tools, F.f, 22.30, 1.35, 1.75, 2.55, 0.16, C.stone, -0.05);
      slab(tools, F.f, 22.30, 17.55, 0.16, 0.16, 0.95, C.walnut, -0.05);
      // #48..K714 eaves cornices strictly below local yt (d=-0.07..-0.24)
      slab(tools, F.f, 28.60, 9.65, 6.00, 0.50, 0.34, C.stone, -0.15);
      slab(tools, F.f, 34.88, 11.45, 6.10, 0.55, 0.34, C.stone, -0.21);
      slab(tools, F.f, 41.20, 9.10, 6.00, 0.50, 0.34, C.stone, -0.27);
      slab(tools, F.f, 47.50, 9.15, 6.10, 0.55, 0.34, C.stone, -0.31);
      slab(tools, F.f, 54.10, 8.75, 6.40, 0.55, 0.34, C.stone, -0.30);
    },
  };

  const fKeiz: Front = {
    tag: 'w06-12',
    a: [2.12, -2.87],
    b: [-5.50, -2.79],
    n: norm2(-0.0113, -0.9999),
    ownEdge: true,
    segs: [
      {
        s: [0, 3.80],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 2.95, w: 0.85, y: [1.35, 3.85], o: DOOR(C.dark)},
          {s: 1.15, w: 0.95, y: RG, o: SASH(2)},
          ...[1.15, 2.95].flatMap(s => [R1, R2].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      {
        s: [3.80, 7.63],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 4.65, w: 0.85, y: [1.35, 3.85], o: DOOR(C.dark)},
          {s: 6.45, w: 0.95, y: RG, o: SASH(2)},
          ...[4.65, 6.45].flatMap(s => [R1, R2].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      // K714 recessed d=-0.44, K712 projecting d=+0.41
      slab(tools, F.f, 1.90, 9.10, 3.55, 0.55, 0.34, C.stone, -0.50);
      slab(tools, F.f, 5.75, 8.70, 3.55, 0.55, 0.34, C.stone, 0.34);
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
    fronts: [fReg, fKeiz],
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
