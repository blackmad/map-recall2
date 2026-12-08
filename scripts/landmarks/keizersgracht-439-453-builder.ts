import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './keizersgracht-439-453-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  drawAwningAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawJulietRailAt,
  drawOrielAt,
  drawPortalAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShellCustom,
  R1,
  R2,
  R3,
  R4,
  SHOP,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Keizersgracht 439-453 (8 pands):
 * #439-#449 tall 17th/18th-century brown brick canal houses over grey stone souterrains with stoops,
 * cornices & projecting white box bay on #447; #451 stone shopfront with arched parlor bays & Juliet
 * rails; and #453 dark charcoal corner house with canopy awning.
 */
export function buildKeizersgracht439453(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShellCustom(source as unknown as MultiPandSrc, {levelGround: false, snapTol: 0.08});

  const fCanal: Front = {
    tag: 'w01-313',
    a: [-23.72, -6.49],
    b: [10.83, 26.01],
    n: norm2(-0.6850, 0.7280),
    ownEdge: true,
    segs: [
      // #439 (p0, s 0..4.98, st=12.11, yt=16.90)
      {
        s: [0, 4.98],
        bands: [[1.75, C.plinth], [99, C.brick]],
        wins: bayRow(0, 4.98, 3, [[1.95, 4.15], R1, R2, R3], {doorIdx: 2, margin: 0.42, winW: 0.90}),
      },
      // #441 (p1, s 4.98..9.90, st=12.41, yt=17.08)
      {
        s: [4.98, 9.90],
        bands: [[1.75, C.plinth], [99, C.brick]],
        wins: bayRow(4.98, 9.90, 3, [[1.95, 4.15], R1, R2, R3], {doorIdx: 0, margin: 0.42, winW: 0.90}),
      },
      // #443 (p2, s 9.89..15.50, st=14.45, yt=17.69)
      {
        s: [9.89, 15.50],
        bands: [[1.85, C.plinth], [99, C.brick]],
        wins: bayRow(9.89, 15.50, 3, [[2.05, 4.25], [4.95, 7.25], [8.05, 10.15], [10.65, 12.25]], {doorIdx: 0, margin: 0.55, winW: 1.05}),
      },
      // #445 (p3, s 15.50..21.14, st=14.35, yt=19.12)
      {
        s: [15.50, 21.14],
        bands: [[1.80, C.plinth], [99, C.brick]],
        wins: bayRow(15.50, 21.14, 3, [[2.00, 4.20], [4.95, 7.25], [8.05, 10.15], [10.65, 12.25]], {doorIdx: 2, margin: 0.55, winW: 1.05}),
      },
      // #447 (p4, s 21.14..26.75, st=14.34, yt=19.05): white oriel at right bay
      {
        s: [21.14, 26.75],
        bands: [[3.65, C.plinth], [99, C.brick]],
        wins: [
          ...bayRow(21.14, 26.75, 3, [[3.95, 6.25], [7.05, 9.25], [10.05, 11.75], [12.15, 13.45]], {margin: 0.55, winW: 1.05}),
          ...bayRow(21.14, 26.75, 3, [[0.35, 2.85]], {doorIdx: 2, margin: 0.55, winW: 1.00}),
        ],
      },
      // #449 (p5, s 26.74..32.38, st=14.04, yt=19.15)
      {
        s: [26.74, 32.38],
        bands: [[1.85, C.plinth], [99, C.brick]],
        wins: bayRow(26.74, 32.38, 3, [[2.05, 4.25], [5.00, 7.25], [8.05, 10.15], [10.65, 12.25]], {doorIdx: 2, margin: 0.55, winW: 1.05}),
      },
      // #451 (p6, s 32.38..39.76, yt=17.80): stone shopfront, arched parlor windows, Juliet rails, neck gable
      {
        s: [32.38, 39.76],
        bands: [[3.65, C.stone], [99, C.brick]],
        wins: [
          ...bayRow(32.38, 37.40, 2, [[0.25, 2.85]], {margin: 0.55, winW: 1.45, sashO: SHOP(2)}),
          ...bayRow(37.40, 39.76, 1, [[0.25, 2.85]], {doorIdx: 0, margin: 0.45, winW: 1.00}),
          ...bayRow(32.38, 39.76, 3, [[4.10, 6.55], [7.25, 9.45], [10.15, 12.05]], {margin: 0.70, winW: 1.25}),
          ...bayRow(32.38, 39.76, 3, [[12.55, 13.80]], {margin: 0.70, winW: 0.95}),
        ],
      },
      // #453 (p7, s 40.08..47.45, st=13.56, yt=20.02): dark charcoal Morlang facade
      {
        s: [40.08, 47.45],
        bands: [[1.75, C.plinth], [99, C.charcoal]],
        wins: bayRow(40.08, 47.45, 3, [[1.95, 4.20], [5.15, 7.55], [8.35, 10.35], [10.95, 12.60]], {doorIdx: 0, margin: 0.70, winW: 1.20}),
      },
    ],
    extra: (tools, F) => {
      const fh = frontOutFn(src, fCanal);
      drawStoopAt(tools, F, 4.10, 1.50, 1.50, 1.30, true, fh(4.10));
      drawCorniceAt(tools, F, 0.10, 4.90, 11.45, 12.05, C.frame, 3, 2.49, fh(2.49));
      drawStoopAt(tools, F, 5.85, 1.50, 1.50, 1.30, true, fh(5.85));
      drawCorniceAt(tools, F, 5.05, 9.82, 11.75, 12.35, C.frame, 3, 7.44, fh(7.44));
      drawStoopAt(tools, F, 10.95, 1.75, 1.55, 1.45, true, fh(10.95));
      drawPortalAt(tools, F, 10.95, 1.75, 4.45, 1.55, C.frame, fh(10.95));
      drawCorniceAt(tools, F, 9.95, 15.42, 13.70, 14.30, C.frame, 4, 12.69, fh(12.69));
      drawStoopAt(tools, F, 20.05, 1.75, 1.55, 1.45, true, fh(20.05));
      drawCorniceAt(tools, F, 15.58, 21.05, 13.65, 14.20, C.frame, 4, 18.32, fh(18.32));
      drawOrielAt(tools, F, 25.60, 3.80, 6.65, 1.75, 0.70, C.frame, C.frame, fh(25.60));
      drawCorniceAt(tools, F, 21.22, 26.68, 13.65, 14.20, C.frame, 4, 23.95, fh(23.95));
      drawStoopAt(tools, F, 31.30, 1.75, 1.55, 1.45, true, fh(31.30));
      drawCorniceAt(tools, F, 26.82, 32.30, 13.35, 13.90, C.frame, 4, 29.56, fh(29.56));

      // #451 Juliet rails + loft shutters & neck gable
      for (const sx of [33.80, 36.07, 38.35]) drawJulietRailAt(tools, F, sx, 7.25, 1.30, C.charcoal, fh(sx));
      drawGableTrimAt(tools, F, 36.07, 13.90, 5.10, 17.45, C.stone, true, fh(36.07));

      // #453 Morlang stoop, canopy awning & console cornice
      drawStoopAt(tools, F, 41.35, 1.90, 1.50, 1.50, true, fh(41.35));
      drawAwningAt(tools, F, 43.76, 4.45, 7.15, 1.15, C.frame, fh(43.76));
      drawCorniceAt(tools, F, 40.15, 47.38, 12.90, 13.45, C.frame, 5, 43.76, fh(43.76));
      slab(tools, F.f, 36.07, 3.35, 7.20, 0.24, 0.14, C.stone, fh(36.07) - 0.04);
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal],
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
