import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './weteringschans-219-233-footprints.json';
import {
  bayRow,
  C,
  defaultDenTexZone,
  drawBalconyAt,
  drawCorniceAt,
  drawDormerAt,
  drawOrielAt,
  drawSpeklagenAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareDenTexShell,
  R1,
  R2,
  R3,
  RG_ST,
  SASH,
  type MultiPandSrc,
} from './ah07-west-kit';

/**
 * Weteringschans 219-233 (8 pands, all Gemeentelijke monumenten):
 * - #219-223 (1879): red-brick townhomes with white stone speklagen, projecting 2-storey white bay windows & cornices
 * - #225-233 (1870-1896): tall brown-brick townhomes with iron balconies, bracketed cornices & mansard dormers.
 */
export function buildWeteringschans219233(_w: number, _d: number, b: BuildingTools) {
  const src = prepareDenTexShell(source as unknown as MultiPandSrc, true);

  const fStreet: Front = {
    tag: 'w01-186',
    a: [-3.31, 4.24],
    b: [46.06, 9.03],
    n: norm2(-0.0984, 0.9951),
    ownEdge: true,
    segs: [
      // #219-223 (0..18.5)
      houseSeg(0.00, 6.25, [[0.85, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.25, 3.15], winW: 1.05,
      }),
      houseSeg(6.25, 12.00, [[0.85, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.25, 3.15], winW: 1.05,
      }),
      houseSeg(12.00, 18.50, [[0.85, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.25, 3.15], winW: 1.05,
      }),
      // #225-233 (18.5..49.6)
      houseSeg(18.50, 23.80, [[0.85, C.plinth], [99, C.walnut]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.25, 3.15], winW: 1.00,
      }),
      houseSeg(23.80, 29.60, [[0.85, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.25, 3.15], winW: 1.05,
      }),
      houseSeg(29.60, 35.80, [[0.85, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.25, 3.15], winW: 1.05,
      }),
      houseSeg(35.80, 42.60, [[0.95, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.25, 3.15], winW: 1.05,
      }),
      houseSeg(42.60, 49.60, [[0.95, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: RG_ST, doorY: [0.25, 3.15], winW: 1.05,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fStreet);
      drawSpeklagenAt(tools, F, 0.20, 18.30, [3.65, 6.65, 9.55, 12.25], C.stone, fl(9.2));
      drawOrielAt(tools, F, 8.85, 3.95, 2.15, 5.55, 0.80, C.frame, fl(8.85));
      drawOrielAt(tools, F, 14.80, 3.95, 2.15, 5.55, 0.80, C.frame, fl(14.80));
      drawCorniceAt(tools, F, 0.00, 18.50, 12.80, 13.35, C.frame, 8, undefined, fl(9.2));
      for (const bx of [21.15, 26.70, 32.70, 39.20, 46.10]) {
        drawBalconyAt(tools, F, bx, 4.10, 2.10, 0.70, C.dark, fl(bx));
      }
      drawSpeklagenAt(tools, F, 18.70, 49.40, [3.65, 6.65, 9.55], C.stone, fl(34.0));
      drawCorniceAt(tools, F, 18.50, 49.60, 12.80, 13.35, C.frame, 12, undefined, fl(34.0));
      for (const dx of [26.70, 32.70, 39.20, 46.10]) {
        drawDormerAt(tools, F, dx, 13.65, 1.55, 1.55, 0.95, C.frame, C.flatRoof, fl(dx) - 0.40);
      }
    },
  };

  const fWest: Front = {
    tag: 'w02-275',
    a: [4.45, -9.49],
    b: [3.13, 4.52],
    n: norm2(-0.9956, -0.0938),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 14.07],
        bands: [[0.85, C.plinth], [99, C.red]],
        wins: bayRow(1.00, 13.00, 4, [RG_ST, R1, R2, R3], {margin: 0.45, winW: 1.15, sashO: SASH(2)}),
      },
    ],
  };

  const fEast: Front = {
    tag: 'w01-186',
    a: [46.05, 9.03],
    b: [47.38, -4.34],
    n: norm2(0.9951, 0.0987),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 13.44],
        bands: [[0.95, C.plinth], [99, C.brick]],
        wins: bayRow(1.00, 12.40, 4, [RG_ST, R1, R2, R3], {margin: 0.45, winW: 1.15, sashO: SASH(2)}),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultDenTexZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fStreet, fWest, fEast]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 15.2,
    setbackColour: C.slate,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.slate : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
