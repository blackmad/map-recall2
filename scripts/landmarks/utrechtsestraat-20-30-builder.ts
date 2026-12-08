import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './utrechtsestraat-20-30-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, RIBBON, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Utrechtsestraat 20-30A & Herengracht 558 West frontage ensemble (9 contiguous panden:
 * RM 1895, 518371 + GM 201037, 201056 anchored at BAG 0363100012178972).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/utrechtsestraat-20-30-brief.md & spans-sheet.jpg:
 *  - Utrechtsestraat W street front (57.05 m, S->N from #30A at s=0 to Herengracht 558 at s=57.05):
 *     * #30A (pand 7, s 0..5.20): 2-bay red-brown brick house with cream stone bands, neck gable & white shopfront;
 *     * #30 H. Bruckmann (pand 6, s 5.20..12.59, RM 518371): iconic 2-storey dark-walnut Art Nouveau shopfront
 *       with curved central showcase, red-brick & stone-pilastered upper bays and ornate stepped gable crest;
 *     * #28 Meghna (pand 5, s 12.67..17.92): 3-bay brown-brick house with dark charcoal shopfront & white cornice;
 *     * #26 (pand 4, s 17.92..25.36, GM 201056): 3-bay dark charcoal house with 1st-floor wrought-iron balcony,
 *       dark ground shopfront, white cornice & attic dormer;
 *     * #24 (pand 3, s 25.36..30.92): low 2-storey dark charcoal shop house with pedimented box dormer & hoist;
 *     * #22 (pand 2, s 31.69..38.92): 4-bay warm brown-brick house with cream shopfront, white cornice & hoist;
 *     * #20 (pand 1, s 38.92..47.14, GM 201037): 3-bay red-brown brick house with cream horizontal stone bands & stepped gable;
 *     * Herengracht 558 (pand 0, s 47.14..57.05, RM 1895): dark charcoal corner house with white-framed sashes & cornice.
 */
export function buildUtrechtsestraat2030(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fUtrechts: Front = {
    tag: 'w02-77',
    a: [15.30, 52.00],
    b: [2.50, -3.68],
    n: norm2(55.68, -12.80),
    ownEdge: true,
    segs: [
      // #30A (pand 7, s 0..5.20, st=13.17, yt=14.49)
      {
        s: [0, 5.20],
        bands: [[3.55, C.stone], [99, C.red]],
        wins: [
          {s: 2.00, w: 2.35, y: [0.25, 3.05], o: SHOP(3)},
          {s: 4.35, w: 0.90, y: [0.25, 3.05], o: DOOR(C.dark)},
          ...[1.35, 3.85].flatMap(s => [
            {s, w: 1.15, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.55, 9.75] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [10.45, 12.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #30 H. Bruckmann (pand 6, s 5.20..12.59, yt=16.56)
      {
        s: [5.20, 12.59],
        bands: [[5.25, C.walnut], [99, C.red]],
        wins: [
          {s: 6.15, w: 0.95, y: [0.25, 2.95], o: DOOR(C.dark)},
          {s: 8.90, w: 3.65, y: [0.35, 2.95], o: SHOP(3)},
          {s: 11.65, w: 0.95, y: [0.25, 2.95], o: DOOR(C.dark)},
          {s: 8.90, w: 3.65, y: [3.25, 4.75], o: RIBBON(4, 1)},
          ...[6.55, 8.90, 11.25].flatMap(s => [
            {s, w: 1.45, y: [5.95, 8.65] as [number, number], o: SASH(2)},
            {s, w: 1.45, y: [9.45, 11.95] as [number, number], o: SASH(2)},
            {s, w: 1.40, y: [12.75, 14.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #28 Meghna (pand 5, s 12.67..17.92, st=11.81)
      {
        s: [12.67, 17.92],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: [
          {s: 14.55, w: 2.35, y: [0.25, 2.95], o: SHOP(2)},
          {s: 16.95, w: 0.90, y: [0.25, 2.95], o: DOOR(C.dark)},
          ...[13.65, 15.30, 16.95].flatMap(s => [
            {s, w: 1.00, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.55, 9.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #26 (pand 4, s 17.92..25.36, yt=10.90)
      {
        s: [17.92, 25.36],
        bands: [[3.45, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 19.35, w: 1.85, y: [0.25, 2.95], o: SHOP(2)},
          {s: 21.65, w: 0.95, y: [0.25, 2.95], o: DOOR(C.dark)},
          {s: 23.85, w: 2.15, y: [0.25, 2.95], o: SHOP(2)},
          ...[19.35, 21.65, 23.95].flatMap(s => [
            {s, w: 1.25, y: [4.15, 6.55] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [7.25, 9.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #24 low 2-storey house (pand 3, s 25.36..30.92, yt=7.42)
      {
        s: [25.36, 30.92],
        bands: [[3.45, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 27.55, w: 2.95, y: [0.25, 2.95], o: SHOP(3)},
          {s: 30.05, w: 0.90, y: [0.25, 2.95], o: DOOR(C.dark)},
          ...[26.95, 29.45].map(s => ({s, w: 1.25, y: [4.15, 6.35] as [number, number], o: SASH(2)})),
        ],
      },
      // #22 (pand 2, s 31.69..38.92, st=13.11)
      {
        s: [31.69, 38.92],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 35.30, w: 4.55, y: [0.25, 2.95], o: SHOP(4)},
          ...[32.65, 34.40, 36.20, 37.95].flatMap(s => [
            {s, w: 1.05, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.55, 9.85] as [number, number], o: SASH(2)},
          ]),
          ...[34.40, 36.20].map(s => ({s, w: 1.05, y: [10.45, 12.25] as [number, number], o: SASH(2)})),
        ],
      },
      // #20 (pand 1, s 38.92..47.14, st=11.67..14.52)
      {
        s: [38.92, 47.14],
        bands: [[3.45, C.stone], [99, C.red]],
        wins: [
          {s: 41.45, w: 2.25, y: [0.25, 2.95], o: SHOP(2)},
          {s: 44.55, w: 1.25, y: [0.25, 2.95], o: DOOR(C.dark)},
          ...[41.05, 43.05, 45.05].flatMap(s => [
            {s, w: 1.15, y: [4.15, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.45, 9.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Herengracht 558 Utrechtsestraat flank (pand 0, s 47.14..53.91 yt=8.83, s 54.77..57.05 yt=11.55)
      {
        s: [47.14, 53.91],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 48.35, w: 1.15, y: [0.45, 2.65], o: SASH(2)},
          {s: 50.55, w: 1.15, y: [0.45, 2.65], o: SASH(2)},
          {s: 52.65, w: 0.90, y: [0.25, 2.65], o: DOOR(C.dark)},
          ...[48.35, 50.55, 52.65].flatMap(s => [
            {s, w: 1.15, y: [3.45, 5.55] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [6.25, 8.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        s: [54.77, 57.05],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 55.90, w: 1.05, y: [0.45, 2.65], o: SASH(2)},
          {s: 55.90, w: 1.05, y: [3.45, 5.55], o: SASH(2)},
          {s: 55.90, w: 1.05, y: [6.25, 8.15], o: SASH(2)},
          {s: 55.90, w: 1.05, y: [8.85, 10.65], o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      // #30A stone horizontal bands & gable trim
      for (const yB of [4.00, 7.15, 10.10]) slab(tools, F.f, 2.60, yB, 5.00, 0.22, 0.22, C.stone, -0.12);
      drawGableTrim(tools, F, 2.60, 12.60, 3.60, 14.35, C.stone, true);
      // #30 H. Bruckmann: carved stone pilasters, transom fascia, arched window crowns & stepped crest
      slab(tools, F.f, 8.90, 5.15, 7.20, 0.45, 0.34, C.stone, -0.12);
      for (const sP of [5.55, 7.72, 10.08, 12.25]) {
        slab(tools, F.f, sP, 5.55, 0.34, 9.75, 0.28, C.stone, -0.12);
      }
      for (const yB of [8.95, 12.25]) slab(tools, F.f, 8.90, yB, 7.20, 0.24, 0.26, C.stone, -0.12);
      slab(tools, F.f, 8.90, 15.10, 7.20, 0.55, 0.36, C.stone, -0.12);
      slab(tools, F.f, 8.90, 15.70, 3.60, 0.75, 0.36, C.stone, -0.12);
      // #28 cornice
      drawCornice(tools, F, 12.67, 17.92, 10.85, 11.65, C.stone, 3, 15.30);
      // #26 1st-floor iron balcony + white cornice
      slab(tools, F.f, 21.65, 3.75, 2.25, 0.16, 0.85, C.stone, -0.12);
      slab(tools, F.f, 21.65, 3.91, 2.25, 0.75, 0.12, C.walnut, 0.62);
      drawCornice(tools, F, 17.92, 25.36, 10.05, 10.75, C.stone, 4, 21.65);
      // #24 low shopfront cornice + hoist beam
      drawCornice(tools, F, 25.36, 30.92, 6.75, 7.35, C.stone, 2, 28.15);
      // #22 cornice + hoist
      drawCornice(tools, F, 31.69, 38.92, 12.35, 13.05, C.stone, 4, 35.30);
      // #20 stone bands & cornice/crest
      for (const yB of [3.85, 7.05, 10.10]) slab(tools, F.f, 43.05, yB, 8.00, 0.22, 0.22, C.stone, -0.12);
      drawGableTrim(tools, F, 43.05, 11.65, 4.40, 14.35, C.stone, false);
      // Herengracht 558 cornice
      drawCornice(tools, F, 47.14, 53.91, 8.35, 8.80, C.stone, 3);
    },
  };

  // Herengracht 558 north canal return (pand 0)
  const fHeren: Front = {
    tag: 'w03-344',
    a: [1.07, -4.33],
    b: [-3.36, -2.93],
    n: norm2(-0.302, -0.953),
    ownEdge: true,
    segs: [
      {
        s: [0, 4.66],
        bands: [[99, C.charcoal]],
        wins: [
          ...[1.25, 3.25].flatMap(s => [
            {s, w: 1.05, y: [3.45, 5.55] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [6.25, 8.15] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [8.85, 10.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: RG, pitch: 2.5, w: 0.95, o: {...SASH(2), depth: 0.16}},
      {y: R1, pitch: 2.5, w: 0.95, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.5, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fUtrechts, fHeren],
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
