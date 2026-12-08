import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, longBand, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './herengracht-515-footprints.json';
import {C, DOOR, drawCornice, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, RIBBON, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Herengracht 507-515 / Vijzelstraat 24 complex (BAG 0363100012175168, 1928).
 * Combines the 1928 red-brick & white-banded Vijzelstraat facade (cantilevered balconies, stair-light
 * slots, continuous white 1st-floor window band over black shopfronts) with the classical 5-bay
 * sandstone palace #507 on Herengracht (giant Corinthian pilasters, pediment, double curved stoop).
 */
export function buildHerengracht515(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  const vijzelBays = [3.10, 8.65, 11.75, 14.85, 17.95, 22.80];

  // Vijzelstraat East frontage (s 0..24.20 yt=21.48, s 24.20..28.12 yt=24.33)
  const fVijzel: Front = {
    tag: 'w01-102',
    a: [18.24, 17.47],
    b: [23.90, -10.07],
    n: norm2(27.54, 5.66),
    ownEdge: true,
    segs: [
      {
        s: [0, 28.12],
        bands: [[6.85, C.stone], [99, C.red]],
        wins: [
          // Ground shopfronts & walnut double door
          {s: 2.50, w: 3.20, y: [0.35, 3.05], o: SHOP(3)},
          {s: 5.50, w: 1.45, y: [0.25, 3.05], o: DOOR(C.walnut)},
          {s: 11.80, w: 8.40, y: [0.30, 3.15], o: SHOP(5)},
          {s: 18.20, w: 1.50, y: [0.25, 3.15], o: DOOR(C.dark)},
          {s: 21.40, w: 3.40, y: [0.30, 3.15], o: SHOP(3)},
          // Continuous 1st-floor horizontal window strip
          ...[1.2, 2.8, 4.4, 6.0, 7.6, 9.2, 10.8, 12.4, 14.0, 15.6, 17.2, 18.8, 20.4, 22.0, 23.4].map(s => ({
            s, w: 1.15, y: [4.35, 6.15] as [number, number], o: SASH(2),
          })),
          // Upper 4 storeys: 6 balcony-bay French windows + 2 vertical stair slots
          ...vijzelBays.flatMap(s => [
            {s, w: 2.05, y: [7.85, 10.05] as [number, number], o: SASH(2)},
            {s, w: 2.05, y: [11.05, 13.45] as [number, number], o: SASH(2)},
            {s, w: 2.05, y: [14.35, 16.75] as [number, number], o: SASH(2)},
            {s, w: 2.05, y: [17.65, 19.95] as [number, number], o: SASH(2)},
          ]),
          ...[6.15, 20.35].flatMap(s => [
            {s, w: 0.72, y: [7.85, 10.25] as [number, number], o: RIBBON(1, 2)},
            {s, w: 0.72, y: [10.95, 13.55] as [number, number], o: RIBBON(1, 2)},
            {s, w: 0.72, y: [14.25, 16.85] as [number, number], o: RIBBON(1, 2)},
            {s, w: 0.72, y: [17.55, 19.95] as [number, number], o: RIBBON(1, 2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // Continuous white podium cornice + brick balcony parapet
      longBand(tools, F, 0.05, 24.15, 6.55, 7.05, 0.36, C.stone);
      longBand(tools, F, 0.05, 24.15, 7.05, 7.75, 0.42, C.red);
      longBand(tools, F, 0.05, 24.15, 20.45, 21.35, 0.30, C.stone);
      // Cantilevered white-soffit balconies with black iron rails across 3 upper tiers
      for (const s of vijzelBays) {
        for (const yB of [10.65, 13.95, 17.25]) {
          slab(tools, F.f, s, yB, 2.25, 0.22, 0.85, C.stone, -0.10);
          slab(tools, F.f, s, yB + 0.22, 2.25, 0.72, 0.10, C.charcoal, 0.65);
        }
      }
    },
  };

  // Herengracht South canal front: #507 sandstone mansion (s 0..13.42), #509-513 (s 13.42..26.50)
  const fHeren: Front = {
    tag: 'w02-193',
    a: [-19.28, 10.87],
    b: [7.35, 16.87],
    n: norm2(-6.00, 26.63),
    ownEdge: true,
    segs: [
      // #507 classical sandstone palace (s 0..13.42, st=15.82, yt=18.11)
      {
        s: [0, 13.42],
        bands: [[99, C.stone]],
        wins: [
          // Souterrain windows (central door masked behind curved double stoop)
          ...[3.20, 5.20, 10.40, 12.20].map(s => ({s, w: 1.15, y: [0.55, 1.75] as [number, number], o: SASH(2)})),
          // Beletage: central entrance + 4 tall sashes
          {s: 7.80, w: 1.50, y: [2.45, 5.45], o: DOOR(C.dark)},
          {s: 7.80, w: 1.50, y: [5.65, 6.45], o: {...SASH(2), bars: [0.40]}},
          ...[3.20, 5.20, 10.40, 12.20].map(s => ({s, w: 1.35, y: [2.75, 6.45] as [number, number], o: SASH(3)})),
          // 1st & 2nd floor
          ...[3.20, 5.20, 7.80, 10.40, 12.20].flatMap(s => [
            {s, w: 1.30, y: [7.45, 10.55] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [11.45, 13.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #509-#513 curved/angled section (s 13.42..26.50)
      {
        s: [13.42, 26.50],
        bands: [[4.35, C.stone], [99, C.brick]],
        wins: [
          {s: 17.50, w: 2.35, y: [0.35, 3.25], o: SHOP(2)},
          {s: 20.00, w: 1.30, y: [0.25, 3.15], o: DOOR(C.walnut)},
          {s: 22.30, w: 2.35, y: [0.35, 3.25], o: SHOP(2)},
          ...[16.8, 19.2, 21.6, 23.6].flatMap(s => [
            {s, w: 1.20, y: [4.65, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.20, y: [7.75, 10.55] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [11.45, 14.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // #507 double curved stone stoop, Corinthian sandstone pilasters & heavy pediment cornice
      drawStoop(tools, F, 7.80, 4.10, 2.25, 1.95, true);
      for (const sp of [4.15, 6.45, 9.15, 11.20]) {
        slab(tools, F.f, sp, 2.25, 0.38, 11.95, 0.28, C.stone, -0.06);
      }
      slab(tools, F.f, 7.80, 6.75, 2.35, 0.42, 0.42, C.stone, -0.06);
      drawCornice(tools, F, 2.24, 13.42, 14.15, 15.75, C.stone, 10);
      // #509-513 podium cornice
      longBand(tools, F, 14.02, 24.40, 4.15, 4.55, 0.30, C.stone);
    },
  };

  // #515 corner wing on Herengracht (own chord so upper facade trim sits flush with zero z-fight)
  const fHeren515: Front = {
    tag: 'w02-193',
    a: [7.35, 16.87],
    b: [15.94, 18.61],
    n: norm2(-1.74, 8.59),
    ownEdge: true,
    segs: [
      {
        s: [0, 8.76],
        bands: [[6.85, C.stone], [99, C.red]],
        wins: [
          {s: 4.20, w: 5.40, y: [0.35, 3.15], o: SHOP(4)},
          ...[1.1, 3.5, 5.9, 7.8].map(s => ({s, w: 1.25, y: [4.35, 6.15] as [number, number], o: SASH(2)})),
          ...[1.5, 4.5, 7.2].flatMap(s => [
            {s, w: 1.45, y: [7.85, 10.15] as [number, number], o: SASH(2)},
            {s, w: 1.45, y: [11.05, 13.45] as [number, number], o: SASH(2)},
            {s, w: 1.45, y: [14.35, 16.75] as [number, number], o: SASH(2)},
            {s, w: 1.45, y: [17.65, 19.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      longBand(tools, F, 0.05, 8.70, 6.55, 7.05, 0.34, C.stone);
      longBand(tools, F, 0.05, 8.70, 20.15, 20.95, 0.28, C.stone);
    },
  };

  // West garden/side wing (w05-283, stone classical elevation)
  const fWest: Front = {
    tag: 'w05-283',
    a: [-13.05, -16.14],
    b: [-18.41, 7.11],
    n: norm2(-23.25, -5.36),
    segs: [
      {
        s: [0, 23.86],
        bands: [[99, C.stone]],
        wins: [2.0, 4.8, 7.6, 10.2, 16.0, 19.0, 22.0].flatMap(s => [
          {s, w: 1.25, y: [2.75, 5.85] as [number, number], o: SASH(2)},
          {s, w: 1.25, y: [6.85, 9.65] as [number, number], o: SASH(2)},
          {s, w: 1.20, y: [10.65, 13.25] as [number, number], o: SASH(2)},
        ]),
      },
    ],
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: RG, pitch: 2.7, w: 1.05, o: {...SASH(2), depth: 0.16}},
      {y: R1, pitch: 2.7, w: 1.05, o: {...SASH(2), depth: 0.16}},
      {y: R2, pitch: 2.7, w: 1.00, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 13.0) rows.push({y: R3, pitch: 2.7, w: 1.00, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.red]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fVijzel, fHeren, fHeren515, fWest],
    wall: C.red,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.red,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
