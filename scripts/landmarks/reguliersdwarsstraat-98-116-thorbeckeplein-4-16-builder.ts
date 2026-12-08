import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './reguliersdwarsstraat-98-116-thorbeckeplein-4-16-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, isBlockedAlongWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, RIBBON, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Reguliersdwarsstraat 98-116 & Thorbeckeplein 4-16 (9 contiguous panden anchored at BAG 0363100012253315):
 *  - Reguliersdwarsstraat N front (E->W, s=0..74.38):
 *      #116 (p4, s=0..9.55) red-brown corner building;
 *      #108-114 (p3, s=9.55..31.76) brick warehouse with 3 ground arches, 5 shuttered bay columns & stair tower;
 *      #106 (p2, s=31.76..46.67) white-plastered classical GARAGE with 3 carriage doors, brown brick upper & twin dormers;
 *      #100 (p1, s=46.67..61.56) low 2-storey shuttered brick house;
 *      #98 (p0, s=61.56..74.38) 4-storey dark brick 2022 infill with stone plinth & Juliet rails.
 *  - Thorbeckeplein E front (S->N, s=0..37.08):
 *      #16 (p8, s=0..5.50), #14 (p7, s=5.50..9.32), #6-12 (p6, s=9.32..29.52), #4 (p4, s=29.52..37.08).
 */
export function buildReguliersdwarsstraat98116Thorbeckeplein416(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fRegDw: Front = {
    tag: 'w01-13',
    a: [67.63, 8.59],
    b: [-4.90, -7.90],
    n: norm2(0.222, -0.975),
    ownEdge: true,
    segs: [
      // #116 corner (p4, s=0..9.55)
      {
        s: [0, 9.55],
        bands: [[3.45, C.charcoal], [99, C.red]],
        wins: [
          {s: 2.35, w: 2.65, y: [0.25, 2.95], o: SHOP(3)},
          {s: 6.75, w: 3.15, y: [0.25, 2.95], o: SHOP(3)},
          ...[1.75, 4.75, 7.75].flatMap(s => [
            {s, w: 1.25, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [7.55, 9.85] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [10.65, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #108-114 warehouse & stair tower (p3, s=9.55..31.76)
      {
        s: [9.55, 27.58],
        bands: [[99, C.red]],
        wins: [
          {s: 12.35, w: 2.85, y: [0.25, 3.35], o: SHOP(3)},
          {s: 16.55, w: 2.85, y: [0.25, 3.35], o: SHOP(3)},
          {s: 20.75, w: 2.85, y: [0.25, 3.35], o: SHOP(3)},
          {s: 24.95, w: 2.85, y: [0.25, 3.35], o: SHOP(3)},
          ...[11.4, 14.9, 18.4, 21.9, 25.4].flatMap(s => [
            {s, w: 2.15, y: [4.65, 7.65] as [number, number], o: RIBBON(3, 1)},
            {s, w: 2.15, y: [8.85, 11.75] as [number, number], o: RIBBON(3, 1)},
          ]),
        ],
      },
      {
        s: [27.58, 31.76],
        bands: [[99, C.red]],
        wins: [
          {s: 29.65, w: 1.25, y: [0.20, 2.85], o: DOOR(C.red)},
          ...[29.65].flatMap(s => [
            {s, w: 1.35, y: [4.65, 6.45] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [8.25, 10.05] as [number, number], o: SASH(2)},
            {s, w: 1.35, y: [11.65, 13.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #106 white GARAGE (p2, s=31.76..46.67)
      {
        s: [31.76, 46.67],
        bands: [[4.35, C.stone], [99, C.brick]],
        wins: [
          {s: 33.15, w: 0.95, y: [0.20, 3.05], o: DOOR(C.dark)},
          {s: 35.60, w: 2.55, y: [0.20, 3.25], o: DOOR(C.dark)},
          {s: 39.20, w: 2.55, y: [0.20, 3.25], o: DOOR(C.dark)},
          {s: 42.80, w: 2.55, y: [0.20, 3.25], o: DOOR(C.dark)},
          {s: 45.25, w: 0.95, y: [0.20, 3.05], o: DOOR(C.dark)},
          ...[33.15, 35.60, 38.05, 40.50, 42.95, 45.25].map(s => ({
            s, w: 1.25, y: [5.15, 8.25] as [number, number], o: SASH(2),
          })),
        ],
      },
      // #100 low 2-storey shuttered house (p1, s=46.67..61.56)
      {
        s: [46.67, 61.56],
        bands: [[99, C.brick]],
        wins: [
          {s: 48.20, w: 1.05, y: [0.45, 2.85], o: SASH(2)},
          {s: 50.65, w: 0.95, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 53.10, w: 1.05, y: [0.45, 2.85], o: SASH(2)},
          {s: 55.55, w: 0.95, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 58.00, w: 1.05, y: [0.45, 2.85], o: SASH(2)},
          {s: 60.20, w: 1.05, y: [0.45, 2.85], o: SASH(2)},
          ...[48.20, 51.85, 55.55, 59.25].map(s => ({
            s, w: 1.15, y: [3.95, 6.25] as [number, number], o: SASH(2),
          })),
        ],
      },
      // #98 dark brick 2022 apartments (p0, s=61.56..74.38)
      {
        s: [61.56, 74.38],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 64.05, w: 2.35, y: [0.20, 3.05], o: DOOR(C.dark)},
          {s: 68.10, w: 3.15, y: [0.20, 3.05], o: SHOP(3)},
          {s: 72.15, w: 2.35, y: [0.20, 3.05], o: SHOP(2)},
          ...[63.4, 66.2, 69.0, 71.8].flatMap(s => [
            {s, w: 1.45, y: [3.85, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.45, y: [7.65, 10.45] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      // #116 cornice
      drawCornice(tools, F, 0.15, 9.45, 14.85, 15.55, C.stone, 4);
      // #108-114 warehouse cornice + stair tower crest
      drawCornice(tools, F, 9.65, 27.45, 13.05, 13.75, C.stone, 6);
      drawCornice(tools, F, 27.65, 31.65, 15.65, 16.35, C.stone, 2);
      // #106 white cornice over garage pui + main cornice + twin dormers
      drawCornice(tools, F, 31.85, 46.55, 4.15, 4.65, C.stone, 5);
      drawCornice(tools, F, 31.85, 46.55, 9.75, 10.45, C.stone, 6);
      for (const sD of [35.60, 42.80]) {
        slab(tools, F.f, sD, 10.55, 1.85, 2.15, 0.42, C.stone, -0.06);
      }
      // #100 cornice
      drawCornice(tools, F, 46.75, 61.45, 6.85, 7.35, C.stone, 4);
      // #98 Juliet rails (clear of SASH frames) & coping
      for (const sJ of [63.4, 66.2, 69.0, 71.8]) {
        slab(tools, F.f, sJ, 3.88, 1.55, 0.72, 0.06, C.walnut, 0.09);
        slab(tools, F.f, sJ, 7.68, 1.55, 0.72, 0.06, C.walnut, 0.09);
      }
      drawCornice(tools, F, 61.65, 74.25, 12.65, 13.15, C.plinth, 0);
    },
  };

  const fThorbecke: Front = {
    tag: 'w02-103',
    a: [69.94, 46.88],
    b: [68.48, 9.82],
    n: norm2(0.999, -0.039),
    ownEdge: true,
    segs: [
      // #16 (p8, s=0..5.50)
      {
        s: [0, 5.50],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 2.75, w: 3.35, y: [0.25, 2.85], o: SHOP(3)},
          ...[1.25, 2.75, 4.25].flatMap(s => [
            {s, w: 0.92, y: [4.15, 6.75] as [number, number], o: SASH(2)},
            {s, w: 0.92, y: [7.65, 9.95] as [number, number], o: SASH(2)},
            {s, w: 0.88, y: [10.75, 12.55] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #14 (p7, s=5.50..9.32)
      {
        s: [5.50, 9.32],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 7.40, w: 2.65, y: [0.25, 2.85], o: SHOP(2)},
          ...[6.45, 8.35].flatMap(s => [
            {s, w: 0.95, y: [4.15, 6.65] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.55, 9.75] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [10.45, 12.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #6-12 (p6, s=9.32..29.52)
      {
        s: [9.32, 19.40],
        bands: [[3.45, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 14.35, w: 6.40, y: [0.25, 3.05], o: SHOP(4)},
          ...[11.1, 14.35, 17.6].flatMap(s => [
            {s, w: 1.25, y: [4.35, 6.95] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [7.85, 10.15] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [10.85, 12.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        s: [19.40, 29.52],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 24.45, w: 6.40, y: [0.25, 3.05], o: SHOP(4)},
          ...[21.2, 24.45, 27.7].flatMap(s => [
            {s, w: 1.25, y: [4.35, 6.95] as [number, number], o: SASH(2)},
            {s, w: 1.25, y: [7.85, 10.15] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [10.85, 12.75] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #4 corner (p4, s=29.52..37.08)
      {
        s: [29.52, 37.08],
        bands: [[3.45, C.charcoal], [99, C.red]],
        wins: [
          {s: 33.30, w: 4.95, y: [0.25, 3.05], o: SHOP(4)},
          ...[31.0, 33.3, 35.6].flatMap(s => [
            {s, w: 1.15, y: [4.25, 6.75] as [number, number], o: SASH(2)},
            {s, w: 1.15, y: [7.65, 9.95] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [10.75, 12.65] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.15, 5.40, 14.95, 15.65, C.stone, 3);
      drawCornice(tools, F, 5.60, 9.20, 12.75, 13.35, C.stone, 2);
      drawGableTrim(tools, F, 14.35, 13.15, 3.80, 15.65, C.stone, false);
      drawCornice(tools, F, 19.50, 29.40, 13.65, 14.35, C.stone, 5);
      drawCornice(tools, F, 29.60, 36.95, 14.85, 15.55, C.stone, 3);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || (w.n[1] > 0.85 && w.cz > 45.0);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 13.0) rows.push({y: R3, pitch: 2.7, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fRegDw, fThorbecke],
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
