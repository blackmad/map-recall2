import type {BuildingTools} from './cultural-builders';
import source from './kerkstraat-133-151-footprints.json';
import {
  bayCentre,
  buildAg04Ensemble,
  C,
  drawCornice,
  drawGableTrim,
  drawShopFascia,
  drawStoop,
  houseSeg,
  norm2,
  prepareEnsembleShell,
  type Front,
  type MultiPandSrc,
} from './ag04-south-kit';

/**
 * Kerkstraat 133-151 street ensemble (10 contiguous pands approaching Nieuwe Spiegelstraat).
 */
export function buildKerkstraat133151(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fKerk: Front = {
    tag: 'w01-226',
    a: [-23.18, -11.85],
    b: [11.25, 23.63],
    n: norm2(-0.7176, 0.6964),
    ownEdge: true,
    segs: [
      houseSeg(0, 6.24, {bays: 3, doorBay: 0, wallCol: C.brick, baseCol: C.stone, baseH: 3.25, ground: 'shop', rows: [[4.0, 6.4]]}),
      houseSeg(6.24, 12.42, {bays: 3, doorBay: 2, wallCol: C.red, souterrainH: 1.15, rows: [[4.8, 7.1]]}),
      houseSeg(12.42, 16.63, {bays: 2, doorBay: 0, wallCol: C.brick, baseCol: C.stone, baseH: 3.25, ground: 'shop', rows: [[4.0, 6.6]]}),
      houseSeg(16.63, 20.46, {bays: 2, doorBay: 1, wallCol: C.charcoal, baseCol: C.stone, baseH: 3.25, ground: 'shop', rows: [[4.0, 6.5], [7.3, 9.2]]}),
      houseSeg(20.91, 24.86, {bays: 2, doorBay: 0, wallCol: C.brick, souterrainH: 1.15, rows: [[4.8, 7.2], [7.9, 9.4]]}),
      houseSeg(25.61, 29.15, {bays: 2, doorBay: 1, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.25, ground: 'shop', rows: [[4.0, 6.5], [7.3, 9.7]]}),
      houseSeg(29.15, 33.46, {bays: 2, doorBay: 0, wallCol: C.brick, souterrainH: 1.15, rows: [[4.8, 7.2], [7.9, 9.3]]}),
      houseSeg(33.45, 37.26, {bays: 2, doorBay: 1, wallCol: C.charcoal, baseCol: C.stone, baseH: 3.25, ground: 'shop', rows: [[4.0, 6.5], [7.3, 9.7]]}),
      houseSeg(37.50, 44.79, {bays: 3, doorBay: 2, wallCol: C.charcoal, baseCol: C.stone, baseH: 3.35, ground: 'shop', rows: [[4.1, 6.7], [7.5, 10.0], [10.7, 12.4]]}),
      houseSeg(44.79, 49.43, {bays: 2, doorBay: 0, wallCol: C.brick, baseCol: C.stone, baseH: 3.25, ground: 'shop', rows: [[4.0, 6.5], [7.3, 9.7]]}),
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.1, 6.15, 8.25, 8.85, C.stone, 4);
      drawCornice(tools, F, 6.35, 12.3, 7.3, 7.85, C.stone, 4);
      drawCornice(tools, F, 12.5, 16.5, 9.25, 9.85, C.stone, 3);
      drawCornice(tools, F, 16.75, 20.35, 9.9, 10.5, C.stone, 3);
      drawStoop(tools, F, bayCentre(20.91, 24.86, 2, 0), 1.45, 1.10, 0.85);
      drawGableTrim(tools, F, 22.88, 9.98, 3.5, 13.0, C.stone, true);
      drawCornice(tools, F, 25.7, 29.05, 11.4, 11.98, C.stone, 3);
      drawStoop(tools, F, bayCentre(29.15, 33.46, 2, 0), 1.45, 1.10, 0.85);
      drawGableTrim(tools, F, 31.3, 9.5, 3.7, 11.4, C.stone, true);
      drawCornice(tools, F, 33.55, 37.15, 11.55, 12.15, C.plinth, 0);
      drawShopFascia(tools, F, 37.6, 44.65, 3.15, C.stone);
      drawCornice(tools, F, 37.6, 44.65, 12.45, 13.0, C.stone, 5);
      drawCornice(tools, F, 44.9, 49.3, 11.9, 12.55, C.stone, 3);
    },
  };

  buildAg04Ensemble(b, src, [fKerk]);
}
