import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './falckstraat-37-53-utrechtsedwarsstraat-10-28-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
  drawAwningAt,
  drawBalconyAt,
  drawCorniceAt,
  drawOrielAt,
  drawSpeklagenAt,
  frontOutFn,
  norm2,
  prepareEnsembleShellCustom,
  R1,
  R2,
  R3,
  RG,
  RIBBON,
  SASH,
  SHOP,
  shopBay,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Falckstraat 37-53 & Utrechtsedwarsstraat 10-28 (11 pands):
 * North side along Utrechtsedwarsstraat 10-28 (curved brick #28, infill #26B, charcoal/brick #10-26);
 * south side along Falckstraat 37-53 (#37-41 garage & erker, #43-45 stone-banded balconies,
 * #47-51 wide brick warehouse conversion, and #53 curved brick corner with 2-storey white erker).
 */
export function buildFalckstraat3753Utrechtsedwarsstraat1028(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShellCustom(source as unknown as MultiPandSrc, {levelGround: true, snapTol: false});

  // Utrechtsedwarsstraat 28 -> 10 (E -> W)
  const fUtrDw: Front = {
    tag: 'w01-344',
    a: [24.46, -23.99],
    b: [-33.76, -6.69],
    n: norm2(-17.30, -58.22),
    ownEdge: true,
    segs: [
      // #28 (8559, s 0..25.34, yt=12.85..17.86)
      {
        s: [0, 25.34],
        bands: [[3.15, C.plinth], [99, C.brick]],
        wins: bayRow(0, 25.34, 9, [[0.35, 2.75], R1, R2, [10.15, 11.75]], {doorIdx: [2, 6], margin: 0.70, winW: 1.25}),
      },
      // #26B (8557, s 25.34..31.73, yt=11.82..13.93)
      {
        s: [25.34, 31.73],
        bands: [[3.15, C.stone], [99, C.brick]],
        wins: bayRow(25.34, 31.73, 3, [[0.35, 2.85], R1, R2], {doorIdx: 0, margin: 0.50, winW: 1.15, sashO: RIBBON(2, 1)}),
      },
      // #26-H (8554, s 31.73..35.99, yt=10.36)
      {
        s: [31.73, 35.99],
        bands: [[99, C.charcoal]],
        wins: bayRow(31.73, 35.99, 2, [RG, R1], {doorIdx: 1, margin: 0.45, winW: 1.00}),
      },
      // #24-H (7841, s 35.99..40.24, yt=10.35)
      {
        s: [35.99, 40.24],
        bands: [[99, C.brick]],
        wins: bayRow(35.99, 40.24, 2, [RG, R1], {doorIdx: 0, margin: 0.45, winW: 1.00}),
      },
      // #37 rear / #20 / #18 (7838, 7843, 7842, s 40.24..52.93, yt=9.86..15.11)
      {
        s: [40.24, 52.93],
        bands: [[99, C.brick]],
        wins: bayRow(40.24, 52.93, 5, [RG, R1, R2], {doorIdx: [1, 3], margin: 0.65, winW: 1.15}),
      },
      // #10 (7840, s 52.93..60.75, yt=10.46..16.63)
      {
        s: [52.93, 60.75],
        bands: [[99, C.charcoal]],
        wins: bayRow(52.93, 60.75, 3, [RG, R1], {doorIdx: 2, doorCol: C.red, margin: 0.65, winW: 1.25}),
      },
    ],
    extra: (tools, F) => {
      const fu = frontOutFn(src, fUtrDw);
      drawCorniceAt(tools, F, 0.25, 25.20, 12.15, 12.75, C.stone, 8, undefined, fu(12.6));
      drawCorniceAt(tools, F, 25.45, 31.65, 11.15, 11.70, C.stone, 0, undefined, fu(28.5));
      drawCorniceAt(tools, F, 31.85, 40.15, 9.75, 10.25, C.stone, 4, undefined, fu(36.0));
      drawCorniceAt(tools, F, 40.35, 52.80, 9.30, 9.80, C.stone, 5, undefined, fu(46.5));
      drawCorniceAt(tools, F, 53.05, 60.65, 9.75, 10.30, C.stone, 3, undefined, fu(56.8));
    },
  };

  // Falckstraat 37 -> 53 (W -> E)
  const fFalck: Front = {
    tag: 'w02-163',
    a: [-10.27, 34.53],
    b: [43.53, 17.64],
    n: norm2(16.89, 53.80),
    ownEdge: true,
    segs: [
      // #37-41 (7838, s 0..25.16, yt=12.26..18.78)
      {
        s: [0, 6.10],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: bayRow(0, 6.10, 3, [[0.35, 2.85], R1, R2, R3, [12.50, 14.30]], {doorIdx: 0, margin: 0.45, winW: 1.00}),
      },
      {
        s: [6.10, 13.10],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 9.60, w: 3.45, y: [0.15, 2.75], o: SHOP(1, C.dark)},
          ...bayRow(6.10, 13.10, 3, [R1, R2, [10.15, 11.55]], {margin: 0.50, winW: 1.15}),
        ],
      },
      {
        s: [13.10, 25.16],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 16.30, w: 2.85, y: [0.20, 2.95], o: SHOP(3, C.dark)},
          {s: 19.30, w: 0.90, y: [0.20, 2.75], o: DOOR(C.dark)},
          {s: 22.30, w: 2.35, y: [0.20, 2.95], o: SHOP(2, C.dark)},
          ...bayRow(13.10, 25.16, 4, [R1, R2, [10.20, 12.10]], {margin: 0.65, winW: 1.25}),
        ],
      },
      // #43-45 (7839, s 25.16..31.43, yt=14.63)
      {
        s: [25.16, 31.43],
        bands: [[3.25, C.plinth], [99, C.red]],
        wins: bayRow(25.16, 31.43, 3, [[0.35, 2.85], R1, R2, [10.20, 12.10]], {doorIdx: 0, margin: 0.50, winW: 1.15}),
      },
      // #47-51 (1730, s 31.43..50.45, yt=14.35..16.58)
      {
        s: [31.43, 50.45],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: bayRow(31.43, 50.45, 7, [[0.35, 2.85], R1, R2, [10.30, 12.20]], {doorIdx: [1, 4], margin: 0.70, winW: 1.30}),
      },
      // #53 corner (1011, s 50.45..56.38, yt=15.11): centre bay has 2-storey white erker at s=53.40
      {
        s: [50.45, 56.38],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          ...shopBay(50.45, 56.38, [[10.30, 12.20]], {nUpper: 3, shopY: [0.20, 2.95], shopCols: 3}),
          {s: 51.40, w: 0.95, y: R1, o: SASH(2)},
          {s: 55.43, w: 0.95, y: R1, o: SASH(2)},
          {s: 51.40, w: 0.95, y: R2, o: SASH(2)},
          {s: 55.43, w: 0.95, y: R2, o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      const ff = frontOutFn(src, fFalck);
      drawCorniceAt(tools, F, 0.15, 5.95, 15.10, 15.75, C.stone, 3, undefined, ff(3.0));
      drawCorniceAt(tools, F, 6.20, 13.00, 11.65, 12.20, C.stone, 3, undefined, ff(9.6));
      drawOrielAt(tools, F, 16.30, 3.85, 6.85, 2.25, 0.70, C.stone, C.flatRoof, ff(16.30));
      drawBalconyAt(tools, F, 16.30, 6.95, 2.35, 0.75, C.stone, C.charcoal, ff(16.30));
      drawAwningAt(tools, F, 16.30, 9.75, 2.65, 0.65, C.red, ff(16.30));
      drawCorniceAt(tools, F, 13.20, 25.05, 13.75, 14.35, C.stone, 5, undefined, ff(19.1));
      drawSpeklagenAt(tools, F, 25.25, 31.35, [3.95, 6.95, 9.85], C.stone, ff(28.3));
      drawBalconyAt(tools, F, 28.30, 4.05, 3.20, 0.72, C.stone, C.charcoal, ff(28.30));
      drawCorniceAt(tools, F, 25.25, 31.35, 13.90, 14.50, C.stone, 3, undefined, ff(28.3));
      drawCorniceAt(tools, F, 31.55, 50.35, 13.65, 14.25, C.stone, 8, undefined, ff(41.0));
      drawOrielAt(tools, F, 53.40, 3.90, 9.55, 2.20, 0.70, C.stone, C.flatRoof, ff(53.40));
      drawCorniceAt(tools, F, 50.55, 56.25, 14.40, 15.00, C.stone, 3, undefined, ff(53.40));
    },
  };

  // Party walls against Utrechtsedwarsstraat 6 / Falckstraat 15 west (w.n[0] < -0.8 && w.cx < -24) and #32 / Frederiksplein 32 east (w.n[0] > 0.8 && w.cx > 35)
  const {isPlain, zoneForWall} = defaultCanalZone(
    src,
    w => (w.n[0] < -0.8 && w.cx < -24) || (w.n[0] > 0.8 && w.cx > 35),
  );

  buildHandBlock(b, {
    src: src as never,
    fronts: [fUtrDw, fFalck],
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
