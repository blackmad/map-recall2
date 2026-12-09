import type {BuildingTools} from './cultural-builders';
import source from './vijzelgracht-37-49-footprints.json';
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
  drawSteppedGableTrim,
  drawStoop,
  houseSeg,
  norm2,
  prepareEnsembleShell,
  SASH,
  SHOP,
  slab,
  type Front,
  type MultiPandSrc,
} from './ah03-se-kit';

/**
 * Vijzelgracht 37-49, Nieuwe Looiersstraat 2-4 & Fokke Simonszstraat 1 ensemble (10 contiguous pands,
 * RM 6175, 6176, 6177 + GM 201044).
 */
export function buildVijzelgracht3749(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Vijzelgracht east frontage (N->S from #37 at s=0 to #49 at s=31.23)
  const fVijzel: Front = {
    tag: 'w01-282',
    a: [-4.60, -1.76],
    b: [-11.32, 28.74],
    n: norm2(-30.50, -6.72),
    ownEdge: true,
    segs: [
      // #37 (pand 0, s 0..5.09, step=9.20, RM 6175)
      houseSeg(0, 5.09, {bays: 3, doorBay: 0, wallCol: C.charcoal, baseCol: C.stone, baseH: 3.35, ground: 'shop', rows: [[4.05, 6.15], [6.85, 8.65]]}),
      // #39 (pand 1, s 5.09..9.45, step=7.74, neck gable to 10.76, RM 6176)
      houseSeg(5.09, 9.45, {bays: 3, doorBay: 1, wallCol: C.brick, souterrainH: 1.05, rows: [[4.45, 6.45]]}),
      // #41 (pand 2, s 9.45..13.77, step=12.08)
      houseSeg(9.45, 13.77, {bays: 2, doorBay: 0, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.35, ground: 'shop', rows: [[4.15, 6.85], [7.65, 10.15]]}),
      // #43 (pand 3, s 13.77..18.11, split at 15.85/16.66 by 3DBAG dormer): place bays strictly inside [13.77..15.85] and [16.66..18.11]
      {
        s: [13.77, 18.11],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: [
          {s: 14.28, w: 0.72, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 15.22, w: 0.86, y: [0.40, 2.85], o: SHOP(1)},
          {s: 17.38, w: 1.10, y: [0.40, 2.85], o: SHOP(2)},
          ...[14.81, 17.38].flatMap((s, idx) => [
            {s, w: idx === 0 ? 1.20 : 1.05, y: [4.15, 6.85] as [number, number], o: SASH(2)},
            {s, w: idx === 0 ? 1.20 : 1.05, y: [7.65, 10.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #45 (pand 4, s 18.11..22.49, split at 18.87/21.24): place bays inside [18.87..21.24] and [21.24..22.49]
      {
        s: [18.11, 22.49],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 20.05, w: 1.95, y: [0.40, 2.85], o: SHOP(2)},
          {s: 21.86, w: 0.85, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...[20.05, 21.86].flatMap((s, idx) => [
            {s, w: idx === 0 ? 1.25 : 0.90, y: [4.05, 6.75] as [number, number], o: SASH(2)},
            {s, w: idx === 0 ? 1.25 : 0.90, y: [7.45, 9.95] as [number, number], o: SASH(2)},
            {s, w: idx === 0 ? 1.20 : 0.90, y: [10.65, 12.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #47 (pand 5, s 22.49..26.83, step=8.56, RM 6177)
      houseSeg(22.49, 26.83, {bays: 2, doorBay: 0, wallCol: C.charcoal, baseCol: C.charcoal, baseH: 3.55, ground: 'shop', rows: [[4.35, 6.85]]}),
      // #49 (pand 6, s 26.83..31.23, step=8.48, GM 201044)
      houseSeg(26.83, 31.23, {bays: 2, doorBay: 1, wallCol: C.red, baseCol: C.charcoal, baseH: 3.45, ground: 'shop', rows: [[4.25, 6.85]]}),
    ],
    extra: (tools, F) => {
      // #37 white cornice
      drawCornice(tools, F, 0.10, 5.00, 8.45, 8.95, C.stone, 3, 2.55);
      // #39 stoop, red ANTIEK awning & sandstone neck gable trim
      drawStoop(tools, F, bayCentre(5.09, 9.45, 3, 1), 1.65, 0.95, 0.85);
      drawShopFascia(tools, F, 5.20, 9.35, 3.65, C.charcoal, C.red);
      drawGableTrim(tools, F, 7.27, 7.75, 3.50, 10.65, C.stone, true);
      // #43 cornice + #45 shop fascia, cornice & dormer
      drawCornice(tools, F, 13.85, 18.00, 10.30, 10.80, C.stone, 3, 15.94);
      // #45 dark shop fascia + tall cornice + dormer
      drawShopFascia(tools, F, 18.20, 22.40, 3.30, C.charcoal);
      drawCornice(tools, F, 18.20, 22.40, 13.10, 13.70, C.stone, 3, 20.30);
      drawBoxDormer(tools, F, 20.30, 14.30, 1.35, 1.35, -1.10);
      // #47 black gable trim with loft shutter
      drawGableTrim(tools, F, 24.66, 8.55, 3.55, 12.15, C.stone, true);
      // #49 red-brick speklagen & stepped gable
      drawSpeklagen(tools, F, 26.90, 31.15, [3.95, 6.25, 8.05], C.stone, 0.18);
      drawSteppedGableTrim(tools, F, 29.03, 8.48, 3.70, 12.75, C.stone, true);
    },
  };

  // Fokke Simonszstraat north frontage (W->E from #49 south flank at s=0 to #1 east end at s=28.24)
  const fFokke: Front = {
    tag: 'w02-189',
    a: [-11.32, 28.74],
    b: [16.62, 32.84],
    n: norm2(-4.10, 27.94),
    ownEdge: true,
    segs: [
      // #49 south flank (pand 6, s 0..8.47, yt=8.48): cream stuccoed return
      {
        s: [0, 8.47],
        bands: [[0.55, C.charcoal], [99, C.stone]],
        wins: [
          {s: 6.45, w: 0.90, y: [0.35, 2.75], o: DOOR(C.dark)},
          {s: 7.65, w: 1.05, y: [0.55, 2.75], o: SASH(2)},
          {s: 4.55, w: 0.70, y: [4.25, 5.25], o: SASH(1)},
          {s: 7.65, w: 1.05, y: [3.85, 6.15], o: SASH(2)},
          {s: 6.75, w: 1.75, y: [6.85, 8.05], o: SASH(3)},
        ],
      },
      // Fokke Simonszstraat 1 corner (pand 9, s 9.38..11.98, yt=14.34)
      {
        s: [9.38, 11.98],
        bands: [[1.35, C.charcoal], [99, 'blue']],
        wins: [
          {s: 10.68, w: 1.55, y: [0.25, 2.95], o: DOOR(C.dark)},
          {s: 10.68, w: 1.35, y: [4.45, 6.95], o: SASH(2)},
          {s: 10.68, w: 1.35, y: [7.65, 9.95], o: SASH(2)},
          {s: 10.68, w: 1.25, y: [10.85, 12.85], o: SASH(2)},
        ],
      },
      // Fokke Simonszstraat 1 main 4-bay blue-grey brick row (pand 9, s 12.38..28.24, yt=10.49)
      houseSeg(12.38, 28.24, {
        bays: 4,
        doorBay: 0,
        wallCol: 'blue',
        baseCol: C.charcoal,
        baseH: 1.35,
        groundY: [1.55, 3.85],
        rows: [[4.55, 6.95], [7.65, 9.85]],
        winW: 1.45,
      }),
    ],
    extra: (tools, F) => {
      // #49 flank eaves band
      drawCornice(tools, F, 0.08, 8.38, 8.15, 8.50, C.stone, 0);
      // Fokke Simonszstraat 1 stone sill bands, dentil cornice & 4 mansard dormers
      drawSpeklagen(tools, F, 12.45, 28.15, [4.25, 7.35], C.stone, 0.16);
      drawCornice(tools, F, 12.45, 28.15, 10.00, 10.50, C.stone, 12);
      for (let k = 0; k < 4; k++) {
        drawBoxDormer(tools, F, bayCentre(12.38, 28.24, 4, k), 11.15, 1.45, 1.35, -1.35);
      }
    },
  };

  // Nieuwe Looiersstraat north frontage (E->W from #4 NE at s=0 to #37 NW at s=18.32)
  const fLooiers: Front = {
    tag: 'w04-11',
    a: [13.36, 1.89],
    b: [-4.59, -1.76],
    n: norm2(3.65, -17.95),
    ownEdge: true,
    segs: [
      // Nieuwe Looiersstraat 4 (pand 8, s 0..4.09, yt=11.36 / 8.75)
      {
        s: [0, 4.09],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 1.05, w: 0.90, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 2.25, w: 1.05, y: [0.40, 2.85], o: SHOP(1)},
          {s: 1.42, w: 1.15, y: [4.05, 6.45], o: SASH(2)},
          {s: 3.45, w: 0.85, y: [4.05, 6.45], o: SASH(1)},
          {s: 1.42, w: 1.15, y: [7.15, 8.55], o: SASH(2)},
        ],
      },
      // Nieuwe Looiersstraat 2 (pand 7, s 4.09..7.97, step=7.34)
      {
        s: [4.09, 7.97],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 6.05, w: 2.35, y: [0.40, 2.85], o: SHOP(3)},
          {s: 5.55, w: 0.95, y: [4.15, 6.25], o: SASH(2)},
          {s: 6.95, w: 0.95, y: [4.15, 6.25], o: SASH(2)},
        ],
      },
      // Vijzelgracht 37 north flank (pand 0, s 7.97..11.60 & 13.05..18.32, yt=9.86)
      {
        s: [7.97, 11.60],
        bands: [[3.25, C.charcoal], [99, C.stone]],
        wins: [
          {s: 9.75, w: 2.25, y: [0.40, 2.85], o: SHOP(3)},
          {s: 9.10, w: 0.95, y: [4.05, 6.25], o: SASH(2)},
          {s: 10.55, w: 0.95, y: [4.05, 6.25], o: SASH(2)},
          {s: 9.10, w: 0.95, y: [6.85, 8.75], o: SASH(2)},
          {s: 10.55, w: 0.95, y: [6.85, 8.75], o: SASH(2)},
        ],
      },
      {
        s: [13.05, 18.32],
        bands: [[3.25, C.charcoal], [99, C.stone]],
        wins: [
          {s: 15.65, w: 3.45, y: [0.40, 2.85], o: SHOP(3)},
          ...[14.20, 15.70, 17.20].flatMap(s => [
            {s, w: 0.95, y: [4.05, 6.25] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [6.85, 8.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawShopFascia(tools, F, 4.15, 7.90, 3.10, C.charcoal, undefined, -0.53);
      drawCornice(tools, F, 4.15, 7.90, 6.75, 7.20, C.stone, 0, undefined, -0.53);
      drawBoxDormer(tools, F, 6.20, 7.80, 1.35, 1.25, -1.65);
      drawCornice(tools, F, 8.05, 11.50, 9.20, 9.70, C.stone, 0, undefined, -0.53);
      drawCornice(tools, F, 13.15, 18.22, 9.20, 9.70, C.stone, 0, undefined, -0.46);
    },
  };

  buildAh03Ensemble(b, src, [fVijzel, fFokke, fLooiers]);
}
