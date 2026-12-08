import type {BuildingTools} from './cultural-builders';
import source from './kerkstraat-99-131-footprints.json';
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
 * Kerkstraat 99-131 street ensemble (10 contiguous pands, including 1887 school & carriage houses).
 */
export function buildKerkstraat99131(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fKerk: Front = {
    tag: 'w01-225',
    a: [-43.83, -31.06],
    b: [17.85, 33.26],
    n: norm2(-0.7218, 0.6921),
    ownEdge: true,
    segs: [
      houseSeg(0, 22.05, {bays: 7, doorBay: 3, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.25, ground: 'shop', rows: [[4.0, 6.5], [7.3, 9.7], [10.4, 12.1]]}),
      houseSeg(22.32, 29.89, {bays: 3, doorBay: 0, wallCol: C.charcoal, baseCol: C.charcoal, ground: 'shop', rows: [[4.1, 6.6], [7.4, 9.8], [10.6, 12.4]]}),
      houseSeg(29.87, 43.04, {bays: 5, doorBay: 2, wallCol: C.red, baseCol: C.plinth, baseH: 1.35, rows: [[4.2, 6.9], [7.7, 10.3], [11.1, 13.1]]}),
      houseSeg(43.04, 51.95, {bays: 4, wallCol: C.brick, baseCol: C.stone, baseH: 3.35, ground: 'carriage', rows: [[4.2, 6.9], [7.7, 10.3], [11.1, 13.4]]}),
      houseSeg(52.54, 59.30, {bays: 3, doorBay: 1, wallCol: C.brick, baseCol: C.stone, baseH: 3.25, ground: 'shop', rows: [[4.1, 6.6], [7.4, 9.8], [10.6, 12.5]]}),
      houseSeg(59.31, 69.24, {bays: 4, wallCol: C.charcoal, baseCol: C.charcoal, ground: 'carriage', rows: [[4.0, 6.5], [7.2, 8.9]]}),
      houseSeg(69.26, 72.04, {bays: 1, doorBay: 0, wallCol: C.brick, souterrainH: 1.20, rows: [[4.8, 7.4], [8.2, 10.7], [11.5, 13.8]]}),
      {s: [72.04, 74.55], bands: [[99, C.brick]], wins: []},
      houseSeg(74.55, 83.03, {bays: 3, doorBay: 1, wallCol: C.red, souterrainH: 1.20, rows: [[4.8, 7.3], [8.1, 10.4]]}),
      houseSeg(83.51, 89.12, {bays: 2, doorBay: 0, wallCol: C.brick, baseCol: C.stone, baseH: 3.25, ground: 'shop', rows: [[4.1, 6.7], [7.5, 10.0], [10.8, 13.1]]}),
    ],
    extra: (tools, F) => {
      for (const yB of [3.3, 6.8, 10.0]) slab(tools, F.f, 11.0, yB, 21.4, 0.22, 0.16, C.plinth, -0.04);
      drawCornice(tools, F, 0.15, 21.9, 12.35, 12.9, C.plinth, 0);
      drawCornice(tools, F, 22.4, 29.8, 12.9, 13.5, C.plinth, 0);
      // #109-111 historic school cornice & stone lintel band (recessed -0.23 m behind F)
      slab(tools, F.f, 36.45, 7.2, 12.8, 0.24, 0.24, C.stone, -0.25);
      drawCornice(tools, F, 30.0, 42.9, 13.4, 13.95, C.stone, 6, undefined, -0.23);
      // #113-115 carriage warehouse cornice & hoist beam
      drawCornice(tools, F, 43.15, 51.85, 15.35, 16.05, C.stone, 5, 47.5);
      drawCornice(tools, F, 52.60, 54.62, 13.0, 13.6, C.stone, 2);
      drawCornice(tools, F, 59.4, 69.1, 8.75, 9.22, C.stone, 5);
      drawStoop(tools, F, bayCentre(69.26, 72.04, 1, 0), 1.45, 1.15, 0.85);
      drawCornice(tools, F, 69.35, 71.95, 14.8, 15.4, C.stone, 2);
      drawStoop(tools, F, bayCentre(74.55, 83.03, 3, 1), 1.70, 1.15, 0.90);
      drawCornice(tools, F, 74.65, 82.9, 11.0, 11.55, C.stone, 5);
      drawCornice(tools, F, 83.6, 89.0, 14.45, 15.05, C.stone, 3);
    },
  };

  buildAg04Ensemble(b, src, [fKerk]);
}
