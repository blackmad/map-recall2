import type {BuildingTools} from './cultural-builders';
import source from './keizersgracht-540-564-footprints.json';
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
 * Keizersgracht 540-564 canal ensemble (12 contiguous pands west of Keizersgrachtkerk).
 */
export function buildKeizersgracht540564(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fCanal: Front = {
    tag: 'w01-43',
    a: [40.16, 19.98],
    b: [-14.55, -31.81],
    n: norm2(0.6874, -0.7262),
    ownEdge: true,
    segs: [
      houseSeg(0, 7.48, {bays: 3, doorBay: 2, wallCol: C.brick, souterrainH: 1.35, rows: [[5.2, 7.9], [8.7, 11.2], [12.0, 14.0]]}),
      houseSeg(7.48, 22.36, {bays: 5, doorBay: 2, wallCol: C.brick, souterrainH: 1.45, rows: [[5.3, 8.1], [8.9, 11.4], [12.1, 13.7]]}),
      houseSeg(22.36, 29.71, {bays: 3, doorBay: 0, wallCol: C.charcoal, baseCol: C.stone, souterrainH: 1.45, rows: [[5.3, 8.1], [8.9, 11.5], [12.3, 14.6]]}),
      houseSeg(29.71, 34.66, {bays: 2, doorBay: 1, wallCol: C.brick, souterrainH: 1.35, rows: [[5.1, 7.7], [8.5, 10.9]]}),
      houseSeg(34.66, 39.44, {bays: 2, doorBay: 0, wallCol: C.red, souterrainH: 1.35, rows: [[5.1, 7.7], [8.5, 10.9]]}),
      houseSeg(39.44, 44.54, {bays: 3, doorBay: 1, wallCol: C.brick, souterrainH: 1.35, rows: [[5.1, 7.7], [8.5, 10.9]]}),
      houseSeg(45.10, 49.34, {bays: 2, doorBay: 0, wallCol: C.charcoal, souterrainH: 1.35, rows: [[5.1, 7.7], [8.5, 10.9], [11.7, 13.6]]}),
      houseSeg(49.34, 54.39, {bays: 2, doorBay: 1, wallCol: C.brick, souterrainH: 1.35, rows: [[5.0, 7.5], [8.1, 9.8]]}),
      houseSeg(54.39, 59.32, {bays: 2, doorBay: 0, wallCol: C.brick, souterrainH: 1.35, rows: [[5.0, 7.5], [8.1, 9.7]]}),
      houseSeg(59.32, 65.10, {bays: 3, doorBay: 2, wallCol: C.red, souterrainH: 1.35, rows: [[5.0, 7.5], [8.1, 9.7]]}),
      houseSeg(65.10, 70.88, {bays: 3, doorBay: 0, wallCol: C.brick, souterrainH: 1.35, rows: [[5.0, 7.6], [8.3, 10.6]]}),
      houseSeg(70.88, 75.34, {bays: 2, doorBay: 1, wallCol: C.charcoal, baseCol: C.stone, souterrainH: 1.35, rows: [[5.1, 7.7], [8.5, 10.9], [11.7, 13.8]]}),
    ],
    extra: (tools, F) => {
      drawStoop(tools, F, bayCentre(0, 7.48, 3, 2), 1.80, 1.25, 1.15);
      drawGableTrim(tools, F, 3.74, 14.45, 5.4, 17.5, C.stone, true);
      // #560-562 wide canal mansion double stoop & cornice
      drawStoop(tools, F, 14.92, 3.1, 1.35, 1.45);
      drawCornice(tools, F, 7.6, 22.25, 13.75, 14.3, C.stone, 7, 14.92);
      drawStoop(tools, F, bayCentre(22.36, 29.71, 3, 0), 1.85, 1.35, 1.20);
      drawCornice(tools, F, 22.45, 29.6, 17.4, 18.15, C.stone, 5, 26.0);
      drawStoop(tools, F, bayCentre(29.71, 34.66, 2, 1), 1.60, 1.25, 1.15);
      drawGableTrim(tools, F, 32.18, 13.30, 4.1, 17.55, C.stone, true);
      drawStoop(tools, F, bayCentre(34.66, 39.44, 2, 0), 1.60, 1.25, 1.15);
      drawGableTrim(tools, F, 37.05, 13.31, 4.0, 17.8, C.stone, true);
      drawStoop(tools, F, bayCentre(39.44, 44.54, 3, 1), 1.70, 1.25, 1.15);
      drawCornice(tools, F, 39.55, 44.45, 13.0, 13.58, C.stone, 4, 42.0);
      drawStoop(tools, F, bayCentre(45.10, 49.34, 2, 0), 1.55, 1.25, 1.15);
      drawCornice(tools, F, 45.2, 49.25, 14.75, 15.45, C.stone, 3);
      drawStoop(tools, F, bayCentre(49.34, 54.39, 2, 1), 1.60, 1.25, 1.15);
      drawCornice(tools, F, 49.45, 54.3, 9.85, 10.4, C.stone, 3);
      drawStoop(tools, F, bayCentre(54.39, 59.32, 2, 0), 1.60, 1.25, 1.15);
      drawGableTrim(tools, F, 56.85, 10.20, 4.0, 14.9, C.stone, true);
      drawStoop(tools, F, bayCentre(59.32, 65.10, 3, 2), 1.70, 1.25, 1.15);
      drawCornice(tools, F, 59.4, 65.0, 9.6, 10.15, C.stone, 4);
      drawStoop(tools, F, bayCentre(65.10, 70.88, 3, 0), 1.70, 1.25, 1.15);
      drawCornice(tools, F, 65.2, 70.8, 13.1, 13.8, C.stone, 4);
      drawStoop(tools, F, bayCentre(70.88, 75.34, 2, 1), 1.55, 1.25, 1.15);
      drawCornice(tools, F, 71.0, 75.25, 15.0, 15.75, C.stone, 3);
    },
  };

  buildAg04Ensemble(b, src, [fCanal]);
}
