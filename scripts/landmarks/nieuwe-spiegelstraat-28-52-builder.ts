import type {BuildingTools} from './cultural-builders';
import source from './nieuwe-spiegelstraat-28-52-footprints.json';
import {
  buildAg04Ensemble,
  C,
  drawCornice,
  drawGableTrim,
  drawShopFascia,
  houseSeg,
  norm2,
  prepareEnsembleShell,
  slab,
  type Front,
  type MultiPandSrc,
} from './ag04-south-kit';

/**
 * Nieuwe Spiegelstraat 28-52 & Kerkstraat 153 corner antiques/gallery row (10 contiguous pands).
 */
export function buildNieuweSpiegelstraat2852(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fSpiegel: Front = {
    tag: 'w01-119',
    a: [-5.47, 24.39],
    b: [25.00, -30.41],
    n: norm2(0.8740, 0.4860),
    ownEdge: true,
    segs: [
      houseSeg(-0.4, 2.94, {bays: 1, wallCol: C.charcoal, baseCol: C.charcoal, ground: 'shop', rows: [[4.0, 6.6], [7.4, 9.8], [10.6, 12.7]]}),
      houseSeg(3.14, 6.92, {bays: 2, wallCol: C.stone, baseCol: C.charcoal, baseH: 3.25, ground: 'shop', rows: [[4.0, 6.4], [7.2, 9.4]]}),
      houseSeg(6.92, 11.06, {bays: 2, wallCol: C.charcoal, baseCol: C.charcoal, ground: 'shop', rows: [[4.1, 6.7], [7.5, 9.9], [10.7, 12.4]]}),
      houseSeg(11.56, 15.05, {bays: 2, wallCol: C.brick, baseCol: C.stone, baseH: 3.25, ground: 'shop', rows: [[4.0, 6.5], [7.3, 9.6]]}),
      houseSeg(15.05, 22.55, {bays: 3, doorBay: 0, wallCol: C.brick, baseCol: C.stone, baseH: 3.35, ground: 'shop', rows: [[4.1, 6.7], [7.5, 9.9]]}),
      houseSeg(22.55, 30.65, {bays: 4, doorBay: 1, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.25, ground: 'shop', rows: [[4.0, 6.4], [7.2, 8.8]]}),
      houseSeg(30.65, 42.97, {bays: 5, doorBay: 2, wallCol: C.charcoal, baseCol: C.charcoal, ground: 'shop', rows: [[4.1, 6.7], [7.5, 9.9], [10.7, 12.8]]}),
      houseSeg(42.97, 49.48, {bays: 3, doorBay: 0, wallCol: C.brick, baseCol: C.walnut, baseH: 3.35, ground: 'shop', rows: [[4.1, 6.7], [7.5, 9.9]]}),
      houseSeg(49.48, 56.09, {bays: 3, doorBay: 2, wallCol: C.red, baseCol: C.stone, baseH: 3.25, ground: 'shop', rows: [[4.0, 6.4], [7.2, 9.3]]}),
      houseSeg(56.09, 62.70, {bays: 3, doorBay: 0, wallCol: C.charcoal, baseCol: C.charcoal, ground: 'shop', rows: [[4.0, 6.4]]}),
    ],
    extra: (tools, F) => {
      for (const yB of [3.4, 7.05, 10.25]) slab(tools, F.f, 1.25, yB, 3.0, 0.24, 0.14, C.stone, -0.04);
      drawCornice(tools, F, 0.0, 2.85, 13.8, 14.45, C.stone, 2);
      drawShopFascia(tools, F, 3.25, 6.8, 3.05, C.charcoal, C.dark);
      drawCornice(tools, F, 3.25, 6.8, 10.4, 10.95, C.stone, 3);
      drawCornice(tools, F, 7.0, 11.0, 12.35, 12.88, C.stone, 3, 9.0);
      drawShopFascia(tools, F, 11.65, 14.95, 3.05, C.stone);
      drawCornice(tools, F, 11.65, 14.95, 11.4, 12.05, C.stone, 3);
      // #42 gallery cream fascia
      drawShopFascia(tools, F, 15.15, 22.45, 3.05, C.stone);
      drawCornice(tools, F, 15.15, 22.45, 12.4, 13.1, C.stone, 5);
      // #34-40 neck gable & cornice
      drawShopFascia(tools, F, 22.65, 42.8, 3.05, C.charcoal);
      drawGableTrim(tools, F, 26.6, 9.25, 4.1, 12.6, C.stone, true);
      drawCornice(tools, F, 30.8, 42.8, 13.0, 13.65, C.stone, 6, 36.8);
      // #32 walnut antique shopfront & #30 red brick
      drawShopFascia(tools, F, 43.1, 49.35, 3.1, C.walnut, C.dark);
      drawCornice(tools, F, 43.1, 49.35, 12.8, 13.5, C.stone, 4);
      drawCornice(tools, F, 49.6, 55.95, 10.4, 11.05, C.stone, 4);
      drawCornice(tools, F, 56.2, 62.6, 7.8, 8.4, C.stone, 4);
    },
  };

  const fKerkCorner: Front = {
    tag: 'w04-226',
    a: [-15.74, 15.73],
    b: [-7.27, 24.46],
    n: norm2(-0.7175, 0.6966),
    ownEdge: true,
    segs: [
      houseSeg(0, 3.26, {bays: 2, doorBay: 1, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.25, ground: 'shop', rows: [[4.0, 6.5], [7.3, 9.6]]}),
      houseSeg(4.56, 12.17, {bays: 3, doorBay: 0, wallCol: C.charcoal, baseCol: C.charcoal, ground: 'shop', rows: [[4.1, 6.8], [7.6, 10.1]]}),
    ],
    extra: (tools, F) => {
      // KS153 gable wing projecting white bay frames & spout gable
      slab(tools, F.f, 1.63, 6.9, 2.8, 0.24, 0.28, C.stone, -0.04);
      slab(tools, F.f, 1.63, 9.8, 2.8, 0.24, 0.28, C.stone, -0.04);
      drawGableTrim(tools, F, 1.63, 10.48, 2.8, 13.6, C.stone, false);
      // Corner keystone bands, Stach canopy & central gable dormer
      for (const yB of [3.4, 7.1, 10.5]) slab(tools, F.f, 8.36, yB, 7.3, 0.26, 0.14, C.stone, -0.04);
      drawShopFascia(tools, F, 8.2, 12.0, 2.95, C.stone, C.dark);
      drawCornice(tools, F, 4.65, 12.05, 11.55, 12.2, C.stone, 5, 8.36);
      slab(tools, F.f, 8.36, 12.2, 1.85, 2.1, 0.55, C.stone, -0.25);
    },
  };

  buildAg04Ensemble(b, src, [fSpiegel, fKerkCorner]);
}
