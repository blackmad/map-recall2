import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './noorderstraat-62-92-footprints.json';
import {
  C,
  defaultWeteringZone,
  drawCorniceAt,
  drawDormerAt,
  drawGableTrimAt,
  drawPortalAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  type MultiPandSrc,
} from './ah03-ne-kit';

/**
 * Noorderstraat 62-92 (12 pands):
 * Long north-facing Noorderstraat residential sequence: #92-80 deep charcoal and brick
 * townhouses with raised stone stoops and paired white door surrounds, 1931 brown-brick #76-78,
 * charcoal #72-74 cottages with paired portals, 1670 cottage #68, tall 1752 gabled house #64-H,
 * and brick #62-O at the western edge.
 */
export function buildNoorderstraat6292(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // North Noorderstraat front (E->W: #92 -> #90-O -> #86-H -> #82A -> #80-H -> #78-1 -> #76-H -> #74-H -> #72-H -> #68 -> #64-H -> #62-O)
  const fNoorder: Front = {
    tag: 'w01-13',
    a: [49.71, 5.01],
    b: [-46.61, -17.00],
    n: norm2(0.2228, -0.9749),
    ownEdge: true,
    segs: [
      houseSeg(0.00, 8.77, [[1.30, C.plinth], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: [1.50, 3.70], doorY: [1.40, 3.70], winW: 1.05,
      }),
      houseSeg(8.77, 16.91, [[1.30, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: [1.50, 3.70], doorY: [1.40, 3.70], winW: 1.05,
      }),
      houseSeg(16.91, 25.23, [[1.20, C.plinth], [99, C.charcoal]], [R1, R2], {
        nBays: 3, doorIdx: 1, groundY: [1.45, 3.60], doorY: [1.35, 3.60], winW: 1.05,
      }),
      houseSeg(25.23, 33.11, [[1.25, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: [1.45, 3.65], doorY: [1.35, 3.65], winW: 1.05,
      }),
      houseSeg(33.66, 41.54, [[1.25, C.plinth], [99, C.charcoal]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: [1.45, 3.65], doorY: [1.35, 3.65], winW: 1.05,
      }),
      houseSeg(41.54, 49.61, [[1.20, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: [1.45, 3.65], doorY: [1.35, 3.65], winW: 1.05,
      }),
      houseSeg(49.61, 57.81, [[1.20, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: [1.45, 3.65], doorY: [1.35, 3.65], winW: 1.05,
      }),
      houseSeg(57.81, 61.73, [[1.25, C.plinth], [99, C.charcoal]], [R1, R2], {
        nBays: 2, doorIdx: 1, groundY: [1.45, 3.55], doorY: [1.35, 3.55], winW: 0.95,
      }),
      houseSeg(62.90, 66.01, [[1.25, C.plinth], [99, C.charcoal]], [R1, R2], {
        nBays: 2, doorIdx: 0, groundY: [1.45, 3.55], doorY: [1.35, 3.55], winW: 0.90,
      }),
      houseSeg(66.01, 74.23, [[1.25, C.plinth], [99, C.charcoal]], [R1, R2], {
        nBays: 3, doorIdx: 0, groundY: [1.45, 3.55], doorY: [1.35, 3.55], winW: 1.00,
      }),
      houseSeg(74.23, 82.41, [[99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: [0.65, 3.15], doorY: [0.25, 3.15], winW: 1.00,
      }),
      houseSeg(82.41, 90.55, [[1.30, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: [1.50, 3.70], doorY: [1.40, 3.70], winW: 1.05,
      }),
      houseSeg(90.62, 98.80, [[99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: [0.65, 3.15], doorY: [0.25, 3.15], winW: 1.00,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNoorder);
      drawStoopAt(tools, F, 7.20, 1.25, 1.15, 0.85, true, fl(7.20));
      drawPortalAt(tools, F, 7.20, 1.35, 1.35, 2.45, C.stone, fl(7.20));
      drawCorniceAt(tools, F, 0.15, 8.65, 13.05, 13.55, C.stone, 4, undefined, fl(4.38));

      drawStoopAt(tools, F, 10.20, 1.25, 1.15, 0.85, true, fl(10.20));
      drawCorniceAt(tools, F, 8.85, 16.80, 14.90, 15.40, C.stone, 4, undefined, fl(12.84));

      drawCorniceAt(tools, F, 17.00, 25.15, 9.05, 9.45, C.stone, 4, undefined, fl(21.07));
      drawCorniceAt(tools, F, 25.30, 33.00, 9.55, 10.00, C.stone, 3, undefined, fl(29.17));

      drawStoopAt(tools, F, 40.00, 1.20, 1.15, 0.85, true, fl(40.00));
      drawPortalAt(tools, F, 40.00, 1.30, 1.35, 2.45, C.stone, fl(40.00));
      drawCorniceAt(tools, F, 33.75, 41.45, 12.45, 12.95, C.stone, 4, undefined, fl(37.6));

      drawCorniceAt(tools, F, 41.65, 49.50, 12.95, 13.45, C.stone, 4, undefined, fl(45.57));
      drawCorniceAt(tools, F, 49.70, 57.70, 13.05, 13.55, C.stone, 4, undefined, fl(53.71));

      drawStoopAt(tools, F, 60.50, 1.20, 1.00, 0.85, true, fl(60.50));
      drawPortalAt(tools, F, 60.50, 1.30, 1.20, 2.45, C.stone, fl(60.50));
      drawCorniceAt(tools, F, 57.90, 61.65, 8.70, 9.15, C.stone, 2, undefined, fl(59.77));

      drawStoopAt(tools, F, 67.35, 1.20, 1.25, 0.85, true, fl(67.35));
      drawPortalAt(tools, F, 67.35, 1.30, 1.45, 2.45, C.stone, fl(67.35));
      drawCorniceAt(tools, F, 66.10, 74.15, 8.60, 9.05, C.stone, 3, undefined, fl(70.12));

      drawCorniceAt(tools, F, 74.35, 82.30, 8.70, 9.15, C.stone, 3, undefined, fl(78.32));

      drawStoopAt(tools, F, 83.85, 1.25, 1.15, 0.85, true, fl(83.85));
      drawGableTrimAt(tools, F, 86.48, 12.45, 3.60, 15.65, C.stone, true, fl(86.48));
      drawCorniceAt(tools, F, 90.70, 98.70, 8.35, 8.75, C.stone, 3, undefined, fl(94.71));
      drawDormerAt(tools, F, 94.71, 9.15, 1.35, 1.20, 0.85, C.stone, C.flatRoof, fl(94.71) - 0.35);
    },
  };

  // Exposed brick flank walls & courtyard faces
  const fWest62: Front = {
    tag: 'w01-13',
    a: [-46.62, -16.95],
    b: [-49.46, -4.84],
    n: norm2(-0.9736, -0.2283),
    ownEdge: true,
    segs: [houseSeg(0.50, 5.60, [[99, C.brick]], [R1, R2], {nBays: 2, winW: 0.90})],
  };

  const fEast92: Front = {
    tag: 'w02-103',
    a: [45.46, 8.46],
    b: [50.28, 8.27],
    n: norm2(0.0388, 0.9992),
    ownEdge: true,
    segs: [houseSeg(0.50, 4.40, [[99, C.charcoal]], [R1, R2, R3], {nBays: 2, winW: 0.90})],
  };

  const fWest76: Front = {
    tag: 'w03-283',
    a: [-7.13, -5.81],
    b: [-13.19, 20.03],
    n: norm2(-0.9736, -0.2283),
    ownEdge: true,
    segs: [houseSeg(0.80, 11.20, [[99, C.brick]], [R1, R2, R3], {nBays: 3, winW: 0.95})],
  };

  const fEast90: Front = {
    tag: 'w02-103',
    a: [38.63, 13.85],
    b: [39.90, 8.45],
    n: norm2(0.9736, 0.2283),
    ownEdge: true,
    segs: [houseSeg(0.50, 5.10, [[99, C.brick]], [R1, R2, R3], {nBays: 2, winW: 0.90})],
  };

  const fRear: Front = {
    tag: 'w05-191',
    a: [-33.09, -2.87],
    b: [38.61, 13.94],
    n: norm2(-0.2283, 0.9736),
    ownEdge: true,
    segs: [
      houseSeg(0.00, 8.18, [[99, C.brick]], [R1, R2], {nBays: 3, winW: 0.95}),
      houseSeg(57.58, 65.50, [[99, C.charcoal]], [R1, R2], {nBays: 3, winW: 0.95}),
      houseSeg(65.50, 73.64, [[99, C.brick]], [R1, R2, R3], {nBays: 3, winW: 0.95}),
    ],
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);

  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fNoorder, fWest62, fEast92, fWest76, fEast90, fRear]),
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
