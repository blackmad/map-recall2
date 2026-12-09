import type {BuildingTools} from './cultural-builders';
import source from './reguliersgracht-134-136-lijnbaansgracht-386-394-footprints.json';
import {
  bayCentre,
  buildAh03Ensemble,
  C,
  DOOR,
  drawBoxDormer,
  drawCornice,
  drawGableTrim,
  drawShopFascia,
  drawSpeklagen,
  drawStoop,
  houseSeg,
  norm2,
  prepareEnsembleShell,
  SASH,
  type Front,
  type MultiPandSrc,
} from './ah03-se-kit';

/**
 * Reguliersgracht 134-136 (RM 4957), Lijnbaansgracht 386-394 (RM 3664) & Fokke Simonszstraat 90-98
 * corner ensemble (10 contiguous pands).
 */
export function buildReguliersgracht134136Lijnbaansgracht386394(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Reguliersgracht east canal corner frontage (S->N from Lijnbaansgracht corner at s=1.53 to FS corner at s=17.55)
  const fReguliers: Front = {
    tag: 'w03-88',
    a: [33.41, 16.95],
    b: [32.98, -0.60],
    n: norm2(1.0, -0.025),
    ownEdge: true,
    segs: [
      // Reguliersgracht 134-136 (pand 9, splits at 6.90, 10.54, 16.92; central gable bay [6.90..10.54] yt=12.1)
      {
        s: [1.53, 17.55],
        bands: [[1.05, C.charcoal], [99, C.stone]],
        wins: [
          {s: 2.95, w: 1.15, y: [1.25, 3.65], o: SASH(2)},
          {s: 5.15, w: 0.95, y: [1.15, 3.55], o: DOOR(C.dark)},
          {s: 2.95, w: 1.15, y: [4.55, 7.15], o: SASH(2)},
          {s: 5.15, w: 1.15, y: [4.55, 7.15], o: SASH(2)},
          {s: 2.95, w: 1.05, y: [7.65, 9.25], o: SASH(2)},
          {s: 5.15, w: 1.05, y: [7.65, 9.25], o: SASH(2)},
          // Central neck-gable bay (6.90..10.54, yt=12.1)
          {s: 8.72, w: 1.45, y: [1.25, 3.75], o: SASH(3)},
          {s: 8.72, w: 1.45, y: [4.55, 7.25], o: SASH(3)},
          {s: 8.72, w: 1.25, y: [7.75, 9.55], o: SASH(2)},
          // North wing (10.54..16.92, yt=9.9)
          {s: 12.25, w: 0.95, y: [1.15, 3.55], o: DOOR(C.dark)},
          {s: 14.55, w: 1.15, y: [1.25, 3.65], o: SASH(2)},
          {s: 12.25, w: 1.15, y: [4.55, 7.15], o: SASH(2)},
          {s: 14.55, w: 1.15, y: [4.55, 7.15], o: SASH(2)},
          {s: 12.25, w: 1.05, y: [7.65, 9.25], o: SASH(2)},
          {s: 14.55, w: 1.05, y: [7.65, 9.25], o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      // Twin raised stone stoops, flanking cornices and central neck gable on Reguliersgracht 134-136
      drawStoop(tools, F, 5.15, 1.55, 1.00, 0.95);
      drawStoop(tools, F, 12.25, 1.55, 1.00, 0.95);
      drawCornice(tools, F, 1.58, 6.85, 9.15, 9.65, C.stone, 4, 4.21);
      drawCornice(tools, F, 10.60, 16.85, 9.15, 9.65, C.stone, 4, 13.72);
      drawGableTrim(tools, F, 8.72, 9.55, 3.45, 12.10, C.stone, true);
    },
  };

  // Fokke Simonszstraat north-side frontage (E->W from Reguliersgracht corner at s=0.53 to #386 flank at s=37.28)
  const fFokke: Front = {
    tag: 'w02-9',
    a: [33.5, -0.5],
    b: [-5.0, -7.0],
    n: norm2(0.166, -0.986),
    ownEdge: true,
    segs: [
      // Reguliersgracht 134 north return (pand 9, s 0.53..7.51, yt=9.8)
      houseSeg(0.53, 7.51, {bays: 3, doorBay: 1, wallCol: C.stone, souterrainH: 1.05, rows: [[4.55, 6.95], [7.55, 9.15]]}),
      // FS #98 (pand 7, splits at 9.39, 10.55; s 7.51..12.54)
      {
        s: [7.51, 12.54],
        bands: [[0.55, C.charcoal], [99, C.brick]],
        wins: [
          {s: 8.45, w: 1.15, y: [0.65, 2.85], o: SASH(2)},
          {s: 9.97, w: 0.78, y: [0.35, 2.75], o: DOOR(C.dark)},
          {s: 11.55, w: 1.15, y: [0.65, 2.85], o: SASH(2)},
          {s: 8.45, w: 1.10, y: [3.95, 6.45], o: SASH(2)},
          {s: 11.55, w: 1.10, y: [3.95, 6.45], o: SASH(2)},
          {s: 8.45, w: 1.05, y: [7.25, 9.55], o: SASH(2)},
          {s: 11.55, w: 1.05, y: [7.25, 9.55], o: SASH(2)},
        ],
      },
      // FS #96 (pand 5, s 12.54..16.94, yt=12.1)
      houseSeg(12.54, 16.94, {bays: 2, doorBay: 0, wallCol: C.red, souterrainH: 0.65, rows: [[3.95, 6.45], [7.25, 9.65]]}),
      // FS #94 (pand 4, split at 18.73, s 16.94..18.73 & 18.73..21.28)
      houseSeg(16.94, 18.73, {bays: 1, doorBay: 0, wallCol: C.brick, souterrainH: 0.65, rows: [[3.95, 6.45], [7.25, 9.65]], winW: 0.85}),
      houseSeg(18.73, 21.28, {bays: 1, doorBay: 99, wallCol: C.brick, souterrainH: 0.65, rows: [[3.95, 6.45], [7.25, 9.65]], winW: 1.25}),
      // FS #92 (pand 3, s 21.28..25.66, yt=12.1)
      houseSeg(21.28, 25.66, {bays: 2, doorBay: 1, wallCol: C.red, souterrainH: 0.65, rows: [[3.95, 6.45], [7.25, 9.65]]}),
      // FS #90 (pand 1, s 25.66..30.04, yt=12.1)
      houseSeg(25.66, 30.04, {bays: 2, doorBay: 0, wallCol: C.brick, souterrainH: 0.65, rows: [[3.95, 6.45], [7.25, 9.65]]}),
      // LG #386 flank on Fokke (pand 0, s 30.06..37.28, yt=11.2)
      houseSeg(30.06, 37.28, {bays: 3, doorBay: 1, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.15, ground: 'shop', rows: [[3.95, 6.45], [7.25, 9.65]]}),
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.60, 7.45, 9.10, 9.55, C.stone, 4, 4.02, -0.03);
      drawSpeklagen(tools, F, 12.60, 30.00, [3.65, 6.85], C.stone, 0.16, -0.32);
      drawCornice(tools, F, 12.60, 30.00, 11.20, 11.75, C.stone, 10, 21.30, -0.32);
      drawBoxDormer(tools, F, 9.97, 11.50, 1.15, 1.35, -0.95);
      drawBoxDormer(tools, F, 17.83, 12.00, 1.25, 1.35, -0.85);
      drawCornice(tools, F, 30.15, 37.20, 10.40, 10.90, C.stone, 4, 33.67, -0.16);
    },
  };

  // Lijnbaansgracht south canal frontage (W->E from #386 at s=0.54 to Reguliersgracht corner #394 at s=39.66)
  const fLijnbaans: Front = {
    tag: 'w01-187',
    a: [-6.0, 12.5],
    b: [34.0, 17.0],
    n: norm2(-0.112, 0.994),
    ownEdge: true,
    segs: [
      // #386 RM 3664 (pand 0, s 0.54..7.74, eaves=10.0, gable to 15.1): monumental brown-brick house/warehouse
      houseSeg(0.54, 7.74, {bays: 3, doorBay: 1, wallCol: C.brick, souterrainH: 0.95, rows: [[4.25, 6.75], [7.45, 9.45]], winW: 1.35}),
      // #390-391 (pand 2, s 9.58..16.33, yt=12.6, off=-0.20)
      houseSeg(9.58, 16.33, {bays: 3, doorBay: 0, wallCol: C.red, baseCol: C.charcoal, baseH: 3.30, ground: 'shop', rows: [[4.15, 6.65], [7.45, 9.75]]}),
      // #392 (pand 6, s 16.33..27.77, yt=10.5): wide brown-brick warehouse/row
      houseSeg(16.33, 27.77, {bays: 5, doorBay: 2, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.25, ground: 'shop', rows: [[4.05, 6.55], [7.35, 9.45]]}),
      // #393 (pand 8, s 27.97..32.95, yt=14.0)
      houseSeg(27.97, 32.95, {bays: 2, doorBay: 0, wallCol: C.red, baseCol: C.stone, baseH: 3.35, ground: 'shop', rows: [[4.15, 6.75], [7.55, 9.95], [10.65, 12.75]]}),
      // #394 / Reguliersgracht 136 S return (pand 9, s 32.95..39.66, yt=9.5): stuccoed over plinth
      houseSeg(32.95, 39.66, {bays: 3, doorBay: 1, wallCol: C.stone, souterrainH: 1.05, rows: [[4.45, 6.85], [7.45, 8.95]]}),
    ],
    extra: (tools, F) => {
      // #386 stoop, sandstone speklagen & monumental spout/neck gable
      drawStoop(tools, F, bayCentre(0.54, 7.74, 3, 1), 1.55, 0.95, 0.90);
      drawSpeklagen(tools, F, 0.62, 7.66, [3.70, 6.95, 9.55], C.stone, 0.16, 0.0);
      drawGableTrim(tools, F, 4.14, 10.10, 6.20, 15.10, C.stone, true, -0.06);
      // #390-393 shopfront lintels & eaves cornices
      drawShopFascia(tools, F, 9.65, 16.25, 3.28, C.stone, undefined, -0.20);
      drawCornice(tools, F, 9.65, 16.25, 12.00, 12.55, C.stone, 4, 12.95, -0.20);
      drawBoxDormer(tools, F, 12.95, 12.95, 1.45, 1.35, -1.10);
      drawShopFascia(tools, F, 16.40, 27.70, 3.22, C.stone, undefined, -0.13);
      drawCornice(tools, F, 16.40, 27.70, 9.90, 10.45, C.stone, 6, 22.05, -0.13);
      drawCornice(tools, F, 28.05, 32.88, 13.35, 13.95, C.stone, 3, 30.46, -0.03);
      drawCornice(tools, F, 33.02, 39.60, 9.00, 9.48, C.stone, 4, 36.31, 0.01);
    },
  };

  buildAh03Ensemble(b, src, [fReguliers, fFokke, fLijnbaans], {
    wall: C.brick,
    wallFor: w => (w.cx > 26 ? C.stone : w.yt > 13.5 ? C.brick : C.red),
  });
}
