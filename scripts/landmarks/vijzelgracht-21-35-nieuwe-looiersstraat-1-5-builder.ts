import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './vijzelgracht-21-35-nieuwe-looiersstraat-1-5-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawCorniceAt,
  drawDormerAt,
  drawPilastersAt,
  drawSpeklagenAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareWeteringShell,
  R1,
  R2,
  R3,
  RG_ST,
  RG_STOOP,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ah03-sw-kit';

/**
 * Vijzelgracht 21-35 & Nieuwe Looiersstraat 1-5 (9 pands):
 * - Vijzelgracht 21 (1910): tall Neo-Renaissance / Art Nouveau red-brick corner building with stone bands
 * - Vijzelgracht 27A-29 (1739-1743): recessed historic canal houses with dark shopfronts
 * - Vijzelgracht 31 (1745): pale cream/plaster 3-bay house with arched ground shopfront & dormer
 * - Vijzelgracht 33 (1865): taller Neo-Renaissance brown-brick house with charcoal shopfront & dormer
 * - Vijzelgracht 35 & Nieuwe Looiersstraat 1A-5 (1849-1873): corner charcoal & brown-brick weaver houses.
 */
export function buildVijzelgracht2135NieuweLooiersstraat15(_w: number, _d: number, b: BuildingTools) {
  const src = prepareWeteringShell(source as unknown as MultiPandSrc, true);

  // 1. Nieuwe Looiersstraat south side (#35 corner West -> #5 East)
  const fLooiers: Front = {
    tag: 'w01-191',
    a: [-15.14, 18.47],
    b: [20.69, 25.10],
    n: norm2(-0.1818, 0.9833),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 11.60],
        bands: [[0.85, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 2.00, w: 2.20, y: [0.25, 2.95], o: SHOP(2, C.dark)},
          {s: 5.20, w: 1.05, y: [0.20, 2.95], o: DOOR(C.dark)},
          {s: 8.60, w: 2.40, y: [0.25, 2.95], o: SHOP(2, C.dark)},
          ...bayRow(0.50, 11.20, 3, [[4.10, 6.20]], {margin: 0.45, winW: 1.15, sashO: SASH(2)}),
        ],
      },
      houseSeg(11.60, 19.84, [[0.85, C.plinth], [99, C.charcoal]], [[4.10, 6.25]], {
        nBays: 3, doorIdx: 0, groundY: RG_STOOP, doorY: [0.75, 3.00], winW: 1.10,
      }),
      houseSeg(19.84, 28.06, [[0.85, C.plinth], [99, C.brick]], [[4.10, 6.20]], {
        nBays: 3, doorIdx: 2, groundY: RG_STOOP, doorY: [0.75, 3.00], winW: 1.10,
      }),
      houseSeg(28.06, 36.44, [[0.85, C.plinth], [99, C.charcoal]], [[4.10, 6.20]], {
        nBays: 3, doorIdx: 0, groundY: RG_STOOP, doorY: [0.75, 3.00], winW: 1.10,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fLooiers);
      drawCorniceAt(tools, F, 0.00, 36.44, 7.35, 7.75, C.frame, 0, undefined, fl(18.0));
      drawStoopAt(tools, F, 12.90, 1.35, 0.72, 0.75, true, fl(12.90));
      drawStoopAt(tools, F, 26.70, 1.35, 0.72, 0.75, true, fl(26.70));
      drawStoopAt(tools, F, 29.40, 1.35, 0.72, 0.75, true, fl(29.40));
    },
  };

  // 2. Vijzelgracht 21 main west front
  const fVijzel21: Front = {
    tag: 'w07-13',
    a: [-1.38, -43.72],
    b: [-5.92, -24.21],
    n: norm2(-0.9739, -0.2268),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 20.04],
        bands: [[3.65, C.charcoal], [11.20, C.red], [99, C.brick]],
        wins: [
          {s: 2.80, w: 3.20, y: [0.20, 3.15], o: SHOP(3, C.dark)},
          {s: 7.40, w: 1.15, y: [0.20, 3.15], o: DOOR(C.walnut)},
          {s: 11.40, w: 3.40, y: [0.20, 3.15], o: SHOP(3, C.dark)},
          {s: 16.80, w: 3.20, y: [0.20, 3.15], o: SHOP(3, C.dark)},
          ...bayRow(0.75, 19.30, 5, [R1, R2, R3], {margin: 0.45, winW: 1.25, sashO: SASH(2)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fVijzel21);
      drawSpeklagenAt(tools, F, 0.45, 19.55, [7.05, 11.20], C.stone, fl(10.0));
      for (const sx of [1.10, 6.20, 9.50, 14.50, 18.80]) {
        drawPilastersAt(tools, F, [sx], 0.00, 3.65, 0.32, C.stone, fl(sx), 0.22);
      }
      drawCorniceAt(tools, F, 0.00, 20.04, 15.80, 16.25, C.stone, 8, undefined, fl(10.0));
    },
  };

  // 3. Vijzelgracht 21 south return flank
  const fVijzel21South: Front = {
    tag: 'w02-13',
    a: [18.74, -40.80],
    b: [0.61, -44.96],
    n: norm2(0.2234, -0.9747),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 6.69],
        bands: [[3.45, C.charcoal], [99, C.red]],
        wins: bayRow(0.50, 6.20, 2, [RG_ST, R1, R2], {margin: 0.45, winW: 1.05, sashO: SASH(2)}),
      },
      {
        s: [6.69, 18.60],
        bands: [[3.65, C.charcoal], [11.20, C.red], [99, C.brick]],
        wins: [
          {s: 9.20, w: 1.10, y: [0.20, 3.15], o: DOOR(C.dark)},
          {s: 14.50, w: 2.80, y: [0.20, 3.15], o: SHOP(2, C.dark)},
          ...bayRow(7.30, 17.90, 3, [R1, R2, R3], {margin: 0.45, winW: 1.15, sashO: SASH(2)}),
        ],
      },
    ],
  };

  // 4. Vijzelgracht 31-35 north half of Vijzelgracht front
  const fVijzelNorth: Front = {
    tag: 'w05-282',
    a: [-5.56, -24.13],
    b: [-15.33, 18.50],
    n: norm2(-0.9748, -0.2233),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 2.75],
        bands: [[3.65, C.charcoal], [99, C.red]],
        wins: bayRow(0.35, 2.40, 1, [RG_ST, R1, R2, R3], {margin: 0.35, winW: 1.05, sashO: SASH(2)}),
      },
      {
        s: [19.17, 27.31],
        bands: [[1.05, C.plinth], [99, C.stone]],
        wins: [
          {s: 23.24, w: 5.80, y: [0.25, 3.05], o: SHOP(3, C.dark)},
          ...bayRow(19.65, 26.85, 3, [[4.10, 6.20]], {margin: 0.40, winW: 1.15, sashO: SASH(3)}),
        ],
      },
      {
        s: [27.31, 33.96],
        bands: [[3.55, C.charcoal], [99, C.brick]],
        wins: [
          {s: 29.40, w: 1.80, y: [0.20, 3.05], o: SHOP(2, C.dark)},
          {s: 32.90, w: 1.60, y: [0.20, 3.05], o: SHOP(2, C.dark)},
          {s: 29.75, w: 1.05, y: [4.15, 6.35], o: SASH(2)},
          {s: 32.95, w: 1.05, y: [4.15, 6.35], o: SASH(2)},
          {s: 29.75, w: 1.05, y: [7.25, 9.35], o: SASH(2)},
          {s: 32.95, w: 1.05, y: [7.25, 9.35], o: SASH(2)},
        ],
      },
      {
        s: [36.43, 38.49],
        bands: [[0.85, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 37.46, w: 1.15, y: [0.20, 2.95], o: SHOP(2, C.dark)},
          {s: 37.46, w: 1.00, y: [4.10, 6.15], o: SASH(2)},
        ],
      },
      {
        s: [40.97, 43.73],
        bands: [[0.85, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 41.80, w: 1.10, y: [0.20, 2.95], o: SHOP(2, C.dark)},
          {s: 41.80, w: 1.00, y: [4.10, 6.15], o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fVijzelNorth);
      drawCorniceAt(tools, F, 19.17, 27.31, 8.10, 8.45, C.frame, 0, undefined, fl(23.24));
      drawCorniceAt(tools, F, 28.72, 30.80, 12.35, 12.75, C.frame, 2, undefined, fl(29.75));
      drawCorniceAt(tools, F, 32.02, 33.96, 12.35, 12.75, C.frame, 2, undefined, fl(33.00));
      drawCorniceAt(tools, F, 36.43, 38.49, 7.85, 8.20, C.frame, 0, undefined, fl(37.46));
      drawCorniceAt(tools, F, 40.97, 42.55, 7.75, 8.10, C.frame, 0, undefined, fl(41.80));
    },
  };

  // 5. Recessed Vijzelgracht 27A & 29
  const fVijzel27A: Front = {
    tag: 'w08-193',
    a: [-3.82, -20.44],
    b: [-5.29, -13.45],
    n: norm2(-0.9786, -0.2058),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 7.15],
        bands: [[3.55, C.charcoal], [99, C.brick]],
        wins: [
          {s: 3.57, w: 4.80, y: [0.20, 3.05], o: SHOP(3, C.dark)},
          ...bayRow(0.45, 6.70, 3, [R1, R2], {margin: 0.40, winW: 1.05, sashO: SASH(2)}),
        ],
      },
    ],
  };

  const fVijzel29: Front = {
    tag: 'w08-193',
    a: [-8.51, -11.70],
    b: [-7.31, -7.24],
    n: norm2(-0.9660, 0.2586),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 4.62],
        bands: [[3.55, C.stone], [99, C.red]],
        wins: [
          {s: 2.31, w: 3.20, y: [0.20, 3.05], o: SHOP(2, C.walnut)},
          ...bayRow(0.45, 4.17, 2, [R1, R2], {margin: 0.40, winW: 1.00, sashO: SASH(2)}),
        ],
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fLooiers, fVijzel21, fVijzel21South, fVijzelNorth, fVijzel27A, fVijzel29]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 15.5,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
