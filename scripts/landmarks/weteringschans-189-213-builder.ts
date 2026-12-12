import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './weteringschans-189-213-footprints.json';
import {
  bayRow,
  C,
  defaultDenTexZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawOrielAt,
  drawSpeklagenAt,
  drawStepGableAt,
  frontOutFn,
  norm2,
  orientFronts,
  prepareDenTexShell,
  R1,
  R2,
  R3,
  RIBBON,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ah07-west-kit';

/**
 * Weteringschans 189-213 (8 pands):
 * - #189-191 (1856-1905): red-brick balcony front + charcoal Neo-Renaissance twin-pediment step-gable facade
 * - #193-205 (1881-2003): brick townhouses w/ white wooden oriels, Charles shopfront & #201-205 stuccoed row
 * - #207-213 (1896-2004): yellow-tan brick apartments w/ arched portal & #213 modern stone corner.
 */
export function buildWeteringschans189213(_w: number, _d: number, b: BuildingTools) {
  const src = prepareDenTexShell(source as unknown as MultiPandSrc, true);

  const fStreet: Front = {
    tag: 'w04-185',
    a: [-3.72, 9.30],
    b: [67.34, 15.86],
    n: norm2(-0.0950, 0.9955),
    ownEdge: true,
    segs: [
      // #189 (0..5.74)
      {
        s: [0.00, 5.74],
        bands: [[3.55, C.plinth], [99, C.red]],
        wins: [
          {s: 2.87, w: 4.10, y: [0.25, 3.05], o: SHOP(3, C.dark)},
          {s: 2.87, w: 3.80, y: [3.95, 5.20], o: RIBBON(3, 1)},
          ...bayRow(0.55, 5.20, 3, [[6.45, 8.65], [9.45, 11.45]], {margin: 0.35, winW: 1.05, sashO: SASH(2)}),
        ],
      },
      // #191 (5.74..10.90) charcoal step gable
      {
        s: [5.74, 10.90],
        bands: [[3.55, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 8.32, w: 3.80, y: [0.25, 3.05], o: SHOP(3, C.dark)},
          ...bayRow(6.15, 10.50, 3, [[4.25, 6.45], [7.25, 9.35]], {margin: 0.30, winW: 1.05, sashO: SASH(2)}),
        ],
      },
      // #193-197 (10.90..29.60)
      {
        s: [10.90, 29.60],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 13.50, w: 3.40, y: [0.25, 3.05], o: SHOP(3, C.dark)},
          {s: 19.20, w: 4.20, y: [0.25, 3.05], o: SHOP(3, C.red)},
          {s: 25.50, w: 3.80, y: [0.25, 3.05], o: SHOP(3, C.dark)},
          ...bayRow(11.40, 29.00, 7, [R1, R2, R3], {margin: 0.40, winW: 1.25, sashO: SASH(2)}),
        ],
      },
      // #201-205 white stucco (29.60..45.40)
      {
        s: [29.60, 45.40],
        bands: [[3.55, C.charcoal], [99, C.stone]],
        wins: [
          {s: 33.50, w: 4.20, y: [0.25, 3.05], o: SHOP(3, C.dark)},
          {s: 41.20, w: 4.20, y: [0.25, 3.05], o: SHOP(3, C.dark)},
          ...bayRow(30.20, 44.80, 6, [R1, R2], {margin: 0.40, winW: 1.15, sashO: SASH(2)}),
        ],
      },
      // #207-211 yellow-tan brick + portal (45.40..59.60)
      {
        s: [45.40, 59.60],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 48.20, w: 1.85, y: [0.85, 2.95], o: SASH(2)},
          {s: 52.40, w: 1.45, y: [0.20, 3.15], o: DOOR(C.stone)},
          {s: 56.60, w: 2.20, y: [0.85, 2.95], o: SASH(2)},
          ...bayRow(46.00, 59.00, 5, [R1, R2, R3], {margin: 0.40, winW: 1.25, sashO: SASH(2)}),
        ],
      },
      // #213 modern corner (59.60..71.36)
      {
        s: [59.60, 71.36],
        bands: [[3.45, C.charcoal], [99, C.stone]],
        wins: [
          {s: 65.50, w: 6.40, y: [0.25, 3.05], o: SHOP(4, C.dark)},
          ...bayRow(60.40, 70.60, 4, [R1, R2, R3], {margin: 0.45, winW: 1.45, sashO: RIBBON(2, 1)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fStreet);
      drawBalconyAt(tools, F, 2.87, 6.25, 3.80, 0.70, C.dark, fl(2.87));
      drawStepGableAt(tools, F, 8.32, 10.60, 4.40, 14.50, C.charcoal, fl(8.32));
      drawSpeklagenAt(tools, F, 5.85, 10.75, [4.65, 6.85, 9.65], C.stone, fl(8.3));
      drawOrielAt(tools, F, 14.80, 4.10, 1.95, 2.55, 0.80, C.frame, fl(14.80));
      drawOrielAt(tools, F, 25.50, 4.10, 1.95, 5.40, 0.75, C.frame, fl(25.50));
      drawOrielAt(tools, F, 37.50, 4.10, 1.85, 2.55, 0.75, C.frame, fl(37.50));
      drawCorniceAt(tools, F, 29.60, 45.40, 10.40, 10.90, C.frame, 6, undefined, fl(37.5));
      for (const bx of [52.40]) {
        drawBalconyAt(tools, F, bx, 4.10, 1.85, 0.60, C.dark, fl(bx));
        drawBalconyAt(tools, F, bx, 7.10, 1.85, 0.60, C.dark, fl(bx));
      }
      drawCorniceAt(tools, F, 45.40, 59.60, 13.00, 13.45, C.frame, 0, undefined, fl(52.5));
    },
  };

  const fEast213: Front = {
    tag: 'w02-96',
    a: [67.51, 14.32],
    b: [68.63, 4.14],
    n: norm2(0.9940, 0.1094),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 10.25],
        bands: [[3.45, C.charcoal], [99, C.stone]],
        wins: [
          {s: 5.10, w: 4.80, y: [0.25, 3.05], o: SHOP(3, C.dark)},
          ...bayRow(1.00, 9.25, 3, [R1, R2, R3], {margin: 0.45, winW: 1.45, sashO: RIBBON(2, 1)}),
        ],
      },
    ],
  };

  const fRear: Front = {
    tag: 'w03-6',
    a: [68.86, 1.91],
    b: [-2.07, -7.09],
    n: norm2(0.1000, -0.9950),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 71.50],
        bands: [[0.85, C.plinth], [99, C.stone]],
        wins: bayRow(2.00, 69.50, 18, [[1.05, 3.15], R1, R2, R3], {margin: 0.45, winW: 1.25, sashO: SASH(2)}),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultDenTexZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fStreet, fEast213, fRear]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 15.2,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
