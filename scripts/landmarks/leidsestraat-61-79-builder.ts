import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './leidsestraat-61-79-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
  drawAwningAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawOrielAt,
  drawStepGableAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  R5,
  RG,
  RIBBON,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ag04-north-kit';

/**
 * Leidsestraat 61-79, Kerkstraat 46-52 & Prinsengracht 707 (9 pands):
 * #61-#65 brick/charcoal retail facades, #67-#71 1966 modern ribbon block + 5-storey stair tower,
 * #73-#77 brick retail, #79 / Prinsengracht 707 1917 Expressionist corner with canted oriel & deep eaves,
 * and Kerkstraat 46-52 neck/stepped gables & white timber shopfront.
 */
export function buildLeidsestraat6179(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fLeid: Front = {
    tag: 'w01-323',
    a: [-1.75, -3.05],
    b: [-39.05, 25.46],
    n: norm2(-0.6073, -0.7945),
    ownEdge: true,
    segs: [
      // #61 (s 0..4.09)
      {
        s: [0, 4.09],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: [
          {s: 2.05, w: 2.85, y: [0.25, 2.95], o: SHOP(3)},
          ...bayRow(0, 4.09, 3, [R1, R2], {margin: 0.35, winW: 0.85, sashCols: 2}),
        ],
      },
      // #63 (s 4.35..8.70)
      {
        s: [4.35, 8.70],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 6.52, w: 3.10, y: [0.25, 2.95], o: SHOP(3)},
          ...bayRow(4.35, 8.70, 3, [R1, R2, R3], {margin: 0.35, winW: 0.85, sashCols: 2}),
        ],
      },
      // #65 (s 8.70..13.05)
      {
        s: [8.70, 13.05],
        bands: [[3.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 10.88, w: 3.10, y: [0.25, 2.95], o: SHOP(3)},
          ...bayRow(8.70, 13.05, 2, [R1, R2], {margin: 0.40, winW: 1.10, sashCols: 2}),
        ],
      },
      // #67-#71 (s 13.05..20.79 main wing + 20.79..23.06 tower + 23.06..26.58 west wing)
      {
        s: [13.05, 20.79],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 16.40, w: 4.80, y: [0.25, 2.85], o: SHOP(4)},
          {s: 19.75, w: 1.05, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 16.90, w: 6.60, y: [4.05, 6.45], o: RIBBON(5, 2)},
          {s: 16.90, w: 6.60, y: [7.45, 9.85], o: RIBBON(5, 2)},
        ],
      },
      {
        s: [20.79, 23.06],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 21.92, w: 1.40, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...[3.55, 6.25, 9.45, 13.20, 17.50].map(y0 => ({
            s: 21.92,
            w: 1.25,
            y: [y0, y0 + 1.55] as [number, number],
            o: SASH(1),
          })),
        ],
      },
      {
        s: [23.06, 26.58],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 24.82, w: 2.35, y: [0.25, 2.75], o: SHOP(2)},
          ...[3.85, 6.95, 9.95].map(y0 => ({
            s: 24.82,
            w: 2.25,
            y: [y0, y0 + 1.65] as [number, number],
            o: RIBBON(2, 1),
          })),
        ],
      },
      // #73-#75 (s 26.79..35.43)
      {
        s: [26.79, 35.43],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 29.15, w: 3.10, y: [0.25, 2.95], o: SHOP(3)},
          {s: 33.75, w: 2.25, y: [0.25, 2.95], o: SHOP(2)},
          ...bayRow(26.79, 31.55, 3, [R1, R2], {margin: 0.35, winW: 0.90, sashCols: 2}),
          ...bayRow(32.09, 35.43, 2, [R1, R2], {margin: 0.35, winW: 0.95, sashCols: 2}),
        ],
      },
      // #77 (s 37.44..41.84)
      {
        s: [37.44, 41.84],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 39.64, w: 3.10, y: [0.25, 2.95], o: SHOP(3)},
          ...bayRow(37.44, 41.84, 3, [R1, R2], {margin: 0.35, winW: 0.90, sashCols: 2}),
        ],
      },
      // #79 / Prinsengracht 707 (s 42.64..46.95)
      {
        s: [42.64, 46.95],
        bands: [[3.35, C.charcoal], [99, C.red]],
        wins: [
          {s: 44.80, w: 3.10, y: [0.25, 3.05], o: SHOP(3)},
          ...bayRow(42.64, 46.95, 3, [R2], {margin: 0.35, winW: 0.88, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const off = frontOutFn(src, fLeid);
      drawCorniceAt(tools, F, 0.1, 4.0, 9.8, 10.35, C.stone, 3, undefined, off(2.0));
      slab(tools, F.f, 2.05, 10.4, 1.35, 1.2, 0.7, C.stone, off(2.0) - 0.2);
      drawCorniceAt(tools, F, 4.4, 8.65, 11.9, 12.65, C.stone, 3, undefined, off(6.5));
      drawCorniceAt(tools, F, 8.75, 13.0, 9.9, 10.45, C.stone, 3, undefined, off(10.8));
      drawAwningAt(tools, F, 16.9, 3.0, 7.2, 0.35, C.walnut, off(16.9));
      drawCorniceAt(tools, F, 13.1, 20.7, 13.1, 13.55, C.stone, 0, undefined, off(16.9));
      drawCorniceAt(tools, F, 26.85, 31.5, 9.9, 10.45, C.stone, 3, undefined, off(29.1));
      drawCorniceAt(tools, F, 37.5, 41.8, 9.9, 10.45, C.stone, 3, undefined, off(39.6));
      // #79 canted wood oriel & deep overhanging eaves
      drawOrielAt(tools, F, 44.80, 3.85, 7.25, 2.45, 0.72, C.walnut, C.stone, off(44.8));
      drawCorniceAt(tools, F, 42.64, 46.95, 11.4, 12.0, C.walnut, 4, undefined, off(44.8));
    },
  };

  const fKerk: Front = {
    tag: 'w02-46',
    a: [17.43, 14.88],
    b: [0.27, -2.94],
    n: norm2(0.7202, -0.6938),
    ownEdge: true,
    segs: [
      // #52 (s 0..3.72)
      {
        s: [0, 3.72],
        bands: [[3.25, C.stone], [99, C.charcoal]],
        wins: [
          {s: 1.86, w: 2.50, y: [0.25, 2.85], o: SHOP(2)},
          ...bayRow(0, 3.72, 2, [R1, R2], {margin: 0.35, winW: 0.90}),
        ],
      },
      // #48 (s 5.97..10.77)
      {
        s: [5.97, 10.77],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: bayRow(5.97, 10.77, 2, [RG, R1, R2], {doorIdx: 0, margin: 0.45, winW: 1.05}),
      },
      // #46 (s 10.77..15.27)
      {
        s: [10.77, 15.27],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 13.02, w: 3.10, y: [0.35, 2.95], o: SHOP(3)},
          ...bayRow(10.77, 15.27, 2, [R1, R2], {margin: 0.40, winW: 1.05}),
        ],
      },
      // Leidsestraat 61 Kerkstraat return (s 15.27..24.74)
      {
        s: [15.27, 24.74],
        bands: [[3.25, C.stone], [99, C.red]],
        wins: [
          {s: 17.65, w: 3.20, y: [0.35, 2.95], o: SHOP(3)},
          {s: 22.40, w: 3.20, y: [0.35, 2.95], o: SHOP(3)},
          ...bayRow(15.27, 24.74, 5, [R1, R2], {margin: 0.40, winW: 1.05}),
        ],
      },
    ],
    extra: (tools, F) => {
      const off = frontOutFn(src, fKerk);
      drawCorniceAt(tools, F, 0.1, 3.65, 9.7, 10.2, C.stone, 2, undefined, off(1.8));
      drawStoopAt(tools, F, 7.35, 1.5, 0.75, 0.95, true, off(7.35));
      drawStepGableAt(tools, F, 8.35, 9.7, 3.6, 13.8, C.stone, 3, off(8.35));
      drawCorniceAt(tools, F, 10.85, 15.15, 9.8, 10.4, C.stone, 3, 13.02, off(13.0));
      drawGableTrimAt(tools, F, 17.65, 9.8, 3.6, 12.1, C.stone, true, off(17.65));
      drawGableTrimAt(tools, F, 22.40, 9.8, 3.6, 12.1, C.stone, true, off(22.40));
    },
  };

  const fPrinsen: Front = {
    tag: 'w03-228',
    a: [-39.33, 27.89],
    b: [-27.51, 40.79],
    n: norm2(-0.741, 0.671),
    ownEdge: true,
    segs: [
      {
        s: [0, 4.52],
        bands: [[3.45, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 2.26, w: 2.80, y: [0.25, 3.05], o: SHOP(2)},
          ...bayRow(0, 4.52, 2, [R1, R2], {margin: 0.40, winW: 1.05}),
        ],
      },
      {
        s: [4.52, 14.74],
        bands: [[3.45, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 6.45, w: 2.50, y: [0.25, 3.05], o: SHOP(2)},
          {s: 9.65, w: 2.50, y: [0.25, 3.05], o: SHOP(2)},
          {s: 12.85, w: 2.50, y: [0.25, 3.05], o: SHOP(2)},
          ...bayRow(4.52, 14.74, 4, [R1, R2], {margin: 0.55, winW: 1.15}),
        ],
      },
      {
        s: [14.74, 17.51],
        bands: [[3.45, C.charcoal], [99, C.charcoal]],
        wins: bayRow(14.74, 17.51, 1, [RG, R1, R2], {doorIdx: 0, margin: 0.40, winW: 1.05}),
      },
    ],
    extra: (tools, F) => {
      const off = frontOutFn(src, fPrinsen);
      drawCorniceAt(tools, F, 0.1, 17.4, 11.2, 11.75, C.stone, 6, undefined, off(8.0));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fLeid, fKerk, fPrinsen],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 16.5,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
