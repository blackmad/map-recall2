import type {BuildingTools} from './cultural-builders';
import source from './prinsengracht-771-807-footprints.json';
import {
  bayCentre,
  buildAg04Ensemble,
  C,
  drawCornice,
  drawShopFascia,
  drawStoop,
  houseSeg,
  norm2,
  prepareEnsembleShell,
  slab,
  type Front,
  type MultiPandSrc,
} from './ag04-south-kit';

/**
 * Prinsengracht 771-807 canal ensemble (13 contiguous pands west of Nieuwe Spiegelstraat / Spiegelgracht).
 */
export function buildPrinsengracht771807(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fCanal: Front = {
    tag: 'w01-228',
    a: [-43.73, -36.94],
    b: [23.11, 35.79],
    n: norm2(-0.7363, 0.6767),
    ownEdge: true,
    segs: [
      houseSeg(0, 11.19, {bays: 4, doorBay: 3, wallCol: C.brick, baseCol: C.stone, souterrainH: 1.25, rows: [[4.6, 7.1]]}),
      houseSeg(11.55, 18.08, {bays: 3, doorBay: 0, wallCol: C.brick, baseCol: C.stone, souterrainH: 1.30, rows: [[4.9, 7.6], [8.4, 10.9], [11.7, 13.8]]}),
      houseSeg(18.08, 36.71, {bays: 7, doorBay: 3, wallCol: C.red, souterrainH: 1.35, rows: [[4.9, 7.6], [8.4, 10.9], [11.7, 13.9]]}),
      houseSeg(37.41, 47.18, {bays: 4, wallCol: C.charcoal, baseCol: C.charcoal, baseH: 3.45, ground: 'carriage', rows: [[4.4, 7.1], [7.9, 10.6], [11.4, 13.9], [14.7, 16.9]]}),
      houseSeg(47.18, 52.02, {bays: 2, doorBay: 0, wallCol: C.brick, souterrainH: 1.25, rows: [[4.7, 7.4]]}),
      houseSeg(52.02, 56.83, {bays: 2, doorBay: 1, wallCol: C.red, rows: [[4.6, 7.2]]}),
      houseSeg(56.83, 61.96, {bays: 2, doorBay: 0, wallCol: C.brick, souterrainH: 1.25, rows: [[4.7, 7.4]]}),
      houseSeg(62.87, 65.66, {bays: 2, doorBay: 1, wallCol: C.charcoal, baseCol: C.stone, souterrainH: 1.25, rows: [[4.7, 7.3], [8.0, 10.1]]}),
      houseSeg(65.69, 74.72, {bays: 3, doorBay: 1, wallCol: C.brick, souterrainH: 1.25, rows: [[4.6, 7.1], [7.8, 9.0]]}),
      houseSeg(74.72, 80.88, {bays: 3, doorBay: 0, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.25, ground: 'shop', rows: [[4.0, 6.5], [7.3, 9.6]]}),
      houseSeg(80.88, 85.36, {bays: 2, doorBay: 1, wallCol: C.red, baseCol: C.stone, souterrainH: 1.25, rows: [[4.7, 7.4], [8.2, 10.7], [11.5, 13.6]]}),
      houseSeg(87.40, 91.16, {bays: 2, doorBay: 0, wallCol: C.brick, rows: [[4.6, 7.2]]}),
      houseSeg(91.49, 98.78, {bays: 3, doorBay: 2, wallCol: C.brick, baseCol: C.stone, baseH: 3.35, ground: 'shop', rows: [[4.1, 6.7], [7.5, 10.0], [10.8, 13.0]]}),
    ],
    extra: (tools, F) => {
      // #771-773 red-brick awnings & stone cornice (recessed -0.23 m behind F)
      drawCornice(tools, F, 0.15, 11.1, 7.45, 7.98, C.stone, 5, undefined, -0.23);
      for (const sA of [3.5, 7.8]) slab(tools, F.f, sA, 3.85, 2.2, 0.45, 0.75, C.red, -0.27);
      drawStoop(tools, F, bayCentre(11.55, 18.08, 3, 0), 1.65, 1.20, 1.05);
      drawCornice(tools, F, 11.65, 18.0, 14.55, 15.25, C.stone, 4, 14.8);
      // #777-779 1904 red-brick block with horizontal stone bands
      for (const yB of [4.2, 7.9, 11.2]) slab(tools, F.f, 27.4, yB, 18.2, 0.22, 0.14, C.stone, -0.04);
      drawCornice(tools, F, 18.2, 36.6, 14.1, 14.7, C.stone, 8);
      drawCornice(tools, F, 37.5, 47.05, 17.25, 17.85, C.stone, 6);
      drawStoop(tools, F, bayCentre(47.18, 52.02, 2, 0), 1.50, 1.15, 0.95);
      drawCornice(tools, F, 47.3, 51.9, 8.15, 8.68, C.stone, 3);
      drawCornice(tools, F, 52.1, 56.7, 9.4, 10.0, C.stone, 3);
      drawStoop(tools, F, bayCentre(56.83, 61.96, 2, 0), 1.55, 1.15, 0.95);
      drawCornice(tools, F, 56.95, 61.85, 8.4, 8.95, C.stone, 3);
      drawStoop(tools, F, bayCentre(62.87, 65.66, 2, 1), 1.30, 1.15, 0.85);
      drawCornice(tools, F, 62.95, 65.55, 11.05, 11.65, C.stone, 2);
      drawStoop(tools, F, bayCentre(65.69, 74.72, 3, 1), 1.85, 1.15, 0.95);
      drawCornice(tools, F, 65.8, 74.6, 8.95, 9.5, C.stone, 5);
      drawShopFascia(tools, F, 74.8, 80.75, 3.0, C.charcoal, undefined, 0.24);
      drawCornice(tools, F, 74.8, 80.75, 10.85, 11.45, C.stone, 4, undefined, 0.24);
      drawStoop(tools, F, bayCentre(80.88, 85.36, 2, 1), 1.50, 1.15, 0.95);
      drawCornice(tools, F, 81.0, 85.25, 14.9, 15.55, C.stone, 3);
      drawCornice(tools, F, 87.5, 91.05, 7.75, 8.25, C.stone, 3, undefined, 0.24);
      drawShopFascia(tools, F, 91.6, 98.65, 3.05, C.stone, undefined, 0.24);
      drawCornice(tools, F, 91.6, 98.65, 13.7, 14.35, C.stone, 5, undefined, 0.24);
    },
  };

  buildAg04Ensemble(b, src, [fCanal]);
}
