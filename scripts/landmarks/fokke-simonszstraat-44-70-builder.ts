import type {BuildingTools} from './cultural-builders';
import source from './fokke-simonszstraat-44-70-footprints.json';
import {
  bayCentre,
  buildAh03Ensemble,
  C,
  DOOR,
  drawBoxDormer,
  drawCornice,
  drawGableTrim,
  drawShopFascia,
  drawSpeklagen,
  drawStoop,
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
 * Fokke Simonszstraat 44-70 & Lijnbaansgracht 340-364 ensemble (10 contiguous pands, RM 3662).
 */
export function buildFokkeSimonszstraat4470(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Fokke Simonszstraat south frontage (E->W along the 72m modern SportCity housing block)
  const fFokke: Front = {
    tag: 'w01-8',
    a: [69.01, -14.43],
    b: [-2.37, -24.64],
    n: norm2(0.14, -0.99),
    ownEdge: true,
    segs: [
      {
        s: [0, 72.10],
        bands: [[3.65, C.plinth], [99, C.brick]],
        wins: [
          // Ground floor continuous glazed SportCity & entrance bays
          ...Array.from({length: 12}, (_, k) => {
            const s = 3.0 + k * 6.0;
            return k % 4 === 1
              ? {s, w: 2.20, y: [0.20, 3.15] as [number, number], o: DOOR(C.dark)}
              : {s, w: 4.80, y: [0.35, 3.15] as [number, number], o: SHOP(4)};
          }),
          // 3 upper storeys (22 regular bays)
          ...Array.from({length: 22}, (_, k) => {
            const s = 2.2 + k * 3.18;
            return [
              {s, w: 1.55, y: [4.25, 6.45] as [number, number], o: SASH(2)},
              {s, w: 1.55, y: [7.05, 9.25] as [number, number], o: SASH(2)},
              {s, w: 1.55, y: [9.85, 11.75] as [number, number], o: SASH(2)},
            ];
          }).flat(),
        ],
      },
    ],
    extra: (tools, F) => {
      // Continuous concrete lintel band & roof parapet fascia
      drawCornice(tools, F, 0.2, 71.9, 3.35, 3.72, C.stone, 0);
      drawCornice(tools, F, 0.2, 71.9, 11.90, 12.35, C.stone, 0);
      // 4 stacks of projecting balconies across the 72m block (w01-8.jpg)
      for (const sb of [10.0, 27.5, 45.0, 62.5]) {
        for (const yb of [3.95, 6.75, 9.55]) {
          slab(tools, F.f, sb, yb, 7.2, 0.16, 1.35, C.stone, 0.0);
          slab(tools, F.f, sb, yb + 0.16, 7.2, 0.85, 0.08, C.walnut, 1.25);
        }
      }
    },
  };

  // Lijnbaansgracht north frontage (W->E from #340 at s=0 to #364 at s=71.55)
  const fLijnbaans: Front = {
    tag: 'w02-186',
    a: [-5.01, 1.01],
    b: [66.19, 8.13],
    n: norm2(-0.10, 0.99),
    ownEdge: true,
    segs: [
      // LG 340-341 (pand 0, s 0..9.51, step=10.1, RM 3662 neck gable): split at 3.98..5.92
      houseSeg(0, 3.98, {bays: 2, doorBay: 0, wallCol: C.brick, souterrainH: 1.15, rows: [[4.35, 6.75], [7.45, 9.55]]}),
      {s: [3.98, 5.92], bands: [[1.15, C.plinth], [99, C.brick]], wins: [{s: 4.95, w: 1.10, y: [4.35, 6.75], o: SASH(2)}, {s: 4.95, w: 1.10, y: [7.45, 9.55], o: SASH(2)}]},
      houseSeg(5.92, 9.51, {bays: 2, doorBay: 1, wallCol: C.brick, souterrainH: 1.15, rows: [[4.35, 6.75], [7.45, 9.55]]}),
      // LG 343 (pand 2, s 9.51..17.40, yt=15.3): modern brown-brick return
      houseSeg(9.51, 17.40, {bays: 3, doorBay: 0, wallCol: C.brick, baseCol: C.stone, baseH: 3.45, ground: 'shop', rows: [[4.25, 6.55], [7.35, 9.65], [10.45, 12.65], [13.25, 14.85]]}),
      // LG 344 (pand 1, s 17.40..23.27, split at 20.03/21.63): dark charcoal with stone lintels
      {
        s: [17.40, 23.27],
        bands: [[3.45, C.stone], [99, C.charcoal]],
        wins: [
          {s: 18.70, w: 1.95, y: [0.35, 2.95], o: SHOP(2)},
          {s: 20.83, w: 1.05, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 22.45, w: 1.15, y: [0.35, 2.95], o: SHOP(1)},
          ...[18.70, 20.83, 22.45].flatMap((s, idx) => [
            {s, w: idx === 0 ? 1.35 : 1.05, y: [4.25, 6.65] as [number, number], o: SASH(2)},
            {s, w: idx === 0 ? 1.35 : 1.05, y: [7.45, 9.75] as [number, number], o: SASH(2)},
            {s, w: idx === 0 ? 1.35 : 1.05, y: [10.55, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // LG 345 (pand 3, s 23.26..29.08, yt=14.0): matching dark charcoal with stone lintels
      houseSeg(23.26, 29.08, {bays: 3, doorBay: 0, wallCol: C.charcoal, baseCol: C.stone, baseH: 3.45, ground: 'shop', rows: [[4.25, 6.65], [7.45, 9.75], [10.55, 12.65]]}),
      // LG 346 (pand 4, s 29.08..33.55, yt=12.5): narrow dark charcoal 2-bay cornice house
      houseSeg(29.08, 33.55, {bays: 2, doorBay: 0, wallCol: C.charcoal, baseCol: C.charcoal, baseH: 3.25, ground: 'residential', rows: [[3.95, 6.35], [7.15, 9.35]]}),
      // LG 347 & 348 (pands 5 & 7, s 33.55..42.77, step=11.6..13.5): twin blue-grey bell/spout gables over red brick ground
      {
        s: [33.55, 38.13],
        bands: [[3.25, C.red], [99, 'blue']],
        wins: [
          {s: 34.15, w: 0.70, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 36.42, w: 1.95, y: [0.45, 2.75], o: SASH(3)},
          ...[36.42].flatMap(s => [
            {s, w: 1.85, y: [4.15, 6.55] as [number, number], o: SASH(3)},
            {s, w: 1.85, y: [7.35, 9.55] as [number, number], o: SASH(3)},
          ]),
        ],
      },
      {
        s: [38.12, 42.77],
        bands: [[3.25, C.red], [99, 'blue']],
        wins: [
          {s: 41.02, w: 1.95, y: [0.45, 2.75], o: SASH(3)},
          {s: 41.02, w: 1.85, y: [4.15, 6.55], o: SASH(3)},
          {s: 41.02, w: 1.85, y: [7.35, 9.55], o: SASH(3)},
        ],
      },
      // LG 349-351 (pand 6, s 42.80..60.98, yt=15.3): buff-brick wing with balconies
      houseSeg(42.80, 60.98, {bays: 6, doorBay: 2, wallCol: C.brick, baseCol: C.plinth, baseH: 3.55, ground: 'shop', rows: [[4.35, 6.75], [7.55, 9.85], [10.65, 12.85]]}),
      // LG 363 & 364 (pands 8 & 9, s 61.03..71.55, step=11.5..12.2)
      houseSeg(61.03, 66.09, {bays: 2, doorBay: 0, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.25, ground: 'shop', rows: [[4.15, 6.65], [7.45, 9.75]]}),
      houseSeg(66.09, 71.55, {bays: 2, doorBay: 1, wallCol: C.red, baseCol: C.charcoal, baseH: 3.25, ground: 'shop', rows: [[4.15, 6.65], [7.45, 9.75]]}),
    ],
    extra: (tools, F) => {
      // LG 340-341 stoops & RM 3662 neck gable
      drawStoop(tools, F, 1.4, 1.5, 1.05, 0.9);
      drawGableTrim(tools, F, 4.95, 10.2, 4.2, 13.8, C.stone, true);
      // LG 343 cornice
      drawCornice(tools, F, 9.6, 17.3, 14.45, 15.00, C.stone, 0);
      // LG 344-345 speklagen & deep eaves cornices
      drawSpeklagen(tools, F, 17.5, 29.0, [6.95, 10.05, 13.05], C.stone, 0.16);
      drawCornice(tools, F, 17.5, 29.0, 13.20, 13.75, C.stone, 6);
      // LG 346 white cornice + dormer
      drawCornice(tools, F, 29.15, 33.45, 11.85, 12.45, C.stone, 3, 31.3);
      drawBoxDormer(tools, F, 31.3, 12.6, 1.3, 1.3, -1.0);
      // LG 347-348 twin blue-grey gable trims (pands 5 & 7 stand at off=+0.30)
      drawGableTrim(tools, F, 35.84, 11.6, 3.6, 14.9, C.stone, true, 0.29);
      drawGableTrim(tools, F, 40.45, 11.6, 3.6, 14.9, C.stone, true, 0.32);
      // LG 349-351 projecting balconies
      for (const sb of [48.5, 56.5]) {
        for (const yb of [4.0, 7.2, 10.3]) {
          slab(tools, F.f, sb, yb, 5.4, 0.16, 1.3, C.stone, 0.0);
          slab(tools, F.f, sb, yb + 0.16, 5.4, 0.85, 0.08, C.walnut, 1.2);
        }
      }
      drawCornice(tools, F, 42.9, 60.9, 14.55, 15.10, C.stone, 0);
      drawCornice(tools, F, 61.1, 71.4, 11.4, 11.95, C.stone, 4);
    },
  };

  buildAh03Ensemble(b, src, [fFokke, fLijnbaans], {ledge: C.flatRoof});
}
