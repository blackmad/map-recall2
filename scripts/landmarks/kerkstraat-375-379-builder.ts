import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './kerkstraat-375-379-footprints.json';
import {C, DOOR, drawCornice, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Kerkstraat 375-379 infill row (3 contiguous panden anchored at BAG 0363100012178701).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/kerkstraat-375-379-brief.md & spans-sheet.jpg:
 *  - Kerkstraat S street front (19.37 m, W->E):
 *     * #375 (pand 0, s 0.23..5.55, yt=13.40): 3-bay dark brown-grey brick 4-storey house with white ground shopfront,
 *       deep white eaves cornice & hoist beam;
 *     * #377 (pand 1, s 5.55..10.86, yt=12.50..14.55): 2-bay dark charcoal brick 4-storey house with white cornice & dormer;
 *     * #379 (pand 2, s 10.86..19.37, st=13.52..13.95, yt=16.98): 3-bay warm brown-brick house with ochre-yellow shop fascia & cornice.
 */
export function buildKerkstraat375379(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fKerk: Front = {
    tag: 'w02-164',
    a: [0.20, 11.50],
    b: [18.92, 6.11],
    n: norm2(0.2769, 0.9609),
    ownEdge: true,
    segs: [
      // #375 (pand 0, s 0.23..5.55, yt=13.40)
      {
        s: [0.23, 5.55],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 1.15, w: 0.90, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 3.35, w: 2.35, y: [0.25, 2.85], o: SHOP(3)},
          ...[1.25, 2.90, 4.55].flatMap(s => [
            {s, w: 1.00, y: R1, o: SASH(2)},
            {s, w: 1.00, y: R2, o: SASH(2)},
            {s, w: 0.95, y: R3, o: SASH(2)},
          ]),
        ],
      },
      // #377 (pand 1, s 5.55..10.86, yt=12.50..14.55)
      {
        s: [5.55, 10.86],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 7.45, w: 2.15, y: [0.25, 2.85], o: SHOP(2)},
          {s: 9.75, w: 0.95, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...[7.15, 9.45].flatMap(s => [
            {s, w: 1.15, y: R1, o: SASH(2)},
            {s, w: 1.15, y: R2, o: SASH(2)},
            {s, w: 1.10, y: R3, o: SASH(2)},
          ]),
        ],
      },
      // #379 (pand 2, s 10.86..19.37, st=13.52..13.95, yt=16.98)
      {
        s: [10.86, 19.37],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 13.65, w: 3.25, y: [0.25, 2.65], o: SHOP(3)},
          {s: 17.65, w: 1.05, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...[12.55, 15.10, 17.65].flatMap(s => [
            {s, w: 1.15, y: R1, o: SASH(2)},
            {s, w: 1.15, y: R2, o: SASH(2)},
            {s, w: 1.10, y: R3, o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.23, 5.55, 12.45, 13.25, C.stone, 3, 2.90);
      drawCornice(tools, F, 5.55, 10.86, 11.95, 12.45, C.stone, 3);
      // #379 yellow shop fascia band + cornice
      slab(tools, F.f, 15.10, 2.70, 8.20, 0.65, 0.18, C.red, -0.04);
      drawCornice(tools, F, 10.86, 19.37, 12.75, 13.45, C.stone, 4, 15.10);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: [1.30, 3.65], pitch: 2.6, w: 0.95, o: {...SASH(2), depth: 0.16}},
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
