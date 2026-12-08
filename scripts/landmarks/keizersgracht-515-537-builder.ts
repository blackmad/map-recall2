import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './keizersgracht-515-537-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  RG,
  SASH,
  type MultiPandSrc,
} from './ag04-north-kit';

/**
 * Keizersgracht 515-537 (10 pands):
 * #515-#517 wide 1909 ochre-tan brick institutional block over rusticated stone souterrain
 * with bracketed timber eaves & gable crest; #519-#533 varied brick & charcoal canal houses
 * including #523 speklagen, #525 2F balcony, and #527 classical white portal; #535-#537 paired
 * 1690 dark brick sandstone neck gables.
 */
export function buildKeizersgracht515537(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as MultiPandSrc;
  const fixedSurfaces = [
    ...raw.surfaces.map(sf => ({
      ...sf,
      rings: sf.rings.map(r =>
        r.map(p =>
          Math.abs(p[0] + 0.05) < 0.03 && Math.abs(p[2] - 5.21) < 0.03 && Math.abs(p[1] - 4.69) < 0.1
            ? [p[0], 19.45, p[2]]
            : p,
        ),
      ),
    })),
    {
      type: 'WallSurface',
      rings: [[[33.38, 0, 46.18], [36.59, 0, 42.77], [36.59, 15.85, 42.77], [33.38, 15.82, 46.18]]],
    },
  ];
  const src = prepareEnsembleShell({...raw, surfaces: fixedSurfaces, surfacePand: [...raw.surfacePand, 6]}, true);

  const fCanal: Front = {
    tag: 'w01-223',
    a: [-18.08, 2.51],
    b: [41.61, 59.24],
    n: norm2(-0.6889, 0.7248),
    ownEdge: true,
    segs: [
      // #515-#517 (pieces 0..5.32, 5.32..9.47, 9.47..14.73, 14.73..20.47, 20.54..22.72, 22.72..29.84)
      {
        s: [0, 5.32],
        bands: [[3.45, C.plinth], [99, C.stone]],
        wins: [...bayRow(0, 5.32, 2, [RG, R1, R2, R3], {margin: 0.75, winW: 1.05, sashCols: 2})],
      },
      {
        s: [5.32, 9.47],
        bands: [[3.45, C.plinth], [99, C.stone]],
        wins: [...bayRow(5.32, 9.47, 2, [RG, R1, R2, R3], {margin: 0.65, winW: 0.95, sashCols: 2})],
      },
      {
        s: [9.47, 14.73],
        bands: [[3.45, C.plinth], [99, C.stone]],
        wins: [
          {s: 12.10, w: 1.45, y: [0.25, 3.05], o: DOOR(C.dark)},
          {s: 10.35, w: 0.95, y: [0.65, 2.75], o: SASH(2)},
          {s: 13.85, w: 0.95, y: [0.65, 2.75], o: SASH(2)},
          ...bayRow(9.47, 14.73, 2, [R1, R2, R3], {margin: 0.75, winW: 1.05, sashCols: 2}),
        ],
      },
      {
        s: [14.73, 20.54],
        bands: [[3.45, C.plinth], [99, C.stone]],
        wins: [...bayRow(14.73, 20.47, 2, [RG, R1, R2, R3], {margin: 0.85, winW: 1.05, sashCols: 2})],
      },
      {
        s: [20.54, 22.72],
        bands: [[3.45, C.plinth], [99, C.stone]],
        wins: [...bayRow(20.54, 22.72, 1, [RG, R1, R2, R3], {margin: 0.50, winW: 0.95, sashCols: 2})],
      },
      {
        s: [22.72, 29.84],
        bands: [[3.45, C.plinth], [99, C.stone]],
        wins: [
          {s: 26.28, w: 1.30, y: [0.25, 2.95], o: DOOR(C.dark)},
          {s: 24.10, w: 1.05, y: [0.65, 2.75], o: SASH(2)},
          {s: 28.45, w: 1.05, y: [0.65, 2.75], o: SASH(2)},
          ...bayRow(22.72, 29.84, 3, [R1, R2, R3], {margin: 0.75, winW: 1.05, sashCols: 2}),
        ],
      },
      // #519 (pieces 29.84..34.07, 34.07..35.87; st=11.96..12.16)
      {
        s: [29.84, 34.07],
        bands: [[3.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 31.10, w: 0.95, y: [1.10, 3.20], o: DOOR(C.dark)},
          {s: 32.90, w: 1.00, y: [0.55, 2.55], o: SASH(2)},
          ...bayRow(29.84, 34.07, 2, [R1, R2], {margin: 0.65, winW: 0.95, sashCols: 2}),
        ],
      },
      {
        s: [34.07, 35.87],
        bands: [[3.15, C.plinth], [99, C.charcoal]],
        wins: [...bayRow(34.07, 35.87, 1, [RG, R1, R2], {margin: 0.42, winW: 0.85, sashCols: 2})],
      },
      // #521 (s 35.87..42.77, st=12.16)
      {
        s: [35.87, 42.77],
        bands: [[3.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 37.10, w: 0.95, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...([38.88, 40.65]).map(sx => ({s: sx, w: 1.00, y: [0.55, 2.55] as [number, number], o: SASH(2)})),
          ...bayRow(35.87, 41.89, 3, [R1, R2], {margin: 0.68, winW: 1.00, sashCols: 2}),
        ],
      },
      // #523 (s 42.77..48.21, yt=14.25)
      {
        s: [42.77, 48.21],
        bands: [[3.25, C.stone], [99, C.charcoal]],
        wins: [
          {s: 43.90, w: 0.95, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...([45.34, 46.78]).map(sx => ({s: sx, w: 0.95, y: [0.55, 2.55] as [number, number], o: SASH(2)})),
          ...bayRow(42.77, 47.91, 3, [R1, R2, R3], {margin: 0.60, winW: 0.95, sashCols: 2}),
        ],
      },
      // #525 (s 48.21..53.93, yt=15.59)
      {
        s: [48.21, 53.93],
        bands: [[3.40, C.stone], [99, C.brick]],
        wins: [
          {s: 49.40, w: 1.00, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...([51.07, 52.75]).map(sx => ({s: sx, w: 1.05, y: [0.55, 2.65] as [number, number], o: SASH(2)})),
          ...bayRow(48.21, 53.93, 3, [R1, R2, R3], {margin: 0.65, winW: 1.00, sashCols: 2}),
        ],
      },
      // #527 (s 53.93..60.03, yt=13.86)
      {
        s: [53.93, 60.03],
        bands: [[3.25, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 55.20, w: 1.05, y: [0.25, 2.85], o: DOOR(C.frame)},
          ...([56.98, 58.75]).map(sx => ({s: sx, w: 1.05, y: [0.55, 2.60] as [number, number], o: SASH(2)})),
          ...bayRow(53.93, 60.03, 3, [R1, R2], {margin: 0.72, winW: 1.05, sashCols: 2}),
        ],
      },
      // #529 (s 60.03..68.11, yt=14.44)
      {
        s: [60.03, 68.11],
        bands: [[3.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 61.50, w: 1.00, y: [1.10, 3.20], o: DOOR(C.dark)},
          ...([63.72, 65.95]).map(sx => ({s: sx, w: 1.05, y: [0.55, 2.55] as [number, number], o: SASH(2)})),
          ...bayRow(60.03, 67.41, 3, [R1, R2, R3], {margin: 0.85, winW: 1.05, sashCols: 2}),
        ],
      },
      // #531-#533 (s 68.11..74.90, yt=13.58)
      {
        s: [68.11, 74.90],
        bands: [[3.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 69.10, w: 0.95, y: [0.25, 2.75], o: DOOR(C.dark)},
          ...([70.60, 72.10, 73.50]).map(sx => ({s: sx, w: 0.95, y: [0.55, 2.55] as [number, number], o: SASH(2)})),
          ...bayRow(68.11, 74.41, 4, [R1, R2], {margin: 0.52, winW: 0.90, sashCols: 2}),
        ],
      },
      // #535 (s 74.90..78.62, st=10.31)
      {
        s: [74.90, 78.62],
        bands: [[3.10, C.stone], [99, C.charcoal]],
        wins: [
          {s: 75.85, w: 0.90, y: [1.05, 3.05], o: DOOR(C.dark)},
          {s: 77.65, w: 0.95, y: [0.55, 2.50], o: SASH(2)},
          ...bayRow(74.90, 78.62, 2, [R1, [7.45, 9.25]], {margin: 0.50, winW: 0.90, sashCols: 2}),
        ],
      },
      // #537 (s 78.62..82.35, st=10.22)
      {
        s: [78.62, 82.35],
        bands: [[3.10, C.stone], [99, C.charcoal]],
        wins: [
          {s: 79.60, w: 0.90, y: [1.05, 3.05], o: DOOR(C.dark)},
          {s: 81.40, w: 0.95, y: [0.55, 2.50], o: SASH(2)},
          ...bayRow(78.62, 82.35, 2, [R1, [7.45, 9.25]], {margin: 0.50, winW: 0.90, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const f = frontOutFn(src, fCanal);
      // #515-#517 1909 ochre complex: stone portal, overhanging timber bracketed cornice, central crest
      drawPortalAt(tools, F, 12.10, 0.15, 3.45, 2.15, C.stone, f(12.10));
      drawCorniceAt(tools, F, 0.10, 29.75, 14.55, 15.15, C.walnut, 10, undefined, f(14.7));
      drawGableTrimAt(tools, F, 12.10, 14.60, 4.20, 17.65, C.stone, false, f(12.10));

      // #519-#521 stoops & neck gable
      drawStoopAt(tools, F, 31.10, 1.40, 1.05, 1.40, true, f(31.10));
      drawCorniceAt(tools, F, 29.90, 35.80, 11.90, 12.40, C.stone, 3, 32.8, f(32.8));
      drawGableTrimAt(tools, F, 38.88, 12.16, 5.60, 17.10, C.stone, true, f(38.88));

      // #523 speklagen & #525 2F balcony & #527 white classical portal
      drawSpeklagenAt(tools, F, 42.82, 47.85, [3.25, 6.95, 10.65], C.stone, f(45.3));
      drawCorniceAt(tools, F, 42.82, 47.85, 13.55, 14.15, C.stone, 3, 45.3, f(45.3));
      drawBalconyAt(tools, F, 51.07, 7.05, 2.20, 0.72, C.stone, C.dark, f(51.07));
      drawCorniceAt(tools, F, 48.26, 53.88, 14.70, 15.35, C.stone, 3, 51.1, f(51.1));
      drawPortalAt(tools, F, 55.20, 0.15, 3.25, 1.75, C.stone, f(55.20));
      drawCorniceAt(tools, F, 53.98, 59.98, 13.20, 13.78, C.stone, 3, 57.0, f(57.0));

      // #529-#533
      drawStoopAt(tools, F, 61.50, 1.45, 1.05, 1.45, true, f(61.50));
      drawCorniceAt(tools, F, 60.08, 67.35, 13.75, 14.35, C.stone, 4, 63.7, f(63.7));
      drawCorniceAt(tools, F, 68.16, 74.35, 12.95, 13.50, C.stone, 3, undefined, f(71.2));

      // #535-#537 paired 1690 sandstone neck gables & stoops
      drawStoopAt(tools, F, 75.85, 1.35, 1.00, 1.35, true, f(75.85));
      drawGableTrimAt(tools, F, 76.76, 10.30, 3.45, 14.00, C.stone, true, f(76.76));
      drawStoopAt(tools, F, 79.60, 1.35, 1.00, 1.35, true, f(79.60));
      drawGableTrimAt(tools, F, 80.48, 10.22, 3.45, 13.90, C.stone, true, f(80.48));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 17.5,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
