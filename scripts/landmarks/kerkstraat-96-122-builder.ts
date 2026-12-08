import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './kerkstraat-96-122-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawOrielAt,
  drawPortalAt,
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
 * Kerkstraat 96-122 (7 pands):
 * #110-#122 2019 dark charcoal brick infill with double-height white-lined glazed portal & recessed upper bays,
 * #100-#108 historic brick townhouses (#100 neck gable, #104/#108 stoops),
 * #96-#98 1913 Z. Deenik office & flats with twin stone-capped gables & red-framed projecting bay oriel.
 */
export function buildKerkstraat96122(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fKerk: Front = {
    tag: 'w01-46',
    a: [43.80, 29.19],
    b: [3.20, -12.26],
    n: norm2(0.7143, -0.6998),
    ownEdge: true,
    segs: [
      // #110-#122 (s 0..25.47): 2019 dark charcoal fluted brick modern complex
      {
        s: [0, 6.90],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 2.25, w: 1.55, y: [0.35, 2.85], o: DOOR(C.dark)},
          {s: 5.15, w: 1.45, y: [0.35, 2.85], o: SASH(2)},
          ...bayRow(0, 6.90, 2, [R1, R2], {margin: 0.65, winW: 1.55}),
        ],
      },
      {
        s: [6.90, 25.47],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 9.20, w: 2.80, y: [0.15, 2.75], o: DOOR(C.dark)},
          {s: 15.80, w: 6.20, y: [0.15, 5.85], o: SHOP(4)},
          {s: 21.50, w: 1.45, y: [0.45, 2.95], o: SASH(1)},
          {s: 23.80, w: 1.45, y: [0.45, 2.95], o: SASH(1)},
          ...[9.20, 21.50, 23.80].map(s => ({s, w: 1.45, y: [3.85, 6.45] as [number, number], o: SASH(1)})),
          ...bayRow(6.90, 25.47, 5, [[7.35, 9.75]], {margin: 0.90, winW: 1.65, sashCols: 2}),
        ],
      },
      // #108 (s 26.39..29.90)
      {
        s: [26.39, 29.90],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: bayRow(26.39, 29.90, 2, [RG, R1, R2, R3], {doorIdx: 0, margin: 0.35, winW: 0.90}),
      },
      // #106 (s 29.90..32.11)
      {
        s: [29.90, 32.11],
        bands: [[99, C.brick]],
        wins: bayRow(29.90, 32.11, 1, [RG, R1], {doorIdx: 0, margin: 0.35, winW: 1.00}),
      },
      // #104 (s 33.85..37.67)
      {
        s: [33.85, 37.67],
        bands: [[3.15, C.stone], [99, C.brick]],
        wins: bayRow(33.85, 37.67, 2, [RG, R1], {doorIdx: 1, margin: 0.35, winW: 0.92}),
      },
      // #102 (s 37.67..41.64)
      {
        s: [37.67, 41.64],
        bands: [[3.15, C.stone], [99, C.brick]],
        wins: bayRow(37.67, 41.64, 2, [RG, R1], {doorIdx: 0, margin: 0.38, winW: 0.95}),
      },
      // #100 (s 41.64..44.82)
      {
        s: [41.64, 44.82],
        bands: [[3.15, C.stone], [99, C.brick]],
        wins: bayRow(41.64, 44.82, 2, [RG, R1], {doorIdx: 1, margin: 0.35, winW: 0.88}),
      },
      // #96-#98 (s 45.63..58.02): Z. Deenik 1913 6-bay office & flats
      {
        s: [45.63, 58.02],
        bands: [[3.35, C.stone], [99, C.red]],
        wins: [
          {s: 46.90, w: 1.15, y: [0.40, 2.95], o: SASH(2)},
          {s: 50.70, w: 1.65, y: [0.25, 3.05], o: DOOR(C.dark)},
          {s: 56.85, w: 1.15, y: [0.40, 2.95], o: SASH(2)},
          ...bayRow(45.63, 48.32, 1, [R1, R2], {margin: 0.45, winW: 1.10}),
          ...bayRow(48.32, 53.07, 3, [R1, R3], {margin: 0.35, winW: 0.95}),
          ...[49.17, 52.22].map(s => ({s, w: 0.95, y: R2, o: SASH(2)})),
          ...bayRow(55.86, 58.02, 1, [R1, R2], {margin: 0.35, winW: 0.95}),
        ],
      },
    ],
    extra: (tools, F) => {
      const off = frontOutFn(src, fKerk);
      // #110-#122 deep white portal surround + rooftop dormer parapet blocks
      drawPortalAt(tools, F, 15.80, 0.0, 5.95, 6.80, C.stone, off(15.8));
      for (const sx of [2.5, 8.8, 15.8, 22.0]) {
        slab(tools, F.f, sx, 10.2, 3.2, 1.35, 0.45, C.stone, off(sx) - 0.12);
      }
      // #108 stoop & cornice
      drawStoopAt(tools, F, 27.3, 1.45, 0.75, 0.95, true, off(27.3));
      drawCorniceAt(tools, F, 26.45, 29.85, 11.9, 12.45, C.stone, 2, undefined, off(28.1));
      // #106, #104, #102 cornices & stoop
      drawCorniceAt(tools, F, 29.95, 32.05, 7.6, 8.05, C.stone, 2, undefined, off(31.0));
      drawStoopAt(tools, F, 36.7, 1.45, 0.65, 0.85, true, off(36.7));
      drawCorniceAt(tools, F, 33.9, 37.6, 7.7, 8.15, C.stone, 2, undefined, off(35.7));
      drawCorniceAt(tools, F, 37.75, 41.55, 7.9, 8.4, C.stone, 2, undefined, off(39.6));
      // #100 neck gable
      drawGableTrimAt(tools, F, 43.23, 8.4, 2.8, 11.9, C.stone, true, off(43.23));
      // #96-#98 Deenik 1913 twin gables, central portal, red canted bay oriel & balcony
      drawPortalAt(tools, F, 50.70, 0.15, 3.15, 2.15, C.stone, off(50.7));
      drawOrielAt(tools, F, 50.70, 5.95, 9.25, 2.15, 0.68, C.red, C.stone, off(50.7));
      drawBalconyAt(tools, F, 50.70, 9.25, 2.25, 0.65, C.stone, C.dark, off(50.7));
      drawGableTrimAt(tools, F, 49.60, 12.1, 2.2, 14.6, C.stone, false, off(49.6));
      drawGableTrimAt(tools, F, 51.80, 12.1, 2.2, 14.6, C.stone, false, off(51.8));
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
