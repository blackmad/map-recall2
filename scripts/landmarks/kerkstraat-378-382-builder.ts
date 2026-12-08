import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './kerkstraat-378-382-footprints.json';
import {C, DOOR, drawGableTrim, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RIBBON, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Kerkstraat 378-382 street infill (2 panden anchored at BAG 0363100012172017).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/kerkstraat-378-382-brief.md & contact.jpg:
 *  - Kerkstraat N street front (12.59 m, E->W):
 *     * #380-382 (pand 1, s 0..8.66, st=12.34..12.60, yt=16.56): paired brown-brick 4-storey warehouse
 *       klokgevels with broad white-framed multipane coach doors, triple-light windows & twin bell-gable crests;
 *     * #378 (pand 0, s 8.66..12.59, yt=8.93): white-plastered 3-storey modern house over dark tiled plinth
 *       with cantilevered projecting concrete/steel balconies.
 */
export function buildKerkstraat378382(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fKerk: Front = {
    tag: 'w02-343',
    a: [9.39, -6.68],
    b: [-2.62, -2.93],
    n: norm2(-0.2984, -0.9544),
    ownEdge: true,
    segs: [
      // #380-382 twin warehouse klokgevels (pand 1, s 0..8.66, st=12.34..12.60, yt=16.56)
      {
        s: [0, 8.66],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 0.90, w: 0.85, y: [0.25, 2.95], o: DOOR(C.dark)},
          {s: 2.65, w: 1.95, y: [0.25, 2.95], o: SHOP(2)},
          {s: 5.95, w: 1.95, y: [0.25, 2.95], o: SHOP(2)},
          {s: 7.75, w: 0.85, y: [0.25, 2.95], o: DOOR(C.dark)},
          ...[2.20, 6.45].flatMap(s => [
            {s, w: 2.35, y: R1, o: RIBBON(3, 1)},
            {s, w: 2.35, y: R2, o: RIBBON(3, 1)},
            {s, w: 2.15, y: R3, o: RIBBON(3, 1)},
          ]),
        ],
      },
      // #378 white-stucco modern balcony infill (pand 0, s 8.66..12.59, yt=8.93)
      {
        s: [8.66, 12.59],
        bands: [[2.95, C.charcoal], [99, C.stone]],
        wins: [
          {s: 9.45, w: 0.90, y: [0.25, 2.65], o: DOOR(C.dark)},
          {s: 11.20, w: 1.75, y: [0.25, 2.65], o: SHOP(2)},
          {s: 10.65, w: 2.75, y: [3.45, 5.45], o: RIBBON(3, 1)},
          {s: 10.65, w: 2.75, y: [6.25, 8.25], o: RIBBON(3, 1)},
        ],
      },
    ],
    extra: (tools, F) => {
      // Twin klokgevel crests & hoist beams (#382 at s=2.20, #380 at s=6.45)
      drawGableTrim(tools, F, 2.20, 12.35, 2.80, 16.05, C.stone, true);
      drawGableTrim(tools, F, 6.45, 12.35, 2.80, 16.05, C.stone, true);
      // #378 projecting concrete/steel balconies at 1st and 2nd floors
      for (const yB of [3.20, 6.00]) {
        slab(tools, F.f, 10.65, yB, 3.25, 0.18, 0.85, C.plinth, -0.04);
        slab(tools, F.f, 10.65, yB + 0.18, 3.25, 0.78, 0.08, C.walnut, 0.75);
      }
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
