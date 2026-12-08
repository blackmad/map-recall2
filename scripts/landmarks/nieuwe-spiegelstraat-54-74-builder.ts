import type {BuildingTools} from './cultural-builders';
import source from './nieuwe-spiegelstraat-54-74-footprints.json';
import {
  buildAg04Ensemble,
  C,
  drawCornice,
  drawGableTrim,
  drawShopFascia,
  houseSeg,
  norm2,
  prepareEnsembleShell,
  type Front,
  type MultiPandSrc,
} from './ag04-south-kit';

/**
 * Nieuwe Spiegelstraat 54-74 & Kerkstraat 144 antiques row (13 contiguous pands to Prinsengracht/Spiegelgracht).
 */
export function buildNieuweSpiegelstraat5474(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fSpiegel: Front = {
    tag: 'w02-119',
    a: [-5.27, 28.26],
    b: [17.44, -12.56],
    n: norm2(0.8739, 0.4862),
    ownEdge: true,
    segs: [
      houseSeg(0, 4.19, {bays: 2, doorBay: 0, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.25, ground: 'shop', rows: [[4.0, 6.5]]}),
      houseSeg(4.19, 8.34, {bays: 2, doorBay: 1, wallCol: C.red, baseCol: C.stone, baseH: 3.25, ground: 'shop', rows: [[4.0, 6.5]]}),
      houseSeg(8.34, 12.59, {bays: 2, doorBay: 0, wallCol: C.charcoal, baseCol: C.walnut, baseH: 3.25, ground: 'shop', rows: [[4.0, 6.5], [7.3, 9.5]]}),
      houseSeg(12.59, 16.85, {bays: 2, doorBay: 1, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.25, ground: 'shop', rows: [[4.0, 6.5], [7.3, 9.6]]}),
      houseSeg(16.85, 21.12, {bays: 2, doorBay: 0, wallCol: C.brick, baseCol: C.stone, baseH: 3.25, ground: 'shop', rows: [[4.0, 6.4]]}),
      houseSeg(21.12, 25.31, {bays: 2, doorBay: 1, wallCol: C.charcoal, baseCol: C.charcoal, ground: 'shop', rows: [[4.0, 6.4]]}),
      houseSeg(26.00, 29.30, {bays: 2, doorBay: 0, wallCol: C.brick, baseCol: C.walnut, baseH: 3.15, ground: 'shop', rows: [[3.9, 6.1]]}),
      houseSeg(29.30, 33.09, {bays: 2, doorBay: 1, wallCol: C.red, baseCol: C.stone, baseH: 3.15, ground: 'shop', rows: [[3.9, 5.9]]}),
      houseSeg(33.09, 42.40, {bays: 4, doorBay: 2, wallCol: C.charcoal, baseCol: C.stone, baseH: 3.35, ground: 'shop', rows: [[4.0, 6.6], [7.4, 9.8]]}),
      houseSeg(42.40, 46.72, {bays: 2, doorBay: 0, wallCol: C.charcoal, baseCol: C.charcoal, ground: 'shop', rows: [[4.1, 6.7], [7.5, 10.0], [10.8, 12.6]]}),
    ],
    extra: (tools, F) => {
      drawShopFascia(tools, F, 0.1, 4.1, 3.0, C.charcoal);
      drawCornice(tools, F, 0.1, 4.1, 8.3, 8.9, C.stone, 3);
      drawCornice(tools, F, 4.3, 8.25, 8.35, 8.98, C.stone, 3);
      drawShopFascia(tools, F, 8.45, 12.5, 3.05, C.walnut, C.dark);
      drawCornice(tools, F, 8.45, 12.5, 10.4, 11.0, C.stone, 3);
      drawGableTrim(tools, F, 14.72, 10.70, 3.7, 14.55, C.stone, true);
      drawGableTrim(tools, F, 18.98, 7.85, 3.7, 11.4, C.stone, true);
      drawGableTrim(tools, F, 23.22, 7.87, 3.6, 11.4, C.stone, true);
      drawGableTrim(tools, F, 27.65, 6.86, 2.9, 9.85, C.stone, false);
      drawGableTrim(tools, F, 31.2, 6.50, 3.3, 9.75, C.stone, true);
      drawShopFascia(tools, F, 33.2, 42.3, 3.1, C.stone);
      drawCornice(tools, F, 33.2, 42.3, 10.85, 11.5, C.stone, 6);
      drawCornice(tools, F, 42.5, 46.6, 12.85, 13.45, C.stone, 3);
    },
  };

  const fKerkCorner: Front = {
    tag: 'w01-46',
    a: [17.28, -13.69],
    b: [4.24, -26.93],
    n: norm2(0.7124, -0.7018),
    ownEdge: true,
    segs: [
      houseSeg(0, 18.58, {bays: 6, doorBay: 2, wallCol: C.brick, baseCol: C.walnut, baseH: 3.25, ground: 'shop', rows: [[4.0, 6.6], [7.4, 9.8]]}),
    ],
    extra: (tools, F) => {
      drawShopFascia(tools, F, 0.2, 18.3, 3.05, C.walnut);
      drawCornice(tools, F, 0.2, 18.3, 11.4, 12.0, C.stone, 7);
    },
  };

  buildAg04Ensemble(b, src, [fSpiegel, fKerkCorner]);
}
