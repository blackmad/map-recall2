import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './utrechtsedwarsstraat-32-68-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
  drawCorniceAt,
  drawGableTrimAt,
  drawJulietRailAt,
  drawPortalAt,
  frontOutFn,
  norm2,
  prepareEnsembleShellCustom,
  R1,
  R2,
  R3,
  RG,
  RIBBON,
  SHOP,
  shopBay,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Utrechtsedwarsstraat 32-68 (11 pands):
 * Full 98 m north-facing street front: #66-68 tall 1829 warehouse/apartments, #62-64 1997 brick,
 * #60, #58 spout gable, #56 2000 red brick & dark steel grid, #54 white timber shopframe,
 * #52 arched sandstone carriage portal, #44-48 curved 2007 apartment block with stone ground arcade
 * and Juliet rails, #40-42 historic brick, #34-38 1996 brick garage infill, and #32 1963 apartments.
 */
export function buildUtrechtsedwarsstraat3268(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShellCustom(source as unknown as MultiPandSrc, {levelGround: true, snapTol: false});

  // Utrechtsedwarsstraat 68 -> 32 (E -> W)
  const fUtrDw: Front = {
    tag: 'w01-344',
    a: [45.72, -21.13],
    b: [-48.23, 7.05],
    n: norm2(-28.18, -93.95),
    ownEdge: true,
    segs: [
      // #66-68 (1770, s 0..20.40, yt=11.93..12.82)
      {
        s: [0, 20.40],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: bayRow(0, 20.40, 8, [[0.35, 2.85], R1, R2, [10.10, 11.45]], {doorIdx: [2, 5], margin: 0.70, winW: 1.10}),
      },
      // #62-64 (8428, s 20.40..29.02, yt=11.49)
      {
        s: [20.40, 29.02],
        bands: [[3.15, C.plinth], [99, C.red]],
        wins: bayRow(20.40, 29.02, 4, [[0.35, 2.85], R1, R2], {doorIdx: [1, 2], margin: 0.50, winW: 1.05}),
      },
      // #60 (8429, s 29.02..33.13, yt=8.68)
      {
        s: [29.02, 33.13],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: shopBay(29.02, 33.13, [R1], {nUpper: 2, sideDoorS: 29.75, shopY: [0.25, 2.95], shopCols: 2}),
      },
      // #58 (8506, s 33.13..37.25, st=6.42, yt=10.15)
      {
        s: [33.13, 37.25],
        bands: [[99, C.charcoal]],
        wins: bayRow(33.13, 37.25, 2, [RG, R1], {doorIdx: 0, margin: 0.42, winW: 0.95}),
      },
      // #56 (8444, s 37.25..41.47, st=8.98, yt=13.45)
      {
        s: [37.25, 41.47],
        bands: [[99, C.red]],
        wins: bayRow(37.25, 41.47, 2, [RG, R1, R2], {doorIdx: 1, margin: 0.45, winW: 1.05}),
      },
      // #54 (8508, s 41.47..47.65, yt=13.51)
      {
        s: [41.47, 47.65],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: shopBay(41.47, 47.65, [R1, R2, [10.30, 11.95]], {nUpper: 3, sideDoorS: 42.30, shopY: [0.25, 2.95], shopCols: 3}),
      },
      // #52 (8437, s 47.65..52.09, yt=9.18): arched carriage portal
      {
        s: [47.65, 52.09],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 49.87, w: 2.35, y: [0.15, 3.05], o: DOOR(C.frame)},
          ...bayRow(47.65, 52.09, 2, [R1], {margin: 0.45, winW: 1.05}),
        ],
      },
      // #44-48 (8509, s 52.09..70.71, yt=10.14..12.42): curved 2007 stone-ground apartment block
      {
        s: [52.09, 70.71],
        bands: [[1.20, C.plinth], [3.55, C.stone], [99, C.brick]],
        wins: bayRow(52.09, 70.71, 7, [[1.35, 3.25], R1, [7.35, 9.25]], {doorIdx: [2, 5], margin: 0.70, winW: 1.35}),
      },
      // #40-42 (8443, s 70.71..79.12, yt=10.30..13.68)
      {
        s: [70.71, 79.12],
        bands: [[3.25, C.stone], [99, C.red]],
        wins: [
          {s: 73.85, w: 3.20, y: [0.15, 2.85], o: SHOP(1, C.dark)},
          {s: 76.75, w: 0.90, y: [0.20, 2.75], o: DOOR(C.dark)},
          ...bayRow(70.71, 79.12, 3, [R1, R2], {margin: 0.55, winW: 1.25}),
        ],
      },
      // #34-38 (1012, s 79.12..89.65, yt=13.80): 1996 brick infill with garage
      {
        s: [79.12, 89.65],
        bands: [[3.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 82.80, w: 3.60, y: [0.15, 2.75], o: SHOP(1, C.dark)},
          {s: 86.20, w: 0.95, y: [0.20, 2.75], o: DOOR(C.dark)},
          ...bayRow(79.12, 89.65, 4, [R1, R2, [10.30, 12.10]], {margin: 0.60, winW: 1.30}),
        ],
      },
      // #32 (1002, s 89.65..98.10, yt=14.08): 1963 concrete/brick bays
      {
        s: [89.65, 98.10],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: bayRow(89.65, 98.10, 3, [[0.35, 2.85], R1, R2, [10.30, 12.10]], {doorIdx: 1, margin: 0.60, winW: 1.45, sashO: RIBBON(2, 1)}),
      },
    ],
    extra: (tools, F) => {
      const fu = frontOutFn(src, fUtrDw);
      drawCorniceAt(tools, F, 0.25, 20.25, 11.30, 11.85, C.stone, 8, undefined, fu(10.2));
      drawCorniceAt(tools, F, 20.50, 28.90, 10.85, 11.40, C.stone, 0, undefined, fu(24.7));
      drawCorniceAt(tools, F, 29.10, 33.05, 8.10, 8.60, C.stone, 2, undefined, fu(31.0));
      drawGableTrimAt(tools, F, 35.19, 6.42, 3.20, 10.05, C.stone, true, fu(35.19));
      drawCorniceAt(tools, F, 41.55, 47.55, 12.75, 13.40, C.stone, 3, undefined, fu(44.5));
      drawPortalAt(tools, F, 49.87, 0.20, 3.15, 2.55, C.stone, fu(49.87));
      drawCorniceAt(tools, F, 47.75, 52.00, 8.55, 9.10, C.stone, 2, undefined, fu(49.87));
      // #44-48 Juliet rails along 1st floor
      for (let i = 0; i < 7; i++) {
        const s = 52.09 + 0.70 + (i + 0.5) * ((70.71 - 52.09 - 1.40) / 7);
        drawJulietRailAt(tools, F, s, 4.45, 1.30, C.charcoal, fu(s));
      }
      drawCorniceAt(tools, F, 52.20, 70.60, 11.75, 12.30, C.stone, 0, undefined, fu(61.4));
      drawCorniceAt(tools, F, 79.25, 89.55, 13.10, 13.70, C.stone, 0, undefined, fu(84.4));
      drawCorniceAt(tools, F, 89.75, 98.00, 13.35, 13.95, C.stone, 0, undefined, fu(93.8));
    },
  };

  // Party walls against Utrechtsestraat 124-132 east (w.n[0] > 0.8 && w.cx > 40) and #28 west (w.n[0] < -0.8 && w.cx < -44)
  const {isPlain, zoneForWall} = defaultCanalZone(
    src,
    w => (w.n[0] > 0.8 && w.cx > 40) || (w.n[0] < -0.8 && w.cx < -44),
  );

  buildHandBlock(b, {
    src: src as never,
    fronts: [fUtrDw],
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
