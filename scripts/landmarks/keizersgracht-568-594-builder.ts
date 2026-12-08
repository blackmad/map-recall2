import type {BuildingTools} from './cultural-builders';
import source from './keizersgracht-568-594-footprints.json';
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
 * Keizersgracht 568-594 canal ensemble (12 contiguous pands between Keizersgrachtkerk and Nieuwe Spiegelstraat).
 */
export function buildKeizersgracht568594(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fCanal: Front = {
    tag: 'w01-43',
    a: [40.35, 19.49],
    b: [-23.30, -40.69],
    n: norm2(0.6870, -0.7267),
    ownEdge: true,
    segs: [
      houseSeg(0, 6.36, {bays: 3, doorBay: 0, wallCol: C.brick, baseCol: C.stone, baseH: 3.25, ground: 'shop', rows: [[4.2, 6.9], [7.7, 10.2], [11.0, 13.4]]}),
      houseSeg(6.36, 18.27, {bays: 5, doorBay: 2, wallCol: C.charcoal, baseCol: C.stone, souterrainH: 1.45, rows: [[5.2, 7.9], [8.7, 11.2], [12.0, 14.0]]}),
      houseSeg(18.27, 24.54, {bays: 3, doorBay: 0, wallCol: C.brick, souterrainH: 1.35, rows: [[5.1, 7.8], [8.6, 11.1], [11.9, 14.0]]}),
      houseSeg(25.05, 30.28, {bays: 2, doorBay: 1, wallCol: C.brick, souterrainH: 1.35, rows: [[5.0, 7.5], [8.2, 10.4]]}),
      houseSeg(30.65, 36.84, {bays: 3, doorBay: 0, wallCol: C.red, souterrainH: 1.35, rows: [[5.1, 7.7], [8.5, 10.9]]}),
      houseSeg(36.84, 43.03, {bays: 3, doorBay: 2, wallCol: C.brick, souterrainH: 1.35, rows: [[5.1, 7.7], [8.5, 10.9]]}),
      houseSeg(43.03, 47.96, {bays: 2, doorBay: 0, wallCol: C.charcoal, baseCol: C.stone, souterrainH: 1.35, rows: [[5.2, 7.9], [8.7, 11.2], [12.0, 14.1]]}),
      houseSeg(47.96, 52.87, {bays: 2, doorBay: 1, wallCol: C.brick, souterrainH: 1.35, rows: [[5.2, 7.9], [8.7, 11.2], [12.0, 14.1]]}),
      houseSeg(52.87, 57.68, {bays: 2, doorBay: 0, wallCol: C.brick, souterrainH: 1.35, rows: [[5.1, 7.7], [8.5, 10.9]]}),
      houseSeg(57.68, 72.66, {bays: 5, doorBay: 2, wallCol: C.charcoal, baseCol: C.stone, souterrainH: 1.45, rows: [[5.2, 8.0], [8.8, 11.4], [12.1, 13.4]]}),
      houseSeg(72.66, 80.13, {bays: 3, doorBay: 0, wallCol: C.brick, souterrainH: 1.35, rows: [[5.2, 8.0], [8.8, 11.4], [12.1, 14.1]]}),
      houseSeg(80.13, 87.59, {bays: 3, doorBay: 2, wallCol: C.brick, souterrainH: 1.35, rows: [[5.1, 7.7], [8.5, 10.9]]}),
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.1, 6.25, 15.9, 16.65, C.stone, 4);
      drawStoop(tools, F, bayCentre(6.36, 18.27, 5, 2), 2.3, 1.35, 1.30);
      drawCornice(tools, F, 6.5, 18.15, 14.55, 15.25, C.stone, 7, 12.3);
      drawStoop(tools, F, bayCentre(18.27, 24.54, 3, 0), 1.75, 1.25, 1.15);
      drawCornice(tools, F, 18.4, 24.45, 14.6, 15.2, C.stone, 4, 21.4);
      drawStoop(tools, F, bayCentre(25.05, 30.28, 2, 1), 1.65, 1.25, 1.15);
      drawGableTrim(tools, F, 27.65, 11.1, 4.3, 13.6, C.stone, true);
      drawStoop(tools, F, bayCentre(30.65, 36.84, 3, 0), 1.70, 1.25, 1.15);
      drawGableTrim(tools, F, 33.75, 12.75, 4.8, 17.5, C.stone, true);
      drawStoop(tools, F, bayCentre(36.84, 43.03, 3, 2), 1.70, 1.25, 1.15);
      drawCornice(tools, F, 36.95, 42.9, 12.55, 13.15, C.stone, 4, 39.9);
      drawStoop(tools, F, bayCentre(43.03, 47.96, 2, 0), 1.60, 1.25, 1.15);
      drawCornice(tools, F, 43.15, 47.85, 16.1, 16.8, C.stone, 3);
      drawStoop(tools, F, bayCentre(47.96, 52.87, 2, 1), 1.60, 1.25, 1.15);
      drawCornice(tools, F, 48.05, 52.75, 16.45, 17.2, C.stone, 3, 50.4);
      drawStoop(tools, F, bayCentre(52.87, 57.68, 2, 0), 1.60, 1.25, 1.15);
      drawGableTrim(tools, F, 55.28, 12.96, 4.1, 16.45, C.stone, true);
      drawStoop(tools, F, bayCentre(57.68, 72.66, 5, 2), 2.8, 1.35, 1.40);
      drawCornice(tools, F, 57.8, 72.55, 13.8, 14.4, C.stone, 7, 65.17);
      drawStoop(tools, F, bayCentre(72.66, 80.13, 3, 0), 1.85, 1.25, 1.20);
      drawGableTrim(tools, F, 76.4, 14.77, 5.4, 20.3, C.stone, true);
      drawStoop(tools, F, bayCentre(80.13, 87.59, 3, 2), 1.85, 1.25, 1.20);
      drawGableTrim(tools, F, 83.86, 12.55, 5.4, 18.4, C.stone, true);
    },
  };

  const fSpiegelFlank: Front = {
    tag: 'w01-119',
    a: [35.34, 30.58],
    b: [40.35, 19.49],
    n: norm2(0.874, 0.486),
    ownEdge: true,
    segs: [
      houseSeg(0, 12.15, {bays: 4, doorBay: 1, wallCol: C.brick, baseCol: C.stone, baseH: 3.25, ground: 'shop', rows: [[4.2, 6.8], [7.6, 10.1], [10.9, 13.3]]}),
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.2, 11.9, 15.8, 16.5, C.stone, 5);
    },
  };

  buildAg04Ensemble(b, src, [fCanal, fSpiegelFlank]);
}
