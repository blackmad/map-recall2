import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, longBand, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './vijzelstraat-67-79-footprints.json';
import {C, DOOR, drawCornice, drawStoop, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Vijzelstraat 67-79 & Herengracht 498-500 corner ensemble (7 contiguous panden, 3 Rijksmonumenten
 * RM 1870, 6193-6194 anchored at BAG 0363100012167974).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/vijzelstraat-67-79-brief.md:
 *  - Vijzelstraat W street front (63.8 m, N->S from Herengracht corner at s=0 to #79 at s=63.8):
 *     * Herengracht 498-500 flank (pand 0, s 0..16.67): 5-bay charcoal-brick facade with rusticated
 *       white corner quoins, deep white cornice & sculpted attic crest;
 *     * #67-#69 (pand 1 & 2, s 16.67..31.63): unified 6-bay cream-white scored stone facade with
 *       classical pilastered shopfronts, arched entrance hoods & twin scrolled dormers;
 *     * #71 (pand 3, s 31.63..38.80): 4-bay dark brown brick house over dark walnut timber bistro
 *       shopfront with white cornice & twin dormers;
 *     * #73 (pand 4, s 38.80..46.23): 3-bay red-brown brick house with white horizontal stone bands,
 *       corner quoins, arched white shopfront & central dormer;
 *     * #75A (pand 5, s 46.23..52.40): 3-bay brown brick house over white shopfront;
 *     * #77-#79 (pand 6, s 52.40..63.84): 6-bay brown brick building over wide white shopfront.
 *  - Herengracht 498-500 N canal front (29.5 m, E->W):
 *     * #500 (s 0..16.15): 5-bay dark charcoal patrician mansion with classical white central portal,
 *       curved pediment hood, second-floor balcony cornice & deep crowning cornice;
 *     * #498 (s 16.15..29.49): 3-bay dark charcoal mansion with rusticated white corner quoins, stone
 *       stoop, ornate central portal & sculpted roofline crest + hoist beam.
 */
export function buildVijzelstraat6779(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fVijzel: Front = {
    tag: 'w01-282',
    a: [-11.03, -18.11],
    b: [-24.59, 44.52],
    n: norm2(-0.9773, -0.2119),
    ownEdge: true,
    segs: [
      // Herengracht 498-500 Vijzelstraat flank (pand 0, s 0..16.67)
      {
        s: [0, 16.67],
        bands: [[0.65, C.plinth], [99, C.charcoal]],
        wins: [
          ...[1.85, 5.10, 8.35, 11.60, 14.85].flatMap(s => [
            {s, w: 1.15, y: [0.85, 3.85] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [4.75, 8.55] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [9.55, 12.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Vijzelstraat 67-69 unified 6-bay cream stone facade (pand 1 & 2, s 16.67..31.63)
      {
        s: [16.67, 31.63],
        bands: [[0.25, C.plinth], [99, C.stone]],
        wins: [
          {s: 20.35, w: 1.15, y: [0.35, 3.45], o: DOOR(C.dark)},
          {s: 27.80, w: 1.15, y: [0.35, 3.45], o: DOOR(C.dark)},
          ...[18.05, 22.70, 25.35, 30.25].map(s => ({s, w: 1.75, y: [0.35, 3.35] as [number, number], o: SHOP(2)})),
          ...[18.05, 20.35, 22.70, 25.35, 27.80, 30.25].flatMap(s => [
            {s, w: 1.05, y: [4.35, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.55, 9.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Vijzelstraat 71 dark walnut bistro + brown brick uppers (pand 3, s 31.63..38.80)
      {
        s: [31.63, 38.80],
        bands: [[3.75, C.walnut], [99, C.brick]],
        wins: [
          ...[32.65, 34.40, 36.15, 37.85].map(s => ({s, w: 1.35, y: [0.25, 3.25] as [number, number], o: SHOP(2)})),
          ...[32.65, 34.40, 36.15, 37.85].flatMap(s => [
            {s, w: 0.92, y: [4.35, 6.75] as [number, number], o: SASH(2)},
            {s, w: 0.92, y: [7.45, 9.65] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [10.35, 12.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Vijzelstraat 73 red-brown brick + white stone shopfront (pand 4, s 38.80..46.23)
      {
        s: [38.80, 46.23],
        bands: [[3.75, C.stone], [99, C.red]],
        wins: [
          {s: 42.50, w: 1.15, y: [0.25, 3.25], o: DOOR(C.dark)},
          ...[40.25, 44.75].map(s => ({s, w: 1.95, y: [0.25, 3.15] as [number, number], o: SHOP(2)})),
          ...[40.25, 42.50, 44.75].flatMap(s => [
            {s, w: 1.15, y: [4.45, 7.25] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [8.15, 10.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Vijzelstraat 75A brown brick + white shopfront (pand 5, s 46.23..52.40)
      {
        s: [46.23, 52.40],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 49.30, w: 3.65, y: [0.25, 3.05], o: SHOP(3)},
          ...[47.35, 49.30, 51.25].flatMap(s => [
            {s, w: 0.95, y: [4.25, 6.45] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.15, 9.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Vijzelstraat 77-79 6-bay brown brick + white ground shopfront (pand 6, s 52.40..63.84)
      {
        s: [52.40, 63.84],
        bands: [[3.85, C.stone], [99, C.brick]],
        wins: [
          {s: 53.55, w: 1.00, y: [0.25, 3.15], o: DOOR(C.dark)},
          {s: 56.65, w: 3.65, y: [0.35, 3.05], o: SHOP(3)},
          {s: 61.35, w: 3.65, y: [0.35, 3.05], o: SHOP(3)},
          ...[53.55, 55.45, 57.35, 59.25, 61.15, 63.05].flatMap(s => [
            {s, w: 1.05, y: [4.75, 7.65] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [9.15, 12.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // Herengracht 498-500 flank: corner quoins, iron fence, cornice & central attic crest
      for (const sq of [0.35, 16.30]) slab(tools, F.f, sq, 0.65, 0.55, 12.60, 0.30, C.stone, -0.18);
      slab(tools, F.f, 8.35, 0.0, 16.0, 0.95, 0.14, C.dark, 0.45);
      drawCornice(tools, F, 0, 16.67, 13.55, 15.10, C.stone, 8);
      slab(tools, F.f, 8.35, 15.10, 4.20, 1.85, 0.40, C.stone, -0.18);
      // #67-#69: arched pediments over shop doorways, cornice & twin scrolled dormers
      for (const sd of [20.35, 27.80]) {
        slab(tools, F.f, sd, 3.55, 1.85, 0.45, 0.32, C.stone, -0.14);
        slab(tools, F.f, sd, 10.95, 1.55, 1.45, 0.55, C.stone, -0.45);
      }
      drawCornice(tools, F, 16.67, 31.63, 10.25, 10.85, C.stone, 0);
      // #71: cornice & twin dormers
      drawCornice(tools, F, 31.63, 38.80, 12.85, 13.65, C.stone, 5, 35.25);
      slab(tools, F.f, 33.80, 13.65, 1.35, 1.25, 0.55, C.stone, -0.45);
      slab(tools, F.f, 36.60, 13.65, 1.35, 1.25, 0.55, C.stone, -0.45);
      // #73: white stone bands, quoins, cornice & central dormer
      for (const yb of [7.55, 11.05]) longBand(tools, F, 38.85, 46.18, yb, yb + 0.22, 0.18, C.stone);
      for (const sq of [39.05, 45.98]) slab(tools, F.f, sq, 3.75, 0.45, 7.65, 0.30, C.stone, -0.18);
      slab(tools, F.f, 42.50, 3.35, 1.75, 0.42, 0.32, C.stone, -0.14);
      drawCornice(tools, F, 38.80, 46.23, 11.45, 12.45, C.stone, 4);
      slab(tools, F.f, 42.50, 12.45, 1.55, 1.35, 0.55, C.stone, -0.45);
      // #75A & #77-#79 cornices
      drawCornice(tools, F, 46.23, 52.40, 9.65, 10.20, C.stone, 3);
      drawCornice(tools, F, 52.40, 63.84, 14.15, 14.95, C.stone, 0);
    },
  };

  // Herengracht 498-500 N canal front (pand 0, E->W s=0..29.49)
  const fHeren: Front = {
    tag: 'w02-13',
    a: [17.70, -11.47],
    b: [-9.93, -17.86],
    n: norm2(0.2250, -0.9744),
    ownEdge: true,
    segs: [
      // #500 5-bay patrician house (s 0..16.15)
      {
        s: [0, 16.15],
        bands: [[0.35, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 8.15, w: 1.20, y: [0.45, 3.15], o: DOOR(C.dark)},
          ...[1.85, 5.00, 11.30, 14.45].map(s => ({s, w: 1.15, y: [0.45, 3.05] as [number, number], o: SASH(2)})),
          ...[1.85, 5.00, 8.15, 11.30, 14.45].flatMap(s => [
            {s, w: 1.25, y: [4.15, 7.95] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [9.05, 12.05] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [13.25, 15.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #498 3-bay patrician house (s 16.15..29.49)
      {
        s: [16.15, 29.49],
        bands: [[0.55, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 22.80, w: 1.25, y: [1.35, 4.35], o: DOOR(C.dark)},
          {s: 18.60, w: 1.35, y: [1.35, 4.65], o: SASH(2)},
          {s: 27.00, w: 1.35, y: [1.15, 4.05], o: SASH(2)},
          ...[18.60, 22.80, 27.00].flatMap(s => [
            {s, w: 1.35, y: [5.45, 8.95] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [9.95, 12.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // Rusticated white corner quoins on #500 & #498
      for (const sq of [0.35, 15.85, 16.45, 29.15]) {
        slab(tools, F.f, sq, 0.55, 0.50, 14.50, 0.30, C.stone, -0.18);
      }
      // #500 classical white central doorway surround, curved hood & upper balcony cornice
      slab(tools, F.f, 8.15, 3.25, 2.25, 0.48, 0.36, C.stone, -0.16);
      slab(tools, F.f, 7.20, 0.35, 0.38, 8.10, 0.32, C.stone, -0.16);
      slab(tools, F.f, 9.10, 0.35, 0.38, 8.10, 0.32, C.stone, -0.16);
      slab(tools, F.f, 8.15, 8.10, 2.65, 0.55, 0.48, C.stone, -0.16);
      slab(tools, F.f, 8.15, 12.25, 2.55, 0.42, 0.52, C.stone, -0.16);
      drawCornice(tools, F, 0, 16.15, 15.65, 16.55, C.stone, 8);
      // #498 stone stoop, carved doorway portal, curved hood, central attic crest & hoist beam
      drawStoop(tools, F, 22.80, 2.45, 1.30, 1.35);
      slab(tools, F.f, 22.80, 4.45, 2.55, 0.55, 0.44, C.stone, -0.16);
      slab(tools, F.f, 21.85, 4.95, 0.35, 4.40, 0.32, C.stone, -0.16);
      slab(tools, F.f, 23.75, 4.95, 0.35, 4.40, 0.32, C.stone, -0.16);
      slab(tools, F.f, 22.80, 9.35, 2.35, 0.52, 0.42, C.stone, -0.16);
      drawCornice(tools, F, 16.15, 29.49, 13.65, 14.65, C.stone, 5, 20.50);
      slab(tools, F.f, 22.80, 14.65, 3.60, 1.85, 0.40, C.stone, -0.18);
    },
  };

  // Keep internal lightwells, high rooftop walls (yb > 0.8), and external party walls at East (#502) and South (Keizersgracht corner) plain
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w) || w.yb > 0.8
    || (w.n[0] > 0.90 && w.cx > 14)
    || (w.n[1] > 0.90 && w.cz > 40);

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
    fronts: [fVijzel, fHeren],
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
