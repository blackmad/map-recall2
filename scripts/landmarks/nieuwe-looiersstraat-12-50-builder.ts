import type {BuildingTools} from './cultural-builders';
import source from './nieuwe-looiersstraat-12-50-footprints.json';
import {
  bayCentre,
  buildAh03Ensemble,
  C,
  DOOR,
  drawBoxDormer,
  drawCornice,
  drawGableTrim,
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
 * Nieuwe Looiersstraat 12-50 (Het Looiershofje RM 3608, 3604, 3605) & Fokke Simonszstraat 9-15 ensemble (10 contiguous pands).
 */
export function buildNieuweLooiersstraat1250(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Nieuwe Looiersstraat north frontage (E->W from #48-50 at s=0 to #12 at s=42.38)
  const fLooiers: Front = {
    tag: 'w01-11',
    a: [40.16, 4.35],
    b: [-1.45, -3.70],
    n: norm2(0.19, -0.98),
    ownEdge: true,
    segs: [
      // #48-50 (pand 9, s 0..6.56, yt=7.4)
      houseSeg(0, 6.56, {bays: 3, doorBay: 1, wallCol: C.brick, baseCol: C.charcoal, baseH: 3.15, ground: 'residential', rows: [[4.05, 6.45]]}),
      // #46 (pand 7, s 6.56..10.41, step=11.1)
      houseSeg(6.56, 10.41, {bays: 2, doorBay: 0, wallCol: C.brick, rows: [[3.95, 6.35], [7.15, 9.45]]}),
      // #24-38 west wing (pand 4, s 10.41..17.83, yt=9.6)
      houseSeg(10.41, 17.83, {bays: 3, doorBay: 1, wallCol: C.brick, souterrainH: 0.95, rows: [[4.15, 6.55], [7.25, 8.95]]}),
      // Het Looiershofje portal bay (pand 4, s 18.22..23.51, step=8.2..9.6): dark charcoal brick with 1665 stone & arched door
      {
        s: [18.22, 23.51],
        bands: [[0.95, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 21.35, w: 1.45, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 19.15, w: 1.15, y: [0.55, 2.75], o: SASH(2)},
          {s: 19.15, w: 1.10, y: [4.25, 6.55], o: SASH(2)},
          {s: 21.85, w: 1.10, y: [4.25, 6.55], o: SASH(2)},
        ],
      },
      // Het Looiershofje #24-38 east wing (pand 4, s 23.51..34.45, step=7.4): 2-storey dark charcoal hofje row
      houseSeg(23.51, 34.45, {bays: 5, doorBay: 2, wallCol: C.charcoal, souterrainH: 0.95, rows: [[4.15, 6.45]]}),
      // #14 (pand 1, s 34.65..38.51, step=8.1, RM 3605 neck/bell gable)
      houseSeg(34.65, 38.51, {bays: 2, doorBay: 0, wallCol: C.charcoal, souterrainH: 1.05, rows: [[4.25, 6.55]]}),
      // #12 (pand 0, s 38.51..42.38, step=10.9, RM 3604 cornice house)
      houseSeg(38.51, 42.38, {bays: 2, doorBay: 1, wallCol: C.brick, souterrainH: 1.05, rows: [[4.25, 6.65], [7.45, 9.75]]}),
    ],
    extra: (tools, F) => {
      // #48-50 cornice
      drawCornice(tools, F, 0.1, 6.45, 6.95, 7.45, C.stone, 0);
      // #46 cornice
      drawCornice(tools, F, 6.65, 10.30, 10.45, 11.05, C.stone, 3);
      // #24-38 Het Looiershofje 1665 stone cartouche, sign plaque, eaves cornice & box dormers
      slab(tools, F.f, 21.35, 3.05, 1.85, 0.42, 0.16, C.stone, 0.0);
      slab(tools, F.f, 21.35, 6.75, 1.35, 0.45, 0.16, C.stone, 0.0);
      drawStoop(tools, F, bayCentre(23.51, 34.45, 5, 2), 1.65, 0.90, 0.85);
      drawCornice(tools, F, 18.30, 34.35, 6.95, 7.45, C.stone, 0);
      for (const sd of [21.5, 26.8, 31.5]) {
        drawBoxDormer(tools, F, sd, 7.85, 1.35, 1.25, -1.25);
      }
      // #14 stoop, gable stone plaque & sandstone bell/neck gable trim
      drawStoop(tools, F, bayCentre(34.65, 38.51, 2, 0), 1.50, 1.00, 0.85);
      slab(tools, F.f, 36.58, 3.55, 1.25, 0.48, 0.14, C.stone, 0.0);
      drawGableTrim(tools, F, 36.58, 7.95, 3.30, 11.05, C.stone, true);
      // #12 stoop & console cornice
      drawStoop(tools, F, bayCentre(38.51, 42.38, 2, 1), 1.50, 1.00, 0.85);
      drawCornice(tools, F, 38.60, 42.30, 10.25, 10.85, C.stone, 3);
    },
  };

  // Fokke Simonszstraat north frontage (W->E from courtyard wing 9911 at s=0 to #15 at s=33.02)
  const fFokke: Front = {
    tag: 'w07-189',
    a: [1.63, 25.56],
    b: [36.16, 32.5],
    n: norm2(-0.17, 0.985),
    ownEdge: true,
    segs: [
      // RM 3608 south wing (pand 3, s 0..15.95, yt=6.7): brown-brick 2-storey hofje row (w05-190.jpg)
      houseSeg(0, 15.95, {bays: 6, doorBay: 2, wallCol: C.brick, ground: 'residential', rows: [[3.75, 5.85]]}),
      // Fokke Simonszstraat 9-13 (pand 6, s 15.95..27.34, step=12.5): Christelijke Burgerschool (w07-189.jpg)
      {
        s: [15.95, 27.34],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: [
          {s: 24.55, w: 1.55, y: [0.25, 3.15], o: DOOR(C.dark)},
          {s: 20.15, w: 2.35, y: [0.75, 3.25], o: SHOP(3)},
          {s: 26.25, w: 1.65, y: [0.75, 3.25], o: SHOP(2)},
          ...[19.15, 21.15, 23.15, 25.15, 26.65].flatMap(s => [
            {s, w: 1.10, y: [4.45, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [7.45, 9.55] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [10.25, 11.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Fokke Simonszstraat 15 (pand 8, s 27.33..33.02, step=10.5): dark charcoal 4-storey with double black garage doors (w11-189.jpg)
      houseSeg(27.33, 33.02, {bays: 3, doorBay: 0, wallCol: C.charcoal, baseCol: C.charcoal, baseH: 3.35, ground: 'carriage', rows: [[4.05, 6.25], [6.95, 8.95]]}),
    ],
    extra: (tools, F) => {
      // RM 3608 south wing white eaves cornice + dormers (split across recessed alley bay)
      drawCornice(tools, F, 0.1, 7.5, 5.65, 6.10, C.stone, 0);
      drawCornice(tools, F, 10.8, 15.85, 5.65, 6.10, C.stone, 0);
      for (const sd of [4.5, 11.5]) drawBoxDormer(tools, F, sd, 7.05, 1.30, 1.20, -1.25);
      // School stone inscription band above ground arcade & roof cornice
      drawSpeklagen(tools, F, 18.2, 27.2, [3.65, 7.10, 9.90], C.stone, 0.24);
      drawCornice(tools, F, 18.2, 27.2, 12.10, 12.60, C.stone, 0);
      // #15 white stone lintel band over garage & cornice
      drawSpeklagen(tools, F, 27.4, 32.9, [3.55], C.stone, 0.18);
      drawCornice(tools, F, 27.4, 32.9, 10.15, 10.65, C.stone, 3);
    },
  };

  buildAh03Ensemble(b, src, [fLooiers, fFokke]);
}
