import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './frederiksplein-15-29-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
  drawAwningAt,
  drawBalconyAt,
  drawCorniceAt,
  drawJulietRailAt,
  drawOrielAt,
  drawSpeklagenAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  SASH,
  shopBay,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Frederiksplein 15-29 (8 pands):
 * - #15 (p0): brown-brick hotel facade over cream shopfront with 1st-floor projecting box oriel & balcony rail
 * - #17-#19 (p1-p2): tall dark charcoal canal houses with cream-white ground base & bracketed cornices
 * - #21 (p3): dark charcoal with sandstone speklagen bands, central balconies & overhanging eaves
 * - #23-#25 (p4-p5): brown brick houses with raised stone stoops, bracketed white cornices & hoist beams
 * - #27 (p6): terracotta-red brick with double stacked iron-railed balconies
 * - #29 (p7): warm brown-brick corner house over dark Oocker cafe shopfront with Juliet rails & deep cornice.
 */
export function buildFrederiksplein1529(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  const RG_ST: [number, number] = [0.40, 2.85];
  const RG_STOOP: [number, number] = [1.25, 3.65];

  const fFred: Front = {
    tag: 'w01-163',
    a: [0.96, 7.39],
    b: [34.03, -2.90],
    n: norm2(0.2971, 0.9549),
    ownEdge: true,
    segs: [
      // #15 (p0, s 0..3.65, yt=10.27)
      {
        s: [0, 3.65],
        bands: [[3.05, C.stone], [99, C.brick]],
        wins: shopBay(0, 3.27, [[6.85, 8.65]], {nUpper: 1, shopY: [0.20, 2.75], shopCols: 2, winW: 1.45}),
      },
      // #17 (p1, s 3.65..8.59, yt=11.47)
      {
        s: [3.65, 8.59],
        bands: [[3.05, C.stone], [99, C.charcoal]],
        wins: bayRow(3.65, 8.59, 2, [RG_ST, R1, R2], {doorIdx: 0, yGroundDoor: [0.20, 2.75], winW: 1.25}),
      },
      // #19 (p2, s 8.59..13.70, yt=13.81)
      {
        s: [8.59, 13.70],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: bayRow(8.59, 13.70, 2, [RG_ST, R1, R2, [10.35, 11.95]], {doorIdx: 0, yGroundDoor: [0.20, 2.75], winW: 1.25}),
      },
      // #21 (p3, s 13.70..17.82, step=13.54, yt=14.47): charcoal + sandstone speklagen & double balcony
      {
        s: [13.70, 17.82],
        bands: [[3.15, C.plinth], [99, C.charcoal]],
        wins: bayRow(13.70, 17.82, 3, [RG_ST, R1, R2, [10.35, 11.95]], {doorIdx: 2, yGroundDoor: [0.20, 2.75], winW: 0.85}),
      },
      // #23 (p4, s 17.82..22.05, step=10.76, yt=12.70)
      {
        s: [17.82, 22.05],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: bayRow(17.82, 22.05, 2, [RG_STOOP, R1, R2], {doorIdx: 0, yGroundDoor: [1.20, 3.65], winW: 1.15}),
      },
      // #25 (p5, s 22.05..26.28, yt=11.88)
      {
        s: [22.05, 26.28],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: bayRow(22.05, 26.28, 2, [RG_STOOP, R1, R2], {doorIdx: 1, yGroundDoor: [1.20, 3.65], winW: 1.15}),
      },
      // #27 (p6, s 26.28..30.49, yt=12.42): red brick with double stacked central balconies
      {
        s: [26.28, 30.49],
        bands: [[3.15, C.plinth], [99, C.red]],
        wins: [
          ...shopBay(26.28, 30.49, [], {shopY: [0.20, 2.75], shopCols: 3}),
          ...[R1, R2].flatMap(y => [
            {s: 27.15, w: 0.65, y, o: SASH(1)},
            {s: 28.38, w: 1.15, y, o: DOOR(C.frame)},
            {s: 29.62, w: 0.65, y, o: SASH(1)},
          ]),
        ],
      },
      // #29 (p7, s 30.49..34.64, step=11.47, yt=13.60): corner over dark Oocker shopfront
      {
        s: [30.49, 34.64],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: shopBay(31.09, 34.64, [R1, R2, [9.65, 11.20]], {nUpper: 2, shopY: [0.20, 2.85], shopCols: 3, winW: 0.95}),
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fFred);
      drawOrielAt(tools, F, 1.65, 3.55, 6.20, 1.75, 0.72, C.stone, C.frame, fl(1.65));
      drawJulietRailAt(tools, F, 1.65, 6.30, 1.75, C.stone, fl(1.65));
      drawCorniceAt(tools, F, 3.70, 8.50, 10.65, 11.40, C.stone, 4, undefined, fl(6.12));
      drawCorniceAt(tools, F, 8.65, 13.62, 12.65, 13.45, C.stone, 3, 11.15, fl(11.15));
      drawSpeklagenAt(tools, F, 13.80, 17.75, [4.05, 6.85, 9.95, 12.45], C.stone, fl(15.76));
      drawBalconyAt(tools, F, 15.76, 3.95, 2.25, 0.75, C.stone, C.charcoal, fl(15.76));
      drawCorniceAt(tools, F, 13.80, 17.75, 12.65, 13.40, C.stone, 3, undefined, fl(15.76));
      drawStoopAt(tools, F, 19.00, 1.85, 1.15, 1.25, true, fl(19.00));
      drawCorniceAt(tools, F, 17.90, 21.98, 10.15, 10.72, C.stone, 4, 19.93, fl(19.93));
      drawStoopAt(tools, F, 25.10, 1.85, 1.15, 1.25, true, fl(25.10));
      drawCorniceAt(tools, F, 22.15, 26.20, 10.95, 11.65, C.stone, 3, 24.16, fl(24.16));
      drawBalconyAt(tools, F, 28.38, 4.05, 1.95, 0.72, C.stone, C.charcoal, fl(28.38));
      drawBalconyAt(tools, F, 28.38, 7.25, 1.95, 0.72, C.stone, C.charcoal, fl(28.38));
      drawCorniceAt(tools, F, 26.35, 30.40, 11.55, 12.25, C.stone, 0, 28.38, fl(28.38));
      drawCorniceAt(tools, F, 31.15, 34.55, 11.05, 11.45, C.stone, 4, 32.85, fl(32.85));
    },
  };

  // Frederiksplein 29 east flank facing Achtergracht/Frederiksplein 33 passage
  const fFlank: Front = {
    tag: 'w02-73',
    a: [34.04, -2.88],
    b: [25.94, -29.65],
    n: norm2(0.9571, -0.2896),
    ownEdge: true,
    segs: [
      {
        s: [0, 14.95],
        bands: [[3.15, C.charcoal], [99, C.charcoal]],
        wins: bayRow(0.4, 14.5, 4, [RG_ST, R1, R2], {doorIdx: 0, yGroundDoor: [0.20, 2.75], winW: 1.15}),
      },
      {
        s: [14.95, 18.72],
        bands: [[99, C.charcoal]],
        wins: bayRow(14.95, 18.72, 2, [RG_ST, R1], {winW: 0.95}),
      },
      {
        s: [18.72, 27.97],
        bands: [[99, C.brick]],
        wins: [],
      },
    ],
    extra: (tools, F) => {
      drawAwningAt(tools, F, 5.5, 3.25, 6.2, 0.75, C.red);
      drawCorniceAt(tools, F, 0.20, 10.80, 10.85, 11.40, C.stone, 3);
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fFred, fFlank],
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
