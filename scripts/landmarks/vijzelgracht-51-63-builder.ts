import type {BuildingTools} from './cultural-builders';
import source from './vijzelgracht-51-63-footprints.json';
import {
  bayCentre,
  buildAh03Ensemble,
  C,
  DOOR,
  drawCornice,
  drawGableTrim,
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
 * Vijzelgracht 51-63, Fokke Simonszstraat 2-14 & Lijnbaansgracht 308-318 ensemble (9 contiguous pands, GM 200421).
 */
export function buildVijzelgracht5163(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Vijzelgracht east frontage (N->S from #51-55 at s=0 to #63 Café De Wetering at s=30.46)
  const fVijzel: Front = {
    tag: 'w03-283',
    a: [-5.19, -7.60],
    b: [-11.83, 22.12],
    n: norm2(-29.72, -6.64),
    ownEdge: true,
    segs: [
      // #51-55 Polarsteps office (pand 0, s 0..17.47, yt=18.5): 6-storey blue-silver panel facade
      houseSeg(0, 17.47, {
        bays: 7,
        doorBay: 3,
        wallCol: 'blue',
        baseCol: C.charcoal,
        baseH: 3.65,
        ground: 'shop',
        rows: [[4.25, 6.25], [7.15, 9.15], [10.05, 12.05], [12.95, 14.95], [15.75, 17.55]],
        winW: 1.55,
      }),
      // #59 (pand 1, s 17.74..21.84, step=11.7): 4-storey narrow buff-brick house
      houseSeg(17.74, 21.84, {bays: 2, doorBay: 0, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.25, ground: 'shop', rows: [[4.05, 6.35], [7.15, 9.25], [9.65, 10.80]]}),
      // #61 (pand 2, s 21.84..25.96, yt=13.8): white-stuccoed house with 2-storey bay window
      {
        s: [21.84, 25.96],
        bands: [[3.25, C.charcoal], [99, C.stone]],
        wins: [
          {s: 23.25, w: 2.15, y: [0.25, 2.85], o: SHOP(3)},
          {s: 23.25, w: 1.95, y: [10.45, 12.65], o: SASH(3)},
        ],
      },
      // #63 Café De Wetering (pand 3, s 25.95..30.46, step=10.9..14.7, GM 200421)
      {
        s: [25.95, 30.46],
        bands: [[1.05, C.plinth], [99, C.red]],
        wins: [
          {s: 28.90, w: 2.35, y: [0.45, 3.05], o: SHOP(3)},
          {s: 28.90, w: 1.85, y: [4.35, 6.95], o: SASH(2)},
          {s: 28.90, w: 1.85, y: [7.75, 10.15], o: SASH(2)},
          {s: 28.90, w: 1.65, y: [11.25, 13.15], o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      // #51-55 horizontal metal floor seams & roof coping (exact n -> wall off=0.00)
      drawSpeklagen(tools, F, 0.1, 17.4, [3.65, 6.65, 9.55, 12.45, 15.35], C.plinth, 0.14);
      drawCornice(tools, F, 0.1, 17.4, 17.65, 18.15, C.stone, 0);
      drawCornice(tools, F, 17.8, 21.75, 10.95, 11.45, C.stone, 0, undefined, 0.03);
      // #61 projecting 2-storey white bay window (erker) + cornice
      slab(tools, F.f, 23.25, 3.75, 2.25, 6.25, 0.72, C.stone, 0.0);
      slab(tools, F.f, 23.25, 4.05, 1.85, 2.35, 0.14, C.walnut, 0.64);
      slab(tools, F.f, 23.25, 7.25, 1.85, 2.25, 0.14, C.walnut, 0.64);
      drawCornice(tools, F, 21.9, 25.9, 12.95, 13.45, C.stone, 3);
      // #63 sandstone speklagen & ornate cornice
      drawSpeklagen(tools, F, 26.0, 30.4, [3.65, 7.25, 10.55], C.stone, 0.22);
      drawCornice(tools, F, 26.0, 30.4, 13.75, 14.30, C.stone, 4);
    },
  };

  // Fokke Simonszstraat south frontage (E->W from #14 at s=0 to #51-55 NW corner at s=58.26)
  const fFokke: Front = {
    tag: 'w02-8',
    a: [53.09, 0.24],
    b: [-5.19, -7.60],
    n: norm2(7.84, -58.28),
    ownEdge: true,
    segs: [
      // #8-14 (pand 8, s 0..33.50, yt=13.6): 1938 red-brown brick block with white lintel band
      houseSeg(0, 33.50, {
        bays: 12,
        doorBay: 2,
        wallCol: C.red,
        baseCol: C.charcoal,
        baseH: 3.35,
        ground: 'shop',
        doorBack: C.walnut,
        rows: [[4.05, 6.35], [7.15, 9.45], [10.25, 12.45]],
      }),
      // #6 (pand 7, s 33.50..38.86, split at 36.60..36.79, yt=12.0)
      houseSeg(33.50, 36.60, {bays: 1, doorBay: 0, wallCol: C.brick, souterrainH: 1.05, rows: [[4.15, 6.55], [7.35, 9.65]]}),
      houseSeg(36.79, 38.86, {bays: 1, doorBay: 0, wallCol: C.brick, souterrainH: 1.05, rows: [[4.15, 6.55], [7.35, 9.65]]}),
      // #4 (pand 6, s 38.86..44.11, yt=12.2)
      houseSeg(38.86, 44.11, {bays: 2, doorBay: 1, wallCol: C.brick, souterrainH: 1.05, rows: [[4.15, 6.55], [7.35, 9.65]]}),
      // #2 (pand 4, s 44.11..49.41, yt=14.3)
      houseSeg(44.11, 49.41, {bays: 2, doorBay: 0, wallCol: C.brick, souterrainH: 1.05, rows: [[4.15, 6.55], [7.35, 9.65], [10.45, 12.65]]}),
      // #51-55 north return (pand 0, s 49.60..58.26, yt=18.5): matching blue-silver panel facade
      houseSeg(49.60, 58.26, {
        bays: 4,
        doorBay: 1,
        wallCol: 'blue',
        baseCol: C.charcoal,
        baseH: 3.65,
        ground: 'shop',
        rows: [[4.25, 6.25], [7.15, 9.15], [10.05, 12.05], [12.95, 14.95], [15.75, 17.55]],
        winW: 1.45,
      }),
    ],
    extra: (tools, F) => {
      drawSpeklagen(tools, F, 0.1, 33.4, [3.45], C.stone, 0.24);
      drawCornice(tools, F, 0.1, 33.4, 12.80, 13.30, C.stone, 0, undefined, 0.01);
      drawCornice(tools, F, 33.6, 44.0, 11.30, 11.80, C.stone, 6, undefined, 0.16);
      drawCornice(tools, F, 44.2, 49.3, 13.45, 13.95, C.stone, 3, undefined, 0.36);
      drawSpeklagen(tools, F, 49.7, 58.2, [3.65, 6.65, 9.55, 12.45, 15.35], C.plinth, 0.14, 0.38);
      drawCornice(tools, F, 49.7, 58.2, 17.65, 18.15, C.stone, 0, undefined, 0.38);
    },
  };

  // Lijnbaansgracht north frontage (W->E from #63/308 at s=0 to #318 at s=61.92)
  const fLijnbaans: Front = {
    tag: 'w01-186',
    a: [-11.83, 22.12],
    b: [49.74, 28.61],
    n: norm2(-6.49, 61.57),
    ownEdge: true,
    segs: [
      // #308 Café De Wetering south front (pand 3, s 0..11.28, yt=14.5, GM 200421)
      houseSeg(0, 8.01, {
        bays: 3,
        doorBay: 2,
        wallCol: C.red,
        baseCol: C.red,
        souterrainH: 0.95,
        doorBack: C.walnut,
        rows: [[4.35, 6.95], [7.75, 10.15], [11.05, 13.05]],
      }),
      {s: [8.01, 11.28], bands: [[0.95, C.plinth], [99, C.red]], wins: [{s: 9.85, w: 1.05, y: [4.35, 6.95], o: SASH(2)}, {s: 9.85, w: 1.05, y: [7.75, 10.15], o: SASH(2)}]},
      // #310-311 (pand 5, s 11.28..28.78, yt=14.5): warm brown brick with paired doors & white ground lintel
      houseSeg(11.28, 28.78, {
        bays: 6,
        doorBay: 1,
        wallCol: C.brick,
        baseCol: C.charcoal,
        baseH: 3.35,
        ground: 'shop',
        doorBack: C.walnut,
        rows: [[4.15, 6.45], [7.25, 9.55], [10.35, 12.55]],
      }),
      // #312-318 (pand 8, s 28.78..61.92, yt=13.4): 1938 red-brown brick block
      houseSeg(28.78, 61.92, {
        bays: 12,
        doorBay: 2,
        wallCol: C.red,
        baseCol: C.charcoal,
        baseH: 3.35,
        ground: 'shop',
        doorBack: C.walnut,
        rows: [[4.05, 6.35], [7.15, 9.45], [10.25, 12.35]],
      }),
    ],
    extra: (tools, F) => {
      // #308 Café De Wetering speklagen, canopy & corner gable
      drawSpeklagen(tools, F, 0.1, 11.2, [3.65, 7.25, 10.55], C.stone, 0.22);
      slab(tools, F.f, 5.65, 3.15, 10.5, 0.36, 0.85, C.walnut, -0.02);
      drawGableTrim(tools, F, 4.0, 14.3, 3.6, 17.1, C.stone, false);
      // #310-318 continuous white lintel band above ground floor & eaves cornice (exact n -> off=0.00)
      drawSpeklagen(tools, F, 11.35, 61.85, [3.45], C.stone, 0.24);
      drawCornice(tools, F, 11.35, 28.70, 13.65, 14.15, C.stone, 0);
      drawCornice(tools, F, 28.85, 61.85, 12.60, 13.10, C.stone, 0);
    },
  };

  buildAh03Ensemble(b, src, [fVijzel, fFokke, fLijnbaans]);
}
