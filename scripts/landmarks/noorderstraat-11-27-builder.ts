import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './noorderstraat-11-27-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawCorniceAt,
  drawDormerAt,
  drawGableTrimAt,
  drawPortalAt,
  drawStepGableAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  SASH,
  SHOP,
  shopSeg,
  type MultiPandSrc,
} from './ah03-ne-kit';

/**
 * Noorderstraat 11-27 (7 pands):
 * Historic Weteringbuurt weaver street front: #11 1718 townhouse with raised stone stoop,
 * #13-17 intimate 17th-18th c. brown-brick weaver cottages with ground workshop bays and
 * neck/stepped gables, #19-21 1941 brown-brick block over dark charcoal garage bay, and
 * #25-27 tall 18th-c. houses.
 */
export function buildNoorderstraat1127(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // South Noorderstraat front (W->E: #11 -> #13 -> #15 -> #17 -> #19-21 -> #25 -> #27)
  const fNoorder: Front = {
    tag: 'w01-193',
    a: [-20.94, 2.23],
    b: [22.03, 12.09],
    n: norm2(-0.2237, 0.9747),
    ownEdge: true,
    segs: [
      // Noorderstraat 11 (s 0..6.17, y=1718, yt=12.85)
      houseSeg(0.00, 6.17, [[1.25, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: [1.45, 3.70], doorY: [1.35, 3.70], winW: 1.00,
      }),
      // Noorderstraat 13 (s 6.17..10.40, y=1674, yt=11.86, step=8.17): weaver cottage with triple ground doors
      {
        s: [6.17, 10.40],
        bands: [[99, C.brick]],
        wins: [
          ...bayRow(6.17, 10.40, 3, [[0.35, 2.75]], {doorIdx: [0, 1, 2], winW: 0.90, doorCol: C.dark}),
          ...bayRow(6.17, 10.40, 3, [[3.65, 5.85], [6.45, 7.95]], {winW: 0.90, sashO: SASH(2)}),
        ],
      },
      // Noorderstraat 15 (s 10.40..14.60, y=1725, yt=11.82, step=8.32): weaver cottage
      shopSeg(10.40, 14.60, [[99, C.brick]], [[3.75, 5.95], [6.55, 8.05]], {
        nUpper: 2, sideDoorS: 13.85, shopY: [0.45, 2.85], winW: 0.95,
      }),
      // Noorderstraat 17 (s 14.60..18.80, y=1725, yt=11.83, step=8.63): weaver cottage
      shopSeg(14.60, 18.80, [[99, C.brick]], [[3.75, 5.95], [6.55, 8.05]], {
        nUpper: 2, sideDoorS: 18.05, shopY: [0.45, 2.85], winW: 0.95,
      }),
      // Noorderstraat 19-21 (s 19.50..31.44, y=1941, yt=12.17..14.12): dark charcoal garage base + brick upper
      {
        s: [19.50, 31.44],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 20.75, w: 1.00, y: [0.25, 2.80], o: DOOR(C.dark)},
          {s: 24.50, w: 3.40, y: [0.20, 2.85], o: {...DOOR(C.dark), cols: 2, bars: [2.15]}},
          {s: 28.50, w: 2.20, y: [0.45, 2.85], o: SHOP(2, C.dark)},
          ...bayRow(19.50, 31.44, 5, [[4.10, 6.50], [7.25, 9.35], [10.05, 11.75]], {winW: 1.05, sashO: SASH(2)}),
        ],
      },
      // Noorderstraat 25 (s 31.44..37.74, y=1773, yt=17.02)
      houseSeg(31.44, 37.74, [[99, C.red]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: [0.65, 3.25], doorY: [0.25, 3.25], winW: 1.05,
      }),
      // Noorderstraat 27 (s 37.74..44.09, y=1709, yt=12.49)
      houseSeg(37.74, 44.09, [[99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: [0.65, 3.25], doorY: [0.25, 3.25], winW: 1.00,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNoorder);
      drawStoopAt(tools, F, 1.05, 1.40, 1.12, 0.90, true, fl(1.05));
      drawCorniceAt(tools, F, 0.10, 6.05, 10.65, 11.20, C.stone, 3, undefined, fl(3.08));
      drawDormerAt(tools, F, 3.08, 11.35, 1.35, 1.25, 0.90, C.stone, C.flatRoof, fl(3.08) - 0.35);
      // #13-17 weaver cottage gables
      drawPortalAt(tools, F, 8.28, 0.25, 3.15, 3.60, C.stone, fl(8.28));
      drawStepGableAt(tools, F, 8.28, 8.30, 3.60, 11.65, C.brick, 4, fl(8.28));
      drawGableTrimAt(tools, F, 12.50, 8.45, 3.40, 11.65, C.stone, true, fl(12.50));
      drawGableTrimAt(tools, F, 16.70, 8.75, 3.40, 11.65, C.stone, true, fl(16.70));
      // #19-21 white cornice & stone garage lintel
      drawCorniceAt(tools, F, 19.60, 31.30, 11.80, 12.25, C.stone, 5, undefined, fl(25.50));
      // #25-27 cornices & dormers
      drawCorniceAt(tools, F, 31.55, 37.65, 13.05, 13.65, C.stone, 3, 34.59, fl(34.59));
      drawDormerAt(tools, F, 34.59, 14.15, 1.45, 1.35, 0.95, C.stone, C.flatRoof, fl(34.59) - 0.35);
      drawCorniceAt(tools, F, 37.85, 43.95, 10.15, 10.65, C.stone, 3, undefined, fl(40.91));
      drawDormerAt(tools, F, 40.91, 11.05, 1.35, 1.25, 0.90, C.stone, C.flatRoof, fl(40.91) - 0.35);
    },
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fNoorder]),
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
