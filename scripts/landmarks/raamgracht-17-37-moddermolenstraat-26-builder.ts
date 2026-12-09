import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './raamgracht-17-37-moddermolenstraat-26-footprints.json';
import {
  bayRow,
  C,
  defaultZuiderkerkZone,
  DOOR,
  drawCorniceAt,
  drawGablePeakAt,
  drawOrielAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  RG,
  SASH,
  SHOP,
  shopSeg,
  type MultiPandSrc,
} from './af08-north-kit';

/**
 * Raamgracht 17-37 & Moddermolenstraat 26 (9 pands):
 * - South Raamgracht canal front (`w04-200`, `w02-201`, `w01-306`, `w03-307`): row of tall red-brown
 *   brick 17th-19th c. canal houses with arched plinth portals, shopfronts (#9/#17) and gables.
 * - East Moddermolenstraat 26 rounded corner apartment building (`8154`, `w05-126`, `w07-20`, `w08-127`)
 *   with curved 3-storey stone-trimmed bay window tower.
 */
export function buildRaamgracht1737Moddermolenstraat26(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // South Raamgracht canal front (East -> West)
  const fRaam: Front = {
    tag: 'w04-200',
    a: [29.29, 14.10],
    b: [-6.83, 3.22],
    n: norm2(-0.2884, 0.9575),
    ownEdge: true,
    segs: [
      // 8110 + 8114 + 8113 + 8112 (s 0..17.43, y=12.1..17.5): row of arched-plinth brown brick canal houses
      shopSeg(0.10, 9.85, [[3.25, C.brick], [99, C.brick]], [R1, R2, R3], {
        nBays: 4, doorIdx: 1, shopCols: 2, shopBack: C.dark, winW: 0.95,
      }),
      houseSeg(10.27, 17.43, [[1.25, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: [1.05, 3.45], doorY: [0.25, 3.45], winW: 0.95,
      }),
      // 8111 + 8142 (s 18.11..26.86, y=11.5..15.1)
      houseSeg(18.11, 26.86, [[1.15, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 4, doorIdx: 0, groundY: [0.95, 3.35], doorY: [0.25, 3.35], winW: 0.95,
      }),
      // 8143 + 8148 (#17-#21: s 26.86..37.73, y=12.2..16.1): brick house + timber shopfront clear of wall step
      houseSeg(26.86, 30.80, [[3.45, C.stone], [99, C.brick]], [R1, R2], {
        nBays: 2, doorIdx: 0, groundY: [0.95, 3.25], doorY: [0.25, 3.25], winW: 0.90,
      }),
      shopSeg(31.20, 37.73, [[3.45, C.stone], [99, C.brick]], [R1, R2, R3], {
        nBays: 2, doorIdx: 1, shopCols: 2, shopBack: C.dark, winW: 1.00,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fRaam);
      drawCorniceAt(tools, F, 0.40, 9.50, 10.20, 10.80, C.stone, 4, undefined, fl(5.0));
      drawGablePeakAt(tools, F, 13.85, 13.20, 5.20, 3.80, C.red, fl(13.8));
      drawCorniceAt(tools, F, 18.45, 26.50, 11.40, 12.10, C.stone, 4, undefined, fl(22.5));
      drawCorniceAt(tools, F, 27.20, 37.35, 10.40, 11.00, C.stone, 4, undefined, fl(32.2));
    },
  };

  // Moddermolenstraat 26 (8154) east curved corner & bay tower (w07-20 + w05-126)
  const fModdN: Front = {
    tag: 'w07-20',
    a: [46.91, -10.36],
    b: [59.72, -5.66],
    n: norm2(0.3441, -0.9389),
    ownEdge: true,
    segs: [{
      s: [1.42, 13.65],
      bands: [[1.00, C.plinth], [99, C.brick]],
      wins: [
        {s: 4.50, w: 1.15, y: [0.20, 2.85], o: DOOR(C.copper)},
        ...bayRow(1.80, 13.20, 4, [RG, R1, R2], {margin: 0.45, winW: 1.10}),
      ],
    }],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fModdN);
      drawOrielAt(tools, F, 4.80, 4.10, 8.90, 1.35, 0.70, C.stone, C.flatRoof, fl(4.80));
    },
  };

  // Moddermolenstraat 26 SE flank (w08-127)
  const fModdE: Front = {
    tag: 'w08-127',
    a: [60.01, -4.53],
    b: [43.44, 19.80],
    n: norm2(0.8265, 0.5629),
    ownEdge: true,
    segs: [{
      s: [0.10, 9.65],
      bands: [[1.00, C.plinth], [99, C.brick]],
      wins: bayRow(0.50, 9.20, 3, [RG, R1, R2], {margin: 0.50, winW: 1.05}),
    }],
  };

  // West Raamgracht 17 alley return (8110: w01-306 / w03-307)
  const fWest: Front = {
    tag: 'w01-306',
    a: [38.40, 1.77],
    b: [29.27, 13.74],
    n: norm2(0.7950, 0.6066),
    ownEdge: true,
    segs: [{
      s: [3.95, 15.00],
      bands: [[3.55, C.plinth], [99, C.brick]],
      wins: bayRow(4.30, 14.60, 4, [RG, R1, R2], {margin: 0.45, winW: 1.00}),
    }],
  };

  // North courtyard faces (bear 20)
  const fNorth: Front = {
    tag: 'w05-126',
    a: [-1.12, -6.39],
    b: [39.66, 8.21],
    n: norm2(0.3371, -0.9415),
    ownEdge: true,
    segs: [
      {
        s: [0.10, 7.02],
        bands: [[1.10, C.plinth], [99, C.brick]],
        wins: bayRow(0.45, 6.70, 2, [RG, R1, R2], {margin: 0.45, winW: 1.00}),
      },
      {
        s: [22.65, 32.08],
        bands: [[1.10, C.plinth], [99, C.brick]],
        wins: bayRow(23.00, 31.70, 3, [RG, R1, R2], {margin: 0.55, winW: 0.95}),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultZuiderkerkZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fRaam, fModdN, fModdE, fWest, fNorth]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
