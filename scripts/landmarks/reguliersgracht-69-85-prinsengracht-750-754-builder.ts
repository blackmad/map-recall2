import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './reguliersgracht-69-85-prinsengracht-750-754-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
  drawCorniceAt,
  drawGableTrimAt,
  drawOrielAt,
  drawPortalAt,
  drawStepGableAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShellCustom,
  R1,
  R2,
  R3,
  RG,
  SASH,
  SHOP,
  shopBay,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Reguliersgracht 69-85, Prinsengracht 750-754 & Utrechtsedwarsstraat 3-5 (13 pands):
 * Prinsengracht 750-754 corner houses (#754 rusticated stone ground & bridge stone),
 * Reguliersgracht 69-85 canal row (#69 twin-door stoop, #73-#75 twin charcoal bell gables,
 * #77 two-storey projecting white erker, #79-#85 brick houses curving into Utrechtsedwarsstraat 3-5).
 */
export function buildReguliersgracht6985Prinsengracht750754(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShellCustom(source as unknown as MultiPandSrc, {levelGround: true, snapTol: false});

  const fReguliers: Front = {
    tag: 'w01-268',
    a: [-7.62, -23.91],
    b: [-5.69, 23.06],
    n: norm2(-0.9992, 0.0411),
    ownEdge: true,
    segs: [
      // Prinsengracht 750 (8562, s 0..7.39, yt=17.64)
      {
        s: [0, 7.39],
        bands: [[3.45, C.stone], [99, C.red]],
        wins: shopBay(0, 7.39, [R1, R2, R3], {nUpper: 3, sideDoorS: 6.45, shopY: [0.25, 3.05], shopCols: 3}),
      },
      // Reguliersgracht 69 (1005, s 7.39..12.12, yt=12.75)
      {
        s: [7.39, 12.12],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          ...bayRow(7.39, 12.12, 4, [[1.55, 3.85], R1, R2, [9.75, 11.25]], {doorIdx: [1, 2], margin: 0.35, winW: 0.72}),
        ],
      },
      // Reguliersgracht 71 (8484, s 12.12..16.85, yt=12.30)
      {
        s: [12.12, 16.85],
        bands: [[1.45, C.plinth], [99, C.charcoal]],
        wins: bayRow(12.12, 16.85, 3, [[1.65, 3.85], R1, R2], {doorIdx: 2, margin: 0.40, winW: 0.90}),
      },
      // Reguliersgracht 73 (8483, s 16.85..21.67, st=9.36, yt=13.48): charcoal bell gable
      {
        s: [16.85, 21.67],
        bands: [[1.45, C.plinth], [99, C.charcoal]],
        wins: bayRow(16.85, 21.67, 3, [[1.65, 3.85], R1, R2], {doorIdx: 2, margin: 0.40, winW: 0.90}),
      },
      // Reguliersgracht 75 (8482, s 21.67..26.40, st=9.37, yt=13.42): twin charcoal bell gable
      {
        s: [21.67, 26.40],
        bands: [[1.45, C.plinth], [99, C.charcoal]],
        wins: bayRow(21.67, 26.40, 3, [[1.65, 3.85], R1, R2], {doorIdx: 0, margin: 0.40, winW: 0.90}),
      },
      // Reguliersgracht 77 (7854, s 26.40..32.72, st=8.40, yt=12.09): 2-storey white erker
      {
        s: [26.40, 32.72],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 28.25, w: 2.20, y: [0.25, 2.95], o: SHOP(2, C.dark)},
          {s: 31.35, w: 1.05, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...bayRow(26.40, 32.72, 2, [R1, R2], {margin: 0.85, winW: 1.25}),
          {s: 29.55, w: 2.15, y: [9.55, 11.20], o: SASH(3)},
        ],
      },
      // Reguliersgracht 79 (7810, s 32.72..38.92, yt=12.20..12.94)
      {
        s: [32.72, 38.92],
        bands: [[99, C.brick]],
        wins: bayRow(32.72, 38.92, 3, [RG, R1, R2], {doorIdx: 2, doorCol: C.red, margin: 0.55, winW: 1.15}),
      },
      // Reguliersgracht 83 (7811, s 38.94..42.33, st=8.63, yt=11.41): spout/stepped gable
      {
        s: [38.94, 42.33],
        bands: [[99, C.red]],
        wins: bayRow(38.94, 42.33, 2, [RG, R1, R2], {doorIdx: 0, margin: 0.35, winW: 0.88}),
      },
      // Reguliersgracht 85 (7812, s 42.33..47.21, st=8.92..10.57, yt=12.95)
      {
        s: [42.33, 47.21],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: bayRow(42.33, 47.21, 3, [[0.35, 2.85], R1, R2], {doorIdx: 1, margin: 0.42, winW: 0.92}),
      },
    ],
    extra: (tools, F) => {
      const fr = frontOutFn(src, fReguliers);
      drawCorniceAt(tools, F, 0.10, 7.30, 16.45, 17.15, C.stone, 4, undefined, fr(3.7));
      drawStoopAt(tools, F, 9.75, 2.25, 1.35, 1.25, true, fr(9.75));
      drawCorniceAt(tools, F, 7.45, 12.05, 11.75, 12.35, C.stone, 3, undefined, fr(9.75));
      drawStoopAt(tools, F, 15.85, 1.45, 1.45, 1.15, true, fr(15.85));
      drawCorniceAt(tools, F, 12.20, 16.80, 11.45, 12.05, C.stone, 3, undefined, fr(14.5));
      drawStoopAt(tools, F, 20.65, 1.45, 1.45, 1.15, true, fr(20.65));
      drawGableTrimAt(tools, F, 19.26, 9.36, 4.10, 13.25, C.stone, true, fr(19.26));
      drawStoopAt(tools, F, 22.65, 1.45, 1.45, 1.15, true, fr(22.65));
      drawGableTrimAt(tools, F, 24.03, 9.37, 4.10, 13.20, C.stone, true, fr(24.03));
      // #77 two-storey projecting white erker
      drawOrielAt(tools, F, 28.25, 3.85, 9.25, 2.15, 0.70, C.frame, C.flatRoof, fr(28.25));
      drawCorniceAt(tools, F, 32.80, 38.85, 11.35, 11.95, C.stone, 4, 35.80, fr(35.8));
      drawStepGableAt(tools, F, 40.63, 8.63, 3.00, 11.25, C.stone, 3, fr(40.63));
      drawCorniceAt(tools, F, 42.40, 47.15, 9.95, 10.45, C.stone, 3, undefined, fr(44.7));
    },
  };

  const fUtrDw: Front = {
    tag: 'w02-163',
    a: [-5.69, 23.06],
    b: [13.29, 17.29],
    n: norm2(0.2909, 0.9568),
    ownEdge: true,
    segs: [
      // Reguliersgracht 85 flank (7812, s 0..8.54, yt=8.92)
      {
        s: [0, 8.54],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: bayRow(0, 8.54, 4, [[0.35, 2.85], R1], {doorIdx: 2, margin: 0.55, winW: 1.05}),
      },
      // Utrechtsedwarsstraat 3 (7846, s 8.54..12.28, yt=9.02)
      {
        s: [8.54, 12.28],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: [
          {s: 10.41, w: 2.85, y: [0.25, 3.15], o: SHOP(3, C.dark)},
          ...bayRow(8.54, 12.28, 2, [R1, [7.20, 8.60]], {margin: 0.40, winW: 1.15}),
        ],
      },
      // Utrechtsedwarsstraat 5 (7847, s 12.28..19.63, yt=9.66)
      {
        s: [12.28, 19.63],
        bands: [[99, C.red]],
        wins: bayRow(12.28, 19.63, 3, [RG, R1, [7.20, 8.70]], {doorIdx: 0, margin: 0.65, winW: 1.15}),
      },
    ],
    extra: (tools, F) => {
      const fu = frontOutFn(src, fUtrDw);
      drawCorniceAt(tools, F, 0.15, 8.45, 8.25, 8.80, C.stone, 4, undefined, fu(4.2));
      drawCorniceAt(tools, F, 12.35, 19.55, 9.05, 9.55, C.stone, 3, undefined, fu(15.9));
    },
  };

  // Prinsengracht 750-754 north canal front
  const fPrinsen: Front = {
    tag: 'w08-358',
    a: [6.58, -28.39],
    b: [-6.85, -25.02],
    n: norm2(-0.244, -0.970),
    ownEdge: true,
    segs: [
      // Prinsengracht 754 (1003, s 0..5.31, yt=17.68): rusticated stone ground & red brick upper
      {
        s: [0, 5.31],
        bands: [[3.85, C.plinth], [99, C.red]],
        wins: bayRow(0, 5.31, 3, [[0.35, 2.95], R1, R2, R3, [12.60, 14.30]], {doorIdx: 1, margin: 0.42, winW: 0.95}),
      },
      // Prinsengracht 752 (1004, s 5.31..10.56, st=10.41, yt=15.31)
      {
        s: [5.31, 10.56],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: bayRow(5.31, 10.56, 3, [[1.55, 3.75], R1, R2], {doorIdx: 0, margin: 0.42, winW: 0.95}),
      },
      // Prinsengracht 750 (8562, s 10.56..13.85, yt=17.58)
      {
        s: [10.56, 13.85],
        bands: [[3.45, C.stone], [99, C.red]],
        wins: bayRow(10.56, 13.85, 2, [[0.35, 2.95], R1, R2, R3], {doorIdx: 1, margin: 0.35, winW: 0.90}),
      },
    ],
    extra: (tools, F) => {
      const fp = frontOutFn(src, fPrinsen);
      drawPortalAt(tools, F, 2.65, 0.25, 3.15, 1.45, C.plinth, fp(2.65));
      slab(tools, F.f, 2.65, 4.05, 0.95, 0.55, 0.16, C.stone, fp(2.65) - 0.06); // #754 bridge gable stone
      drawCorniceAt(tools, F, 0.10, 5.25, 16.55, 17.25, C.stone, 3, undefined, fp(2.65));
      drawStoopAt(tools, F, 6.25, 1.45, 1.35, 1.15, true, fp(6.25));
      drawGableTrimAt(tools, F, 7.93, 10.41, 4.10, 15.10, C.stone, true, fp(7.93));
      drawCorniceAt(tools, F, 10.65, 13.75, 16.45, 17.15, C.stone, 2, undefined, fp(12.2));
    },
  };

  // Party wall against De Duif on east side of Prinsengracht 754 (x > 4, z < -12)
  const {isPlain, zoneForWall} = defaultCanalZone(src, w => w.n[0] > 0.8 && w.cx > 4 && w.cz < -12);

  buildHandBlock(b, {
    src: src as never,
    fronts: [fReguliers, fUtrDw, fPrinsen],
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
