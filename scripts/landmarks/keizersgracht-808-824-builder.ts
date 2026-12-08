import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, longBand, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './keizersgracht-808-824-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Keizersgracht 808-824 canal row (9 contiguous panden, 8 Rijksmonumenten RM 2756-2763 +
 * Gemeentelijk Monument 202022 Keizersgracht 816, anchored at BAG 0363100012178087).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/keizersgracht-808-824-brief.md:
 *  - Keizersgracht S canal front (60.8 m, E->W from #824 at s=0 to #808 at s=60.8):
 *     * #824 & #822 (pand 8 & 7, s 0..9.59): 3-bay brown brick houses with scrolled sandstone
 *       bell gables and dark/red loft shutters;
 *     * #820 (pand 6, s 9.59..14.42): 2-bay dark charcoal house with sandstone corner quoins,
 *       white window surrounds & deep white cornice;
 *     * #818 (pand 5, s 14.42..19.17): 3-bay brown brick house with stone stoop, twin oval
 *       sandstone oculi & bell gable;
 *     * #816 (pand 4, s 19.17..23.99): brown brick house with projecting white timber 1st-floor
 *       oriel bay over high stone stoop + bell gable;
 *     * #814 (pand 3, s 23.99..29.51): 3-bay dark charcoal brick house with stone stoop & deep
 *       white bracketed cornice;
 *     * #812 (pand 2, s 29.51..35.12): 2-bay white-plastered house with stone souterrain plinth &
 *       classical cornice;
 *     * #810 (pand 1, s 35.13..46.37): 6-bay dark charcoal brick mansion with projecting white
 *       portico doorway on double stone stoop & deep bracketed cornice;
 *     * #808 (pand 0, s 46.37..60.75): 6-bay white-plastered patrician mansion with rusticated
 *       grey souterrain, projecting central balcony on 3 carved consoles, 2nd-floor dual console
 *       balconies, deep modillion cornice & central attic belvedere.
 */
export function buildKeizersgracht808824(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc);

  const fCanal: Front = {
    tag: 'w01-343',
    a: [49.84, -21.03],
    b: [-8.25, -3.26],
    n: norm2(-0.2924, -0.9563),
    ownEdge: true,
    segs: [
      // #824 (pand 8, s 0..4.84)
      {
        s: [0, 4.84],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          ...[0.85, 2.40, 4.00].flatMap(s => [RG, R1, R2, R3].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      // #822 (pand 7, s 4.84..9.59)
      {
        s: [4.84, 9.59],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 8.65, w: 0.85, y: [1.30, 3.85], o: DOOR(C.dark)},
          ...[5.70, 7.20].map(s => ({s, w: 0.85, y: RG, o: SASH(2)})),
          ...[5.70, 7.20, 8.65].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.82, y, o: SASH(2)}))),
        ],
      },
      // #820 (pand 6, s 9.59..14.42)
      {
        s: [9.59, 14.42],
        bands: [[1.25, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 10.90, w: 0.95, y: [0.15, 1.15], o: DOOR(C.dark)},
          {s: 13.10, w: 0.95, y: [0.15, 1.10], o: SASH(2)},
          ...[10.90, 13.10].flatMap(s => [
            {s, w: 1.05, y: [1.55, 4.25] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [5.05, 7.65] as [number, number], o: SASH(2)},
            {s, w: 0.98, y: [8.45, 10.85] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [11.65, 13.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #818 (pand 5, s 14.42..19.17)
      {
        s: [14.42, 19.17],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 15.30, w: 0.85, y: [1.35, 3.85], o: DOOR(C.dark)},
          ...[16.80, 18.30].map(s => ({s, w: 0.82, y: RG, o: SASH(2)})),
          ...[15.30, 16.80, 18.30].flatMap(s => [R1, R2].map(y => ({s, w: 0.80, y, o: SASH(2)}))),
        ],
      },
      // #816 (pand 4, s 19.17..23.99)
      {
        s: [19.17, 23.99],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 20.15, w: 0.90, y: [1.45, 4.05], o: DOOR(C.dark)},
          {s: 22.40, w: 1.10, y: [1.45, 4.05], o: SASH(2)},
          ...[20.20, 22.80].map(s => ({s, w: 1.05, y: [8.05, 10.45] as [number, number], o: SASH(2)})),
        ],
      },
      // #814 (pand 3, s 23.99..29.51)
      {
        s: [23.99, 29.51],
        bands: [[1.25, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 28.45, w: 0.95, y: [1.45, 4.15], o: DOOR(C.dark)},
          ...[25.10, 26.80].map(s => ({s, w: 0.95, y: [1.45, 4.15] as [number, number], o: SASH(2)})),
          ...[25.10, 26.80, 28.45].flatMap(s => [
            {s, w: 0.95, y: [4.85, 7.45] as [number, number], o: SASH(2)},
            {s, w: 0.92, y: [8.25, 10.55] as [number, number], o: SASH(2)},
            {s, w: 0.88, y: [11.35, 12.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #812 white 2-bay (pand 2, s 29.51..35.12)
      {
        s: [29.51, 35.12],
        bands: [[1.35, C.plinth], [99, C.stone]],
        wins: [
          {s: 30.80, w: 1.00, y: [0.15, 1.25], o: DOOR(C.dark)},
          {s: 33.70, w: 1.05, y: [0.15, 1.20], o: SASH(2)},
          ...[30.80, 33.70].flatMap(s => [
            {s, w: 1.20, y: [1.55, 4.45] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [5.25, 7.85] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [8.65, 11.05] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [11.85, 13.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #810 6-bay dark charcoal mansion (pand 1, s 35.13..46.37)
      {
        s: [35.13, 46.37],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 39.85, w: 1.00, y: [0.15, 1.25], o: DOOR(C.dark)},
          ...[36.25, 38.05, 41.65, 43.45, 45.25].map(s => ({s, w: 1.00, y: [0.15, 1.15] as [number, number], o: SASH(2)})),
          {s: 39.85, w: 1.15, y: [1.55, 4.45], o: DOOR(C.dark)},
          ...[36.25, 38.05, 41.65, 43.45, 45.25].map(s => ({s, w: 1.05, y: [1.55, 4.35] as [number, number], o: SASH(2)})),
          ...[36.25, 38.05, 39.85, 41.65, 43.45, 45.25].flatMap(s => [
            {s, w: 1.02, y: [5.15, 7.75] as [number, number], o: SASH(2)},
            {s, w: 0.98, y: [8.55, 10.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #808 6-bay white patrician mansion (pand 0, s 46.37..60.75)
      {
        s: [46.37, 60.75],
        bands: [[1.85, C.plinth], [99, C.stone]],
        wins: [
          {s: 52.35, w: 1.15, y: [0.15, 1.75], o: DOOR(C.dark)},
          ...[47.70, 50.00, 54.65, 56.95, 59.25].map(s => ({s, w: 1.15, y: [0.25, 1.50] as [number, number], o: SASH(2)})),
          ...[47.70, 50.00, 52.35, 54.65, 56.95, 59.25].flatMap(s => [
            {s, w: 1.30, y: [2.25, 5.45] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [6.45, 9.35] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [10.35, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // #824, #822, #818 sandstone scrolled bell/neck gables
      for (const [sg, yb, yp] of [[2.40, 13.55, 15.65], [7.20, 12.35, 14.18], [16.80, 12.35, 14.06]] as const) {
        drawGableTrim(tools, F, sg, yb, 2.40, yp, C.stone);
      }
      // #822 & #818 stoops
      drawStoop(tools, F, 8.65, 1.90, 1.20, 1.25);
      drawStoop(tools, F, 15.30, 1.90, 1.25, 1.25);
      // #820 sandstone corner quoins & deep white cornice
      for (let yq = 1.6; yq < 15.8; yq += 0.85) {
        slab(tools, F.f, 9.85, yq, 0.35, 0.42, 0.14, C.stone, -0.08);
        slab(tools, F.f, 14.15, yq, 0.35, 0.42, 0.14, C.stone, -0.08);
      }
      drawCornice(tools, F, 9.59, 14.42, 16.20, 17.55, C.stone, 4);
      // #816 projecting white timber first-floor oriel bay + stone stoop + bell gable
      drawStoop(tools, F, 20.15, 2.00, 1.35, 1.35);
      slab(tools, F.f, 21.85, 4.75, 3.60, 2.85, 0.95, C.stone, -0.18);
      slab(tools, F.f, 21.85, 5.20, 3.20, 2.05, 0.10, C.walnut, 0.77);
      drawGableTrim(tools, F, 21.60, 12.35, 2.45, 17.00, C.stone);
      // #814 stoop + cornice, #812 cornice
      drawStoop(tools, F, 28.45, 2.10, 1.30, 1.30);
      drawCornice(tools, F, 23.99, 29.51, 13.70, 14.70, C.stone, 5);
      drawCornice(tools, F, 29.51, 35.12, 15.40, 16.80, C.stone, 4);
      // #810 portico doorway + double stoop + deep cornice
      drawStoop(tools, F, 39.85, 3.10, 1.45, 1.50);
      slab(tools, F.f, 39.85, 4.45, 2.35, 0.48, 0.46, C.stone, -0.22);
      slab(tools, F.f, 38.95, 1.45, 0.30, 3.10, 0.34, C.stone, -0.18);
      slab(tools, F.f, 40.75, 1.45, 0.30, 3.10, 0.34, C.stone, -0.18);
      drawCornice(tools, F, 35.13, 46.37, 12.20, 13.20, C.stone, 10);
      // #808 white mansion: projecting central console balcony + 2nd-floor paired balconies + modillion cornice
      slab(tools, F.f, 53.50, 5.85, 4.90, 0.32, 1.35, C.plinth, -0.22);
      for (const sc of [51.5, 53.5, 55.5]) slab(tools, F.f, sc, 4.75, 0.38, 1.15, 1.05, C.stone, -0.20);
      slab(tools, F.f, 53.50, 6.17, 4.90, 0.88, 0.10, C.walnut, 1.02);
      for (const sb of [52.35, 54.65]) slab(tools, F.f, sb, 9.75, 1.75, 0.24, 0.70, C.stone, -0.18);
      drawCornice(tools, F, 46.37, 60.75, 14.90, 17.30, C.stone, 14);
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
    setbackAbove: 15.0,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
