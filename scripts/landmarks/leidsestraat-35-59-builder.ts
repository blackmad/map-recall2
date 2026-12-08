import type {BuildingTools} from './cultural-builders';
import source from './leidsestraat-35-59-footprints.json';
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
 * Leidsestraat 35-59 & Keizersgracht 508-510 shopping-street and canal-corner ensemble (13 panden).
 */
export function buildLeidsestraat3559(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fLeidse: Front = {
    tag: 'w01-322',
    a: [17.94, -25.77],
    b: [-29.10, 10.32],
    n: norm2(-0.6088, -0.7934),
    ownEdge: true,
    segs: [
      houseSeg(0, 2.79, {bays: 1, wallCol: C.charcoal, baseCol: C.charcoal, ground: 'shop', rows: [[4.2, 6.8], [7.6, 10.0], [10.8, 13.0], [13.8, 15.8]]}),
      houseSeg(2.79, 7.42, {bays: 2, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.35, ground: 'shop', rows: [[4.1, 6.7], [7.5, 9.8], [10.3, 11.4]]}),
      houseSeg(7.42, 13.61, {bays: 3, doorBay: 0, wallCol: C.stone, baseCol: C.walnut, baseH: 3.85, ground: 'shop', rows: [[4.4, 7.2], [8.1, 10.6], [11.4, 13.4]]}),
      houseSeg(13.61, 18.86, {bays: 3, doorBay: 0, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.35, ground: 'shop', rows: [[4.0, 6.4], [7.2, 9.4]]}),
      houseSeg(18.86, 23.91, {bays: 3, doorBay: 2, wallCol: C.red, baseCol: C.charcoal, baseH: 3.35, ground: 'shop', rows: [[4.1, 6.6], [7.4, 9.8], [10.5, 12.2]]}),
      houseSeg(23.91, 28.45, {bays: 2, doorBay: 1, wallCol: C.red, baseCol: C.stone, baseH: 3.35, ground: 'shop', rows: [[4.2, 6.8], [7.6, 10.0], [10.7, 12.5]]}),
      houseSeg(28.45, 32.52, {bays: 2, wallCol: C.charcoal, baseCol: C.charcoal, ground: 'shop', rows: [[4.0, 6.5], [7.3, 9.6]]}),
      houseSeg(32.52, 36.50, {bays: 2, wallCol: C.brick, baseCol: C.stone, baseH: 3.25, ground: 'shop', rows: [[4.0, 6.4], [7.2, 9.4]]}),
      houseSeg(36.50, 40.27, {bays: 2, wallCol: C.red, baseCol: C.charcoal, baseH: 3.25, ground: 'shop', rows: [[4.0, 6.5], [7.3, 9.6]]}),
      houseSeg(40.27, 45.45, {bays: 3, doorBay: 1, wallCol: C.charcoal, baseCol: C.charcoal, ground: 'shop', rows: [[4.1, 6.7], [7.5, 9.9], [10.6, 12.5]]}),
      houseSeg(45.45, 51.38, {bays: 3, doorBay: 0, wallCol: C.brick, baseCol: C.stone, baseH: 3.25, ground: 'shop', rows: [[4.0, 6.4], [7.2, 9.3]]}),
      houseSeg(51.38, 55.38, {bays: 2, wallCol: C.red, baseCol: C.charcoal, baseH: 3.25, ground: 'shop', rows: [[4.1, 6.7], [7.5, 9.9], [10.7, 12.7]]}),
      houseSeg(55.38, 59.30, {bays: 2, wallCol: C.charcoal, baseCol: C.charcoal, ground: 'shop', rows: [[4.2, 6.8], [7.6, 10.1], [10.9, 13.2], [14.0, 16.0]]}),
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.1, 2.7, 17.85, 18.45, C.stone, 2);
      drawShopFascia(tools, F, 2.9, 7.3, 3.05, C.charcoal);
      drawGableTrim(tools, F, 5.10, 12.03, 4.1, 17.0, C.stone, true);
      // #39 Paper & Tea tall timber shopfront cornice & curved dormer
      slab(tools, F.f, 10.52, 3.70, 5.9, 0.34, 0.26, C.stone, -0.04);
      for (const yB of [7.45, 10.85]) slab(tools, F.f, 10.52, yB, 5.9, 0.24, 0.20, C.stone, -0.04);
      drawCornice(tools, F, 7.55, 13.5, 14.0, 14.65, C.stone, 5, 10.52);
      slab(tools, F.f, 10.52, 14.65, 2.1, 1.85, 0.55, C.stone, -0.25);
      // #41 Paul Warmer black shopfront fascia & concrete parapet
      drawShopFascia(tools, F, 13.7, 18.75, 3.05, C.charcoal);
      drawCornice(tools, F, 13.7, 18.75, 10.55, 11.2, C.plinth, 0);
      // #43-#45 Neo-Renaissance speklagen bands & hoist beams
      for (const yS of [5.2, 8.6, 11.3]) {
        slab(tools, F.f, 21.38, yS, 4.9, 0.22, 0.12, C.stone, -0.04);
        slab(tools, F.f, 26.18, yS, 4.3, 0.22, 0.12, C.stone, -0.04);
      }
      drawCornice(tools, F, 18.95, 23.8, 12.4, 12.95, C.stone, 4, 21.38);
      drawCornice(tools, F, 24.0, 28.35, 12.75, 13.35, C.stone, 3, 26.18);
      drawCornice(tools, F, 28.55, 32.4, 11.25, 11.9, C.stone, 3);
      drawCornice(tools, F, 32.65, 36.4, 10.65, 11.35, C.stone, 3);
      drawCornice(tools, F, 36.6, 40.15, 11.65, 12.3, C.stone, 2);
      drawCornice(tools, F, 40.4, 45.35, 13.55, 14.2, C.stone, 4);
      drawGableTrim(tools, F, 48.4, 10.25, 4.7, 12.55, C.stone, true);
      drawCornice(tools, F, 51.5, 55.25, 14.3, 14.95, C.stone, 3);
      drawCornice(tools, F, 55.5, 59.2, 17.2, 17.9, C.stone, 3);
    },
  };

  const fKeizersCorner: Front = {
    tag: 'w03-44',
    a: [33.69, -12.39],
    b: [20.01, -25.78],
    n: norm2(0.6996, -0.7146),
    ownEdge: true,
    segs: [
      houseSeg(0, 9.97, {bays: 5, doorBay: 2, wallCol: C.stone, baseCol: C.stone, ground: 'shop', rows: [[4.3, 7.1], [8.0, 10.5], [11.3, 13.5]]}),
      houseSeg(9.97, 19.14, {bays: 4, doorBay: 0, wallCol: C.charcoal, baseCol: C.charcoal, ground: 'shop', rows: [[4.3, 7.1], [8.0, 10.5], [11.3, 13.6], [14.4, 16.4]]}),
    ],
    extra: (tools, F) => {
      slab(tools, F.f, 5.0, 3.75, 9.6, 0.34, 0.24, C.stone, -0.04);
      drawCornice(tools, F, 0.15, 9.85, 14.85, 15.55, C.stone, 6);
      slab(tools, F.f, 14.55, 3.65, 8.9, 0.28, 0.22, C.stone, -0.04);
      drawCornice(tools, F, 10.1, 19.0, 17.65, 18.4, C.stone, 6, 14.55);
    },
  };

  const fKerkCorner: Front = {
    tag: 'w02-232',
    a: [-29.30, 12.37],
    b: [-21.30, 20.40],
    n: norm2(-0.706, 0.708),
    ownEdge: true,
    segs: [
      houseSeg(0, 8.20, {bays: 3, doorBay: 1, wallCol: C.charcoal, baseCol: C.charcoal, ground: 'shop', rows: [[5.4, 7.8], [8.6, 11.0], [11.8, 14.0], [14.8, 16.7]]}),
    ],
    extra: (tools, F) => {
      slab(tools, F.f, 4.10, 5.05, 7.9, 0.26, 0.24, C.stone, -0.22);
      drawCornice(tools, F, 0.2, 8.1, 17.2, 17.9, C.stone, 4, undefined, -0.18);
    },
  };

  buildAg04Ensemble(b, src, [fLeidse, fKeizersCorner, fKerkCorner]);
}
