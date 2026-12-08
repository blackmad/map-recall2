import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './leidsestraat-5-21-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawPortalAt,
  drawStepGableAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  RG,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ag04-north-kit';

/**
 * Leidsestraat 5-21 & Herengracht 434-442 (10 pands):
 * Curved Golden Bend Herengracht 434-442 brown brick mansions over stone souterrain with
 * double stoops, portico balconies & cornices; Leidsestraat 5-21 bustling retail row with
 * #5 charcoal corner, #7 double-height stone-framed storefront, and #9-#21 stepped/neck gables.
 */
export function buildLeidsestraat521(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fHer: Front = {
    tag: 'w02-43',
    a: [27.18, 14.31],
    b: [-11.80, -22.57],
    n: norm2(0.6874, -0.7263),
    ownEdge: true,
    segs: [
      // Herengracht 434-442 pieces: 0..10.89, 10.89..13.90, 13.90..18.98, 18.98..21.88, 21.88..33.36
      {
        s: [0, 10.89],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 5.45, w: 1.15, y: [1.10, 3.25], o: DOOR(C.dark)},
          ...([1.85, 3.65, 7.25, 9.05]).map(sx => ({s: sx, w: 1.10, y: [0.55, 2.65] as [number, number], o: SASH(2)})),
          ...bayRow(0, 10.89, 5, [R1, R2, R3], {margin: 0.90, winW: 1.10, sashCols: 2}),
        ],
      },
      {
        s: [10.89, 13.90],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [...bayRow(10.89, 13.90, 1, [RG, R1, R2, R3], {margin: 0.85, winW: 1.15, sashCols: 2})],
      },
      {
        s: [13.90, 18.98],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 16.44, w: 1.35, y: [1.15, 3.30], o: DOOR(C.dark)},
          {s: 14.90, w: 1.00, y: [0.55, 2.65], o: SASH(2)},
          {s: 17.98, w: 1.00, y: [0.55, 2.65], o: SASH(2)},
          ...bayRow(13.90, 18.98, 3, [R1, R2, R3], {margin: 0.65, winW: 1.05, sashCols: 2}),
        ],
      },
      {
        s: [18.98, 21.88],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [...bayRow(18.98, 21.88, 1, [RG, R1, R2, R3], {margin: 0.80, winW: 1.10, sashCols: 2})],
      },
      {
        s: [21.88, 33.36],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [...bayRow(21.88, 33.36, 5, [RG, R1, R2, R3], {margin: 1.00, winW: 1.15, sashCols: 2})],
      },
      // Taller west wing #440-#442 (pieces 33.51..48.14, 48.14..50.36, 50.36..53.66, yt=16.77..18.29)
      {
        s: [33.51, 48.14],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 40.82, w: 1.40, y: [1.15, 3.30], o: DOOR(C.dark)},
          ...([35.10, 37.95, 43.70, 46.55]).map(sx => ({s: sx, w: 1.15, y: [0.55, 2.70] as [number, number], o: SASH(2)})),
          ...bayRow(33.51, 48.14, 6, [R1, R2, R3, R4], {margin: 1.00, winW: 1.15, sashCols: 2}),
        ],
      },
      {
        s: [48.14, 50.36],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [...bayRow(48.14, 50.36, 1, [RG, R1, R2, R3, R4], {margin: 0.50, winW: 1.00, sashCols: 2})],
      },
      {
        s: [50.36, 53.66],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [...bayRow(50.36, 53.66, 1, [RG, R1, R2, R3, R4], {margin: 0.90, winW: 1.15, sashCols: 2})],
      },
    ],
    extra: (tools, F) => {
      const fh = frontOutFn(src, fHer);
      // Herengracht 434-442 Golden Bend stoops, portico balconies & continuous dentil cornices
      drawStoopAt(tools, F, 16.44, 1.85, 1.15, 1.55, true, fh(16.44));
      drawPortalAt(tools, F, 16.44, 1.15, 3.65, 2.25, C.stone, fh(16.44));
      drawBalconyAt(tools, F, 16.44, 3.65, 2.40, 0.78, C.stone, C.dark, fh(16.44));
      drawCorniceAt(tools, F, 0.10, 33.30, 14.35, 14.95, C.stone, 10, undefined, fh(16.5));

      drawStoopAt(tools, F, 40.82, 1.85, 1.15, 1.55, true, fh(40.82));
      drawPortalAt(tools, F, 40.82, 1.15, 3.65, 2.25, C.stone, fh(40.82));
      drawBalconyAt(tools, F, 40.82, 3.65, 2.40, 0.78, C.stone, C.dark, fh(40.82));
      drawCorniceAt(tools, F, 33.55, 53.60, 16.10, 16.75, C.stone, 7, 40.82, fh(40.82));
    },
  };

  const fLeid: Front = {
    tag: 'w04-323',
    a: [-43.15, -24.26],
    b: [-84.47, 7.38],
    n: norm2(-0.6080, -0.7940),
    ownEdge: true,
    segs: [
      // #5 (pieces 0..2.72 & 3.92..6.50, yt=13.61)
      {
        s: [0, 2.72],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 1.36, w: 1.90, y: [0.25, 2.95], o: SHOP(2)},
          ...bayRow(0, 2.72, 1, [R1, R2], {margin: 0.75, winW: 1.00, sashCols: 2}),
        ],
      },
      {
        s: [3.92, 6.50],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 5.21, w: 1.85, y: [0.25, 2.95], o: SHOP(2)},
          ...bayRow(3.92, 6.50, 1, [R1, R2], {margin: 0.72, winW: 1.00, sashCols: 2}),
        ],
      },
      // #7 double-height stone-framed glazed shopfront (s 6.50..13.00, yt=15.27)
      {
        s: [6.50, 13.00],
        bands: [[6.35, C.stone], [99, C.brick]],
        wins: [
          {s: 9.75, w: 5.00, y: [0.25, 3.15], o: SHOP(5)},
          {s: 9.75, w: 5.00, y: [3.65, 5.95], o: SHOP(5)},
          ...bayRow(6.50, 13.00, 3, [R2, R3], {margin: 0.80, winW: 1.05, sashCols: 2}),
        ],
      },
      // #9 (s 13.00..19.26, st=10.85)
      {
        s: [13.00, 19.26],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 16.13, w: 4.50, y: [0.25, 2.95], o: SHOP(4)},
          ...bayRow(13.00, 19.26, 3, [R1, [7.35, 9.45]], {margin: 0.70, winW: 1.05, sashCols: 2}),
        ],
      },
      // #11 stepped gable (piece 19.26..22.38, st=11.45)
      {
        s: [19.26, 22.38],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 20.82, w: 2.30, y: [0.25, 2.95], o: SHOP(2)},
          ...bayRow(19.26, 22.38, 2, [R1, [7.35, 9.55]], {margin: 0.42, winW: 0.80, sashCols: 2}),
        ],
      },
      // #13 stepped gable (s 25.45..31.62, st=9.84)
      {
        s: [25.45, 31.62],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 28.53, w: 4.50, y: [0.25, 2.95], o: SHOP(4)},
          ...bayRow(25.45, 31.62, 3, [R1, [7.35, 9.15]], {margin: 0.70, winW: 1.00, sashCols: 2}),
        ],
      },
      // #15 (s 31.61..37.79, st=11.59)
      {
        s: [31.61, 37.79],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 34.70, w: 4.50, y: [0.25, 2.95], o: SHOP(4)},
          ...bayRow(31.61, 37.79, 3, [R1, [7.35, 9.65]], {margin: 0.70, winW: 1.05, sashCols: 2}),
        ],
      },
      // #17 (pieces 37.79..39.70 & 40.43..42.55, yt=14.96..15.08)
      {
        s: [37.79, 39.70],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: [...bayRow(37.79, 39.70, 1, [R1, R2, R3], {margin: 0.48, winW: 0.85, sashCols: 2})],
      },
      {
        s: [40.43, 42.55],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: [
          {s: 41.49, w: 1.45, y: [0.25, 2.95], o: SHOP(2)},
          ...bayRow(40.43, 42.55, 1, [R1, R2, R3], {margin: 0.50, winW: 0.90, sashCols: 2}),
        ],
      },
      // #19 (s 42.55..47.31, yt=15.86)
      {
        s: [42.55, 47.31],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 44.93, w: 3.40, y: [0.25, 2.95], o: SHOP(3)},
          ...bayRow(42.55, 47.31, 2, [R1, R2, R3], {margin: 0.75, winW: 1.05, sashCols: 2}),
        ],
      },
      // #21 (s 47.31..52.04, st=10.79)
      {
        s: [47.31, 52.04],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 49.67, w: 3.40, y: [0.25, 2.95], o: SHOP(3)},
          ...bayRow(47.31, 52.04, 2, [R1, [7.35, 9.55]], {margin: 0.75, winW: 1.05, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fLeid);
      // Leidsestraat 5-21 cornices & stepped/neck gables
      drawCorniceAt(tools, F, 0.05, 6.45, 12.95, 13.55, C.stone, 3, undefined, fl(3.2));
      drawCorniceAt(tools, F, 6.55, 12.95, 14.60, 15.20, C.stone, 3, undefined, fl(9.75));
      drawGableTrimAt(tools, F, 16.13, 10.85, 5.60, 16.40, C.stone, true, fl(16.13));
      drawStepGableAt(tools, F, 20.82, 11.45, 3.00, 16.35, C.stone, 3, fl(20.82));
      drawStepGableAt(tools, F, 28.53, 9.84, 5.60, 15.10, C.stone, 4, fl(28.53));
      drawGableTrimAt(tools, F, 34.70, 11.59, 5.60, 16.50, C.stone, true, fl(34.70));
      drawCorniceAt(tools, F, 37.85, 42.50, 14.30, 14.90, C.stone, 3, undefined, fl(40.1));
      drawCorniceAt(tools, F, 42.60, 47.25, 15.15, 15.80, C.stone, 3, 44.93, fl(44.93));
      drawGableTrimAt(tools, F, 49.67, 10.79, 4.40, 15.40, C.stone, true, fl(49.67));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fHer, fLeid],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 17.5,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
