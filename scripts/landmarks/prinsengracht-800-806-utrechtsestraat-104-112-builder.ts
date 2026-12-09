import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './prinsengracht-800-806-utrechtsestraat-104-112-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  drawAwningAt,
  drawBalconyAt,
  drawCorniceAt,
  drawOrielAt,
  frontOutFn,
  norm2,
  prepareEnsembleShellCustom,
  R1,
  R2,
  R3,
  RIBBON,
  SASH,
  shopBay,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Prinsengracht 800-806 & Utrechtsestraat 104-112 (8 pands):
 * Prinsengracht 806 / Utrechtsestraat 104 corner house (brick with stone pilasters, wrought-iron balcony,
 * mansard dormers), #804-#802 canal houses with white erkers, #800 1948 dark brick house, and
 * Utrechtsestraat 106-112 commercial shopping street front.
 */
export function buildPrinsengracht800806Utrechtsestraat104112(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShellCustom(source as unknown as MultiPandSrc, {levelGround: true, snapTol: false});

  // Prinsengracht 806 -> 800 (E -> W)
  const fPrinsen: Front = {
    tag: 'w01-344',
    a: [10.76, -12.02],
    b: [-19.41, -3.21],
    n: norm2(-0.2803, -0.9599),
    ownEdge: true,
    segs: [
      // Prinsengracht 806B / Utrechtsestraat 104 corner (8524, s 0..10.05, yt=15.31)
      {
        s: [0, 10.05],
        bands: [[3.35, C.stone], [99, C.red]],
        wins: shopBay(0, 10.05, [R1, R2, R3], {nUpper: 3, sideDoorS: 8.85, shopY: [0.25, 3.00], shopCols: 4}),
      },
      // Prinsengracht 806 (8528, s 10.05..14.55, yt=11.74)
      {
        s: [10.05, 14.55],
        bands: [[3.25, C.charcoal], [99, C.charcoal]],
        wins: bayRow(10.05, 14.55, 2, [[0.35, 2.85], R1, R2], {doorIdx: 0, margin: 0.45, winW: 1.00}),
      },
      // Prinsengracht 804 (8525, s 14.55..18.95, yt=15.29): left bay has 2-storey white erker at s=15.85
      {
        s: [14.55, 18.95],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          ...bayRow(14.55, 18.95, 2, [[0.35, 2.85], R3], {doorIdx: 1, margin: 0.45, winW: 1.00}),
          {s: 17.85, w: 1.00, y: R1, o: SASH(2)},
          {s: 17.85, w: 1.00, y: R2, o: SASH(2)},
        ],
      },
      // Prinsengracht 802 (8599, s 18.95..25.46, yt=15.36): centre bay has ground/1st erker at s=22.20
      {
        s: [18.95, 25.46],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 19.95, w: 1.05, y: [0.35, 2.85], o: SASH(2)},
          {s: 24.45, w: 1.05, y: [0.35, 2.85], o: SASH(2)},
          ...bayRow(18.95, 25.46, 3, [R1, R2, R3], {margin: 0.50, winW: 1.05}),
        ],
      },
      // Prinsengracht 800 (8605, s 25.46..31.66, yt=14.65): 1948 dark brick
      {
        s: [25.46, 31.66],
        bands: [[99, C.brick]],
        wins: bayRow(25.46, 31.66, 2, [[0.45, 2.85], R1, R2, R3], {doorIdx: 0, margin: 0.55, winW: 1.55, sashO: RIBBON(2, 1)}),
      },
    ],
    extra: (tools, F) => {
      const fp = frontOutFn(src, fPrinsen);
      // #806B/104 stone pilasters, awning, 1st-floor balcony & cornice
      drawAwningAt(tools, F, 4.30, 3.05, 6.40, 0.85, C.charcoal, fp(4.30));
      drawBalconyAt(tools, F, 5.02, 3.85, 8.80, 0.72, C.stone, C.charcoal, fp(5.02));
      drawCorniceAt(tools, F, 0.15, 9.95, 13.85, 14.55, C.stone, 5, undefined, fp(5.02));
      drawCorniceAt(tools, F, 10.15, 14.45, 10.95, 11.55, C.stone, 2, undefined, fp(12.3));
      // #804 white erker
      drawOrielAt(tools, F, 15.85, 3.90, 9.55, 1.55, 0.65, C.stone, C.flatRoof, fp(15.85));
      drawCorniceAt(tools, F, 14.65, 18.85, 14.15, 14.80, C.stone, 2, undefined, fp(16.75));
      // #802 ground/1st white erker + balcony above
      drawOrielAt(tools, F, 22.20, 0.35, 3.75, 2.40, 0.75, C.stone, C.flatRoof, fp(22.20));
      drawBalconyAt(tools, F, 22.20, 3.85, 2.45, 0.75, C.stone, C.charcoal, fp(22.20));
      drawCorniceAt(tools, F, 19.05, 25.35, 14.20, 14.85, C.stone, 3, undefined, fp(22.2));
      drawCorniceAt(tools, F, 25.55, 31.55, 13.80, 14.40, C.stone, 0, undefined, fp(28.5));
    },
  };

  // Utrechtsestraat 112 -> 104 (S -> N)
  const fUtrecht: Front = {
    tag: 'w03-77',
    a: [16.62, 8.27],
    b: [12.05, -11.23],
    n: norm2(0.9736, -0.2282),
    ownEdge: true,
    segs: [
      // #110-112 (8526, s 0..8.26, st=12.91, yt=14.45)
      {
        s: [0, 8.26],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: shopBay(0, 8.26, [R1, R2, R3], {nUpper: 4, sideDoorS: 4.10, shopY: [0.25, 2.95], shopCols: 3}),
      },
      // #106-108 (8597 + 8596, s 8.26..16.17, st=10.65..11.29, yt=14.60)
      {
        s: [8.26, 16.17],
        bands: [[3.35, C.charcoal], [99, C.charcoal]],
        wins: shopBay(8.26, 16.17, [R1, R2, R3], {nUpper: 6, sideDoorS: 12.20, shopY: [0.25, 2.95], shopCols: 4, winW: 0.85}),
      },
      // #104 (8524, s 16.17..19.86, yt=15.54)
      {
        s: [16.17, 19.86],
        bands: [[3.35, C.stone], [99, C.red]],
        wins: shopBay(16.17, 19.86, [R1, R2, R3], {nUpper: 2, shopY: [0.25, 2.95], shopCols: 2}),
      },
    ],
    extra: (tools, F) => {
      const fu = frontOutFn(src, fUtrecht);
      drawCorniceAt(tools, F, 0.15, 3.80, 12.35, 12.90, C.stone, 2, undefined, fu(2.0));
      drawCorniceAt(tools, F, 8.35, 16.05, 12.60, 13.35, C.stone, 5, undefined, fu(12.2));
      slab(tools, F.f, 10.30, 2.95, 3.40, 0.34, 0.24, C.charcoal, fu(10.30) - 0.06); // shop fascia
      drawBalconyAt(tools, F, 18.01, 3.85, 3.30, 0.72, C.stone, C.charcoal, fu(18.01));
      drawAwningAt(tools, F, 18.01, 3.05, 3.20, 0.85, C.charcoal, fu(18.01));
      drawCorniceAt(tools, F, 16.25, 19.75, 14.00, 14.70, C.stone, 2, undefined, fu(18.01));
    },
  };

  // Party walls against adjacent ensembles (#798 west on cx<-14, #114 south on cz>7)
  const {isPlain, zoneForWall} = defaultCanalZone(
    src,
    w => (w.n[0] < -0.8 && w.cx < -14 && w.yt < 13.5) || (w.n[1] > 0.8 && w.cz > 7.0),
  );

  buildHandBlock(b, {
    src: src as never,
    fronts: [fPrinsen, fUtrecht],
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
