import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './kerkstraat-425-451-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, RIBBON, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Kerkstraat 425-453 street frontage ensemble (12 contiguous panden: 3 Rijksmonumenten +
 * 1880 Garage Kerkstraat + 1939 projecting-bay row, anchored at BAG 0363100012182630).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/kerkstraat-425-451-brief.md & span crops:
 *  - Kerkstraat S front (72.5 m, W->E from #425 at s=0.9 to #453 at s=72.4):
 *     * #425-427 Garage Kerkstraat (pand 11, s 0.89..17.95): wide 6-bay Neo-Renaissance red-brown
 *       brick warehouse with cream tiled base, steel garage doors, white stone quoined pilasters &
 *       stepped central attic tower;
 *     * #429 (pand 10, s 17.95..21.97): narrow 2-bay brown-brick house with white shopframe & overhanging eaves;
 *     * #431, #433-435, #437-439 (pand 9, 8, 7, s 21.97..38.80): 1939 brown-brick row with
 *       3-storey projecting white-framed canted bays over black and bright red multi-pane garage doors;
 *     * #441 (pand 6, s 38.80..44.79): dark charcoal brick 3-bay klokgevel with white ground carriage
 *       doors, twin oval oculi and sandstone gable crest;
 *     * #443 (pand 5, s 44.79..50.32): warm red-brown brick 3-bay with tall white carriage doors;
 *     * #445-451 (pand 4..1, s 50.32..68.23): 2-storey brown-brick row with continuous grey-blue
 *       stone ground plinth, pilastered doorway surrounds & eaves hoist beams;
 *     * #453 (pand 0, s 68.23..72.44): 2-bay dark charcoal brick house beside the Amstel corner.
 */
export function buildKerkstraat425451(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Kerkstraat S street front (W->E, 72.5 m, tilted 0.56 deg to hug all 12 pands within 8 cm)
  const fKerk: Front = {
    tag: 'w01-164',
    a: [-65.69, 24.50],
    b: [3.79, 3.97],
    n: norm2(0.2834, 0.9590),
    ownEdge: true,
    segs: [
      // #425-427 Garage Kerkstraat BV (pand 11, s 0.89..17.95)
      {
        s: [0.89, 17.95],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 2.05, w: 1.35, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 4.55, w: 1.55, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 8.65, w: 2.15, y: [0.25, 2.85], o: SHOP(2)},
          {s: 12.25, w: 2.25, y: [0.25, 2.85], o: SHOP(3)},
          {s: 15.65, w: 2.25, y: [0.25, 2.85], o: SHOP(3)},
          ...[2.05, 4.55, 7.55, 9.75, 12.65, 15.55].flatMap(s => [
            {s, w: 1.15, y: [4.15, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.15, 9.25] as [number, number], o: SASH(2)},
          ]),
          {s: 7.55, w: 1.05, y: [10.45, 12.15], o: SASH(2)},
          {s: 9.75, w: 1.05, y: [10.45, 12.15], o: SASH(2)},
        ],
      },
      // #429 (pand 10, s 17.95..21.97)
      {
        s: [17.95, 21.97],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 19.35, w: 1.55, y: [0.25, 2.85], o: SHOP(2)},
          {s: 20.95, w: 0.90, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...[19.15, 20.85].flatMap(s => [
            {s, w: 0.95, y: [4.15, 6.35] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [6.85, 8.75] as [number, number], o: SASH(2)},
          ]),
          {s: 20.00, w: 2.35, y: [9.25, 10.15], o: RIBBON(4, 1)},
        ],
      },
      // #431 (pand 9, s 21.97..26.21)
      {
        s: [21.97, 26.21],
        bands: [[99, C.brick]],
        wins: [
          {s: 23.45, w: 2.25, y: [0.25, 2.75], o: SHOP(3)},
          {s: 25.45, w: 0.90, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...[R1, R2, R3].map(y => ({s: 23.45, w: 1.85, y, o: SASH(3)})),
          ...[R1, R2, R3].map(y => ({s: 25.45, w: 0.85, y, o: SASH(2)})),
        ],
      },
      // #433-435 (pand 8, s 26.21..32.80) - bright red multi-pane garage door
      {
        s: [26.21, 32.80],
        bands: [[99, C.brick]],
        wins: [
          {s: 27.65, w: 2.25, y: [0.25, 2.75], o: SHOP(3)},
          {s: 29.75, w: 0.90, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 31.45, w: 1.85, y: [0.25, 2.75], o: SHOP(2)},
          ...[R1, R2, R3].map(y => ({s: 27.65, w: 1.85, y, o: SASH(3)})),
          ...[R1, R2, R3].map(y => ({s: 29.75, w: 0.85, y, o: SASH(2)})),
          ...[R1, R2, R3].map(y => ({s: 31.45, w: 1.65, y, o: SASH(3)})),
        ],
      },
      // #437-439 (pand 7, s 32.80..38.80)
      {
        s: [32.80, 38.80],
        bands: [[99, C.brick]],
        wins: [
          {s: 34.45, w: 2.25, y: [0.25, 2.75], o: SHOP(3)},
          {s: 36.85, w: 0.95, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...[R1, R2, R3].map(y => ({s: 34.45, w: 1.85, y, o: SASH(3)})),
          ...[R1, R2, R3].map(y => ({s: 36.85, w: 0.90, y, o: SASH(2)})),
        ],
      },
      // #441 dark charcoal klokgevel with oculi (pand 6, s 38.80..44.79)
      {
        s: [38.80, 44.79],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: [
          {s: 39.65, w: 0.85, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 41.80, w: 2.15, y: [0.25, 2.85], o: SHOP(3)},
          {s: 43.95, w: 0.85, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...[39.80, 41.80, 43.80].flatMap(s => [
            {s, w: 1.00, y: [4.05, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.15, 9.15] as [number, number], o: SASH(2)},
          ]),
          {s: 41.80, w: 1.05, y: [9.75, 11.15], o: SASH(2)},
        ],
      },
      // #443 (pand 5, s 44.79..50.32)
      {
        s: [44.79, 50.32],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 45.65, w: 0.85, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 47.95, w: 2.25, y: [0.25, 2.85], o: SHOP(2)},
          ...[45.85, 47.55, 49.25].flatMap(s => [
            {s, w: 1.00, y: [4.05, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.15, 9.15] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [9.85, 11.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #445-451 row with continuous grey-blue stone plinth (pand 4..1, s 50.32..68.23)
      {
        s: [50.32, 68.23],
        bands: [[3.15, C.plinth], [99, C.brick]],
        wins: [
          // 4 houses across 17.9m (~4.45m each): doors + tall windows
          ...[51.25, 55.65, 60.15, 64.65].map(s => ({s, w: 0.95, y: [0.25, 2.85] as [number, number], o: DOOR(C.dark)})),
          ...[53.25, 57.65, 62.15, 66.65].map(s => ({s, w: 1.35, y: [0.45, 2.75] as [number, number], o: SASH(2)})),
          ...[51.35, 53.25, 55.65, 57.65, 60.15, 62.15, 64.65, 66.65].flatMap(s => [
            {s, w: 1.15, y: [3.85, 6.25] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.05, 9.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #453 dark charcoal 2-bay house beside Amstel corner (pand 0, s 68.23..72.44)
      {
        s: [68.23, 72.44],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 69.55, w: 1.55, y: [0.65, 2.75], o: SASH(2)},
          {s: 71.55, w: 0.85, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...[69.25, 70.65].flatMap(s => [
            {s, w: 1.05, y: [3.85, 6.25] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.05, 9.15] as [number, number], o: SASH(2)},
          ]),
          {s: 71.65, w: 0.65, y: [4.05, 5.45], o: SASH(1)},
        ],
      },
    ],
    extra: (tools, F) => {
      // #425-427 white stone quoined pilasters + dentil cornice + central towered dormer frame
      for (const sQ of [3.30, 6.05, 11.15, 14.10]) {
        slab(tools, F.f, sQ, 3.60, 0.34, 6.30, 0.20, C.stone, -0.06);
      }
      slab(tools, F.f, 9.42, 9.95, 16.90, 0.70, 0.42, C.stone, -0.06);
      for (const sP of [6.55, 8.65, 10.75]) {
        slab(tools, F.f, sP, 10.65, 0.32, 2.65, 0.32, C.stone, -0.06);
      }
      slab(tools, F.f, 8.65, 12.60, 4.50, 0.75, 0.34, C.stone, -0.06);
      // #429 eaves cornice anchored into pand 10 (d=-0.08)
      slab(tools, F.f, 19.96, 10.25, 3.94, 0.70, 0.42, C.stone, -0.10);
      // 1939 projecting canted bays (#431, #433, #435, #437) - side cheeks & spandrels only (zero poke)
      for (const sBay of [23.45, 27.65, 31.45, 34.45]) {
        const bw = sBay === 31.45 ? 1.85 : 2.10;
        for (const sSide of [sBay - bw / 2 - 0.12, sBay + bw / 2 + 0.12]) {
          slab(tools, F.f, sSide, 3.35, 0.22, 9.15, 0.58, C.brick, -0.08);
        }
        for (const [ySp, hSp] of [[3.35, 0.85], [6.80, 0.55], [9.60, 0.55]] as const) {
          slab(tools, F.f, sBay, ySp, bw + 0.45, hSp, 0.58, C.brick, -0.08);
        }
      }
      // #433 bright red painted garage door mullions & surround
      for (const sR of [26.60, 27.65, 28.70]) {
        slab(tools, F.f, sR, 0.25, 0.18, 2.55, 0.18, C.red, -0.04);
      }
      slab(tools, F.f, 27.65, 2.75, 2.35, 0.22, 0.18, C.red, -0.04);
      slab(tools, F.f, 30.38, 12.55, 16.70, 0.90, 0.42, C.stone, -0.06);
      // #441 dark charcoal klokgevel crest + oculi & #443 cornice
      for (const sOc of [39.95, 43.65]) {
        slab(tools, F.f, sOc, 9.65, 0.52, 0.62, 0.22, C.stone, -0.04);
      }
      drawGableTrim(tools, F, 41.80, 9.45, 2.40, 13.75, C.stone, false);
      drawCornice(tools, F, 44.79, 50.32, 11.65, 12.45, C.stone, 4);
      // #445-451 white doorway hoods + deep eaves cornice (strictly below 9.72m eave) + twin hoist beams
      for (const sD of [51.25, 55.65, 60.15, 64.65]) {
        slab(tools, F.f, sD, 2.95, 1.25, 0.22, 0.26, C.stone, -0.04);
      }
      drawCornice(tools, F, 50.32, 68.23, 9.15, 9.68, C.stone, 8);
      for (const sH of [53.25, 62.15, 69.95]) {
        slab(tools, F.f, sH, 9.72, 0.16, 0.16, 0.95, C.walnut, -0.04);
      }
      drawCornice(tools, F, 68.23, 72.44, 9.15, 9.68, C.stone, 3);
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
    fronts: [fKerk],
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
