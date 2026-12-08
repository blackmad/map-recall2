import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './paardenstraat-7-15-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawCorniceAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  safeBayRow,
  SHOP,
  type MultiPandSrc,
} from './ag03-north-kit';

/**
 * Paardenstraat 7-15 (4 pands):
 * Cohesive 1929 Amsterdam School / early-modernist brick row along Paardenstraat
 * with alternating brown and red brickwork, dark masonry plinths, service carriage openings,
 * and tall stacked staircase/window bays.
 */
export function buildPaardenstraat715(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fPaardenstraat: Front = {
    tag: 'w01-279',
    a: [-8.81, -3.40],
    b: [-11.51, 13.49],
    n: norm2(-0.9875, -0.1579),
    ownEdge: true,
    segs: [
      // Paardenstraat 7-11 (177691/177690, s=0..5.95, yt=17.71): brown brick 5-storey
      {
        s: [0, 5.95],
        bands: [[3.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.55, w: 1.35, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 4.15, w: 2.30, y: [0.25, 2.85], o: SHOP(2)},
          ...safeBayRow(0.31, 5.95, 3, [R1, R2, R3, R4], 17.50, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
      // Paardenstraat 13 (177693, s=5.95..11.77, yt=17.71): warm red brick 5-storey
      {
        s: [5.95, 11.77],
        bands: [[3.25, C.charcoal], [99, C.red]],
        wins: [
          {s: 7.45, w: 1.40, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 10.10, w: 2.30, y: [0.25, 2.85], o: SHOP(2)},
          ...safeBayRow(5.95, 11.77, 3, [R1, R2, R3, R4], 17.50, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
      // Paardenstraat 15 (177692, s=11.77..17.10, yt=10.00): 3-storey warehouse/garage wing
      {
        s: [11.77, 17.10],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 14.43, w: 3.60, y: [0.25, 2.85], o: SHOP(3, C.dark)},
          ...safeBayRow(11.77, 17.10, 3, [R1, R2], 9.85, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fp = frontOutFn(src, fPaardenstraat);
      drawCorniceAt(tools, F, 0.20, 11.70, 17.05, 17.60, C.stone, 6, undefined, fp(5.95));
      drawCorniceAt(tools, F, 11.80, 17.00, 9.40, 9.90, C.stone, 3, undefined, fp(14.43));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fPaardenstraat],
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 99,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
