import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, longBand, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './utrechtsestraat-61-75-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Utrechtsestraat 61-75 & Keizersgracht 766 corner ensemble (9 contiguous panden anchored at
 * BAG 0363100012178799).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/utrechtsestraat-61-75-brief.md & span crops:
 *  - Utrechtsestraat W street front (40.2 m, N->S from Keizersgracht corner at s=0):
 *     * #61 Bakkerij Verhagen (pand 0, s 1.42..6.33): 1887 red-brown brick corner house with rich
 *       dark walnut 2-storey timber shopfront, banded stone gable trim & stepped pediment crest;
 *     * #63 Vicino (pand 2, s 6.33..11.25): warm brown brick with white shopfront, projecting
 *       white-framed upper bay window (erker) on R2 and deep white cornice + twin dormers;
 *     * #65 (pand 3, s 11.25..16.17): brown brick 2-bay with dark walnut shopfront & sculpted frieze;
 *     * #67 Gall & Gall (pand 4, s 16.17..21.15): 3-bay dark-brown brick with dark charcoal shopfront
 *       and deep bracketed cornice + hoist beam;
 *     * #69 (pand 5, s 21.15..26.80): 3-bay brown brick with tall 2-storey white-framed glazed shopfront;
 *     * #71 W. de Graaf (pand 6, s 26.80..31.65): white stone Gothic-arched 3-bay facade & fascia;
 *     * #73 (pand 7, s 31.65..36.11): 2-bay white-plastered facade with warm ochre shop awning & cornice;
 *     * #75 Screaming Beans (pand 8, s 36.11..40.21): 2-bay dark charcoal brick with white shopfront.
 *  - Keizersgracht 766 & #61 corner N front (pand 1 & 0, s 4.63..17.72):
 *     * #766 (s 4.63..9.88): tall brick mansion with carved stone doorway, first-floor wrought-iron balcony;
 *     * #61 corner flank (s 9.88..17.72): dark charcoal brick return with crisp white surrounds.
 */
export function buildUtrechtsestraat6175(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Utrechtsestraat W street front (N->S from Keizersgracht corner)
  const fUtrechts: Front = {
    tag: 'w01-257',
    a: [-3.36, -0.78],
    b: [5.69, 38.40],
    n: norm2(-0.9744, 0.2250),
    ownEdge: true,
    segs: [
      // #61 Bakkerij Verhagen (pand 0, s 1.42..6.33)
      {
        s: [0, 6.33],
        bands: [[4.45, C.walnut], [99, C.brick]],
        wins: [
          {s: 2.85, w: 1.55, y: [0.25, 3.05], o: SHOP(2)},
          {s: 4.85, w: 1.55, y: [0.25, 3.05], o: SHOP(2)},
          {s: 2.85, w: 1.35, y: [3.25, 4.25], o: SASH(2)},
          {s: 4.85, w: 1.35, y: [3.25, 4.25], o: SASH(2)},
          ...[2.25, 3.85, 5.45].map(s => ({s, w: 1.00, y: [5.05, 7.15] as [number, number], o: SASH(2)})),
          {s: 3.85, w: 1.05, y: [7.95, 9.75], o: SASH(2)},
          {s: 3.85, w: 0.95, y: [10.45, 11.95], o: SASH(2)},
        ],
      },
      // #63 Vicino (pand 2, s 6.33..11.25)
      {
        s: [6.33, 11.25],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 7.15, w: 0.95, y: [0.25, 3.15], o: DOOR(C.dark)},
          {s: 9.25, w: 2.45, y: [0.25, 3.15], o: SHOP(3)},
          ...[7.65, 9.85].map(s => ({s, w: 1.15, y: [4.15, 6.45] as [number, number], o: SASH(2)})),
          {s: 7.15, w: 0.70, y: [7.25, 9.45], o: SASH(1)},
          {s: 9.25, w: 2.15, y: [7.25, 9.55], o: SASH(3)},
          ...[7.65, 9.85].map(s => ({s, w: 1.15, y: [10.35, 12.15] as [number, number], o: SASH(2)})),
        ],
      },
      // #65 (pand 3, s 11.25..16.17)
      {
        s: [11.25, 16.17],
        bands: [[3.55, C.walnut], [99, C.brick]],
        wins: [
          {s: 12.60, w: 1.85, y: [0.25, 3.10], o: SHOP(2)},
          {s: 14.80, w: 1.35, y: [0.25, 3.15], o: DOOR(C.dark)},
          ...[12.55, 14.75].flatMap(s => [
            {s, w: 1.15, y: [4.15, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.25, 9.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #67 Gall & Gall (pand 4, s 16.17..21.15)
      {
        s: [16.17, 21.15],
        bands: [[3.55, C.charcoal], [99, C.brick]],
        wins: [
          {s: 17.15, w: 1.00, y: [0.25, 3.15], o: DOOR(C.dark)},
          {s: 19.35, w: 2.35, y: [0.25, 3.10], o: SHOP(3)},
          ...[17.15, 18.65, 20.15].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      // #69 The Lebanese Sajeria (pand 5, s 21.15..26.80)
      {
        s: [21.15, 26.80],
        bands: [[0.55, C.plinth], [6.55, C.stone], [99, C.brick]],
        wins: [
          {s: 23.15, w: 2.65, y: [0.75, 3.25], o: SHOP(3)},
          {s: 25.55, w: 0.95, y: [0.75, 3.25], o: DOOR(C.dark)},
          {s: 23.95, w: 3.95, y: [3.85, 6.20], o: SHOP(3)},
          ...[22.35, 23.95, 25.55].flatMap(s => [
            {s, w: 1.05, y: [7.25, 9.45] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [10.05, 11.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #71 W. de Graaf (pand 6, s 26.80..31.65)
      {
        s: [26.80, 31.65],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 27.65, w: 0.95, y: [0.25, 3.10], o: DOOR(C.dark)},
          {s: 29.75, w: 2.65, y: [0.25, 3.05], o: SHOP(3)},
          ...[27.70, 29.20, 30.70].flatMap(s => [
            {s, w: 0.95, y: [4.15, 6.15] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [6.75, 8.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #73 (pand 7, s 31.65..36.11)
      {
        s: [31.65, 36.11],
        bands: [[3.45, C.red], [99, C.stone]],
        wins: [
          {s: 33.85, w: 2.95, y: [0.25, 3.05], o: SHOP(3)},
          ...[32.85, 34.95].flatMap(s => [
            {s, w: 1.15, y: [4.05, 6.15] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [6.75, 8.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #75 Screaming Beans (pand 8, s 36.11..40.21)
      {
        s: [36.11, 40.21],
        bands: [[3.45, C.stone], [99, C.charcoal]],
        wins: [
          {s: 38.15, w: 2.75, y: [0.25, 3.05], o: SHOP(3)},
          ...[37.20, 39.15].flatMap(s => [
            {s, w: 1.05, y: [4.05, 6.20] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [6.85, 9.00] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [9.65, 11.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // #61 stepped gable trim + sandstone key bands (window already cut at 3.85, so omit shutter box)
      drawGableTrim(tools, F, 3.85, 10.50, 2.35, 13.75, C.stone, false);
      // #63 projecting white timber bay frame on R2 (side piers + top/bottom spandrels, zero overlap)
      for (const sSide of [8.10, 10.40]) {
        slab(tools, F.f, sSide, 7.22, 0.22, 2.36, 0.55, C.stone, 0.0);
      }
      for (const [ySp, hSp] of [[6.80, 0.42], [9.58, 0.35]] as const) {
        slab(tools, F.f, 9.25, ySp, 2.52, hSp, 0.55, C.stone, 0.0);
      }
      drawCornice(tools, F, 6.33, 11.25, 12.25, 13.05, C.stone, 4);
      drawCornice(tools, F, 11.25, 16.17, 10.20, 11.05, C.stone, 4);
      drawCornice(tools, F, 16.17, 21.15, 12.20, 13.15, C.stone, 6, 18.65);
      drawCornice(tools, F, 21.15, 26.80, 11.65, 12.50, C.stone, 6);
      // #71 Gothic stone pier ribs between arched bays + cornice
      for (const sRib of [28.45, 29.95]) {
        slab(tools, F.f, sRib, 4.10, 0.24, 4.65, 0.16, C.stone, -0.04);
      }
      longBand(tools, F, 26.84, 31.61, 3.55, 4.05, 0.18, C.stone);
      drawCornice(tools, F, 26.80, 31.65, 8.75, 9.15, C.stone, 0);
      drawCornice(tools, F, 31.65, 36.11, 8.85, 9.65, C.stone, 5, 34.50);
      drawCornice(tools, F, 36.11, 40.21, 11.35, 12.10, C.stone, 5);
    },
  };

  // Keizersgracht 766 & #61 corner N front (E->W: s=4.63..9.88 #766, s=9.88..17.72 #61)
  const fKgCorner: Front = {
    tag: 'w02-346',
    a: [14.70, -6.11],
    b: [-5.66, 0.12],
    n: norm2(-0.2924, -0.9563),
    ownEdge: true,
    segs: [
      {
        s: [4.63, 9.88],
        bands: [[3.85, C.stone], [99, C.brick]],
        wins: [
          {s: 6.25, w: 1.05, y: [0.35, 3.25], o: DOOR(C.dark)},
          {s: 8.35, w: 1.35, y: [0.55, 3.25], o: SASH(2)},
          ...[6.25, 8.35].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.15, y, o: SASH(2)}))),
          {s: 7.25, w: 1.15, y: [12.55, 14.55], o: SASH(2)},
        ],
      },
      {
        s: [9.88, 17.72],
        bands: [[0.55, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 11.65, w: 1.45, y: [0.75, 3.25], o: SASH(2)},
          {s: 13.75, w: 1.45, y: [0.75, 3.25], o: SASH(2)},
          {s: 15.85, w: 1.45, y: [0.75, 3.25], o: SASH(2)},
          ...[11.65, 13.75, 15.85].flatMap(s => [
            {s, w: 1.25, y: [4.05, 6.55] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [7.25, 9.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // #766 stone first-floor balcony + iron rail
      slab(tools, F.f, 6.25, 4.05, 1.85, 0.24, 0.65, C.stone, -0.06);
      slab(tools, F.f, 6.25, 4.30, 1.75, 0.62, 0.10, C.walnut, 0.50);
      drawCornice(tools, F, 9.88, 17.72, 9.65, 10.25, C.stone, 4);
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
    fronts: [fUtrechts, fKgCorner],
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
