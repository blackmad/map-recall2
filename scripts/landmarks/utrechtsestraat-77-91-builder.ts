import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, longBand, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './utrechtsestraat-77-91-footprints.json';
import {C, DOOR, drawCornice, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Utrechtsestraat 77-91 & Kerkstraat corner ensemble (9 contiguous panden anchored at
 * BAG 0363100012178867).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/utrechtsestraat-77-91-brief.md & span crops:
 *  - Utrechtsestraat W street front (34.0 m, N->S from #77 at s=0 to Kerkstraat corner at s=34):
 *     * #77 Choose Happiness (pand 0, s 0..4.22): brown brick with white banded keystone lintels,
 *       dark walnut shopfront & bracketed cornice;
 *     * #79 Wolf (pand 1, s 4.22..8.39): brown brick with dark charcoal framed shopfront;
 *     * #81 Sissy-Boy white (pand 2, s 8.39..12.55): white-plastered 2-bay house with sculpted
 *       window lintels, Juliet rails, bracketed cornice & arched attic dormer;
 *     * #83 Sissy-Boy dark (pand 3 left, s 12.55..17.40): dark charcoal brick 3-pane ribbon house
 *       with fluted charcoal shop fascia and deep overhanging cornice;
 *     * #85 Filippa K (pand 3 right, s 17.40..22.27): white-plastered 3-bay house with recessed
 *       double-height shopfront glazing and white dentil cornice;
 *     * #87 Teppanyaki (pand 4, s 22.27..27.45): pale cream-grey brick with dark walnut shopfront,
 *       projecting canted bay window, curved wrought-iron balcony & arched upper lights;
 *     * #89 Soenda Kelapa (pand 5, s 27.45..31.78): pale brick with warm brown timber shopfront,
 *       2-storey projecting canted bay & stepped gable dormer;
 *     * #91 Loft (pand 6, s 31.78..33.99): white-plastered corner house with dark slate arched shopfront.
 *  - Kerkstraat S corner return (pand 6, 7, 8, s 1.24..19.99): rusticated white-plastered facade
 *    with dark slate arched ground shopfront, classical bracketed entablature & quoins.
 */
export function buildUtrechtsestraat7791(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Utrechtsestraat W street front (34.0 m, N->S)
  const fUtrechts: Front = {
    tag: 'w01-257',
    a: [-14.48, 1.18],
    b: [-6.83, 34.30],
    n: norm2(-0.9744, 0.2250),
    ownEdge: true,
    segs: [
      // #77 Choose Happiness (pand 0, s 0..4.22)
      {
        s: [0, 4.22],
        bands: [[3.45, C.walnut], [99, C.brick]],
        wins: [
          {s: 2.15, w: 2.85, y: [0.25, 3.05], o: SHOP(3)},
          ...[1.25, 3.05].flatMap(s => [
            {s, w: 1.05, y: [4.25, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.45, 9.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #79 Wolf (pand 1, s 4.22..8.39)
      {
        s: [4.22, 8.39],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: [
          {s: 5.05, w: 0.90, y: [0.25, 3.05], o: DOOR(C.dark)},
          {s: 6.85, w: 2.05, y: [0.25, 3.05], o: SHOP(2)},
          ...[5.35, 7.35].flatMap(s => [
            {s, w: 1.05, y: [4.05, 6.25] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [6.85, 8.95] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [9.55, 11.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #81 Sissy-Boy white (pand 2, s 8.39..12.55)
      {
        s: [8.39, 12.55],
        bands: [[99, C.stone]],
        wins: [
          {s: 9.25, w: 0.90, y: [0.25, 3.15], o: DOOR(C.dark)},
          {s: 11.15, w: 2.15, y: [0.25, 3.05], o: SHOP(2)},
          ...[9.55, 11.45].flatMap(s => [
            {s, w: 1.05, y: [4.15, 6.55] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.45, 9.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #83 Sissy-Boy dark (pand 3 left, s 12.55..17.40)
      {
        s: [12.55, 17.40],
        bands: [[3.75, C.walnut], [99, C.charcoal]],
        wins: [
          {s: 13.45, w: 0.95, y: [0.25, 3.15], o: DOOR(C.dark)},
          {s: 15.45, w: 2.45, y: [0.25, 3.10], o: SHOP(3)},
          ...[
            [4.25, 6.15],
            [7.05, 9.05],
            [9.95, 11.75],
          ].map(y => ({s: 14.95, w: 3.15, y: y as [number, number], o: SASH(3)})),
        ],
      },
      // #85 Filippa K (pand 3 right, s 17.40..22.27)
      {
        s: [17.40, 22.27],
        bands: [[99, C.stone]],
        wins: [
          {s: 19.85, w: 3.45, y: [0.25, 3.25], o: SHOP(3)},
          {s: 19.85, w: 3.45, y: [3.95, 6.35], o: SHOP(3)},
          ...[18.35, 19.85, 21.35].map(s => ({s, w: 0.95, y: [7.25, 9.65] as [number, number], o: SASH(2)})),
        ],
      },
      // #87 Teppanyaki (pand 4, s 22.27..27.45)
      {
        s: [22.27, 27.45],
        bands: [[3.55, C.charcoal], [99, C.stone]],
        wins: [
          {s: 25.35, w: 2.95, y: [0.25, 3.10], o: SHOP(3)},
          {s: 23.65, w: 0.70, y: [4.25, 6.45], o: SASH(1)},
          {s: 25.85, w: 2.05, y: [4.25, 6.45], o: SASH(3)},
          {s: 23.65, w: 0.70, y: [7.25, 9.45], o: SASH(1)},
          {s: 25.85, w: 2.05, y: [7.25, 9.45], o: SASH(2)},
          ...[23.65, 25.15, 26.55].map(s => ({s, w: 0.85, y: [10.25, 12.15] as [number, number], o: SASH(2)})),
        ],
      },
      // #89 Soenda Kelapa (pand 5, s 27.45..31.78)
      {
        s: [27.45, 31.78],
        bands: [[3.65, C.walnut], [99, C.stone]],
        wins: [
          {s: 29.65, w: 3.25, y: [0.25, 3.15], o: SHOP(3)},
          {s: 28.25, w: 0.65, y: [4.25, 6.45], o: SASH(1)},
          {s: 30.15, w: 2.25, y: [4.25, 6.45], o: SASH(3)},
          {s: 28.25, w: 0.65, y: [7.25, 9.55], o: SASH(1)},
          {s: 30.15, w: 2.25, y: [7.25, 9.55], o: SASH(3)},
          ...[28.35, 29.65, 30.95].map(s => ({s, w: 0.85, y: [10.45, 12.55] as [number, number], o: SASH(2)})),
        ],
      },
      // #91 Loft Utrechtsestraat corner edge (pand 6, s 31.78..33.99)
      {
        s: [31.78, 33.99],
        bands: [[3.55, C.charcoal], [99, C.stone]],
        wins: [
          {s: 32.90, w: 1.55, y: [0.25, 3.10], o: SHOP(2)},
          {s: 32.90, w: 1.05, y: [4.55, 6.95], o: SASH(2)},
          {s: 32.90, w: 1.05, y: [7.75, 9.85], o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      // #77 horizontal white brick bands & bracketed cornice
      longBand(tools, F, 0.08, 4.18, 6.85, 7.20, 0.14, C.stone);
      drawCornice(tools, F, 0, 4.22, 10.15, 11.05, C.stone, 4);
      // #79 dark fascia strip + thin cornice
      longBand(tools, F, 4.26, 8.35, 3.55, 4.00, 0.16, C.walnut);
      drawCornice(tools, F, 4.22, 8.39, 11.45, 11.90, C.walnut, 0);
      // #81 Juliet rails, bracketed cornice
      for (const sJ of [9.55, 11.45]) {
        slab(tools, F.f, sJ, 4.25, 1.05, 0.55, 0.10, C.walnut, 0.06);
        slab(tools, F.f, sJ, 7.55, 1.05, 0.55, 0.10, C.walnut, 0.06);
      }
      drawCornice(tools, F, 8.39, 12.55, 10.25, 11.20, C.stone, 5);
      // #83 deep overhanging box cornice & #85 dentil cornice + Juliet rail
      drawCornice(tools, F, 12.55, 17.40, 12.25, 13.15, C.stone, 0);
      slab(tools, F.f, 19.85, 7.35, 1.05, 0.62, 0.10, C.walnut, 0.06);
      drawCornice(tools, F, 17.40, 22.27, 9.95, 10.90, C.stone, 5);
      // #87 projecting bay piers/spandrels + curved iron balcony on R2
      for (const sSide of [24.65, 27.05]) {
        slab(tools, F.f, sSide, 3.85, 0.22, 2.95, 0.50, C.stone, -0.04);
      }
      slab(tools, F.f, 25.85, 3.85, 2.60, 0.36, 0.50, C.stone, -0.04);
      slab(tools, F.f, 25.85, 6.75, 2.55, 0.25, 0.65, C.stone, -0.04);
      slab(tools, F.f, 25.85, 7.05, 2.35, 0.65, 0.10, C.walnut, 0.52);
      // #89 projecting 2-storey bay cheeks & spandrels + cornice
      for (const sSide of [28.90, 31.35]) {
        slab(tools, F.f, sSide, 3.95, 0.22, 5.95, 0.52, C.stone, -0.04);
      }
      for (const [ySp, hSp] of [[3.95, 0.28], [6.75, 0.45], [9.65, 0.42]] as const) {
        slab(tools, F.f, 30.12, ySp, 2.65, hSp, 0.52, C.stone, -0.04);
      }
      drawCornice(tools, F, 27.45, 31.78, 13.15, 14.05, C.stone, 5);
    },
  };

  // Kerkstraat S corner wing (pand 6, 7, 8, s 1.24..19.99: #91 Loft rusticated facade)
  const fKerkCorner: Front = {
    tag: 'w02-163',
    a: [-6.35, 35.40],
    b: [24.52, 25.97],
    n: norm2(0.2924, 0.9563),
    ownEdge: true,
    segs: [
      {
        s: [1.24, 7.37],
        bands: [[3.65, C.charcoal], [99, C.stone]],
        wins: [
          {s: 3.15, w: 1.65, y: [0.25, 3.10], o: SHOP(2)},
          {s: 5.55, w: 1.65, y: [0.25, 3.10], o: SHOP(2)},
          ...[3.15, 5.55].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
      {
        s: [7.37, 13.47],
        bands: [[3.65, C.charcoal], [99, C.stone]],
        wins: [
          {s: 9.25, w: 1.55, y: [0.25, 3.10], o: SHOP(2)},
          {s: 11.65, w: 1.55, y: [0.25, 3.10], o: SHOP(2)},
          ...[9.25, 11.65].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
      {
        s: [13.47, 19.99],
        bands: [[3.65, C.charcoal], [99, C.stone]],
        wins: [
          {s: 15.65, w: 1.55, y: [0.25, 3.10], o: SHOP(2)},
          {s: 18.05, w: 1.05, y: [0.25, 3.15], o: DOOR(C.dark)},
          ...[15.65, 18.05].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      longBand(tools, F, 1.30, 19.92, 3.55, 4.10, 0.22, C.walnut);
      drawCornice(tools, F, 1.24, 19.99, 12.60, 13.45, C.stone, 8);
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
    fronts: [fUtrechts, fKerkCorner],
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
