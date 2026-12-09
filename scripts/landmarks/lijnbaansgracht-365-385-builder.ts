import type {BuildingTools} from './cultural-builders';
import source from './lijnbaansgracht-365-385-footprints.json';
import {
  buildAh03Ensemble,
  C,
  DOOR,
  drawCornice,
  drawShopFascia,
  drawSpeklagen,
  houseSeg,
  norm2,
  prepareEnsembleShell,
  SASH,
  SHOP,
  slab,
  type Front,
  type MultiPandSrc,
} from './ah03-se-kit';

/**
 * Lijnbaansgracht 365-385 & Fokke Simonszstraat 76-88 ensemble (12 contiguous pands).
 */
export function buildLijnbaansgracht365385(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Fokke Simonszstraat north-side frontage (E->W from #88 at s=0 to #365-370 wing at s=82.99)
  const fFokke: Front = {
    tag: 'w04-9',
    a: [67.87, -2.07],
    b: [-14.18, -14.49],
    n: norm2(0.15, -0.99),
    ownEdge: true,
    segs: [
      // FS #88 2006 apartment block (pand 8, s 0..26.65, yt=15.3): regular bays with dark French balconies
      houseSeg(0, 26.65, {
        bays: 9,
        doorBay: 4,
        wallCol: C.brick,
        baseCol: C.charcoal,
        baseH: 3.15,
        ground: 'door',
        rows: [[3.75, 6.05], [6.65, 8.95], [9.55, 11.75], [12.35, 14.35]],
        winW: 1.55,
      }),
      // FS #84-86 (pand 6, s 26.65..33.58, yt=14.4)
      houseSeg(26.65, 33.58, {bays: 3, doorBay: 1, wallCol: C.red, baseCol: C.charcoal, baseH: 3.30, ground: 'shop', rows: [[4.05, 6.55], [7.35, 9.65], [10.45, 12.65]]}),
      // FS #80-82 (pand 5, s 33.58..40.63, yt=14.5)
      houseSeg(33.58, 40.63, {bays: 3, doorBay: 0, wallCol: C.brick, baseCol: C.stone, baseH: 3.30, ground: 'shop', rows: [[4.05, 6.55], [7.35, 9.65], [10.45, 12.65]]}),
      // FS #78 (pand 4, s 40.63..47.43, yt=15.4)
      houseSeg(40.63, 47.43, {bays: 3, doorBay: 2, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.30, ground: 'shop', rows: [[4.15, 6.75], [7.55, 9.95], [10.75, 13.05]]}),
      // FS #76A (pand 3, split at 49.48, s 47.43..49.48 & 49.48..51.51)
      houseSeg(47.43, 49.48, {bays: 1, doorBay: 0, wallCol: C.red, baseCol: C.stone, baseH: 3.30, ground: 'door', rows: [[4.15, 6.75], [7.55, 9.95], [10.75, 12.95]], winW: 1.05}),
      houseSeg(49.48, 51.51, {bays: 1, doorBay: 99, wallCol: C.red, baseCol: C.stone, baseH: 3.30, ground: 'shop', rows: [[4.15, 6.75], [7.55, 9.95], [10.75, 12.95]], winW: 1.05}),
      // FS #76 (pand 1, s 51.51..55.62, yt=15.1)
      houseSeg(51.51, 55.62, {bays: 2, doorBay: 0, wallCol: C.red, baseCol: C.charcoal, baseH: 3.30, ground: 'shop', rows: [[4.15, 6.75], [7.55, 9.95], [10.75, 12.95]]}),
      // LG #365-370 north loft wing (pand 0, s 56.90..82.99, yt=13.0)
      houseSeg(56.90, 82.99, {
        bays: 8,
        doorBay: 2,
        wallCol: C.charcoal,
        baseCol: C.charcoal,
        baseH: 3.45,
        ground: 'shop',
        rows: [[4.05, 6.65], [7.25, 9.65], [10.25, 12.25]],
        winW: 2.05,
      }),
    ],
    extra: (tools, F) => {
      // French balcony timber/bronze rails on FS #88 (bays 0..8)
      for (let k = 0; k < 9; k++) {
        const sb = 1.48 + (26.65 - 2.96) * ((k + 0.5) / 9);
        for (const y of [3.75, 6.65, 9.55, 12.35]) {
          slab(tools, F.f, sb, y, 1.75, 0.85, 0.16, C.walnut, 0.0);
        }
      }
      drawCornice(tools, F, 0.10, 26.55, 14.80, 15.25, C.plinth, 12, 13.32);
      drawCornice(tools, F, 26.72, 40.55, 13.85, 14.40, C.stone, 7, 33.63);
      drawCornice(tools, F, 40.70, 55.55, 14.45, 15.05, C.stone, 7, 48.12);
      // Horizontal steel lintel bands on #365-370 north loft wing
      drawSpeklagen(tools, F, 57.00, 82.90, [3.65, 6.95, 9.95, 12.65], C.plinth, 0.18);
    },
  };

  // Lijnbaansgracht south canal frontage (W->E from #365 at s=0 to #385 at s=84.95)
  const fLijnbaans: Front = {
    tag: 'w01-186',
    a: [-17.03, 8.03],
    b: [68.0, 17.1],
    n: norm2(-9.07, 85.03),
    ownEdge: true,
    segs: [
      // #365-370 canal front (pand 0, split at 11.31, s 0..11.31 & 11.31..27.30)
      houseSeg(0, 11.31, {bays: 3, doorBay: 1, wallCol: C.charcoal, baseCol: C.charcoal, baseH: 3.55, ground: 'shop', rows: [[4.15, 6.85], [7.45, 9.95], [10.55, 12.85]], winW: 2.25}),
      houseSeg(11.31, 27.30, {bays: 5, doorBay: 2, wallCol: C.charcoal, baseCol: C.charcoal, baseH: 3.55, ground: 'shop', rows: [[4.15, 6.85], [7.45, 9.85], [10.45, 12.65]], winW: 2.15}),
      // #373 (pand 2, s 27.47..36.04, yt=14.0): 1996 red brick with concrete bands
      houseSeg(27.47, 36.04, {bays: 3, doorBay: 0, wallCol: C.red, baseCol: C.plinth, baseH: 3.30, ground: 'shop', rows: [[4.05, 6.55], [7.25, 9.55], [10.25, 12.45]], winW: 1.75}),
      // #375 (pand 4, s 36.04..42.48, yt=9.9)
      houseSeg(36.04, 42.48, {bays: 3, doorBay: 1, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.30, ground: 'shop', rows: [[4.05, 6.45], [7.15, 9.15]]}),
      // #377-381 (pand 7, splits at 44.71, 47.41, 54.59, 55.53, 69.84; 55.53..69.84 has off=-0.33)
      {
        s: [43.73, 69.84],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 46.06, w: 1.55, y: [0.35, 2.85], o: SHOP(2)},
          {s: 46.06, w: 1.35, y: [4.15, 6.75], o: SASH(2)},
          {s: 46.06, w: 1.35, y: [7.45, 9.85], o: SASH(2)},
          {s: 46.06, w: 1.25, y: [10.45, 12.35], o: SASH(2)},
          {s: 49.40, w: 1.85, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 52.70, w: 1.85, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...[49.40, 52.70].flatMap(s => [
            {s, w: 1.45, y: [4.15, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.45, y: [7.45, 9.85] as [number, number], o: SASH(2)},
          ]),
          // Eastern 14.3m bay (55.53..69.84, yt=12.0)
          ...[58.0, 61.5, 64.9, 68.0].flatMap((s, idx) => [
            {s, w: idx % 2 === 0 ? 1.95 : 1.05, y: [0.25, 2.85] as [number, number], o: idx % 2 === 0 ? DOOR(C.dark) : SHOP(1)},
            {s, w: 1.55, y: [4.15, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.55, y: [7.45, 9.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #382 (pand 9, split at 72.89, s 69.84..72.89 & 72.89..75.15, off=-0.33)
      houseSeg(69.84, 72.89, {bays: 1, doorBay: 0, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.35, ground: 'door', rows: [[4.15, 6.75], [7.55, 9.95], [10.75, 13.05]], winW: 1.25}),
      houseSeg(72.89, 75.15, {bays: 1, doorBay: 99, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.35, ground: 'shop', rows: [[4.15, 6.75], [7.55, 9.95], [10.75, 13.05]], winW: 1.15}),
      // #384 (pand 10, split at 76.75, s 75.15..78.98, off=-0.37)
      houseSeg(75.15, 76.75, {bays: 1, doorBay: 0, wallCol: C.red, baseCol: C.stone, baseH: 3.35, ground: 'door', rows: [[4.15, 6.75], [7.55, 9.85]], winW: 0.85}),
      houseSeg(76.75, 78.98, {bays: 1, doorBay: 99, wallCol: C.red, baseCol: C.stone, baseH: 3.35, ground: 'shop', rows: [[4.15, 6.75], [7.55, 9.85]], winW: 1.05}),
      // #385 (pand 11, s 78.98..80.40 yt=8.9 + 80.40..84.95 yt=11.7, off=-0.43)
      houseSeg(80.40, 82.84, {bays: 1, doorBay: 0, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.35, ground: 'door', rows: [[4.15, 6.75], [7.55, 9.85]], winW: 1.15}),
    ],
    extra: (tools, F) => {
      // #365-370 industrial concrete bands + roofline
      drawSpeklagen(tools, F, 0.15, 11.25, [3.75, 7.15, 10.15], C.plinth, 0.18, 0.06);
      drawSpeklagen(tools, F, 11.35, 27.20, [3.75, 7.15, 10.15], C.plinth, 0.18, 0.17);
      drawCornice(tools, F, 0.15, 27.20, 13.00, 13.45, C.plinth, 0, undefined, 0.12);
      // #373 concrete slabs (p=2 stands at off=+0.24)
      drawSpeklagen(tools, F, 27.55, 35.95, [3.65, 6.85, 9.85, 13.25], C.plinth, 0.18, 0.24);
      // #377-385 white ground lintel bands over garages & eaves cornices (exact n -> near off=0)
      drawShopFascia(tools, F, 47.60, 54.50, 3.35, C.stone, undefined, 0.03);
      drawShopFascia(tools, F, 55.60, 69.75, 3.35, C.stone, undefined, -0.05);
      drawCornice(tools, F, 55.60, 69.75, 11.20, 11.75, C.stone, 8, 62.67, -0.05);
      drawCornice(tools, F, 69.90, 75.05, 14.80, 15.35, C.stone, 3, 72.47, -0.02);
      drawCornice(tools, F, 75.20, 78.90, 11.00, 11.50, C.stone, 3, 77.05, -0.04);
      drawCornice(tools, F, 80.45, 84.85, 11.00, 11.50, C.stone, 3, 82.65, -0.07);
    },
  };

  buildAh03Ensemble(b, src, [fFokke, fLijnbaans], {
    wall: C.brick,
    wallFor: w => (w.cx < -10 ? C.charcoal : C.brick),
  });
}
