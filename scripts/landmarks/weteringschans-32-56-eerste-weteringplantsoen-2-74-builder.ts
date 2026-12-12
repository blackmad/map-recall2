import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './weteringschans-32-56-eerste-weteringplantsoen-2-74-footprints.json';
import {
  bayRow,
  C,
  defaultDenTexZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawDormerAt,
  drawOrielAt,
  drawPilastersAt,
  drawSpeklagenAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareDenTexShell,
  R1,
  R2,
  R3,
  RIBBON,
  SASH,
  SHOP,
  slab,
  type MultiPandSrc,
} from './ah07-west-kit';

/**
 * Weteringschans 32-56 & Eerste Weteringplantsoen 2-74 (10 pands):
 * - #34-40 (1905): Neo-Renaissance brick row with cream rusticated ground floors, stone pilasters & dormers
 * - #32 / Eerste Weteringplantsoen 2 (1941): brick functionalist block with stone ground pui & concrete balconies
 * - Eerste Weteringplantsoen 4-10 (1884-1905): brick & stuccoed mansions with white wooden oriel & balconies
 * - Weteringschans 56 / Eerste Weteringplantsoen 40-74 (1986): curved tan-brick block with arched balcony stacks.
 */
export function buildWeteringschans3256EersteWeteringplantsoen274(_w: number, _d: number, b: BuildingTools) {
  const src = prepareDenTexShell(source as unknown as MultiPandSrc, true);

  // 1. Weteringschans 32-38 north front (w06-22)
  const f32_38: Front = {
    tag: 'w06-22',
    a: [7.71, -24.08],
    b: [-9.48, -30.98],
    n: norm2(0.3725, -0.9280),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 11.20],
        bands: [[0.85, C.plinth], [3.65, C.stone], [99, C.brick]],
        wins: [
          {s: 1.35, w: 1.55, y: [0.35, 3.05], o: DOOR(C.walnut)},
          {s: 3.30, w: 0.95, y: [1.05, 3.05], o: SASH(1)},
          {s: 5.10, w: 0.95, y: [1.05, 3.05], o: SASH(1)},
          {s: 6.90, w: 0.95, y: [1.05, 3.05], o: SASH(1)},
          {s: 9.25, w: 1.55, y: [0.35, 3.05], o: DOOR(C.walnut)},
          ...bayRow(0.55, 10.65, 4, [R1, R2, R3], {margin: 0.40, winW: 1.15, sashO: SASH(2)}),
        ],
      },
      {
        s: [11.20, 18.52],
        bands: [[3.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 12.10, w: 1.05, y: [0.25, 2.85], o: DOOR(C.frame)},
          {s: 14.30, w: 1.90, y: [0.25, 2.85], o: SHOP(2, C.dark)},
          {s: 16.95, w: 1.90, y: [0.25, 2.85], o: SHOP(2, C.dark)},
          ...bayRow(12.80, 18.10, 3, [R1, R2, R3, [12.75, 14.35]], {margin: 0.35, winW: 1.05, sashO: SASH(2)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, f32_38);
      drawPilastersAt(tools, F, [5.60], 3.65, 12.80, 0.45, C.stone, fl(5.60), 0.14);
      drawCorniceAt(tools, F, 0.00, 11.20, 12.60, 13.15, C.frame, 6, undefined, fl(5.6));
      drawDormerAt(tools, F, 2.80, 13.45, 1.60, 1.45, 0.95, C.frame, C.flatRoof, fl(2.80) - 0.40);
      drawDormerAt(tools, F, 8.40, 13.45, 1.60, 1.45, 0.95, C.frame, C.flatRoof, fl(8.40) - 0.40);
      for (const by of [4.15, 7.05, 9.95]) {
        drawBalconyAt(tools, F, 12.10, by, 1.45, 0.80, C.copper, fl(12.10));
        drawBalconyAt(tools, F, 15.40, by, 1.15, 0.45, C.plinth, fl(15.40));
      }
      drawCorniceAt(tools, F, 11.20, 18.52, 15.60, 16.00, C.frame, 0, undefined, fl(14.8));
    },
  };

  // 2. Weteringschans 40-56 north front (w02-22)
  const f40_56: Front = {
    tag: 'w02-22',
    a: [44.19, -9.36],
    b: [12.06, -22.27],
    n: norm2(0.3728, -0.9279),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 29.00],
        bands: [[0.55, C.plinth], [3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 5.10, w: 3.20, y: [0.25, 2.95], o: SHOP(3, C.dark)},
          {s: 15.80, w: 2.20, y: [0.25, 2.95], o: DOOR(C.dark)},
          ...bayRow(1.00, 28.40, 9, [R1, R2, R3], {margin: 0.40, winW: 1.45, sashO: RIBBON(2, 1)}),
        ],
      },
      {
        s: [29.00, 34.63],
        bands: [[0.85, C.plinth], [3.65, C.stone], [99, C.brick]],
        wins: [
          {s: 30.20, w: 1.00, y: [0.35, 3.05], o: DOOR(C.walnut)},
          {s: 32.00, w: 1.00, y: [1.05, 3.05], o: SASH(1)},
          {s: 33.60, w: 1.00, y: [0.35, 3.05], o: DOOR(C.walnut)},
          ...bayRow(29.40, 34.20, 2, [R1, R2, R3], {margin: 0.35, winW: 1.15, sashO: SASH(2)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, f40_56);
      for (const by of [3.75, 6.75, 9.75]) {
        drawBalconyAt(tools, F, 10.20, by, 2.45, 0.95, C.flatRoof, fl(10.20));
      }
      drawCorniceAt(tools, F, 0.00, 29.00, 12.60, 12.95, C.frame, 0, undefined, fl(14.5));
      drawCorniceAt(tools, F, 29.00, 34.63, 12.60, 13.15, C.frame, 3, undefined, fl(31.8));
      drawDormerAt(tools, F, 31.80, 13.45, 1.60, 1.45, 0.95, C.frame, C.flatRoof, fl(31.80) - 0.40);
    },
  };

  // 3. Eerste Weteringplantsoen 2 west corner (w05-292)
  const fPlantsoenNW: Front = {
    tag: 'w05-292',
    a: [-9.48, -30.98],
    b: [-17.93, -9.68],
    n: norm2(-0.9295, -0.3688),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 22.91],
        bands: [[3.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 11.45, w: 2.20, y: [0.25, 3.05], o: DOOR(C.walnut)},
          ...bayRow(0.80, 9.60, 3, [[0.85, 2.95]], {margin: 0.35, winW: 1.25, sashO: SASH(2)}),
          ...bayRow(13.30, 22.10, 3, [[0.85, 2.95]], {margin: 0.35, winW: 1.25, sashO: SASH(2)}),
          ...bayRow(0.80, 22.10, 7, [R1, R2, R3, [12.75, 14.35]], {margin: 0.40, winW: 1.45, sashO: RIBBON(3, 1)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fPlantsoenNW);
      drawBalconyAt(tools, F, 11.45, 3.65, 6.20, 0.70, C.plinth, fl(11.45));
      drawCorniceAt(tools, F, 0.00, 22.91, 15.60, 16.00, C.frame, 0, undefined, fl(11.45));
    },
  };

  // 4. Eerste Weteringplantsoen 2-10 west front (w01-250)
  const fPlantsoenWest: Front = {
    tag: 'w01-250',
    a: [-17.94, -8.12],
    b: [-2.97, 33.71],
    n: norm2(-0.9415, 0.3369),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 18.20],
        bands: [[3.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 8.60, w: 1.45, y: [0.25, 2.95], o: DOOR(C.walnut)},
          {s: 15.80, w: 1.45, y: [0.25, 2.95], o: DOOR(C.walnut)},
          ...bayRow(0.80, 17.40, 5, [R1, R2, R3, [12.75, 14.35]], {margin: 0.40, winW: 1.45, sashO: RIBBON(3, 1)}),
        ],
      },
      houseSeg(18.20, 26.20, [[0.65, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.25, 3.05], winW: 1.10,
      }),
      houseSeg(26.20, 44.43, [[0.85, C.plinth], [99, C.red]], [R1, R2], {
        nBays: 6, doorIdx: [0, 5], groundY: RG_STOOP, doorY: [0.35, 3.15], winW: 1.15,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fPlantsoenWest);
      drawSpeklagenAt(tools, F, 18.30, 26.10, [3.65, 6.65, 9.65], C.stone, fl(22.2));
      drawOrielAt(tools, F, 24.40, 4.10, 1.85, 2.65, 0.85, C.frame, fl(24.40));
      drawPilastersAt(tools, F, [28.00, 32.00, 36.00, 40.00], 0.85, 9.80, 0.35, C.stone, fl(34.0), 0.14);
      drawBalconyAt(tools, F, 35.80, 4.00, 2.40, 0.90, C.stone, fl(35.80));
    },
  };

  // 5. Eerste Weteringplantsoen 6-10 south front (w03-160)
  const fPlantsoenSouth: Front = {
    tag: 'w03-160',
    a: [-2.97, 33.71],
    b: [25.71, 23.45],
    n: norm2(0.3368, 0.9416),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 30.46],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 7.40, w: 1.35, y: [0.25, 3.05], o: DOOR(C.dark)},
          {s: 21.80, w: 2.10, y: [0.25, 3.05], o: DOOR(C.dark)},
          ...bayRow(0.80, 29.60, 8, [RG_ST, R1, R2], {margin: 0.45, winW: 1.25, sashO: SASH(2)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fPlantsoenSouth);
      drawOrielAt(tools, F, 2.20, 4.10, 1.95, 2.45, 0.80, C.frame, fl(2.20));
      drawBalconyAt(tools, F, 10.60, 4.10, 2.20, 0.70, C.dark, fl(10.60));
    },
  };

  // 6. Eerste Weteringplantsoen 40-74 east front (w04-91) & south curve (w09-161)
  const fEast1986: Front = {
    tag: 'w04-91',
    a: [43.67, 17.12],
    b: [44.19, -9.36],
    n: norm2(0.9998, 0.0196),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 26.49],
        bands: [[0.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 13.20, w: 2.30, y: [0.25, 3.05], o: SHOP(2, C.dark)},
          ...bayRow(0.80, 11.40, 4, [RG_ST, R1, R2, R3], {margin: 0.35, winW: 1.35, sashO: RIBBON(2, 1)}),
          ...bayRow(15.00, 25.80, 4, [RG_ST, R1, R2, R3], {margin: 0.35, winW: 1.35, sashO: RIBBON(2, 1)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fEast1986);
      drawOrielAt(tools, F, 13.25, 3.40, 2.40, 9.60, 0.80, C.frame, fl(13.25));
      for (const by of [3.75, 6.75, 9.75]) {
        drawBalconyAt(tools, F, 8.20, by, 2.35, 0.90, C.flatRoof, fl(8.20));
        drawBalconyAt(tools, F, 18.20, by, 2.35, 0.90, C.flatRoof, fl(18.20));
      }
    },
  };

  const fSouth1986: Front = {
    tag: 'w09-161',
    a: [30.01, 21.92],
    b: [43.67, 17.12],
    n: norm2(0.3315, 0.9434),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 14.48],
        bands: [[0.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 4.80, w: 2.40, y: [0.25, 3.05], o: SHOP(2, C.dark)},
          ...bayRow(0.80, 13.80, 4, [RG_ST, R1, R2, R3], {margin: 0.40, winW: 1.35, sashO: RIBBON(2, 1)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSouth1986);
      for (const by of [3.75, 6.75, 9.75]) {
        drawBalconyAt(tools, F, 4.80, by, 2.45, 0.95, C.flatRoof, fl(4.80));
      }
    },
  };

  const {isPlain, zoneForWall} = defaultDenTexZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([f32_38, f40_56, fPlantsoenNW, fPlantsoenWest, fPlantsoenSouth, fEast1986, fSouth1986]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 14.8,
    setbackColour: C.frame,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
