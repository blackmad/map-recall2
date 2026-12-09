import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './kloveniersburgwal-47-55-zandstraat-1-9-footprints.json';
import {
  bayRow,
  C,
  defaultZuiderkerkZone,
  DOOR,
  drawCorniceAt,
  drawPilastersAt,
  drawSpeklagenAt,
  drawStoopAt,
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
 * Kloveniersburgwal 47-55 & Zandstraat 1-9 (9 pands):
 * - Kloveniersburgwal 47 (1605/XVIIIa-d Rijksmonument 387862): 4-bay brown brick canal house with
 *   sandstone ground colonnade-plinth, recessed loggia & triglyph frieze cornice.
 * - Kloveniersburgwal 49-55 tall brown-brick merchant canal houses & #55/Zandstraat corner.
 * - North Nieuwe Hoogstraat / alley blue & white timber shopfronts (`1561`) and Zandstraat 1-9
 *   steel-glazed modern ground studios under historic brick upper floors.
 */
export function buildKloveniersburgwal4755Zandstraat19(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // West Kloveniersburgwal canal front (#55 South -> #47 North)
  const fKlov: Front = {
    tag: 'w03-301',
    a: [-35.60, 21.10],
    b: [-15.83, -12.69],
    n: norm2(-0.8631, -0.5050),
    ownEdge: true,
    segs: [
      // #55-#53 (8226 + 1451: s 0.05..15.40, y=15.8..18.3)
      houseSeg(0.05, 6.32, [[1.35, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 2, doorIdx: 0, groundY: [1.15, 3.60], doorY: [0.35, 3.60], winW: 1.00,
      }),
      houseSeg(6.32, 15.40, [[1.35, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: [1.15, 3.60], doorY: [0.35, 3.60], winW: 1.05,
      }),
      // #51 (1452: s 15.41..21.72, y=15.8..19.3)
      houseSeg(15.41, 21.72, [[1.25, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: [1.15, 3.60], doorY: [0.35, 3.60], winW: 0.95,
      }),
      // #49 (8304: s 22.43..27.60, y=17.9): 3-bay dark brown brick
      houseSeg(22.43, 27.60, [[1.25, C.plinth], [99, C.brick]], [R1, R2, R3], {
        nBays: 3, doorIdx: 0, groundY: [1.20, 3.65], doorY: [0.30, 3.65], winW: 0.92,
      }),
      // #47 (1561: s 27.60..39.15, y=15.0): sandstone pilastered ground colonnade & 4-bay brown brick upper + triglyph loggia
      {
        s: [27.60, 39.15],
        bands: [[0.95, C.charcoal], [3.85, C.stone], [99, C.brick]],
        wins: [
          {s: 36.20, w: 1.35, y: [0.25, 2.75], o: DOOR(C.walnut)},
          {s: 33.40, w: 0.90, y: [1.10, 3.25], o: SASH(2)},
          {s: 32.00, w: 0.90, y: [1.10, 3.25], o: SASH(2)},
          {s: 29.60, w: 1.25, y: [1.10, 3.25], o: SASH(2)},
          ...bayRow(28.10, 38.65, 4, [R1, R2], {margin: 0.55, winW: 1.25, sashCols: 2}),
          ...bayRow(28.10, 38.65, 4, [[10.30, 11.45]], {margin: 0.55, winW: 1.25, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fKlov);
      // #47 sandstone colonnade pilasters, loggia frieze & triglyph cornice
      for (const px of [28.10, 31.00, 34.70, 38.50]) {
        drawPilastersAt(tools, F, [px], 0.95, 3.85, 0.34, C.stone, fl(px), 0.14);
      }
      drawSpeklagenAt(tools, F, 27.70, 39.05, [3.95, 10.10], C.stone, fl(33.4));
      drawCorniceAt(tools, F, 27.70, 39.05, 11.45, 12.60, C.stone, 8, undefined, fl(33.4));
      drawCorniceAt(tools, F, 22.65, 27.35, 12.10, 12.95, C.stone, 3, 25.00, fl(25.0));
      drawCorniceAt(tools, F, 15.70, 21.45, 10.60, 11.25, C.stone, 3, 18.55, fl(18.5));
      drawStoopAt(tools, F, 1.80, 1.00, 0.95, 0.95, true, fl(1.8));
      drawCorniceAt(tools, F, 6.65, 15.05, 10.60, 11.25, C.stone, 4, undefined, fl(10.8));
    },
  };

  // North Nieuwe Hoogstraat / alley front along #47 (w02-22: white & deep blue timber shopfronts)
  const fNorth: Front = {
    tag: 'w02-22',
    a: [-15.58, -12.84],
    b: [15.34, -0.13],
    n: norm2(0.3802, -0.9249),
    ownEdge: true,
    segs: [
      shopSeg(0.10, 7.20, [[3.55, C.stone], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, shopCols: 2, shopBack: C.dark, winW: 0.95,
      }),
      shopSeg(7.20, 13.77, [[3.55, C.flatRoof], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 0, shopCols: 2, shopBack: C.dark, winW: 0.95,
      }),
      {
        s: [13.77, 33.40],
        bands: [[1.10, C.plinth], [99, C.brick]],
        wins: bayRow(14.10, 33.00, 6, [RG, R1, R2], {margin: 0.65, winW: 1.00}),
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNorth);
      drawCorniceAt(tools, F, 0.40, 13.45, 10.05, 10.65, C.stone, 4, undefined, fl(6.8));
    },
  };

  // South Zandstraat streetfront (w01-199: modern grey-steel glazed ground studios + brick upper)
  const fSouth: Front = {
    tag: 'w01-199',
    a: [-2.35, 35.77],
    b: [-34.59, 16.72],
    n: norm2(-0.5088, 0.8609),
    ownEdge: true,
    segs: [
      {
        s: [0.10, 4.72],
        bands: [[3.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 2.40, w: 3.20, y: [0.15, 3.15], o: SHOP(3, C.dark)},
          ...bayRow(0.40, 4.45, 2, [R1, R2], {margin: 0.45, winW: 0.95}),
        ],
      },
      {
        s: [4.72, 18.46],
        bands: [[3.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 7.20, w: 3.40, y: [0.15, 3.15], o: SHOP(3, C.dark)},
          {s: 14.00, w: 3.60, y: [0.15, 3.15], o: SHOP(3, C.dark)},
          ...bayRow(5.10, 18.10, 5, [R1, R2], {margin: 0.55, winW: 1.00}),
        ],
      },
      {
        s: [18.46, 36.20],
        bands: [[3.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 23.50, w: 3.80, y: [0.15, 3.15], o: SHOP(3, C.dark)},
          {s: 31.50, w: 3.80, y: [0.15, 3.15], o: SHOP(3, C.dark)},
          ...bayRow(18.85, 35.80, 6, [R1, R2], {margin: 0.60, winW: 1.05}),
        ],
      },
    ],
  };

  // Zandstraat 1-9 recessed wing (bear 199, w01-199)
  const fZandInner: Front = {
    tag: 'w01-199',
    a: [9.31, 14.11],
    b: [-24.59, 2.38],
    n: norm2(-0.3272, 0.9449),
    ownEdge: true,
    segs: [{
      s: [23.01, 35.87],
      bands: [[3.45, C.plinth], [99, C.brick]],
      wins: bayRow(23.40, 35.50, 4, [RG, R1, R2, R3], {margin: 0.55, winW: 1.00}),
    }],
  };

  // East Zandstraat flank (1550: bear 115)
  const fEast: Front = {
    tag: 'w01-199',
    a: [15.39, -0.06],
    b: [-0.39, 34.41],
    n: norm2(0.9093, 0.4162),
    ownEdge: true,
    segs: [{
      s: [24.90, 37.80],
      bands: [[3.40, C.plinth], [99, C.brick]],
      wins: bayRow(25.30, 37.40, 4, [RG, R1, R2], {margin: 0.55, winW: 1.00}),
    }],
  };

  const {isPlain, zoneForWall} = defaultZuiderkerkZone(src, {
    extraPlain: w => Math.hypot(w.cx - (-29.87), w.cz - 11.39) < 3.5,
  });
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fKlov, fNorth, fSouth, fZandInner, fEast]),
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
