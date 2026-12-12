import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './weteringschans-179-187e-footprints.json';
import {
  bayRow,
  C,
  defaultDenTexZone,
  DOOR,
  drawCorniceAt,
  drawOrielAt,
  frontOutFn,
  norm2,
  orientFronts,
  prepareDenTexShell,
  R1,
  R2,
  R3,
  R4,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ah07-west-kit';

/**
 * Weteringschans 179-187E (7 pands):
 * - #179-185 (1877-1883): three 4-storey brick townhouses with cream ground shopfronts & bracketed cornices
 * - #187A-E (1935): 5-storey Amsterdam School red-brown brick apartment block with 8 projecting bay-window stacks.
 */
export function buildWeteringschans179187e(_w: number, _d: number, b: BuildingTools) {
  const src = prepareDenTexShell(source as unknown as MultiPandSrc, true);

  const fSouth: Front = {
    tag: 'w01-186',
    a: [-7.07, 11.72],
    b: [41.94, 16.84],
    n: norm2(-0.1039, 0.9946),
    ownEdge: true,
    segs: [
      // #179-185 (0..16.5)
      {
        s: [0.00, 16.50],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 2.60, w: 3.10, y: [0.25, 3.05], o: SHOP(3, C.dark)},
          {s: 6.40, w: 1.05, y: [0.20, 3.05], o: DOOR(C.dark)},
          {s: 10.20, w: 3.10, y: [0.25, 3.05], o: SHOP(3, C.dark)},
          {s: 14.50, w: 2.40, y: [0.25, 3.05], o: SHOP(2, C.dark)},
          ...bayRow(0.60, 15.90, 6, [R1, R2, R3], {margin: 0.40, winW: 1.15, sashO: SASH(2)}),
        ],
      },
      // #187A-E (16.5..49.28)
      {
        s: [16.50, 49.28],
        bands: [[0.55, C.plinth], [3.55, C.stone], [99, C.red]],
        wins: [
          ...bayRow(17.50, 48.20, 6, [[0.35, 3.05]], {margin: 0.45, winW: 3.10, sashO: SHOP(3, C.dark)}),
          ...bayRow(17.30, 48.50, 8, [R1, R2, R3, R4], {margin: 0.40, winW: 1.65, sashO: SASH(2)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSouth);
      drawCorniceAt(tools, F, 0.00, 16.50, 12.40, 12.90, C.frame, 5, undefined, fl(8.2));
      for (let k = 0; k < 8; k++) {
        const sx = 19.25 + k * 3.90;
        drawOrielAt(tools, F, sx, 3.95, 1.85, 8.40, 0.65, C.frame, fl(sx));
      }
      drawCorniceAt(tools, F, 16.50, 49.28, 15.40, 15.85, C.frame, 0, undefined, fl(33.0));
    },
  };

  const fRear: Front = {
    tag: 'w02-6',
    a: [43.99, -3.84],
    b: [6.21, -7.66],
    n: norm2(0.1006, -0.9949),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 37.97],
        bands: [[0.65, C.plinth], [99, C.brick]],
        wins: bayRow(1.50, 36.50, 10, [[1.05, 3.15], R1, R2, R3], {margin: 0.45, winW: 1.25, sashO: SASH(2)}),
      },
    ],
  };

  const fEast: Front = {
    tag: 'w01-186',
    a: [41.75, 17.06],
    b: [43.83, -3.61],
    n: norm2(0.9950, 0.1003),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 20.80],
        bands: [[3.55, C.stone], [99, C.red]],
        wins: bayRow(1.20, 19.60, 5, [R1, R2, R3, R4], {margin: 0.45, winW: 1.25, sashO: SASH(2)}),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultDenTexZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fSouth, fRear, fEast]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 16.2,
    setbackColour: C.flatRoof,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
