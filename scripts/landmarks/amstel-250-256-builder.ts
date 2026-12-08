import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './amstel-250-256-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Amstel 250-256 & Kerkstraat SE corner ensemble (8 contiguous panden: 4 Rijksmonumenten
 * RM 244-247 + SE Kerkstraat corner wings, anchored at BAG 0363100012182811).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/amstel-250-256-brief.md & span crops:
 *  - Amstel E riverfront (37.8 m, S->N from SE corner at s=0 to #250 at s=37.8):
 *     * SE corner (pand 6 & 5, s 0..8.20): brown-brick corner houses with white storefront/garage
 *       base, 3-light ribbon windows & deep bracketed cornice;
 *     * #256 (pand 4 & 3, s 8.20..22.98): dark charcoal 4-bay mansion with full-height dark
 *       louvered shutters, white classical doorway surround, white cornice & turned stone
 *       roof balustrade + curved attic dormer;
 *     * #254 (pand 2, s 22.98..27.97): brown-brick 3-bay klokgevel with stone stoop, bright red
 *       loft shutters & sandstone crest;
 *     * #252 (pand 1, s 27.97..32.96): dark charcoal 3-bay klokgevel with stone stoop, bright red
 *       loft shutters & sandstone crest;
 *     * #250 (pand 0, s 32.96..37.82): white-plastered 2-bay house with grey ground plinth & deep
 *       bracketed white cornice.
 *  - Kerkstraat S corner return (w02-163, 21.2 m): brown-brick 1939-43 wing with projecting white
 *    canted timber oriel bay over stone lintel and garage/shop doors.
 */
export function buildAmstel250256(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fAmstel: Front = {
    tag: 'w01-73',
    a: [19.96, 31.01],
    b: [8.91, -5.16],
    n: norm2(0.9563, -0.2924),
    ownEdge: true,
    segs: [
      // SE corner south wing (pand 6, s 0..4.05)
      {
        s: [0, 4.05],
        bands: [[3.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 2.02, w: 2.65, y: [0.25, 2.75], o: SHOP(3)},
          ...[1.15, 2.90].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
      // SE corner ribbon wing (pand 5, s 4.05..8.20)
      {
        s: [4.05, 8.20],
        bands: [[3.15, C.stone], [99, C.brick]],
        wins: [
          {s: 4.75, w: 0.85, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 6.65, w: 2.15, y: [0.35, 2.75], o: SHOP(2)},
          ...[R1, R2, R3].map(y => ({s: 6.15, w: 2.65, y, o: SASH(3)})),
        ],
      },
      // #256 S+N 4-bay charcoal mansion with louvered shutters & balustrade (pand 4 & 3, s 8.20..22.98)
      {
        s: [8.20, 22.98],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 9.60, w: 0.95, y: [1.25, 3.65], o: DOOR(C.dark)},
          {s: 11.40, w: 1.45, y: [1.25, 3.65], o: SASH(2)},
          {s: 13.80, w: 0.95, y: [1.25, 3.65], o: DOOR(C.dark)},
          {s: 16.50, w: 1.15, y: [1.25, 3.85], o: DOOR(C.dark)},
          ...[19.10, 21.50].map(s => ({s, w: 1.15, y: [1.25, 3.85] as [number, number], o: SASH(2)})),
          ...[9.60, 11.80, 16.50, 19.10, 21.50].flatMap(s => [
            {s, w: 1.15, y: [4.45, 7.05] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.65, 9.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #254 brown brick klokgevel with red loft shutters (pand 2, s 22.98..27.97)
      {
        s: [22.98, 27.97],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 23.90, w: 0.95, y: [1.30, 3.85], o: DOOR(C.dark)},
          ...[25.45, 27.00].map(s => ({s, w: 0.90, y: RG, o: SASH(2)})),
          ...[23.90, 25.45, 27.00].flatMap(s => [
            {s, w: 0.88, y: [4.35, 6.75] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [7.45, 9.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #252 dark charcoal klokgevel with red loft shutters (pand 1, s 27.97..32.96)
      {
        s: [27.97, 32.96],
        bands: [[1.20, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 32.05, w: 0.95, y: [1.30, 3.85], o: DOOR(C.dark)},
          ...[28.90, 30.45].map(s => ({s, w: 0.90, y: RG, o: SASH(2)})),
          ...[28.90, 30.45, 32.05].flatMap(s => [
            {s, w: 0.88, y: [4.35, 6.75] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [7.45, 9.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #250 white-plastered 2-bay (pand 0, s 32.96..37.82)
      {
        s: [32.96, 37.82],
        bands: [[2.95, C.plinth], [99, C.stone]],
        wins: [
          {s: 34.25, w: 1.05, y: [0.35, 2.75], o: DOOR(C.dark)},
          {s: 36.50, w: 1.05, y: [0.45, 2.65], o: SASH(2)},
          ...[34.25, 36.50].flatMap(s => [
            {s, w: 1.15, y: [3.65, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.25, 9.75] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [10.55, 12.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // SE corner cornice + hoist beam
      drawCornice(tools, F, 4.05, 8.20, 13.30, 14.30, C.stone, 5, 6.15);
      // #256 dark louvered shutters, white classical doorway surround, cornice & stone roof balustrade
      for (const ySh of [4.45, 7.65]) {
        for (const sSh of [8.75, 10.45, 12.65, 15.65, 17.35, 19.95, 22.35]) {
          slab(tools, F.f, sSh, ySh, 0.52, 2.15, 0.16, C.walnut, -0.02);
        }
      }
      slab(tools, F.f, 16.50, 3.85, 1.55, 0.35, 0.28, C.stone, -0.14);
      drawCornice(tools, F, 8.20, 22.98, 9.85, 10.55, C.stone, 0);
      slab(tools, F.f, 15.60, 10.55, 14.40, 0.72, 0.22, C.stone, -0.06);
      // #254 & #252 stoops, red loft shutters & sandstone klokgevel crests
      drawStoop(tools, F, 23.90, 1.95, 1.15, 1.25);
      drawStoop(tools, F, 32.05, 1.95, 1.15, 1.25);
      for (const [sg, yb, yp] of [[25.45, 10.60, 15.40], [30.45, 11.20, 15.45]] as const) {
        drawGableTrim(tools, F, sg, yb, 2.40, yp, C.stone);
        slab(tools, F.f, sg - 0.88, yb + 0.65, 0.50, 1.20, 0.18, C.red, -0.02);
        slab(tools, F.f, sg + 0.88, yb + 0.65, 0.50, 1.20, 0.18, C.red, -0.02);
      }
      // #250 white cornice & twin hoist beams
      drawCornice(tools, F, 32.96, 37.82, 14.50, 16.20, C.stone, 4);
      slab(tools, F.f, 34.25, 16.25, 0.16, 0.16, 0.95, C.walnut, -0.06);
      slab(tools, F.f, 36.50, 16.25, 0.16, 0.16, 0.95, C.walnut, -0.06);
    },
  };

  // Kerkstraat SE corner return (pand 7 & 6, s 3.36..21.22)
  const fKerkCorner: Front = {
    tag: 'w02-163',
    a: [-0.25, 37.13],
    b: [20.05, 30.93],
    n: norm2(0.2924, 0.9563),
    ownEdge: true,
    segs: [
      {
        s: [3.36, 11.48],
        bands: [[3.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 5.50, w: 2.45, y: [0.25, 2.75], o: SHOP(3)},
          {s: 9.20, w: 1.05, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...[5.50, 9.20].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.25, y, o: SASH(2)}))),
        ],
      },
      {
        s: [11.48, 21.22],
        bands: [[3.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 13.50, w: 1.05, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 17.20, w: 2.65, y: [0.25, 2.75], o: SHOP(3)},
          ...[13.50, 16.50, 19.50].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      // Projecting white timber bay frame around s=5.50 windows (spandrels + side cheeks, no window occlusion)
      for (const sSide of [4.38, 6.62]) {
        slab(tools, F.f, sSide, 3.30, 0.26, 8.65, 0.52, C.stone, -0.04);
      }
      for (const [ySp, hSp] of [[3.30, 0.95], [6.82, 0.55], [9.62, 0.55], [11.90, 0.45]] as const) {
        slab(tools, F.f, 5.50, ySp, 2.50, hSp, 0.52, C.stone, -0.04);
      }
      drawCornice(tools, F, 11.48, 21.22, 13.30, 14.30, C.stone, 6);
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
    fronts: [fAmstel, fKerkCorner],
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
