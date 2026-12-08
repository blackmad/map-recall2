import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './herengracht-571-587-utrechtsestraat-14-18a-footprints.json';
import {C, DOOR, drawCornice, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Herengracht 571-587 & Utrechtsestraat 14-18A (10 contiguous panden anchored at BAG 0363100012178853):
 *  - Herengracht S canal front (W->E, s=0..71.43):
 *      #571-573 (p0, s=0..26.52) red-brown brick twin-door mansion with double stoop & sandstone garlands;
 *      #575 (p1, s=26.52..39.56) dark brown 3-bay house with stone souterrain & cornice;
 *      #579 (p2, s=39.56..49.29) warm brown brick with stone souterrain & quoins;
 *      #581 (p3, s=49.29..59.01) red-brown brick with stone souterrain, stoop & garlands;
 *      #583 (p4, s=59.01..62.75) brown brick 2-bay house;
 *      #585 (p5, s=62.75..66.42) tall brick 2-bay house;
 *      #587 / Utr 18A (p6, s=66.42..71.43) brown brick corner house with dark shopfront.
 *  - Utrechtsestraat E front (S->N, s=0..20.62):
 *      #18A corner (p6, s=0..5.47), #18 (p7, s=5.47..12.39), #16 (p8, s=13.32..15.73), #14 (p9, s=16.50..20.62).
 */
export function buildHerengracht571587Utrechtsestraat1418a(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fHeren: Front = {
    tag: 'w01-163',
    a: [-6.41, 12.48],
    b: [61.98, -8.13],
    n: norm2(0.289, 0.957),
    ownEdge: true,
    segs: [
      // #571-573 (p0, s=0..26.52)
      {
        s: [0, 26.52],
        bands: [[1.65, C.plinth], [99, C.red]],
        wins: [
          {s: 11.75, w: 1.05, y: [1.65, 4.45], o: DOOR(C.dark)},
          {s: 14.55, w: 1.05, y: [1.65, 4.45], o: DOOR(C.dark)},
          ...[2.2, 5.4, 8.6, 17.7, 20.9, 24.1].map(s => ({s, w: 1.15, y: [1.85, 4.45] as [number, number], o: SASH(2)})),
          ...[2.2, 5.4, 8.6, 11.75, 14.55, 17.7, 20.9, 24.1].flatMap(s => [
            {s, w: 1.15, y: [5.35, 8.25] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [9.15, 11.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #575 (p1, s=26.52..39.56)
      {
        s: [26.52, 39.56],
        bands: [[1.75, C.plinth], [99, C.brick]],
        wins: [
          {s: 33.00, w: 1.25, y: [0.35, 3.65], o: DOOR(C.dark)},
          ...[28.3, 30.6, 35.4, 37.7].map(s => ({s, w: 1.15, y: [1.75, 4.45] as [number, number], o: SASH(2)})),
          ...[28.3, 30.6, 33.0, 35.4, 37.7].flatMap(s => [
            {s, w: 1.15, y: [5.35, 8.25] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [9.15, 11.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #579 (p2, s=39.56..49.29)
      {
        s: [39.56, 49.29],
        bands: [[1.75, C.plinth], [99, C.brick]],
        wins: [
          {s: 41.35, w: 1.05, y: [1.65, 4.35], o: DOOR(C.dark)},
          {s: 44.45, w: 1.15, y: [1.75, 4.35], o: SASH(2)},
          {s: 47.45, w: 1.15, y: [1.75, 4.35], o: SASH(2)},
          ...[41.35, 44.45, 47.45].flatMap(s => [
            {s, w: 1.15, y: [5.25, 8.05] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [8.95, 11.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #581 (p3, s=49.29..59.01)
      {
        s: [49.29, 59.01],
        bands: [[1.75, C.plinth], [99, C.red]],
        wins: [
          {s: 51.05, w: 1.05, y: [1.65, 4.35], o: DOOR(C.dark)},
          {s: 54.15, w: 1.15, y: [1.75, 4.35], o: SASH(2)},
          {s: 57.25, w: 1.15, y: [1.75, 4.35], o: SASH(2)},
          ...[51.05, 54.15, 57.25].flatMap(s => [
            {s, w: 1.15, y: [5.25, 8.05] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [8.95, 11.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #583 (p4, s=59.01..62.75)
      {
        s: [59.01, 62.75],
        bands: [[1.65, C.plinth], [99, C.brick]],
        wins: [
          ...[60.05, 61.75].flatMap(s => [
            {s, w: 0.95, y: [1.65, 4.25] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [5.15, 7.85] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [8.75, 11.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #585 (p5, s=62.75..66.42)
      {
        s: [62.75, 66.42],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: [
          {s: 64.58, w: 2.35, y: [0.25, 2.95], o: SHOP(2)},
          ...[63.70, 65.45].flatMap(s => [
            {s, w: 0.95, y: [4.25, 6.85] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.85, 10.25] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [11.25, 13.45] as [number, number], o: SASH(2)},
            {s, w: 0.85, y: [14.45, 16.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #587 corner (p6, s=66.42..71.43)
      {
        s: [66.42, 71.43],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: [
          {s: 68.90, w: 3.35, y: [0.25, 2.95], o: SHOP(3)},
          ...[67.65, 70.15].flatMap(s => [
            {s, w: 1.05, y: [4.25, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.85, 10.25] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [11.25, 13.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // #571-573 double stoop & sandstone garlands
      drawStoop(tools, F, 13.15, 3.80, 1.55, 1.45);
      for (const sG of [10.3, 13.15, 16.0]) slab(tools, F.f, sG, 4.65, 0.35, 6.40, 0.18, C.stone, -0.06);
      drawCornice(tools, F, 0.20, 26.40, 11.85, 12.45, C.stone, 8);
      // #575 cornice flush with wall top (y=12.58) so the eave loop is closed
      slab(tools, F.f, 33.04, 12.00, 13.08, 0.58, 0.48, C.stone, -0.16);
      for (let k = 0; k < 5; k++) slab(tools, F.f, 26.60 + (k + 0.5) * (12.85 / 5), 11.62, 0.22, 0.42, 0.40, C.stone, -0.14);
      drawStoop(tools, F, 41.35, 2.00, 1.55, 1.30);
      drawCornice(tools, F, 39.65, 49.20, 11.65, 12.25, C.stone, 4);
      drawStoop(tools, F, 51.05, 2.00, 1.55, 1.30);
      for (const sG of [52.6, 55.7]) slab(tools, F.f, sG, 4.65, 0.32, 6.20, 0.18, C.stone, -0.06);
      drawCornice(tools, F, 49.40, 58.90, 11.75, 12.35, C.stone, 4);
      drawCornice(tools, F, 59.10, 62.65, 13.30, 13.90, C.stone, 2);
      drawCornice(tools, F, 62.85, 66.30, 18.45, 19.15, C.stone, 2);
      drawCornice(tools, F, 66.50, 71.30, 15.25, 15.90, C.stone, 3);
    },
  };

  const fUtrechts: Front = {
    tag: 'w03-77',
    a: [62.89, -9.78],
    b: [58.20, -29.86],
    n: norm2(0.974, -0.228),
    ownEdge: true,
    segs: [
      // #18A corner (p6, s=0..5.47)
      {
        s: [0, 5.47],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: [
          {s: 2.75, w: 3.65, y: [0.25, 2.95], o: SHOP(3)},
          ...[1.45, 4.05].flatMap(s => [
            {s, w: 1.05, y: [4.25, 6.85] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.85, 10.35] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [11.35, 13.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #18 Pita Queen (p7, s=5.47..12.39)
      {
        s: [5.47, 12.39],
        bands: [[3.45, C.charcoal], [99, C.red]],
        wins: [
          {s: 8.95, w: 4.85, y: [0.25, 3.05], o: SHOP(4)},
          ...[6.75, 8.95, 11.15].flatMap(s => [
            {s, w: 1.05, y: [4.35, 6.95] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [7.85, 10.35] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [11.25, 13.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #16 SLA (p8, s=12.39..16.50)
      {
        s: [12.39, 16.50],
        bands: [[3.45, C.stone], [99, C.charcoal]],
        wins: [
          {s: 14.45, w: 2.95, y: [0.25, 2.95], o: SHOP(3)},
          ...[13.45, 15.45].flatMap(s => [
            {s, w: 0.95, y: [4.35, 6.85] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.75, 10.15] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [11.05, 13.05] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #14 O Mai (p9, s=16.50..20.62)
      {
        s: [16.50, 20.62],
        bands: [[3.45, C.tile], [99, C.brick]],
        wins: [
          {s: 18.55, w: 2.95, y: [0.25, 2.95], o: SHOP(3)},
          ...[17.55, 19.55].flatMap(s => [
            {s, w: 0.95, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.65, 9.95] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [10.85, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.15, 5.35, 15.75, 16.35, C.stone, 3);
      // #18 central stone bay pilasters & horizontal stone bands (clear of s=8.95 window)
      for (const yB of [7.35, 10.75]) slab(tools, F.f, 8.95, yB, 6.50, 0.22, 0.20, C.stone, -0.08);
      for (const sP of [7.75, 10.15]) slab(tools, F.f, sP, 7.65, 0.40, 2.85, 0.32, C.stone, -0.08);
      drawCornice(tools, F, 5.55, 12.25, 15.95, 16.55, C.stone, 4);
      drawCornice(tools, F, 12.45, 16.40, 14.05, 14.65, C.stone, 2);
      drawCornice(tools, F, 16.60, 20.50, 13.45, 14.05, C.stone, 2);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w)
    || (w.n[0] < -0.85 && w.cx < -8.0)
    || (w.n[1] < -0.85 && w.cz < -27.5);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 13.0) rows.push({y: R3, pitch: 2.7, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fHeren, fUtrechts],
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
