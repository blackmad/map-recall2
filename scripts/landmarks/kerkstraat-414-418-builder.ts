import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './kerkstraat-414-418-footprints.json';
import {C, DOOR, drawCornice, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Kerkstraat 414-418 historic street infill (2 panden: RM 2953 anchored at BAG 0363100012182621).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/kerkstraat-414-418-brief.md & spans-sheet.jpg:
 *  - Kerkstraat N street front (16.35 m, E->W):
 *     * #418 (pand 1, s 0..6.62, yt=7.95, RM 2953): white-plastered 3-bay 2-storey house with broad
 *       white ground shopfront, paired dark doors, deep white eaves cornice and 4-light box dormer;
 *     * #414-416 (pand 0, s 6.62..16.35, yt=7.48..7.51): dark charcoal brick 4-bay 2-storey house
 *       over grey stone plinth with white timber ground pui & multipane sashes.
 */
export function buildKerkstraat414418(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fKerk: Front = {
    tag: 'w02-344',
    a: [10.28, -5.13],
    b: [-5.20, 0.15],
    n: norm2(-0.3228, -0.9465),
    ownEdge: true,
    segs: [
      // #418 white-plastered 3-bay house (pand 1, s 0..6.62, yt=7.95)
      {
        s: [0, 6.62],
        bands: [[99, C.stone]],
        wins: [
          {s: 1.00, w: 0.90, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 2.15, w: 0.90, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 4.55, w: 2.75, y: [0.25, 2.75], o: SHOP(3)},
          ...[1.25, 3.30, 5.35].map(s => ({s, w: 1.25, y: [3.65, 6.15] as [number, number], o: SASH(2)})),
        ],
      },
      // #414-416 dark charcoal 4-bay house (pand 0, s 6.62..16.35, yt=7.48)
      {
        s: [6.62, 16.35],
        bands: [[0.85, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 7.75, w: 0.85, y: [0.25, 2.65], o: DOOR(C.dark)},
          {s: 9.45, w: 1.95, y: [0.45, 2.65], o: SHOP(3)},
          {s: 11.85, w: 0.90, y: [0.25, 2.65], o: DOOR(C.dark)},
          {s: 14.35, w: 2.15, y: [0.95, 2.35], o: SASH(2)},
          ...[7.95, 10.15, 12.65, 14.95].map(s => ({s, w: 1.15, y: [3.65, 5.95] as [number, number], o: SASH(2)})),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 6.62, 6.85, 7.65, C.stone, 4);
      drawCornice(tools, F, 6.62, 16.35, 6.85, 7.35, C.stone, 5, 11.45);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: [0.95, 2.85], pitch: 2.5, w: 0.95, o: {...SASH(2), depth: 0.16}},
      {y: [3.65, 5.95], pitch: 2.5, w: 0.95, o: {...SASH(2), depth: 0.16}},
    ];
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
