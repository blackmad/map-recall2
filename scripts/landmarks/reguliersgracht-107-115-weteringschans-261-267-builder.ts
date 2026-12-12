import type {BuildingTools} from './cultural-builders';
import source from './reguliersgracht-107-115-weteringschans-261-267-footprints.json';
import {
  buildAh08Ensemble,
  C,
  DOOR,
  drawBoxDormer,
  drawCornice,
  drawFrenchBalcony,
  drawShopFascia,
  drawSpeklagen,
  frontOutFn,
  houseSeg,
  norm2,
  prepareEnsembleShell,
  SASH,
  SHOP,
  slab,
  type Front,
  type MultiPandSrc,
} from './ah08-west-kit';

/**
 * Reguliersgracht 107-115 & Weteringschans 261-267 ensemble (6 contiguous pands,
 * including RM 518435 corner #265-267, GM 215044 Weeshuis #261, and GM 215004 school #111-115).
 */
export function buildReguliersgracht107115Weteringschans261267(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Weteringschans 261-267 south frontage W->E (w01-186 + w04-186 + w08-166)
  const fWeteringschans261: Front = {
    tag: 'w01-186',
    a: [-25.09, 26.60],
    b: [29.10, 31.45],
    n: norm2(-0.0892, 0.9960),
    ownEdge: true,
    segs: [
      // RG 115 south wall (pand 1233, s 0..18.58, yt=10.25)
      {
        s: [0.00, 18.58],
        bands: [[0.85, C.plinth], [99, C.red]],
        wins: [
          ...[3.5, 6.8, 10.0, 13.4, 16.6].flatMap(s => [
            {s, w: 1.25, y: [1.35, 3.65] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [4.75, 7.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // W261 Evangelisch Luthers Weeshuis (pand 1232, s 19.21..37.95, step 12.2..16.1)
      {
        s: [19.21, 37.95],
        bands: [[0.95, C.plinth], [99, C.red]],
        wins: [
          ...[21.0, 23.4, 25.5, 32.0, 34.4, 36.7].flatMap(s => [
            {s, w: 1.15, y: [1.35, 3.65] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [4.65, 7.05] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [8.05, 10.25] as [number, number], o: SASH(2)},
          ]),
          {s: 28.90, w: 1.15, y: [0.35, 3.35], o: DOOR(C.dark)},
          {s: 28.90, w: 1.25, y: [4.65, 7.15], o: SASH(2)},
          {s: 28.90, w: 1.15, y: [8.15, 10.45], o: SASH(2)},
        ],
      },
      // W263 (pand 9152, s 38.57..51.65, yt=13.97..17.21)
      houseSeg(38.57, 51.65, {bays: 4, doorBay: 0, wallCol: C.red, baseCol: C.charcoal, baseH: 3.35, ground: 'shop', rows: [[4.25, 6.65], [7.55, 9.75], [10.55, 12.45]], doorBack: C.dark}),
      // W265-267 corner (pand 1221, s 52.46..54.41)
      {
        s: [52.46, 54.41],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 53.45, w: 1.15, y: [0.45, 2.85], o: SHOP(1)},
          {s: 53.45, w: 1.00, y: [4.25, 6.65], o: SASH(2)},
          {s: 53.45, w: 1.00, y: [7.55, 9.75], o: SASH(2)},
          {s: 53.45, w: 0.95, y: [10.55, 12.45], o: SASH(2)},
        ],
      },
    ],
    extra: (tools, F) => {
      const out = frontOutFn(src, fWeteringschans261);
      drawSpeklagen(tools, F, 0.15, 18.45, [4.15, 7.55], C.stone, 0.16, out(9.0) + 0.08);
      drawSpeklagen(tools, F, 19.30, 37.85, [4.15, 7.55], C.stone, 0.16, out(28.9) + 0.08);
      slab(tools, F.f, 28.90, 11.45, 3.20, 2.85, 0.35, C.stone, out(28.9) + 0.04);
      drawShopFascia(tools, F, 38.65, 54.35, 3.35, C.charcoal, C.red, out(46.0) + 0.08);
      drawCornice(tools, F, 0.15, 18.45, 8.75, 9.25, C.stone, 8, undefined, out(9.0) + 0.08);
      drawCornice(tools, F, 19.30, 37.85, 11.45, 12.05, C.stone, 8, undefined, out(28.9) + 0.08);
      drawCornice(tools, F, 38.65, 54.35, 13.15, 13.75, C.stone, 7, undefined, out(46.0) + 0.08);
    },
  };

  // Reguliersgracht 107-115 west canal front N->S (w02-268 + w06-357 + w12-264)
  const fReguliersgracht: Front = {
    tag: 'w02-268',
    a: [-29.30, -40.00],
    b: [-26.30, 26.09],
    n: norm2(-0.9990, 0.0453),
    ownEdge: true,
    segs: [
      // RG 107 (pand 7802, s 0..14.73, 2000 dark-brick & glass infill)
      {
        s: [0.00, 14.73],
        bands: [[3.55, C.charcoal], [99, C.charcoal]],
        wins: [
          ...[1.0, 3.4, 7.4, 11.2, 13.5].flatMap(s => [
            {s, w: 1.35, y: [0.35, 3.15] as [number, number], o: SHOP(2)},
            {s, w: 1.35, y: [3.85, 6.55] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [7.15, 9.75] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [10.35, 12.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // RG 109 (pand 7808, s 15.24..26.05: tall 3-storey house 15.2..20.6 + low 1-storey annex 21.3..26.0)
      {
        s: [15.24, 20.62],
        bands: [[0.75, C.plinth], [99, C.brick]],
        wins: [
          {s: 16.50, w: 1.05, y: [0.95, 3.05], o: SASH(2)},
          {s: 18.00, w: 1.05, y: [0.95, 3.05], o: SASH(2)},
          {s: 19.65, w: 0.85, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...[16.50, 18.00, 19.65].flatMap(s => [
            {s, w: 1.00, y: [3.95, 6.25] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.05, 9.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        s: [21.36, 26.05],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 22.80, w: 1.35, y: [0.45, 2.75], o: SHOP(2)},
          {s: 24.85, w: 0.85, y: [0.25, 2.75], o: DOOR(C.dark)},
        ],
      },
      // RG 111-115 school (pand 1233, s 26.06..66.16, yt=10.31..11.43)
      {
        s: [26.06, 66.16],
        bands: [[0.85, C.plinth], [99, C.red]],
        wins: [
          ...[28.8, 30.8, 37.5, 40.5, 43.8, 47.0, 50.2, 53.6, 58.9, 63.5].flatMap(s => [
            {s, w: 1.30, y: [1.35, 3.65] as [number, number], o: SASH(2)},
            {s, w: 1.30, y: [4.75, 7.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      const out = frontOutFn(src, fReguliersgracht);
      // RG 107 dark steel balconies
      for (const s of [3.4, 7.4, 11.2]) {
        drawFrenchBalcony(tools, F, s, 7.15, 1.45, 0.35, C.charcoal, C.walnut, out(7.4) + 0.06);
      }
      // RG 109 cornice & 3-bay box dormer
      drawCornice(tools, F, 15.30, 20.55, 9.75, 10.30, C.stone, 4, undefined, out(18.0) + 0.08);
      drawBoxDormer(tools, F, 17.90, 10.45, 3.20, 1.45, out(18.0) - 0.55, C.stone, C.flatRoof);
      // RG 111-115 school sandstone bands & cornice
      drawSpeklagen(tools, F, 26.20, 66.00, [4.15, 7.55], C.stone, 0.16, out(44.0) + 0.08);
      drawCornice(tools, F, 26.20, 66.00, 8.75, 9.25, C.stone, 14, undefined, out(44.0) + 0.08);
    },
  };

  // Falckstraat 2 north front of RG 107 (w05-343, E->W s 0..32.8)
  const fFalck2North: Front = {
    tag: 'w05-343',
    a: [15.80, -53.58],
    b: [-29.14, -40.04],
    n: norm2(-0.2886, -0.9575),
    ownEdge: true,
    segs: [
      {
        s: [14.14, 46.94],
        bands: [[3.55, C.charcoal], [99, C.brick]],
        wins: [
          ...[16.5, 19.2, 23.4, 28.2, 31.8, 35.8, 39.8, 43.8].flatMap(s => [
            {s, w: 1.35, y: [0.35, 3.05] as [number, number], o: SHOP(2)},
            {s, w: 1.35, y: [3.95, 6.35] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [7.15, 9.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      const out = frontOutFn(src, fFalck2North);
      drawCornice(tools, F, 14.30, 46.70, 10.65, 11.15, C.stone, 0, undefined, out(30.0) + 0.08);
    },
  };

  buildAh08Ensemble(b, src, [fWeteringschans261, fReguliersgracht, fFalck2North], {
    wall: C.red,
    wallFor: w => (w.yb > 11.0 ? C.stone : w.yt < 12.0 ? C.red : C.brick),
  });
}
