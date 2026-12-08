import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './kerkstraat-54-72-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
  drawAwningAt,
  drawBalconyAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawOrielAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  RG,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ag04-north-kit';

/**
 * Kerkstraat 54-72 (9 pands):
 * #72 brick townhouse, #70 brick garage & arched ground colonnade with recessed bays & hoist beam,
 * #68 oriel + iron balcony over white shopfront, #66 canted oriel + neck-gable crest,
 * #62-#64 historic brick houses, #54-#60 dark charcoal/brick retail & residential townhouses.
 */
export function buildKerkstraat5472(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fKerk: Front = {
    tag: 'w01-46',
    a: [44.38, 34.75],
    b: [2.31, -8.93],
    n: norm2(0.7202, -0.6938),
    ownEdge: true,
    segs: [
      // #72 (s 0..3.70)
      {
        s: [0, 3.70],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: bayRow(0, 3.70, 2, [RG, R1, R2], {doorIdx: 0, margin: 0.35, winW: 0.90}),
      },
      // #70 (s 4.67..16.36): garage + 3-arch arcade + recessed upper windows
      {
        s: [4.67, 16.36],
        bands: [[99, C.red]],
        wins: [
          {s: 5.50, w: 0.95, y: [0.20, 2.70], o: DOOR(C.dark)},
          {s: 7.75, w: 2.35, y: [0.20, 2.75], o: DOOR(C.charcoal)},
          {s: 10.95, w: 1.45, y: [0.20, 2.85], o: DOOR(C.dark)},
          ...[12.85, 14.15, 15.45].map(s => ({s, w: 0.90, y: [0.55, 2.85] as [number, number], o: SASH(1)})),
          ...bayRow(4.67, 16.36, 7, [R1, R2], {margin: 0.50, winW: 0.95, sashCols: 2}),
        ],
      },
      // #68 (s 16.36..22.65)
      {
        s: [16.36, 22.65],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 17.20, w: 0.95, y: [0.35, 2.85], o: DOOR(C.dark)},
          {s: 19.35, w: 2.35, y: [0.45, 2.85], o: SHOP(3)},
          {s: 21.65, w: 0.95, y: [0.35, 2.85], o: DOOR(C.dark)},
          ...bayRow(17.96, 20.97, 2, [R1, R3], {margin: 0.30, winW: 0.90}),
        ],
      },
      // #66 (s 23.78..28.43)
      {
        s: [23.78, 28.43],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 25.00, w: 1.20, y: [0.35, 2.85], o: SHOP(1)},
          {s: 26.85, w: 1.05, y: [0.35, 2.85], o: DOOR(C.dark)},
          ...bayRow(23.78, 28.43, 2, [R1, R3], {margin: 0.45, winW: 1.05}),
        ],
      },
      // #64 (s 28.98..32.76)
      {
        s: [28.98, 32.76],
        bands: [[3.15, C.stone], [99, C.brick]],
        wins: bayRow(28.98, 32.76, 2, [RG, R1, [7.15, 8.20]], {doorIdx: 1, margin: 0.35, winW: 0.92}),
      },
      // #62 (s 32.76..36.66)
      {
        s: [32.76, 36.66],
        bands: [[3.15, C.stone], [99, C.brick]],
        wins: bayRow(32.76, 36.66, 2, [RG, R1], {doorIdx: 0, margin: 0.35, winW: 0.92}),
      },
      // #58-#60 (s 36.66..48.03)
      {
        s: [36.66, 48.03],
        bands: [[3.25, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 39.20, w: 3.10, y: [0.35, 2.85], o: SHOP(3)},
          {s: 45.20, w: 3.10, y: [0.35, 2.85], o: SHOP(3)},
          ...bayRow(36.66, 41.97, 3, [R1, R2], {margin: 0.40, winW: 0.95}),
          ...bayRow(42.40, 48.03, 3, [R1, R2], {margin: 0.40, winW: 0.95}),
        ],
      },
      // #56 (s 48.03..54.36)
      {
        s: [48.03, 54.36],
        bands: [[3.25, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 50.25, w: 2.35, y: [0.35, 2.85], o: SHOP(2)},
          {s: 52.85, w: 1.05, y: [0.35, 2.85], o: DOOR(C.dark)},
          ...bayRow(48.03, 54.36, 3, [R1, R2, R3], {margin: 0.45, winW: 1.00}),
        ],
      },
      // #54 (s 54.36..60.64)
      {
        s: [54.36, 60.64],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 56.10, w: 1.00, y: [0.35, 2.85], o: DOOR(C.dark)},
          {s: 58.40, w: 2.65, y: [0.35, 2.85], o: SHOP(3)},
          ...bayRow(54.36, 60.64, 3, [R1, R2, R3], {margin: 0.45, winW: 1.00}),
        ],
      },
    ],
    extra: (tools, F) => {
      const off = frontOutFn(src, fKerk);
      drawCorniceAt(tools, F, 0.1, 3.65, 10.2, 10.75, C.stone, 3, undefined, off(1.8));
      // #70 hoist beam + crenellated brick cornice blocks
      slab(tools, F.f, 12.8, 12.6, 0.16, 0.16, 0.95, C.walnut, off(12.8) - 0.08);
      drawCorniceAt(tools, F, 4.75, 10.0, 12.8, 13.4, C.stone, 4, undefined, off(7.0));
      // #68 balcony, projecting stone oriel & hoist beam
      drawBalconyAt(tools, F, 19.50, 3.45, 2.35, 0.72, C.stone, C.dark, off(19.5));
      drawOrielAt(tools, F, 19.35, 6.45, 9.45, 2.45, 0.68, C.stone, C.stone, off(19.35));
      drawCorniceAt(tools, F, 16.45, 22.55, 11.6, 12.2, C.stone, 4, 19.5, off(19.5));
      // #66 balcony, oriel & neck gable
      drawBalconyAt(tools, F, 25.90, 3.45, 2.15, 0.72, C.stone, C.dark, off(25.9));
      drawOrielAt(tools, F, 25.90, 6.35, 9.35, 2.25, 0.65, C.stone, C.stone, off(25.9));
      drawGableTrimAt(tools, F, 26.10, 10.2, 3.4, 12.9, C.stone, true, off(26.1));
      // #64 & #62 stoops + cornices
      drawStoopAt(tools, F, 31.80, 1.5, 0.65, 0.85, true, off(31.8));
      drawCorniceAt(tools, F, 29.05, 32.70, 8.0, 8.5, C.stone, 2, undefined, off(30.8));
      drawCorniceAt(tools, F, 32.85, 36.55, 7.2, 7.7, C.stone, 2, undefined, off(34.7));
      // #58-60 & #56 awnings + cornices
      drawAwningAt(tools, F, 42.3, 3.05, 9.8, 0.75, C.walnut, off(42.3));
      drawCorniceAt(tools, F, 36.75, 47.95, 10.1, 10.7, C.stone, 6, undefined, off(42.3));
      drawAwningAt(tools, F, 50.25, 3.05, 2.8, 0.75, C.walnut, off(50.25));
      drawCorniceAt(tools, F, 48.1, 54.25, 10.2, 10.8, C.stone, 4, 51.2, off(51.2));
      drawCorniceAt(tools, F, 54.45, 60.55, 10.2, 10.8, C.stone, 4, 57.5, off(57.5));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fKerk],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 14.5,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
