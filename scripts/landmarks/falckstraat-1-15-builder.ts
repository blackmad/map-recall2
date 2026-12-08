import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './falckstraat-1-15-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  drawBalconyAt,
  drawCorniceAt,
  drawOrielAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShellCustom,
  R1,
  R2,
  R3,
  R4,
  RG,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Falckstraat 1-15 & Reguliersgracht 105A (6 pands):
 * Corner #1/Reguliersgracht 105A & #3-9 brick/charcoal houses, #11-13 warm brick warehouse
 * with double-height walnut timber entrance and three curved balconies, and #15 tall 5-storey
 * dark charcoal garage block.
 */
export function buildFalckstraat115(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShellCustom(source as unknown as MultiPandSrc, {levelGround: true, snapTol: false});

  // Falckstraat 1 -> 15 (W -> E)
  const fFalck: Front = {
    tag: 'w02-163',
    a: [-15.70, 13.03],
    b: [22.94, 1.07],
    n: norm2(11.96, 38.64),
    ownEdge: true,
    segs: [
      // #1 / Reguliersgracht 105A (8551, s 0..6.02, st=9.00, yt=13.95)
      {
        s: [0, 6.02],
        bands: [[99, C.brick]],
        wins: bayRow(0, 6.02, 3, [RG, R1, R2], {doorIdx: 0, margin: 0.45, winW: 1.00}),
      },
      // #3-5 (7849, s 6.02..15.18, yt=11.17)
      {
        s: [6.02, 15.18],
        bands: [[1.35, C.plinth], [99, C.charcoal]],
        wins: bayRow(6.02, 15.18, 4, [[1.55, 3.80], R1, R2], {doorIdx: 1, margin: 0.55, winW: 1.05}),
      },
      // #7 (7844, s 15.18..19.28, yt=13.56)
      {
        s: [15.18, 19.28],
        bands: [[3.25, C.stone], [99, C.red]],
        wins: [
          {s: 17.23, w: 2.35, y: [0.25, 2.95], o: SHOP(2, C.dark)},
          ...bayRow(15.18, 19.28, 2, [R1, R2], {margin: 0.42, winW: 0.95}),
        ],
      },
      // #9 (7848, s 19.28..23.28, st=8.23, yt=11.14)
      {
        s: [19.28, 23.28],
        bands: [[99, C.brick]],
        wins: bayRow(19.28, 23.28, 2, [RG, R1], {doorIdx: 1, margin: 0.42, winW: 0.95}),
      },
      // #11-13 (7852, s 23.28..30.79, yt=15.70..17.89): walnut arcade + 3 balcony tiers
      {
        s: [23.28, 30.79],
        bands: [[5.15, C.walnut], [99, C.brick]],
        wins: [
          {s: 27.03, w: 5.80, y: [0.15, 4.75], o: SHOP(4, C.dark)},
          ...bayRow(23.28, 30.79, 3, [[5.95, 8.55], [9.35, 11.75], [12.55, 14.75]], {margin: 0.65, winW: 1.35}),
        ],
      },
      // #15 (7853, s 30.79..40.46, yt=19.81): tall 5-storey charcoal garage block
      {
        s: [30.79, 40.46],
        bands: [[4.35, C.stone], [99, C.charcoal]],
        wins: [
          {s: 35.62, w: 6.40, y: [0.15, 3.45], o: SHOP(2, C.dark)},
          ...bayRow(30.79, 40.46, 4, [[5.15, 7.25], [8.05, 10.05], [10.85, 12.75], [13.55, 15.25], [16.05, 17.65]], {margin: 0.60, winW: 1.15}),
        ],
      },
    ],
    extra: (tools, F) => {
      const ff = frontOutFn(src, fFalck);
      drawCorniceAt(tools, F, 0.10, 5.95, 8.95, 9.50, C.stone, 3, undefined, ff(3.0));
      drawStoopAt(tools, F, 8.75, 1.45, 1.35, 1.15, true, ff(8.75));
      drawCorniceAt(tools, F, 6.10, 15.10, 10.50, 11.05, C.stone, 4, undefined, ff(10.6));
      drawOrielAt(tools, F, 17.23, 3.85, 6.85, 1.85, 0.65, C.frame, C.flatRoof, ff(17.23));
      drawCorniceAt(tools, F, 15.25, 19.20, 12.75, 13.35, C.stone, 2, undefined, ff(17.23));
      drawCorniceAt(tools, F, 19.35, 23.20, 7.80, 8.30, C.stone, 2, undefined, ff(21.2));
      // #11-13 three curved projecting balconies
      for (const yBal of [5.55, 9.05, 12.25]) {
        drawBalconyAt(tools, F, 27.03, yBal, 4.90, 0.78, C.stone, C.charcoal, ff(27.03));
      }
      drawCorniceAt(tools, F, 23.35, 30.70, 15.05, 15.65, C.stone, 4, undefined, ff(27.03));
      drawCorniceAt(tools, F, 30.88, 40.35, 18.85, 19.55, C.stone, 0, undefined, ff(35.6));
    },
  };

  // Reguliersgracht 105A west canal flank (8551)
  const fReg105A: Front = {
    tag: 'w01-253-west',
    a: [-15.97, 5.07],
    b: [-15.70, 13.03],
    n: norm2(-0.999, 0.034),
    ownEdge: true,
    segs: [
      {
        s: [0, 7.97],
        bands: [[99, C.brick]],
        wins: bayRow(0, 7.97, 3, [RG, R1], {doorIdx: 1, margin: 0.65, winW: 1.15}),
      },
    ],
    extra: (tools, F) => {
      const fr = frontOutFn(src, fReg105A);
      drawCorniceAt(tools, F, 0.15, 7.85, 8.70, 9.20, C.stone, 3, undefined, fr(4.0));
    },
  };

  // Party walls against Reguliersgracht 105 north (w.n[1] < -0.8 && w.cx < -8) and Falckstraat 37 east (w.n[0] > 0.8 && w.cx > 15)
  const {isPlain, zoneForWall} = defaultCanalZone(
    src,
    w => (w.n[1] < -0.8 && w.cx < -8) || (w.n[0] > 0.8 && w.cx > 15),
  );

  buildHandBlock(b, {
    src: src as never,
    fronts: [fFalck, fReg105A],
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
