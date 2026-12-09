import type {BuildingTools} from './cultural-builders';
import source from './fokke-simonszstraat-17-29-footprints.json';
import {
  bayCentre,
  buildAh03Ensemble,
  C,
  DOOR,
  drawBoxDormer,
  drawCornice,
  drawGableTrim,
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
 * Fokke Simonszstraat 17-29 & Nieuwe Looiersstraat 58-70 ensemble (11 contiguous pands, RM 3611, 3612, GM 212052).
 */
export function buildFokkeSimonszstraat1729(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Fokke Simonszstraat north frontage (W->E from #17 at s=0 to #27-29 at s=34.40)
  const fFokke: Front = {
    tag: 'w01-189',
    a: [-3.04, 6.68],
    b: [30.76, 11.75],
    n: norm2(-0.15, 0.99),
    ownEdge: true,
    segs: [
      // #17 (pand 0, s 0..4.82, yt=14.5): red-brown brick over white base
      houseSeg(0, 4.82, {bays: 2, doorBay: 0, wallCol: C.red, baseCol: C.stone, baseH: 3.35, ground: 'shop', rows: [[4.15, 6.65], [7.45, 9.75], [10.55, 12.65]]}),
      // #19, #21, #23 (pands 2, 4, 6, s 4.82..18.74, yt=14.5): charcoal brick over continuous white base
      houseSeg(4.82, 9.49, {bays: 2, doorBay: 1, wallCol: C.charcoal, baseCol: C.stone, baseH: 3.35, ground: 'shop', rows: [[4.15, 6.65], [7.45, 9.75], [10.55, 12.65]]}),
      houseSeg(9.49, 14.14, {bays: 2, doorBay: 0, wallCol: C.charcoal, baseCol: C.stone, baseH: 3.35, ground: 'shop', rows: [[4.15, 6.65], [7.45, 9.75], [10.55, 12.65]]}),
      houseSeg(14.14, 18.74, {bays: 2, doorBay: 1, wallCol: C.charcoal, baseCol: C.stone, baseH: 3.35, ground: 'shop', rows: [[4.15, 6.65], [7.45, 9.75], [10.55, 12.65]]}),
      // #25 (pand 8, s 18.74..23.47, yt=14.5): red-brown brick over white base
      houseSeg(18.74, 23.47, {bays: 2, doorBay: 0, wallCol: C.red, baseCol: C.stone, baseH: 3.35, ground: 'shop', rows: [[4.15, 6.65], [7.45, 9.75], [10.55, 12.65]]}),
      // #27-29 (pand 10, s 23.48..34.40, yt=12.7, GM 212052): pale stone/brick modern terrace with black garage door
      houseSeg(23.48, 34.40, {bays: 4, doorBay: 0, wallCol: C.stone, baseCol: C.stone, baseH: 3.25, ground: 'carriage', rows: [[4.05, 6.55], [7.35, 9.65], [10.35, 12.05]]}),
    ],
    extra: (tools, F) => {
      drawSpeklagen(tools, F, 0.1, 23.4, [3.55], C.stone, 0.24);
      drawCornice(tools, F, 0.1, 23.4, 13.85, 14.50, C.stone, 10);
      drawCornice(tools, F, 23.55, 34.30, 12.15, 12.70, C.stone, 0);
    },
  };

  // Nieuwe Looiersstraat north frontage (E->W from #68-70 at s=-2.11 to #58 at s=31.34)
  const fLooiers: Front = {
    tag: 'w02-10',
    a: [33.90, -15.20],
    b: [3.13, -21.14],
    n: norm2(0.19, -0.98),
    ownEdge: true,
    segs: [
      // #68-70 (pand 10, s -2.11..8.82, yt=12.3, GM 212052): pale stone 1940s building with recessed balcony & black garage (w02-10.jpg)
      {
        s: [-2.11, 8.82],
        bands: [[3.35, C.stone], [99, C.stone]],
        wins: [
          {s: 0.75, w: 3.10, y: [0.20, 2.75], o: {...DOOR(C.dark), cols: 2, bars: [2.05]}},
          {s: 5.55, w: 1.55, y: [0.35, 2.85], o: DOOR(C.dark)},
          ...[0.75, 5.55].flatMap(s => [
            {s, w: 2.65, y: [3.95, 6.45] as [number, number], o: SASH(3)},
            {s, w: 2.65, y: [7.25, 9.65] as [number, number], o: SASH(3)},
            {s, w: 2.65, y: [10.35, 11.95] as [number, number], o: SASH(3)},
          ]),
        ],
      },
      // #66 (pand 9, s 8.82..13.38, step=10.2, RM 3612): brown brick with stoop
      houseSeg(8.82, 13.38, {bays: 2, doorBay: 0, wallCol: C.brick, souterrainH: 1.05, rows: [[4.35, 6.75], [7.55, 9.65]]}),
      // #64 (pand 7, s 13.38..17.95, step=10.9, RM 3611): brown brick neck gable with stoop
      houseSeg(13.38, 17.95, {bays: 2, doorBay: 1, wallCol: C.brick, souterrainH: 1.05, rows: [[4.35, 6.75], [7.55, 9.65]]}),
      // #62 (pand 5, s 17.95..22.54, step=10.7): brown brick neck gable
      houseSeg(17.95, 22.54, {bays: 2, doorBay: 0, wallCol: C.brick, souterrainH: 1.05, rows: [[4.35, 6.75], [7.55, 9.65]]}),
      // #60 (pand 3, s 22.54..27.03, yt=15.2): tall 4-storey red-brown brick cornice house
      houseSeg(22.54, 27.03, {bays: 2, doorBay: 1, wallCol: C.red, souterrainH: 1.05, rows: [[4.35, 6.75], [7.55, 9.85], [10.65, 12.85]]}),
      // #58 (pand 1, s 27.03..31.34, step=12.7): brown brick cornice house
      houseSeg(27.03, 31.34, {bays: 2, doorBay: 0, wallCol: C.brick, souterrainH: 1.05, rows: [[4.35, 6.75], [7.55, 9.85], [10.55, 12.15]]}),
    ],
    extra: (tools, F) => {
      // #68-70 balcony rails
      for (const yb of [3.75, 7.05]) {
        slab(tools, F.f, 0.75, yb, 3.4, 0.14, 0.85, C.stone, 0.0);
        slab(tools, F.f, 0.75, yb + 0.14, 3.4, 0.80, 0.08, C.walnut, 0.75);
      }
      drawCornice(tools, F, -2.0, 8.75, 11.75, 12.30, C.stone, 0);
      // #66, #64, #62 stoops & neck gables
      drawStoop(tools, F, bayCentre(8.82, 13.38, 2, 0), 1.5, 1.0, 0.85);
      drawGableTrim(tools, F, 11.10, 10.2, 3.5, 13.6, C.stone, true);
      drawStoop(tools, F, bayCentre(13.38, 17.95, 2, 1), 1.5, 1.0, 0.85);
      drawGableTrim(tools, F, 15.66, 10.9, 3.5, 13.9, C.stone, true);
      drawStoop(tools, F, bayCentre(17.95, 22.54, 2, 0), 1.5, 1.0, 0.85);
      drawGableTrim(tools, F, 20.24, 10.7, 3.5, 13.7, C.stone, true);
      // #60 & #58 stoops & cornices
      drawStoop(tools, F, bayCentre(22.54, 27.03, 2, 1), 1.5, 1.0, 0.85);
      drawCornice(tools, F, 22.6, 26.95, 14.5, 15.2, C.stone, 3);
      drawStoop(tools, F, bayCentre(27.03, 31.34, 2, 0), 1.5, 1.0, 0.85);
      drawCornice(tools, F, 27.1, 31.25, 12.15, 12.7, C.stone, 3);
      drawBoxDormer(tools, F, 29.18, 12.9, 1.3, 1.25, -1.1);
    },
  };

  buildAh03Ensemble(b, src, [fFokke, fLooiers]);
}
