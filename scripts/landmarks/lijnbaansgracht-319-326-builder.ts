import type {BuildingTools} from './cultural-builders';
import source from './lijnbaansgracht-319-326-footprints.json';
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
  SHOP,
  slab,
  type Front,
  type MultiPandSrc,
} from './ah03-se-kit';

/**
 * Lijnbaansgracht 319-326 & Fokke Simonszstraat 16-26 ensemble (10 contiguous pands,
 * including Rijksmonumenten 3656 & 3657 dated "ANNO 1665").
 */
export function buildLijnbaansgracht319326(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Lijnbaansgracht south canal frontage (W->E from #319 at s=0.77 to #325 at s=35.56)
  const fLijnbaans: Front = {
    tag: 'w01-186',
    a: [-4.0, 4.0],
    b: [34.0, 8.2],
    n: norm2(-0.110, 0.994),
    ownEdge: true,
    segs: [
      // #319 (pand 0, s 0.77..5.41, yt=13.1)
      houseSeg(0.77, 5.41, {bays: 2, doorBay: 0, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.30, ground: 'shop', rows: [[4.05, 6.45], [7.25, 9.45], [10.15, 11.95]]}),
      // #319AB (pand 2, s 5.86..10.61, yt=13.2)
      houseSeg(5.86, 10.61, {bays: 2, doorBay: 1, wallCol: C.red, baseCol: C.stone, baseH: 3.30, ground: 'shop', rows: [[4.05, 6.45], [7.25, 9.45], [10.15, 11.95]]}),
      // #320-321 (pand 4, split at 14.71/14.73, s 11.05..14.71 & 14.73..18.22, yt=14.2)
      houseSeg(11.05, 14.71, {bays: 2, doorBay: 0, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.35, ground: 'shop', rows: [[4.15, 6.65], [7.45, 9.75], [10.45, 12.45]]}),
      houseSeg(14.73, 18.22, {bays: 2, doorBay: 1, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.35, ground: 'shop', rows: [[4.15, 6.65], [7.45, 9.75], [10.45, 12.45]]}),
      // #322-323 charcoal warehouse & classical white shopfront (pand 6, split at 19.73, 20.39, 21.60, 25.19)
      {
        s: [18.33, 26.65],
        bands: [[3.45, C.stone], [99, C.charcoal]],
        wins: [
          {s: 19.03, w: 0.90, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 19.03, w: 0.95, y: [4.25, 6.75], o: SASH(2)},
          {s: 19.03, w: 0.95, y: [7.55, 9.95], o: SASH(2)},
          {s: 19.03, w: 0.90, y: [10.65, 12.65], o: SASH(2)},
          {s: 21.00, w: 0.85, y: [0.40, 2.85], o: SHOP(1)},
          {s: 21.00, w: 0.85, y: [4.25, 6.75], o: SASH(1)},
          {s: 21.00, w: 0.85, y: [7.55, 9.95], o: SASH(1)},
          {s: 21.00, w: 0.85, y: [10.65, 12.45], o: SASH(1)},
          {s: 22.65, w: 1.45, y: [0.40, 2.85], o: SHOP(2)},
          {s: 24.25, w: 1.25, y: [0.40, 2.85], o: SHOP(2)},
          ...[22.65, 24.25].flatMap(s => [
            {s, w: 1.15, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.55, 9.95] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [10.65, 12.65] as [number, number], o: SASH(2)},
          ]),
          {s: 25.92, w: 0.95, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 25.92, w: 0.95, y: [4.25, 6.75], o: SASH(2)},
          {s: 25.92, w: 0.95, y: [7.55, 9.95], o: SASH(2)},
        ],
      },
      // #324 RM 3656 "ANNO 1665" bell gable (pand 7, split at 27.31, step=9.9, gable to 13.4)
      {
        s: [26.65, 31.12],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 28.10, w: 0.95, y: [1.15, 3.65], o: DOOR(C.dark)},
          {s: 29.95, w: 1.45, y: [1.35, 3.85], o: SASH(3)},
          {s: 28.25, w: 1.15, y: [4.75, 7.15], o: SASH(2)},
          {s: 30.05, w: 1.15, y: [4.75, 7.15], o: SASH(2)},
          {s: 29.20, w: 0.95, y: [8.05, 9.55], o: SASH(2)},
        ],
      },
      // #325 RM 3657 twin 1665 weaver house (pand 9, s 31.12..35.56, step=9.9, gable to 13.4)
      houseSeg(31.12, 35.56, {bays: 2, doorBay: 1, wallCol: C.brick, souterrainH: 0.85, rows: [[4.75, 7.15]], winW: 1.25}),
    ],
    extra: (tools, F) => {
      // Cornices on #319-#321
      drawCornice(tools, F, 0.85, 5.35, 12.45, 13.05, C.stone, 3, 3.09);
      drawCornice(tools, F, 5.95, 10.55, 12.55, 13.15, C.stone, 3, 8.23);
      drawCornice(tools, F, 11.15, 18.12, 13.55, 14.15, C.stone, 5, 14.63);
      // #322-323 white classical fascia & cornice + dormers
      drawShopFascia(tools, F, 18.40, 26.55, 3.40, C.stone);
      drawCornice(tools, F, 18.40, 26.55, 13.10, 13.65, C.stone, 4, 22.48);
      drawBoxDormer(tools, F, 20.99, 13.85, 1.05, 1.35, -0.75);
      drawBoxDormer(tools, F, 25.91, 13.85, 1.15, 1.35, -0.75);
      // #324-#325 1665 bell-gable weaver houses: raised stoops, date plaques, bell gable trims
      drawStoop(tools, F, 28.10, 1.45, 0.95, 0.95);
      drawStoop(tools, F, bayCentre(31.12, 35.56, 2, 1), 1.45, 0.95, 0.95);
      drawSpeklagen(tools, F, 26.75, 35.48, [4.25, 7.65], C.stone, 0.16);
      slab(tools, F.f, 29.22, 8.25, 1.30, 0.34, 0.18, C.stone);
      slab(tools, F.f, 33.34, 8.25, 1.30, 0.34, 0.18, C.stone);
      drawGableTrim(tools, F, 29.22, 9.85, 3.65, 13.35, C.stone, true);
      drawGableTrim(tools, F, 33.34, 9.85, 3.65, 13.35, C.stone, true);
    },
  };

  // Fokke Simonszstraat south frontage (E->W from #26 at s=3.38 to #16 at s=28.14)
  const fFokke: Front = {
    tag: 'w05-9',
    a: [28.0, -20.5],
    b: [-2.0, -25.0],
    n: norm2(0.148, -0.989),
    ownEdge: true,
    segs: [
      // #24-26 (pand 6, split at 7.51, s 3.38..7.51 & 7.51..10.82, yt=15.2)
      houseSeg(3.38, 7.51, {bays: 2, doorBay: 0, wallCol: C.brick, baseCol: C.stone, baseH: 3.35, ground: 'shop', rows: [[4.15, 6.75], [7.55, 9.85], [10.65, 12.85]]}),
      houseSeg(7.51, 10.82, {bays: 2, doorBay: 1, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.35, ground: 'shop', rows: [[4.15, 6.75], [7.55, 9.85], [10.65, 12.85]], winW: 0.95}),
      // #22 (pand 5, s 10.82..14.83, yt=12.7)
      houseSeg(10.82, 14.83, {bays: 2, doorBay: 0, wallCol: C.red, baseCol: C.stone, baseH: 3.30, ground: 'shop', rows: [[4.15, 6.65], [7.45, 9.85]]}),
      // #20 (pand 3, split at 15.75, 17.78, s 14.83..19.37)
      {
        s: [14.83, 19.37],
        bands: [[3.30, C.stone], [99, C.red]],
        wins: [
          {s: 16.75, w: 1.25, y: [0.40, 2.85], o: SHOP(2)},
          {s: 18.57, w: 0.90, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 16.75, w: 1.15, y: [4.15, 6.75], o: SASH(2)},
          {s: 18.57, w: 1.00, y: [4.15, 6.75], o: SASH(2)},
          {s: 16.75, w: 1.15, y: [7.55, 9.95], o: SASH(2)},
          {s: 18.57, w: 1.00, y: [7.55, 9.95], o: SASH(2)},
          {s: 16.75, w: 1.10, y: [10.65, 12.75], o: SASH(2)},
        ],
      },
      // #16-18 (pand 1, splits at 20.67, 21.34, 23.13, 24.41; off=-0.44)
      {
        s: [19.37, 28.14],
        bands: [[3.45, C.stone], [99, C.red]],
        wins: [
          {s: 20.02, w: 0.78, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 22.23, w: 1.20, y: [0.40, 2.85], o: SHOP(2)},
          {s: 23.77, w: 0.85, y: [0.40, 2.85], o: SHOP(1)},
          {s: 25.45, w: 1.20, y: [0.40, 2.85], o: SHOP(2)},
          {s: 27.15, w: 1.15, y: [0.40, 2.85], o: SHOP(2)},
          ...[20.02, 22.23, 23.77, 25.45, 27.15].flatMap((s, idx) => {
            const w = idx === 0 ? 0.82 : idx === 2 ? 0.85 : 1.10;
            return [
              {s, w, y: [4.25, 6.85] as [number, number], o: SASH(2)},
              {s, w, y: [7.65, 10.05] as [number, number], o: SASH(2)},
              {s, w, y: [10.85, 12.95] as [number, number], o: SASH(2)},
            ];
          }),
        ],
      },
    ],
    extra: (tools, F) => {
      // Cornices and white shopfront bands along Fokke Simonszstraat #16-26 (note off=-0.45)
      drawCornice(tools, F, 3.45, 10.75, 14.00, 14.65, C.stone, 4, 7.10, -0.49);
      drawCornice(tools, F, 10.90, 14.75, 12.10, 12.65, C.stone, 3, 12.82, -0.48);
      drawCornice(tools, F, 14.90, 19.30, 13.70, 14.30, C.stone, 3, 17.10, -0.46);
      drawShopFascia(tools, F, 19.45, 28.05, 3.15, C.stone, undefined, -0.44);
      drawSpeklagen(tools, F, 19.45, 28.05, [7.20, 10.40], C.stone, 0.16, -0.44);
      drawCornice(tools, F, 19.45, 28.05, 13.60, 14.20, C.stone, 5, 23.75, -0.44);
    },
  };

  buildAh03Ensemble(b, src, [fLijnbaans, fFokke], {
    wall: C.brick,
    wallFor: w => (w.yt > 14.5 ? C.red : C.brick),
  });
}
