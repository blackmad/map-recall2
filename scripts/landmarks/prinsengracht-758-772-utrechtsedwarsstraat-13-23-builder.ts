import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './prinsengracht-758-772-utrechtsedwarsstraat-13-23-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
  drawCorniceAt,
  drawGableTrimAt,
  drawOrielAt,
  drawPortalAt,
  drawSpeklagenAt,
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
 * Prinsengracht 758-772 & Utrechtsedwarsstraat 13-23 (11 pands):
 * Prinsengracht #770-772 tall 4-storey brick with stone bands, #768 sandstone bell gable,
 * #766 dark charcoal with oculus attic lights, #764 bell gable with walnut shopfront,
 * #762 cream stucco with projecting 1st-floor white erker, #760 brick, #758 charcoal Duif corner;
 * wrapping south onto Utrechtsedwarsstraat 13-23.
 */
export function buildPrinsengracht758772Utrechtsedwarsstraat1323(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShellCustom(source as unknown as MultiPandSrc, {levelGround: true, snapTol: false});

  // Prinsengracht 772 -> 758 (E -> W)
  const fPrinsen: Front = {
    tag: 'w02-344',
    a: [17.40, -28.22],
    b: [-29.31, -14.26],
    n: norm2(-13.96, -46.71),
    ownEdge: true,
    segs: [
      // Prinsengracht 770-772 (1018, s 0..8.15, yt=19.66)
      {
        s: [0, 8.15],
        bands: [[3.45, C.stone], [99, C.red]],
        wins: shopBay(0, 8.15, [R1, R2, R3, [12.60, 14.50]], {nUpper: 4, sideDoorS: 7.25, shopY: [0.25, 3.05], shopCols: 4}),
      },
      // Prinsengracht 768 (8564, s 8.15..17.70, st=12.53, yt=16.32)
      {
        s: [8.15, 17.70],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: bayRow(8.15, 17.70, 4, [[1.55, 3.85], R1, R2, [10.15, 11.80]], {doorIdx: 0, margin: 0.55, winW: 1.05}),
      },
      // Prinsengracht 766 (8565, s 17.70..23.89, yt=14.32)
      {
        s: [17.70, 23.89],
        bands: [[1.45, C.plinth], [99, C.charcoal]],
        wins: [
          ...bayRow(17.70, 23.89, 3, [[1.65, 3.85], R1, R2], {doorIdx: 2, margin: 0.48, winW: 0.98}),
          {s: 20.80, w: 1.15, y: [10.45, 11.95], o: SASH(2)},
        ],
      },
      // Prinsengracht 764 (1007, s 23.89..30.21, st=13.31, yt=15.76)
      {
        s: [23.89, 30.21],
        bands: [[3.25, C.walnut], [99, C.charcoal]],
        wins: [
          ...shopBay(23.89, 30.21, [R1, R2], {nUpper: 3, sideDoorS: 24.75, shopY: [0.25, 2.95], shopCols: 3}),
          {s: 27.05, w: 1.25, y: [10.45, 12.15], o: SASH(2)},
        ],
      },
      // Prinsengracht 762 (1008, s 30.21..35.30, yt=14.90): cream stucco with 1st-floor erker
      {
        s: [30.21, 35.30],
        bands: [[3.35, C.stone], [99, C.stone]],
        wins: [
          {s: 31.10, w: 0.90, y: [0.25, 2.85], o: DOOR(C.walnut)},
          {s: 32.75, w: 1.45, y: [0.25, 2.85], o: SHOP(1)},
          {s: 34.40, w: 0.90, y: [0.25, 2.85], o: DOOR(C.walnut)},
          ...bayRow(30.21, 35.30, 3, [R1, R2, R3], {margin: 0.42, winW: 0.92}),
        ],
      },
      // Prinsengracht 760 (8560, s 35.30..41.54, yt=12.00)
      {
        s: [35.30, 41.54],
        bands: [[99, C.brick]],
        wins: bayRow(35.30, 41.54, 2, [RG, R1, R2], {doorIdx: 0, doorCol: C.walnut, margin: 0.65, winW: 1.15}),
      },
      // Prinsengracht 758 (8566, s 41.54..47.72, yt=14.62)
      {
        s: [41.54, 47.72],
        bands: [[1.45, C.plinth], [99, C.charcoal]],
        wins: bayRow(41.54, 47.72, 3, [[1.65, 3.85], R1, R2, R3], {doorIdx: 0, margin: 0.48, winW: 0.98}),
      },
    ],
    extra: (tools, F) => {
      const fp = frontOutFn(src, fPrinsen);
      drawSpeklagenAt(tools, F, 0.25, 8.05, [3.85, 5.20, 6.75], C.stone, fp(4.0));
      drawCorniceAt(tools, F, 0.15, 8.05, 16.50, 17.25, C.stone, 4, undefined, fp(4.0));
      drawGableTrimAt(tools, F, 12.92, 12.53, 4.40, 16.10, C.stone, false, fp(12.92));
      drawCorniceAt(tools, F, 17.75, 23.80, 12.65, 13.30, C.stone, 4, 20.80, fp(20.80));
      drawGableTrimAt(tools, F, 27.05, 13.31, 4.20, 15.65, C.stone, false, fp(27.05));
      drawOrielAt(tools, F, 32.75, 3.95, 7.15, 1.85, 0.72, C.frame, C.flatRoof, fp(32.75));
      drawCorniceAt(tools, F, 30.30, 35.25, 13.85, 14.55, C.stone, 3, undefined, fp(32.75));
      drawCorniceAt(tools, F, 35.40, 41.45, 11.20, 11.85, C.stone, 3, undefined, fp(38.4));
      drawCorniceAt(tools, F, 41.65, 47.65, 13.65, 14.30, C.stone, 3, undefined, fp(44.6));
    },
  };

  // Prinsengracht 758 west flank beside De Duif (8566)
  const fWest758: Front = {
    tag: 'w01-254',
    a: [-29.31, -14.25],
    b: [-25.77, -2.00],
    n: norm2(-0.961, 0.277),
    ownEdge: true,
    segs: [
      {
        s: [0, 12.75],
        bands: [[1.45, C.plinth], [99, C.charcoal]],
        wins: bayRow(0, 12.75, 4, [[1.65, 3.85], R1, R2], {doorIdx: 2, margin: 0.85, winW: 1.05}),
      },
    ],
    extra: (tools, F) => {
      const fw = frontOutFn(src, fWest758);
      drawStoopAt(tools, F, 8.20, 1.85, 1.45, 1.25, true, fw(8.20));
      drawCorniceAt(tools, F, 0.20, 12.55, 11.95, 12.55, C.stone, 5, undefined, fw(6.4));
    },
  };

  // Utrechtsedwarsstraat 13 west alley flank (8552)
  const fWest13: Front = {
    tag: 'w01-254-south',
    a: [-21.21, 13.81],
    b: [-16.91, 28.70],
    n: norm2(-0.961, 0.277),
    ownEdge: true,
    segs: [
      {
        s: [0, 15.50],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: bayRow(0, 15.50, 4, [[0.35, 2.85], R1, R2], {doorIdx: 1, margin: 0.90, winW: 1.15}),
      },
    ],
  };

  // Utrechtsedwarsstraat 13-23 south front (W -> E)
  const fUtrDw: Front = {
    tag: 'w04-163',
    a: [-16.61, 29.73],
    b: [25.73, 17.12],
    n: norm2(0.285, 0.959),
    ownEdge: true,
    segs: [
      // Utrechtsedwarsstraat 13 (8552, s 0..18.98, yt=11.5..13.7)
      {
        s: [0, 18.98],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 3.10, w: 2.85, y: [0.30, 3.05], o: SHOP(3)},
          {s: 6.20, w: 0.90, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 11.40, w: 3.10, y: [0.30, 3.05], o: SHOP(3)},
          {s: 15.20, w: 2.40, y: [0.30, 3.05], o: SHOP(2)},
          ...bayRow(0, 18.98, 7, [R1, R2], {margin: 0.75, winW: 1.05}),
        ],
      },
      // Utrechtsedwarsstraat 15 (1007, s 18.98..25.25, yt=13.93)
      {
        s: [18.98, 25.25],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 22.10, w: 3.85, y: [0.25, 2.95], o: SHOP(4, C.dark)},
          ...bayRow(18.98, 25.25, 3, [R1, R2], {margin: 0.55, winW: 1.00}),
        ],
      },
      // Utrechtsedwarsstraat 17 (1728, s 25.25..31.49, st=12.81, yt=14.58): neck/spout gable
      {
        s: [25.25, 31.49],
        bands: [[99, C.brick]],
        wins: [
          {s: 27.60, w: 1.65, y: [0.25, 2.85], o: SHOP(2, C.dark)},
          {s: 30.30, w: 0.90, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...bayRow(25.25, 31.49, 3, [R1, R2], {margin: 0.55, winW: 1.00}),
        ],
      },
      // Utrechtsedwarsstraat 21 (8558, s 31.49..35.96, yt=14.36)
      {
        s: [31.49, 35.96],
        bands: [[99, C.red]],
        wins: bayRow(31.49, 35.96, 2, [RG, R1, R2], {doorIdx: 1, margin: 0.45, winW: 0.95}),
      },
      // Utrechtsedwarsstraat 23 (1019, s 37.90..44.20, yt=11.6..13.6)
      {
        s: [37.90, 44.20],
        bands: [[3.15, C.plinth], [99, C.charcoal]],
        wins: bayRow(37.90, 44.20, 3, [[0.35, 2.85], R1, R2], {doorIdx: 0, margin: 0.50, winW: 1.05}),
      },
    ],
    extra: (tools, F) => {
      const fu = frontOutFn(src, fUtrDw);
      drawCorniceAt(tools, F, 0.20, 18.85, 10.95, 11.45, C.stone, 8, undefined, fu(9.5));
      drawCorniceAt(tools, F, 19.05, 25.15, 13.15, 13.80, C.stone, 3, undefined, fu(22.1));
      drawGableTrimAt(tools, F, 28.37, 12.81, 3.80, 14.45, C.stone, true, fu(28.37));
      drawPortalAt(tools, F, 34.80, 0.20, 2.95, 1.35, C.stone, fu(34.80));
      drawCorniceAt(tools, F, 38.00, 44.10, 11.00, 11.50, C.stone, 0, undefined, fu(41.0));
    },
  };

  // Party walls against adjacent ensembles on east side (#774 and #27)
  const {isPlain, zoneForWall} = defaultCanalZone(
    src,
    w => w.n[0] > 0.8 && ((w.cx > 17 && w.cz < -12) || w.cx > 23.5),
  );

  buildHandBlock(b, {
    src: src as never,
    fronts: [fPrinsen, fWest758, fWest13, fUtrDw],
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
