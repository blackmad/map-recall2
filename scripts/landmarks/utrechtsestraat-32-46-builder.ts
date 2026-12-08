import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './utrechtsestraat-32-46-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, RIBBON, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Utrechtsestraat 32-46 West frontage ensemble (8 contiguous panden: RM 5836, 5837, 5838 +
 * GM 201038 anchored at BAG 0363100012178965).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/utrechtsestraat-32-46-brief.md & spans-sheet.jpg:
 *  - Utrechtsestraat W street front (37.93 m, S->N from Keizersgracht corner #46 at s=0 to #32 at s=37.93):
 *     * #46 (pand 7, s 0..4.92): 2-bay brown-brick corner house with dark charcoal shopfront, cornice & dormer;
 *     * #44 (pand 6, s 4.92..9.66): 2-bay red-brown brick klokgevel with white stone crest & white shopfront;
 *     * #42 (pand 5, s 9.66..14.34, RM 5838): 3-bay brown-brick house with white cornice & hoist beam;
 *     * #40 (pand 4, s 14.34..18.73, RM 5837): 2-bay charcoal brick house with mezzanine ribbon & white cornice;
 *     * #38 (pand 3, s 19.02..23.78, GM 201038): cream-brick Neo-Renaissance stepped gable with arched white trim & walnut shopfront;
 *     * #36 (pand 2, s 23.78..28.51): red-brown brick 3-bay house with arched 1st-floor openings, iron balcony, mint-green shopfront & arched gable crest;
 *     * #34 (pand 1, s 28.51..33.18): pale cream painted facade with dark charcoal shopfront & stone lintel bands;
 *     * #32 (pand 0, s 33.52..37.93, RM 5836): dark charcoal 3-bay spout/neck gable with dark walnut arched shopfront & hoist.
 *  - Keizersgracht S return (#46, w03-166, 5.56 m): brown-brick corner return with dark shopfront & tall sashes.
 */
export function buildUtrechtsestraat3246(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fUtrechts: Front = {
    tag: 'w01-77',
    a: [19.75, 31.21],
    b: [10.41, -5.55],
    n: norm2(0.9692, -0.2462),
    ownEdge: true,
    segs: [
      // #46 corner (pand 7, s 0..4.92, yt=13.75)
      {
        s: [0, 4.92],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: [
          {s: 0.90, w: 0.90, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 3.10, w: 2.35, y: [0.25, 2.85], o: SHOP(2)},
          ...[1.35, 3.60].flatMap(s => [
            {s, w: 1.15, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.55, 9.75] as [number, number], o: SASH(2)},
          ]),
          {s: 2.45, w: 1.15, y: [10.85, 12.55], o: SASH(2)},
        ],
      },
      // #44 klokgevel (pand 6, s 4.92..9.66, yt=13.88)
      {
        s: [4.92, 9.66],
        bands: [[3.45, C.stone], [99, C.red]],
        wins: [
          {s: 7.30, w: 3.15, y: [0.25, 2.95], o: SHOP(3)},
          ...[6.15, 8.45].flatMap(s => [
            {s, w: 1.10, y: [4.15, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.45, 9.65] as [number, number], o: SASH(2)},
          ]),
          {s: 7.30, w: 1.55, y: [10.45, 11.75], o: RIBBON(3, 1)},
        ],
      },
      // #42 (pand 5, s 9.66..14.34, st=13.82, yt=17.55, RM 5838)
      {
        s: [9.66, 14.34],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: [
          {s: 10.65, w: 0.90, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 12.75, w: 2.25, y: [0.25, 2.85], o: SHOP(2)},
          ...[10.55, 12.00, 13.45].flatMap(s => [
            {s, w: 0.90, y: [4.15, 6.45] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.25, 9.45] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [10.25, 12.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #40 (pand 4, s 14.34..18.73, st=13.08, RM 5837)
      {
        s: [14.34, 18.73],
        bands: [[4.95, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 16.55, w: 2.95, y: [0.25, 2.85], o: SHOP(3)},
          {s: 16.55, w: 3.15, y: [3.25, 4.45], o: RIBBON(4, 1)},
          ...[15.45, 17.65].flatMap(s => [
            {s, w: 1.25, y: [5.45, 8.05] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [8.85, 11.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #38 stepped stone gable (pand 3, s 19.02..23.78, st=12.05)
      {
        s: [19.02, 23.78],
        bands: [[3.55, C.walnut], [99, C.stone]],
        wins: [
          {s: 21.40, w: 3.15, y: [0.25, 3.05], o: SHOP(3)},
          ...[20.30, 22.50].flatMap(s => [
            {s, w: 1.15, y: [4.25, 6.95] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.85, 10.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #36 mint-green shopfront & arched gable crest (pand 2, s 23.78..28.51, st=12.21)
      {
        s: [23.78, 28.51],
        bands: [[3.45, 'green'], [99, C.red]],
        wins: [
          {s: 24.65, w: 0.90, y: [0.25, 2.95], o: DOOR(C.dark)},
          {s: 26.75, w: 2.35, y: [0.25, 2.95], o: SHOP(2)},
          ...[24.75, 26.15, 27.55].flatMap(s => [
            {s, w: 0.90, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.65, 10.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #34 pale cream painted facade (pand 1, s 28.51..33.18, yt=15.10)
      {
        s: [28.51, 33.18],
        bands: [[3.45, C.charcoal], [99, C.stone]],
        wins: [
          {s: 30.85, w: 3.15, y: [0.25, 2.95], o: SHOP(3)},
          ...[29.75, 31.95].flatMap(s => [
            {s, w: 1.15, y: [4.25, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.65, 10.15] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [11.05, 13.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #32 dark charcoal spout/neck gable (pand 0, s 33.52..37.93, st=9.00, yt=13.08)
      {
        s: [33.52, 37.93],
        bands: [[3.45, C.walnut], [99, C.charcoal]],
        wins: [
          {s: 35.72, w: 3.05, y: [0.25, 2.95], o: SHOP(3)},
          ...[34.35, 35.72, 37.10].flatMap(s => [
            {s, w: 0.85, y: [4.15, 6.35] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [6.95, 8.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // #46 cornice
      drawCornice(tools, F, 0, 4.92, 10.15, 10.75, C.stone, 3);
      // #44 klokgevel stone scrolls & crest
      drawGableTrim(tools, F, 7.30, 10.25, 3.60, 13.75, C.stone, false);
      // #42 cornice & hoist
      drawCornice(tools, F, 9.66, 14.34, 12.85, 13.65, C.stone, 3, 12.00);
      // #40 cornice & hoist
      drawCornice(tools, F, 14.34, 18.73, 11.95, 12.75, C.stone, 3, 16.55);
      // #38 stepped gable trim
      drawGableTrim(tools, F, 21.40, 11.25, 3.60, 14.15, C.stone, false);
      // #36 iron balcony + arched stone window heads + arched gable crest
      slab(tools, F.f, 26.15, 7.35, 1.85, 0.16, 0.72, C.stone, -0.04);
      slab(tools, F.f, 26.15, 7.51, 1.85, 0.72, 0.08, C.walnut, 0.62);
      drawGableTrim(tools, F, 26.15, 11.15, 3.80, 14.45, C.stone, false);
      // #34 cornice
      drawCornice(tools, F, 28.51, 33.18, 13.85, 14.65, C.stone, 3, 30.85);
      // #32 neck/spout gable trim above st=9.00 (embedded inside gable face)
      slab(tools, F.f, 34.46, 9.05, 0.48, 2.05, 0.36, C.stone, -0.12);
      slab(tools, F.f, 36.98, 9.05, 0.48, 2.05, 0.36, C.stone, -0.12);
      slab(tools, F.f, 35.72, 12.25, 1.60, 0.52, 0.36, C.stone, -0.12);
      slab(tools, F.f, 35.72, 9.70, 0.85, 1.25, 0.24, C.charcoal, -0.12);
      slab(tools, F.f, 35.72, 12.80, 0.16, 0.16, 1.05, C.walnut, -0.12);
    },
  };

  // #46 Keizersgracht S return (pand 7)
  const fKeizer: Front = {
    tag: 'w03-166',
    a: [14.36, 32.57],
    b: [19.75, 31.21],
    n: norm2(0.244, 0.970),
    ownEdge: true,
    segs: [
      {
        s: [0, 5.56],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: [
          {s: 1.55, w: 1.15, y: [0.35, 2.85], o: DOOR(C.dark)},
          {s: 3.75, w: 1.45, y: [0.35, 2.85], o: SASH(2)},
          ...[1.55, 3.75].flatMap(s => [
            {s, w: 1.15, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.55, 9.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 5.56, 10.15, 10.75, C.stone, 3);
    },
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
    fronts: [fUtrechts, fKeizer],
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
