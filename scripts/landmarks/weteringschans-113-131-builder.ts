import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './weteringschans-113-131-footprints.json';
import {
  bayRow,
  C,
  defaultDenTexZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawDormerAt,
  drawOrielAt,
  drawSpeklagenAt,
  frontOutFn,
  norm2,
  orientFronts,
  prepareDenTexShell,
  R1,
  R2,
  R3,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ah07-west-kit';

/**
 * Weteringschans 113-131 (9 pands):
 * - #113-121 (1867): charcoal-painted brick row with Carl Denig dark shopfronts, white 1st-floor oriel & balconies
 * - #123-125 (1867): brown-brick townhouses with wide white-framed shopfronts & iron balconies
 * - #127-131 (1867-1870): curving brown-brick facade with red-framed shopfront, grey garage portal & stone window hoods.
 */
export function buildWeteringschans113131(_w: number, _d: number, b: BuildingTools) {
  const src = prepareDenTexShell(source as unknown as MultiPandSrc, true);

  const fStreet: Front = {
    tag: 'w01-219',
    a: [-14.76, 8.44],
    b: [34.97, 48.03],
    n: norm2(-0.6220, 0.7830),
    ownEdge: true,
    segs: [
      // #113-121 (0..25.5)
      {
        s: [0.00, 25.50],
        bands: [[0.55, C.plinth], [3.55, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 3.10, w: 3.40, y: [0.25, 3.05], o: SHOP(3, C.dark)},
          {s: 8.60, w: 3.20, y: [0.25, 3.05], o: SHOP(3, C.dark)},
          {s: 14.50, w: 3.20, y: [0.25, 3.05], o: SHOP(3, C.dark)},
          {s: 21.20, w: 3.20, y: [0.25, 3.05], o: SHOP(3, C.dark)},
          ...bayRow(0.60, 24.90, 9, [R1, R2, R3], {margin: 0.40, winW: 1.15, sashO: SASH(2)}),
        ],
      },
      // #123-125 (25.5..40.5)
      {
        s: [25.50, 40.50],
        bands: [[0.65, C.plinth], [99, C.brick]],
        wins: [
          {s: 26.80, w: 1.00, y: [0.20, 3.05], o: DOOR(C.dark)},
          {s: 29.80, w: 3.40, y: [0.35, 3.05], o: SHOP(3, C.dark)},
          {s: 32.60, w: 1.00, y: [0.20, 3.05], o: DOOR(C.dark)},
          {s: 36.80, w: 4.10, y: [0.35, 3.05], o: SHOP(3, C.dark)},
          ...bayRow(26.10, 39.90, 6, [R1, R2, R3], {margin: 0.40, winW: 1.15, sashO: SASH(2)}),
        ],
      },
      // #127-131 (40.5..63.6)
      {
        s: [40.50, 63.60],
        bands: [[0.65, C.plinth], [3.65, C.stone], [99, C.brick]],
        wins: [
          {s: 45.20, w: 5.40, y: [0.25, 3.15], o: SHOP(4, C.red)},
          {s: 50.60, w: 1.10, y: [0.20, 3.15], o: DOOR(C.dark)},
          {s: 55.80, w: 4.80, y: [0.25, 3.05], o: SHOP(3, C.stone)},
          ...bayRow(41.20, 62.90, 8, [R1, R2, R3], {margin: 0.40, winW: 1.25, sashO: SASH(2)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fStreet);
      drawOrielAt(tools, F, 18.20, 4.10, 2.05, 2.55, 0.80, C.frame, fl(18.20));
      for (const bx of [9.60, 29.80, 36.80, 46.50]) {
        drawBalconyAt(tools, F, bx, 4.10, 2.20, 0.70, C.dark, fl(bx));
      }
      drawSpeklagenAt(tools, F, 40.60, 63.40, [6.45, 9.35, 12.10], C.stone, fl(52.0));
      drawCorniceAt(tools, F, 0.00, 63.60, 12.40, 12.95, C.frame, 18, undefined, fl(31.0));
      for (const dx of [6.50, 18.20, 30.00, 37.00, 46.50, 56.50]) {
        drawDormerAt(tools, F, dx, 13.30, 1.55, 1.45, 0.90, C.frame, C.flatRoof, fl(dx) - 0.40);
      }
    },
  };

  // #113 NW Weteringstraat corner wall
  const fWetering: Front = {
    tag: 'w02-309',
    a: [-0.71, -10.23],
    b: [-14.60, 7.00],
    n: norm2(-0.7785, -0.6277),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 22.14],
        bands: [[0.55, C.plinth], [3.55, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 16.50, w: 4.20, y: [0.25, 3.05], o: SHOP(3, C.dark)},
          ...bayRow(1.20, 21.00, 6, [R1, R2, R3], {margin: 0.45, winW: 1.15, sashO: SASH(2)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fWetering);
      drawCorniceAt(tools, F, 0.00, 22.14, 12.40, 12.95, C.frame, 6, undefined, fl(11.0));
    },
  };

  // Singelgracht rear brick arched boathouse / waterside serres (w09-129 / w07-39)
  const fRearCanal: Front = {
    tag: 'w07-39',
    a: [45.17, 31.09],
    b: [14.85, 11.85],
    n: norm2(0.6275, -0.7786),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 35.80],
        bands: [[3.65, C.stone], [99, C.brick]],
        wins: bayRow(1.50, 34.50, 9, [[0.85, 2.95], R1, R2, R3], {margin: 0.45, winW: 1.25, sashO: SASH(2)}),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultDenTexZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fStreet, fWetering, fRearCanal]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 14.8,
    setbackColour: C.flatRoof,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.slate : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
