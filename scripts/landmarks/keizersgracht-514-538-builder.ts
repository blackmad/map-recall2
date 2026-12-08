import type {BuildingTools} from './cultural-builders';
import source from './keizersgracht-514-538-footprints.json';
import {
  bayCentre,
  buildAg04Ensemble,
  C,
  drawCornice,
  drawGableTrim,
  drawStoop,
  houseSeg,
  norm2,
  prepareEnsembleShell,
  type Front,
  type MultiPandSrc,
} from './ag04-south-kit';

/**
 * Keizersgracht 514-538 canal ensemble (12 contiguous pands between Leidsestraat and #540).
 */
export function buildKeizersgracht514538(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fCanal: Front = {
    tag: 'w01-43',
    a: [40.09, 20.85],
    b: [-17.48, -33.81],
    n: norm2(0.6885, -0.7252),
    ownEdge: true,
    segs: [
      houseSeg(0, 6.50, {bays: 3, doorBay: 2, wallCol: C.brick, souterrainH: 1.35, rows: [[5.1, 7.6], [8.3, 10.6]]}),
      houseSeg(6.94, 14.00, {bays: 3, doorBay: 0, wallCol: C.charcoal, baseCol: C.stone, souterrainH: 1.35, rows: [[5.1, 7.7], [8.4, 10.3]]}),
      houseSeg(14.35, 28.30, {bays: 5, doorBay: 2, wallCol: C.brick, souterrainH: 1.45, rows: [[5.4, 8.2], [9.0, 11.6], [12.4, 14.6]]}),
      houseSeg(28.30, 33.65, {bays: 3, doorBay: 0, wallCol: C.brick, souterrainH: 1.35, rows: [[5.2, 7.9], [8.7, 11.2], [12.0, 14.1]]}),
      houseSeg(33.65, 38.80, {bays: 3, doorBay: 2, wallCol: C.charcoal, baseCol: C.stone, souterrainH: 1.35, rows: [[5.1, 7.7], [8.5, 10.8], [11.3, 12.1]]}),
      houseSeg(38.80, 43.70, {bays: 2, doorBay: 0, wallCol: C.red, souterrainH: 1.35, rows: [[5.1, 7.7], [8.5, 10.9], [11.5, 12.6]]}),
      houseSeg(43.70, 50.40, {bays: 3, doorBay: 1, wallCol: C.brick, souterrainH: 1.45, rows: [[5.3, 8.1], [8.9, 11.5], [12.3, 14.5], [15.3, 17.1]]}),
      houseSeg(50.40, 56.99, {bays: 3, doorBay: 0, wallCol: C.brick, baseCol: C.stone, souterrainH: 1.35, rows: [[5.2, 7.9], [8.7, 11.2], [12.0, 14.1]]}),
      houseSeg(56.99, 63.59, {bays: 3, doorBay: 1, wallCol: C.charcoal, baseCol: C.stone, baseH: 3.35, ground: 'shop', rows: [[4.3, 7.1], [7.9, 10.4], [11.2, 13.4]]}),
      houseSeg(64.09, 68.32, {bays: 2, doorBay: 0, wallCol: C.brick, souterrainH: 1.35, rows: [[5.2, 7.9], [8.7, 11.2], [12.0, 14.2]]}),
      houseSeg(68.62, 73.79, {bays: 2, doorBay: 1, wallCol: C.red, souterrainH: 1.35, rows: [[5.2, 7.9], [8.7, 11.2], [12.0, 14.2]]}),
      houseSeg(73.79, 79.39, {bays: 3, doorBay: 0, wallCol: C.brick, souterrainH: 1.35, rows: [[5.2, 7.9], [8.7, 11.2], [12.0, 14.2]]}),
    ],
    extra: (tools, F) => {
      drawStoop(tools, F, bayCentre(0, 6.5, 3, 2), 1.65, 1.25, 1.15);
      drawGableTrim(tools, F, 3.25, 11.35, 4.6, 14.4, C.stone, true);
      drawStoop(tools, F, bayCentre(6.94, 14.0, 3, 0), 1.75, 1.25, 1.15);
      drawCornice(tools, F, 7.05, 13.9, 10.4, 10.98, C.stone, 4, 10.47);
      // #532 5-bay palace central double stoop & cornice
      drawStoop(tools, F, 21.32, 3.2, 1.35, 1.45);
      drawCornice(tools, F, 14.45, 28.2, 16.25, 17.0, C.stone, 8, 21.32);
      drawStoop(tools, F, bayCentre(28.3, 33.65, 3, 0), 1.65, 1.25, 1.15);
      drawCornice(tools, F, 28.4, 33.55, 16.1, 16.8, C.stone, 4, 30.98);
      drawStoop(tools, F, bayCentre(33.65, 38.8, 3, 2), 1.65, 1.25, 1.15);
      drawCornice(tools, F, 33.75, 38.7, 12.0, 12.55, C.stone, 4, 36.22);
      drawStoop(tools, F, bayCentre(38.8, 43.7, 2, 0), 1.60, 1.25, 1.15);
      drawCornice(tools, F, 38.9, 43.6, 12.6, 13.15, C.stone, 3, 41.25);
      drawStoop(tools, F, bayCentre(43.7, 50.4, 3, 1), 1.90, 1.35, 1.25);
      drawCornice(tools, F, 43.8, 50.3, 18.2, 18.95, C.stone, 5, 47.05);
      drawStoop(tools, F, bayCentre(50.4, 56.99, 3, 0), 1.75, 1.25, 1.15);
      drawCornice(tools, F, 50.5, 56.9, 15.9, 16.6, C.stone, 4, 53.7);
      drawCornice(tools, F, 57.1, 63.5, 14.55, 15.25, C.stone, 4);
      drawStoop(tools, F, bayCentre(64.09, 68.32, 2, 0), 1.60, 1.25, 1.15);
      drawCornice(tools, F, 64.2, 68.2, 16.05, 16.75, C.stone, 3, 66.2);
      drawStoop(tools, F, bayCentre(68.62, 73.79, 2, 1), 1.60, 1.25, 1.15);
      drawCornice(tools, F, 68.7, 73.7, 16.1, 16.75, C.stone, 3, 71.2);
      drawStoop(tools, F, bayCentre(73.79, 79.39, 3, 0), 1.70, 1.25, 1.15);
      drawCornice(tools, F, 73.9, 79.3, 17.1, 17.85, C.stone, 4, 76.6);
    },
  };

  buildAg04Ensemble(b, src, [fCanal]);
}
