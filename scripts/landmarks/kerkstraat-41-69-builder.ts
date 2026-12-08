import type {BuildingTools} from './cultural-builders';
import source from './kerkstraat-41-69-footprints.json';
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
  withSink,
  type Front,
  type MultiPandSrc,
} from './ag04-south-kit';

/**
 * Kerkstraat 41-69 street ensemble (10 contiguous pands east of Leidsestraat).
 */
export function buildKerkstraat4169(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fKerk: Front = {
    tag: 'w01-226',
    a: [-32.71, -25.23],
    b: [25.42, 34.92],
    n: norm2(-0.7191, 0.6949),
    ownEdge: true,
    segs: [
      houseSeg(0, 8.48, {bays: 3, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.15, ground: 'carriage', rows: [[3.8, 6.2], [6.9, 8.9]]}),
      houseSeg(8.48, 20.28, {bays: 4, doorBay: 1, wallCol: C.charcoal, baseCol: C.charcoal, ground: 'shop', rows: [[4.1, 6.6], [7.4, 9.8], [10.6, 12.8], [13.6, 15.4]]}),
      houseSeg(20.28, 24.19, {bays: 2, wallCol: C.brick, baseCol: C.stone, baseH: 3.25, ground: 'shop', rows: [[4.0, 6.5], [7.3, 9.6]]}),
      houseSeg(24.28, 28.27, {bays: 2, doorBay: 0, wallCol: C.red, baseCol: C.red, ground: 'shop', rows: [[4.0, 6.5], [7.3, 9.2]]}),
      {s: [28.27, 29.73], bands: [[99, C.red]], wins: []},
      houseSeg(29.73, 34.16, {bays: 2, doorBay: 1, wallCol: C.red, baseCol: C.red, ground: 'shop', rows: [[4.0, 6.5], [7.3, 9.2]]}),
      houseSeg(34.77, 41.05, {bays: 3, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.15, ground: 'carriage', rows: [[3.8, 6.2], [6.9, 8.7]]}),
      houseSeg(41.05, 47.48, {bays: 3, doorBay: 1, wallCol: C.red, baseCol: C.stone, baseH: 3.25, ground: 'shop', rows: [[4.0, 6.5], [7.3, 9.7], [10.5, 12.1]]}),
      houseSeg(47.48, 58.98, {bays: 5, doorBay: 2, wallCol: C.brick, souterrainH: 1.20, rows: [[4.8, 7.3], [8.1, 10.4]]}),
      houseSeg(58.98, 63.95, {bays: 2, wallCol: C.charcoal, baseCol: C.stone, baseH: 3.25, ground: 'shop', rows: [[4.0, 6.5], [7.3, 9.7]]}),
      houseSeg(63.95, 69.06, {bays: 2, doorBay: 0, wallCol: C.brick, souterrainH: 1.20, rows: [[4.8, 7.3], [8.1, 10.0]]}),
      houseSeg(69.06, 83.65, {bays: 5, doorBay: 2, wallCol: C.red, souterrainH: 1.25, rows: [[4.9, 7.5], [8.3, 10.7]]}),
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.1, 8.4, 8.95, 9.5, C.stone, 4, undefined, 0.36);
      drawShopFascia(tools, F, 8.6, 20.15, 3.05, C.charcoal);
      drawCornice(tools, F, 8.6, 20.15, 15.7, 16.4, C.stone, 6, undefined, 0.30);
      drawCornice(tools, F, 20.4, 24.1, 11.3, 11.95, C.stone, 3);
      drawCornice(tools, F, 24.4, 34.05, 9.25, 9.85, C.stone, 5);
      drawCornice(tools, F, 34.85, 40.95, 8.85, 9.4, C.stone, 4);
      drawCornice(tools, F, 41.15, 47.4, 12.35, 13.0, C.stone, 4);
      drawStoop(tools, F, bayCentre(47.48, 58.98, 5, 2), 2.1, 1.15, 0.95);
      withSink(0.32, () => drawGableTrim(tools, F, 53.2, 13.5, 5.2, 16.1, C.stone, true));
      drawCornice(tools, F, 59.1, 63.85, 11.55, 12.2, C.stone, 3);
      drawStoop(tools, F, bayCentre(63.95, 69.06, 2, 0), 1.5, 1.15, 0.90);
      drawCornice(tools, F, 64.05, 68.95, 10.25, 10.85, C.stone, 3);
      drawStoop(tools, F, bayCentre(69.06, 83.65, 5, 2), 2.2, 1.20, 0.95);
      drawCornice(tools, F, 69.2, 83.5, 11.75, 12.35, C.stone, 7);
    },
  };

  buildAg04Ensemble(b, src, [fKerk]);
}
