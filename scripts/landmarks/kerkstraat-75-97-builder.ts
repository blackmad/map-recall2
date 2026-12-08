import type {BuildingTools} from './cultural-builders';
import source from './kerkstraat-75-97-footprints.json';
import {
  bayCentre,
  buildAg04Ensemble,
  C,
  drawCornice,
  drawStoop,
  houseSeg,
  norm2,
  prepareEnsembleShell,
  slab,
  type Front,
  type MultiPandSrc,
} from './ag04-south-kit';

/**
 * Kerkstraat 75-97 street ensemble (10 contiguous pands).
 */
export function buildKerkstraat7597(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fKerk: Front = {
    tag: 'w01-225',
    a: [-27.23, -19.05],
    b: [14.60, 23.50],
    n: norm2(-0.7132, 0.7009),
    ownEdge: true,
    segs: [
      houseSeg(0, 7.57, {bays: 3, doorBay: 0, wallCol: C.brick, souterrainH: 1.25, rows: [[4.9, 7.4], [8.2, 10.5]]}),
      houseSeg(7.57, 16.53, {bays: 4, doorBay: 1, wallCol: C.charcoal, baseCol: C.charcoal, ground: 'shop', rows: [[4.0, 6.6], [7.4, 9.8]]}),
      houseSeg(16.53, 21.00, {bays: 2, doorBay: 0, wallCol: C.brick, souterrainH: 1.20, rows: [[4.8, 7.3], [8.1, 10.4]]}),
      houseSeg(21.00, 30.03, {bays: 4, doorBay: 2, wallCol: C.red, souterrainH: 1.20, rows: [[4.8, 7.3], [8.1, 10.4]]}),
      houseSeg(30.03, 34.85, {bays: 2, doorBay: 0, wallCol: C.brick, rows: [[4.0, 6.4]]}),
      houseSeg(34.85, 39.81, {bays: 2, doorBay: 1, wallCol: C.brick, rows: [[4.0, 6.4]]}),
      houseSeg(39.80, 44.74, {bays: 2, doorBay: 0, wallCol: C.charcoal, rows: [[4.0, 6.5]]}),
      houseSeg(45.47, 49.25, {bays: 2, doorBay: 1, wallCol: C.brick, baseCol: C.stone, baseH: 3.25, ground: 'shop', rows: [[4.0, 6.4], [7.2, 9.3]]}),
      houseSeg(50.05, 54.22, {bays: 2, doorBay: 0, wallCol: C.red, rows: [[4.0, 6.4]]}),
      houseSeg(54.22, 59.67, {bays: 2, doorBay: 1, wallCol: C.brick, souterrainH: 1.15, rows: [[4.8, 7.3]]}),
    ],
    extra: (tools, F) => {
      drawStoop(tools, F, bayCentre(0, 7.57, 3, 0), 1.65, 1.15, 0.90);
      drawCornice(tools, F, 0.1, 7.45, 11.1, 11.75, C.stone, 4);
      // #77-79 tiled upper projecting bay & cornice
      slab(tools, F.f, 12.05, 6.85, 8.4, 0.24, 0.24, C.stone, -0.04);
      drawCornice(tools, F, 7.7, 16.4, 11.4, 12.05, C.stone, 5);
      drawStoop(tools, F, bayCentre(16.53, 21.0, 2, 0), 1.50, 1.15, 0.90);
      drawCornice(tools, F, 16.65, 20.9, 11.35, 12.0, C.stone, 3);
      drawStoop(tools, F, bayCentre(21.0, 30.03, 4, 2), 1.75, 1.15, 0.90);
      drawCornice(tools, F, 21.1, 29.9, 11.4, 12.05, C.stone, 5);
      drawCornice(tools, F, 30.15, 34.75, 7.9, 8.48, C.stone, 3);
      drawCornice(tools, F, 34.95, 39.7, 7.85, 8.4, C.stone, 3);
      drawCornice(tools, F, 39.9, 44.65, 8.55, 9.15, C.stone, 3);
      drawCornice(tools, F, 45.55, 49.15, 9.9, 10.5, C.stone, 3);
      drawCornice(tools, F, 50.15, 54.1, 7.75, 8.3, C.stone, 2);
      drawStoop(tools, F, bayCentre(54.22, 59.67, 2, 1), 1.55, 1.10, 0.90);
      drawCornice(tools, F, 54.35, 59.55, 8.35, 8.95, C.stone, 3);
    },
  };

  buildAg04Ensemble(b, src, [fKerk]);
}
