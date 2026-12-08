import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, longBand, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './amstel-236-248-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Amstel 236-248 & Keizersgracht 826 riverfront ensemble (8 contiguous panden: 7 Rijksmonumenten
 * RM 237-243 + Gemeentelijk Monument 208056, anchored at BAG 0363100012182812).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/amstel-236-248-brief.md & span crops:
 *  - Amstel E riverfront (37.9 m, S->N from #248 at s=0 to Keizersgracht 826 at s=37.9):
 *     * #248 & #246 (pand 7 & 6, s 0..10.03): twin white-plastered 2-bay klokgevels with oval
 *       oculi (#246), stone stoop and sandstone scrolled gable crests;
 *     * #244 (pand 5, s 10.03..15.01): dark charcoal brick 2-bay house with grey ashlar ground
 *       floor & 4-console white cornice;
 *     * #242 (pand 4, s 15.01..19.86): warm brown-brick 2-bay house with classical white doorway
 *       & white cornice;
 *     * #240 (pand 3, s 19.86..24.64): dark charcoal brick 2-bay house with white painted ground
 *       floor, wrought-iron Juliet railings & dentil cornice;
 *     * #238 (pand 2, s 24.64..29.11): white-plastered 2-bay house with grey rusticated ashlar
 *       ground floor, double door & curved pediment gable with oculus;
 *     * #236 (pand 1, s 29.11..33.64): white-plastered 2-bay house with grey smooth plinth & cornice;
 *     * Keizersgracht 826 (pand 0, s 33.64..37.89 & Keizersgracht N front): dark charcoal brick
 *       corner house with white souterrain plinth, large multipane studio window and 17th-c.
 *       klokgevel on the Amstel side.
 */
export function buildAmstel236248(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fAmstel: Front = {
    tag: 'w02-73',
    a: [14.26, 32.71],
    b: [3.18, -3.53],
    n: norm2(0.9563, -0.2924),
    ownEdge: true,
    segs: [
      // #248 white klokgevel (pand 7, s 0..5.04)
      {
        s: [0, 5.04],
        bands: [[1.20, C.plinth], [99, C.stone]],
        wins: [
          {s: 1.35, w: 0.90, y: [0.15, 1.10], o: SASH(2)},
          {s: 3.65, w: 0.95, y: [0.15, 1.12], o: DOOR(C.dark)},
          ...[1.35, 3.65].flatMap(s => [RG, R1, R2, R3].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      // #246 white klokgevel with oculi & stoop (pand 6, s 5.04..10.03)
      {
        s: [5.04, 10.03],
        bands: [[1.20, C.plinth], [99, C.stone]],
        wins: [
          {s: 6.30, w: 1.00, y: [1.45, 4.10], o: DOOR(C.dark)},
          {s: 8.65, w: 1.15, y: [1.45, 3.95], o: SASH(2)},
          ...[6.30, 8.65].flatMap(s => [R1, R2].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      // #244 charcoal + ashlar ground (pand 5, s 10.03..15.01)
      {
        s: [10.03, 15.01],
        bands: [[3.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 11.35, w: 1.05, y: [0.45, 2.85], o: SASH(2)},
          {s: 13.65, w: 1.05, y: [0.35, 2.95], o: DOOR(C.dark)},
          ...[11.35, 13.65].flatMap(s => [
            {s, w: 1.05, y: [3.95, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.45, 9.85] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [10.65, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #242 warm brown brick (pand 4, s 15.01..19.86)
      {
        s: [15.01, 19.86],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: [
          {s: 16.30, w: 0.95, y: [1.35, 3.95], o: DOOR(C.dark)},
          {s: 18.55, w: 0.95, y: [1.35, 3.85], o: SASH(2)},
          ...[16.30, 18.55].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      // #240 charcoal with white ground floor & Juliet rails (pand 3, s 19.86..24.64)
      {
        s: [19.86, 24.64],
        bands: [[3.15, C.stone], [99, C.charcoal]],
        wins: [
          {s: 21.15, w: 1.05, y: [0.45, 2.85], o: SASH(2)},
          {s: 23.35, w: 1.05, y: [0.35, 2.95], o: DOOR(C.dark)},
          ...[21.15, 23.35].flatMap(s => [
            {s, w: 1.10, y: [3.85, 6.65] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.45, 9.75] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [10.45, 11.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #238 white with rusticated ashlar ground & curved pediment (pand 2, s 24.64..29.11)
      {
        s: [24.64, 29.11],
        bands: [[3.45, C.plinth], [99, C.stone]],
        wins: [
          {s: 25.85, w: 1.05, y: [0.35, 3.15], o: DOOR(C.dark)},
          {s: 27.95, w: 1.05, y: [0.45, 3.05], o: SASH(2)},
          ...[25.85, 27.95].flatMap(s => [
            {s, w: 1.05, y: [4.15, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.55, 9.85] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [10.55, 12.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #236 white with smooth grey plinth (pand 1, s 29.11..33.64)
      {
        s: [29.11, 33.64],
        bands: [[2.95, C.plinth], [99, C.stone]],
        wins: [
          {s: 30.30, w: 1.00, y: [0.45, 2.75], o: SASH(2)},
          {s: 32.45, w: 1.00, y: [0.35, 2.85], o: DOOR(C.dark)},
          ...[30.30, 32.45].flatMap(s => [
            {s, w: 1.05, y: [3.55, 6.35] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [7.05, 9.35] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [10.05, 11.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // Keizersgracht 826 Amstel E front (pand 0, s 33.64..37.89): warm brown-red brick corner house, low plinth, 17th-c. klokgevel
      {
        s: [33.64, 37.89],
        bands: [[0.65, C.plinth], [99, C.brick]],
        wins: [
          ...[34.80, 36.75].flatMap(s => [
            {s, w: 1.05, y: [0.90, 3.15] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [3.85, 6.20] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [6.95, 9.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // #248 & #246 twin white klokgevels + #246 twin oculi & stoop
      drawGableTrim(tools, F, 2.50, 12.75, 2.40, 15.10, C.stone);
      drawGableTrim(tools, F, 7.50, 11.25, 2.40, 14.50, C.stone);
      slab(tools, F.f, 5.95, 10.65, 0.55, 0.68, 0.18, C.stone, -0.06);
      slab(tools, F.f, 9.05, 10.65, 0.55, 0.68, 0.18, C.stone, -0.06);
      drawStoop(tools, F, 6.30, 1.95, 1.25, 1.25);
      // #244 4-console cornice, #242 doorway & cornice
      drawCornice(tools, F, 10.03, 15.01, 13.55, 14.55, C.stone, 4);
      slab(tools, F.f, 16.30, 3.95, 1.35, 0.35, 0.28, C.stone, -0.14);
      drawCornice(tools, F, 15.01, 19.86, 13.15, 14.15, C.stone, 4);
      // #240 wrought-iron Juliet rails & dentil cornice
      for (const sj of [21.15, 23.35]) {
        slab(tools, F.f, sj, 3.85, 1.15, 0.62, 0.10, C.walnut, 0.05);
        slab(tools, F.f, sj, 7.45, 1.10, 0.55, 0.10, C.walnut, 0.05);
      }
      drawCornice(tools, F, 19.86, 24.64, 11.80, 12.50, C.stone, 8);
      // #238 curved pediment gable & oculus, #236 cornice
      slab(tools, F.f, 26.88, 12.40, 2.20, 1.55, 0.24, C.stone, -0.08);
      drawCornice(tools, F, 24.64, 29.11, 12.25, 13.10, C.stone, 4);
      drawCornice(tools, F, 29.11, 33.64, 11.35, 11.90, C.stone, 4);
      // Keizersgracht 826 Amstel 17th-c. klokgevel
      drawGableTrim(tools, F, 35.75, 9.95, 2.35, 13.50, C.stone);
    },
  };

  // Keizersgracht 826 N canal front (pand 0, len 10.25 m)
  const fKg826: Front = {
    tag: 'w09-342',
    a: [3.15, -3.69],
    b: [-6.65, -0.69],
    n: norm2(-0.2924, -0.9563),
    ownEdge: true,
    segs: [{
      s: [0, 10.25],
      bands: [[0.65, C.plinth], [99, C.brick]],
      wins: [
        {s: 1.75, w: 1.35, y: [0.85, 3.10], o: SASH(2)},
        {s: 4.65, w: 1.10, y: [0.75, 3.15], o: DOOR(C.dark)},
        {s: 7.90, w: 2.65, y: [0.85, 3.10], o: SHOP(3)},
        {s: 1.75, w: 1.35, y: [3.80, 6.20], o: SASH(2)},
        {s: 4.65, w: 0.75, y: [4.35, 5.75], o: SASH(1)},
        {s: 7.90, w: 2.65, y: [3.80, 6.20], o: SHOP(3)},
        {s: 1.75, w: 1.30, y: [6.95, 9.05], o: SASH(2)},
        {s: 4.65, w: 0.75, y: [7.45, 8.75], o: SASH(1)},
        {s: 7.90, w: 2.65, y: [6.95, 9.05], o: SASH(3)},
      ],
    }],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 10.25, 9.35, 9.95, C.stone, 6);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: RG, pitch: 2.6, w: 0.95, o: {...SASH(2), depth: 0.16}},
      {y: R1, pitch: 2.6, w: 0.95, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.6, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fAmstel, fKg826],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
