import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, longBand, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './keizersgracht-786-804-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Keizersgracht 786-804 canal row (10 contiguous panden, 9 Rijksmonumenten RM 2747-2755 +
 * Gemeentelijk Monument 208012 Melkinrichting Plancius, anchored at BAG 0363100012178133).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/keizersgracht-786-804-brief.md & span crops:
 *  - Keizersgracht S canal front (65.3 m, E->W from #804 at s=0 to #786 at s=65.3):
 *     * #804 (pand 9, s 0..14.90): 5-bay brown-brick patrician mansion with symmetrical twin
 *       curved stone stair stoop, wrought-iron railings, white classical doorway portico + circular
 *       fanlight, and deep white bracketed cornice;
 *     * #802 (pand 8, s 15.34..24.74): Melkinrichting & Roomboterfabriek "Plancius" (1895) in
 *       red-brown brick with banded stone arches, twin carriage doors, dark sign fascia, carved
 *       stone console frieze & overhanging white eaves gallery;
 *     * #800 (pand 7, s 25.19..29.86): 2-bay white-plastered house with smooth stone plinth &
 *       bracketed cornice;
 *     * #798 & #796 (pand 6 & 5, s 29.85..37.12): 2-bay brown-brick house with stone stoop beside
 *       lower 2-bay house;
 *     * #794 (pand 4, s 37.12..44.41): 3-bay brown-brick house with twin sandstone oval oculi &
 *       scrolled bell gable;
 *     * #792 (pand 3, s 44.41..49.38): 3-bay white-plastered house with deep white cornice;
 *     * #790 (pand 2, s 49.38..54.32): 3-bay brown-brick house with diamond-paneled ashlar plinth,
 *       twin sandstone oval oculi & scrolled bell gable;
 *     * #788 (pand 1, s 54.32..59.29): 3-bay dark charcoal brick house with stone stoop, diamond
 *       transom, twin sandstone oval oculi & bell gable;
 *     * #786 (pand 0, s 59.29..65.32): 3-bay brown-brick house with ashlar souterrain plinth &
 *       sandstone scrolled bell gable.
 */
export function buildKeizersgracht786804(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fCanal: Front = {
    tag: 'w02-343',
    a: [54.91, -35.35],
    b: [-7.55, -16.25],
    n: norm2(-0.2924, -0.9563),
    ownEdge: true,
    segs: [
      // #804 (pand 9, s 0..14.90)
      {
        s: [0, 14.90],
        bands: [[1.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 7.45, w: 1.05, y: [0.15, 1.65], o: DOOR(C.dark)},
          ...[1.65, 4.55, 10.35, 13.25].map(s => ({s, w: 1.35, y: [0.25, 1.50] as [number, number], o: SASH(2)})),
          {s: 7.45, w: 1.45, y: [2.10, 5.20], o: DOOR(C.dark)},
          ...[1.65, 4.55, 10.35, 13.25].map(s => ({s, w: 1.35, y: [2.15, 5.15] as [number, number], o: SASH(2)})),
          ...[1.65, 4.55, 7.45, 10.35, 13.25].flatMap(s => [
            {s, w: 1.30, y: [6.25, 9.25] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [10.35, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #802 Plancius (pand 8, s 15.34..24.74; wall pieces 15.34..16.86, 17.19..19.88, 20.20..22.88, 23.21..24.74)
      {
        s: [15.34, 24.74],
        bands: [[0.55, C.plinth], [99, C.red]],
        wins: [
          {s: 16.10, w: 0.85, y: [0.65, 2.65], o: DOOR(C.dark)},
          {s: 16.10, w: 0.85, y: [3.65, 5.45], o: SASH(2)},
          {s: 18.54, w: 1.85, y: [0.65, 2.65], o: DOOR(C.dark)},
          {s: 18.54, w: 1.85, y: [3.65, 5.85], o: SHOP(2)},
          {s: 21.54, w: 1.85, y: [0.65, 2.65], o: DOOR(C.dark)},
          {s: 21.54, w: 1.85, y: [3.65, 5.85], o: SHOP(2)},
          {s: 23.98, w: 0.85, y: [0.65, 2.65], o: DOOR(C.dark)},
          {s: 23.98, w: 0.85, y: [3.65, 5.45], o: SASH(2)},
          ...[16.10, 18.54, 21.54, 23.98].flatMap(s => [
            {s, w: 0.90, y: [7.45, 9.85] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [10.45, 11.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #800 white-plastered 2-bay (pand 7, s 25.19..29.86)
      {
        s: [25.19, 29.86],
        bands: [[1.35, C.plinth], [99, C.stone]],
        wins: [
          {s: 26.40, w: 1.00, y: [0.15, 1.25], o: DOOR(C.dark)},
          {s: 28.60, w: 1.00, y: [0.15, 1.20], o: SASH(2)},
          ...[26.40, 28.60].flatMap(s => [
            {s, w: 1.15, y: [1.55, 4.45] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [5.25, 7.85] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [8.65, 11.05] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [11.85, 13.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #798 (pand 6, s 29.85..33.45)
      {
        s: [29.85, 33.45],
        bands: [[1.30, C.plinth], [99, C.brick]],
        wins: [
          {s: 30.80, w: 0.88, y: [1.45, 4.10], o: DOOR(C.dark)},
          {s: 32.50, w: 0.92, y: [1.45, 3.85], o: SASH(2)},
          ...[30.80, 32.50].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.88, y, o: SASH(2)}))),
        ],
      },
      // #796 (pand 5, s 33.45..37.12)
      {
        s: [33.45, 37.12],
        bands: [[1.30, C.plinth], [99, C.brick]],
        wins: [
          ...[34.45, 36.15].flatMap(s => [RG, R1, R2].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
      // #794 3-bay brown with oculi & bell gable (pand 4, s 37.12..44.41)
      {
        s: [37.12, 44.41],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 42.95, w: 1.05, y: [0.15, 1.25], o: DOOR(C.dark)},
          ...[38.60, 40.75].map(s => ({s, w: 1.05, y: [0.15, 1.15] as [number, number], o: SASH(2)})),
          ...[38.60, 40.75, 42.95].flatMap(s => [
            {s, w: 1.15, y: [1.55, 4.45] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [5.25, 7.85] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [8.65, 10.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #792 white 3-bay (pand 3, s 44.41..49.38)
      {
        s: [44.41, 49.38],
        bands: [[1.35, C.plinth], [99, C.stone]],
        wins: [
          {s: 45.30, w: 0.90, y: [0.15, 1.25], o: DOOR(C.dark)},
          ...[46.90, 48.50].map(s => ({s, w: 0.90, y: [0.15, 1.15] as [number, number], o: SASH(2)})),
          ...[45.30, 46.90, 48.50].flatMap(s => [
            RG, R1, R2, R3, [12.45, 14.15] as [number, number],
          ].map(y => ({s, w: 0.88, y, o: SASH(2)}))),
        ],
      },
      // #790 brown with diamond ashlar plinth & oculi (pand 2, s 49.38..54.32)
      {
        s: [49.38, 54.32],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 53.35, w: 0.90, y: [0.15, 1.25], o: DOOR(C.dark)},
          ...[50.35, 51.85].map(s => ({s, w: 0.90, y: [0.15, 1.15] as [number, number], o: SASH(2)})),
          ...[50.35, 51.85, 53.35].flatMap(s => [RG, R1, R2, R3].map(y => ({s, w: 0.88, y, o: SASH(2)}))),
        ],
      },
      // #788 charcoal with stone stoop & oculi (pand 1, s 54.32..59.29)
      {
        s: [54.32, 59.29],
        bands: [[1.20, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 55.25, w: 0.95, y: [1.35, 3.95], o: DOOR(C.dark)},
          ...[56.80, 58.35].map(s => ({s, w: 0.90, y: RG, o: SASH(2)})),
          ...[55.25, 56.80, 58.35].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.88, y, o: SASH(2)}))),
        ],
      },
      // #786 brown with ashlar plinth & scrolled bell gable (pand 0, s 59.29..65.32)
      {
        s: [59.29, 65.32],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 64.25, w: 0.95, y: [0.15, 1.25], o: DOOR(C.dark)},
          ...[60.35, 62.30].map(s => ({s, w: 0.95, y: [0.15, 1.15] as [number, number], o: SASH(2)})),
          ...[60.35, 62.30, 64.25].flatMap(s => [
            {s, w: 0.95, y: [1.55, 4.35] as [number, number], o: SASH(2)},
            R1, R2, R3,
          ].map(y => (typeof y === 'object' && 'y' in y ? y : {s, w: 0.92, y: y as [number, number], o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      // #804 symmetrical twin stair stoop, portico surround, Juliet rails & deep bracketed cornice
      slab(tools, F.f, 7.45, 0, 2.90, 1.85, 1.65, C.plinth, -0.26);
      slab(tools, F.f, 7.45, 1.85, 3.00, 0.16, 1.70, C.stone, -0.26);
      for (const sr of [6.15, 8.75]) slab(tools, F.f, sr, 2.01, 0.12, 0.85, 1.30, C.walnut, 0.10);
      slab(tools, F.f, 7.45, 5.20, 2.45, 0.55, 0.42, C.stone, -0.22);
      slab(tools, F.f, 6.45, 2.05, 0.35, 3.25, 0.30, C.stone, -0.18);
      slab(tools, F.f, 8.45, 2.05, 0.35, 3.25, 0.30, C.stone, -0.18);
      for (const sj of [7.45, 10.35, 13.25]) slab(tools, F.f, sj, 10.35, 1.25, 0.58, 0.10, C.walnut, 0.05);
      drawCornice(tools, F, 0, 14.90, 16.10, 17.60, C.stone, 12);
      // #802 Plancius: dark sign fascia, stone console frieze & overhanging white eaves gallery
      longBand(tools, F, 15.34, 24.74, 2.85, 3.45, 0.28, C.charcoal);
      longBand(tools, F, 15.34, 24.74, 6.20, 6.95, 0.30, C.plinth);
      for (const sc of [16.9, 19.9, 22.9]) slab(tools, F.f, sc, 5.90, 0.36, 0.55, 0.34, C.stone, -0.18);
      drawCornice(tools, F, 15.34, 24.74, 12.40, 13.15, C.stone, 0);
      // #800, #796, #792 cornices
      drawCornice(tools, F, 25.19, 29.86, 15.05, 16.22, C.stone, 4);
      drawCornice(tools, F, 33.45, 37.12, 12.20, 13.10, C.stone, 3);
      drawCornice(tools, F, 44.41, 49.38, 15.05, 16.08, C.stone, 5);
      // #794, #790, #788, #786 bell/neck gables + twin sandstone oval oculi
      for (const [sg, yb, yp, oculi] of [
        [40.75, 13.10, 18.60, true],
        [51.85, 12.75, 17.00, true],
        [56.80, 12.75, 17.00, true],
        [62.30, 13.15, 17.85, false],
      ] as const) {
        drawGableTrim(tools, F, sg, yb, 2.65, yp, C.stone);
        if (oculi) {
          slab(tools, F.f, sg - 1.55, yb - 0.60, 0.65, 0.80, 0.18, C.stone, -0.10);
          slab(tools, F.f, sg + 1.55, yb - 0.60, 0.65, 0.80, 0.18, C.stone, -0.10);
        }
      }
      // #788 stone stoop
      drawStoop(tools, F, 55.25, 2.00, 1.20, 1.25);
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
