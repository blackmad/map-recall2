import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './leidsegracht-47-63-prinsengracht-669-671-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Leidsegracht 47-63 / Prinsengracht 669-671 (12 panden, 1650-1938):
 * Canal block from Kerkstraat to Prinsengracht (RM 3333-3336, 3338-3342, 4368).
 */
export function buildLeidsegracht4763Prinsengracht669671(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // Leidsegracht 47-63 (NW, deg=330, L=46.70): shifted by -4.05 so p=0 (#47) starts at s=0
  const fLeidse: Front = {
    tag: 'w05-330',
    a: [-0.15, -2.87],
    b: [-40.58, 20.51],
    n: norm2(-0.5007, -0.8656),
    ownEdge: true,
    segs: [
      {
        // #47 (p=0, s=0..4.05, st=10.70): red-brown 2-bay
        s: [0, 4.05],
        bands: [[1.20, C.plinth], [99, C.red]],
        wins: [
          {s: 0.72, w: 0.75, y: [1.35, 3.65], o: DOOR(C.dark)},
          {s: 2.00, w: 0.85, y: [1.45, 3.75], o: SASH(2)},
          {s: 3.35, w: 0.85, y: [1.45, 3.75], o: SASH(2)},
          ...[0.72, 2.00, 3.35].flatMap(s => [
            {s, w: 0.78, y: [4.65, 7.15] as [number, number], o: SASH(2)},
            {s, w: 0.75, y: [8.05, 10.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #49 (p=1, s=4.05..7.84, yt=10.45): charcoal 2-bay
        s: [4.05, 7.84],
        bands: [[1.20, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 4.95, w: 0.85, y: [1.35, 3.65], o: DOOR(C.dark)},
          {s: 6.45, w: 1.00, y: [1.45, 3.75], o: SASH(2)},
          ...[4.95, 6.45].flatMap(s => [
            {s, w: 0.95, y: [4.65, 7.15] as [number, number], o: SASH(2)},
            {s, w: 0.90, y: [7.95, 9.85] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #51 (p=2, s=7.84..12.06, st=8.24): brown brick 2-bay with bell gable
        s: [7.84, 12.06],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 8.85, w: 0.85, y: [1.35, 3.65], o: DOOR(C.dark)},
          {s: 10.55, w: 1.00, y: [1.45, 3.75], o: SASH(2)},
          ...[8.85, 10.55].flatMap(s => [
            {s, w: 0.95, y: [4.65, 7.15] as [number, number], o: SASH(2)},
            {s, w: 0.88, y: [7.60, 8.10] as [number, number], o: SASH(1)},
          ]),
        ],
      },
      {
        // #53 (p=3, s=12.06..15.95, st=7.65..9.09): brown brick 2-bay with bell gable
        s: [12.06, 15.95],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 13.20, w: 0.85, y: [1.35, 3.65], o: DOOR(C.dark)},
          {s: 15.10, w: 0.95, y: [1.45, 3.75], o: SASH(2)},
          ...[13.20, 15.10].map(s => ({s, w: 0.90, y: [4.65, 7.15] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #55 (p=4, s=15.95..20.17, st=7.34, yt=12.86): charcoal 3-bay with white lower pui & bell gable
        s: [15.95, 20.17],
        bands: [[3.75, C.stone], [99, C.charcoal]],
        wins: [
          {s: 19.35, w: 0.85, y: [1.35, 3.55], o: DOOR(C.dark)},
          ...[16.85, 18.10].map(s => ({s, w: 0.90, y: [1.45, 3.55] as [number, number], o: SASH(2)})),
          ...[16.85, 18.10, 19.35].map(s => ({s, w: 0.88, y: [4.35, 6.75] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #57 (p=5, s=20.17..26.51, st=12.53, yt=17.63): tall brown brick 3-bay with stepped gable & festoons
        s: [20.17, 26.51],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 21.15, w: 0.90, y: [0.35, 3.05], o: DOOR(C.dark)},
          {s: 23.35, w: 2.05, y: [0.65, 3.15], o: SHOP(3)},
          {s: 25.55, w: 0.90, y: [0.35, 3.05], o: DOOR(C.dark)},
          ...[21.35, 23.35, 25.35].flatMap(s => [
            {s, w: 1.15, y: [4.35, 7.25] as [number, number], o: SASH(2)},
            {s, w: 1.10, y: [8.15, 10.85] as [number, number], o: SASH(2)},
            {s, w: 1.05, y: [11.65, 12.40] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #59 (p=6, s=26.51..32.79, splits at 28.61 & 30.98, st=14.07): red-brown brick 3-bay with bell gable
        s: [26.51, 32.79],
        bands: [[1.20, C.plinth], [99, C.red]],
        wins: [
          {s: 31.85, w: 0.90, y: [0.35, 3.15], o: DOOR(C.dark)},
          ...[27.55, 29.80].map(s => ({s, w: 1.10, y: [0.85, 3.45] as [number, number], o: SASH(2)})),
          ...[27.55, 29.80, 31.85].flatMap(s => [
            {s, w: 1.05, y: [4.55, 7.55] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [8.55, 11.20] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #61 (p=7, s=32.79..38.99, st=9.25, yt=14.44): charcoal 3-bay
        s: [32.79, 38.99],
        bands: [[1.20, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 33.90, w: 0.90, y: [0.35, 3.05], o: DOOR(C.dark)},
          ...[35.90, 37.90].map(s => ({s, w: 1.05, y: [1.35, 3.75] as [number, number], o: SASH(2)})),
          ...[33.90, 35.90, 37.90].flatMap(s => [
            {s, w: 1.00, y: [4.65, 7.25] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.95, 9.10] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      {
        // #63 (p=8, s=38.99..46.70, splits at 41.13 & 44.46): brown brick corner
        s: [38.99, 46.70],
        bands: [[1.20, C.plinth], [99, C.brick]],
        wins: [
          {s: 40.06, w: 0.90, y: [0.35, 3.05], o: DOOR(C.dark)},
          ...[42.80, 45.55].map(s => ({s, w: 1.05, y: [1.35, 3.85] as [number, number], o: SASH(2)})),
          ...[40.06, 42.80, 45.55].flatMap(s => [
            {s, w: 1.05, y: [4.75, 7.55] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [8.45, 10.95] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawGableTrim(tools, F, 2.02, 10.70, 3.20, 12.60, C.stone, false);
      drawCornice(tools, F, 4.05, 7.84, 9.95, 10.45, C.stone, 3);
      drawGableTrim(tools, F, 9.95, 8.24, 3.20, 12.65, C.stone, true);
      drawGableTrim(tools, F, 14.00, 8.50, 3.20, 12.80, C.stone, true);
      drawStoop(tools, F, 19.35, 1.45, 1.15, 1.05, true);
      drawGableTrim(tools, F, 18.06, 7.34, 3.50, 12.75, C.stone, true);
      drawGableTrim(tools, F, 23.34, 12.53, 4.40, 17.50, C.stone, true);
      drawGableTrim(tools, F, 29.65, 13.08, 4.40, 15.35, C.stone, true);
      drawGableTrim(tools, F, 35.89, 9.25, 4.20, 14.30, C.stone, true);
      drawCornice(tools, F, 38.99, 46.70, 11.40, 11.95, C.stone, 5);
    },
  };

  // Prinsengracht 669-671 + #63 side (SW, deg=227, L=24.15): p=8 (#63), p=10 (#669), p=11 (#671)
  const fPrinsen: Front = {
    tag: 'w01-227',
    a: [-40.43, 20.70],
    b: [-24.06, 38.45],
    n: norm2(-0.7351, 0.6780),
    ownEdge: true,
    segs: [
      {
        // #63 corner side wing (p=8, s=0..11.41, yt=11.94): brown brick
        s: [0, 11.41],
        bands: [[1.25, C.stone], [99, C.brick]],
        wins: [
          ...[6.85, 9.45].map(s => ({s, w: 1.25, y: [1.55, 4.25] as [number, number], o: SASH(2)})),
          ...[6.85, 9.45].map(s => ({s, w: 1.25, y: [5.35, 8.25] as [number, number], o: SASH(2)})),
          ...[6.85, 9.45].map(s => ({s, w: 1.05, y: [9.45, 11.15] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #669 (p=10, s=11.41..17.98, splits at 13.00 & 16.67, st=13.76..16.74): brown brick arched portal
        s: [11.41, 17.98],
        bands: [[1.15, C.plinth], [99, C.brick]],
        wins: [
          {s: 12.20, w: 0.90, y: [0.35, 3.05], o: DOOR(C.dark)},
          {s: 14.85, w: 2.35, y: [0.25, 3.15], o: DOOR(C.dark)},
          ...[12.20, 14.85, 17.32].flatMap(s => [
            {s, w: s > 13.1 && s < 16.5 ? 1.35 : 0.85, y: [4.35, 7.25] as [number, number], o: SASH(s > 13.1 && s < 16.5 ? 2 : 1)},
            {s, w: s > 13.1 && s < 16.5 ? 1.30 : 0.85, y: [8.15, 10.65] as [number, number], o: SASH(s > 13.1 && s < 16.5 ? 2 : 1)},
            {s, w: s > 13.1 && s < 16.5 ? 1.25 : 0.80, y: [11.45, 13.35] as [number, number], o: SASH(s > 13.1 && s < 16.5 ? 2 : 1)},
          ]),
        ],
      },
      {
        // #671 (p=11, s=17.98..24.14, st=11.69, yt=16.64): brown brick 3-bay with stoop & neck gable
        s: [17.98, 24.14],
        bands: [[1.55, C.plinth], [99, C.brick]],
        wins: [
          ...[19.15, 21.05].map(s => ({s, w: 1.05, y: [1.75, 4.15] as [number, number], o: SASH(2)})),
          {s: 23.00, w: 1.00, y: [1.65, 4.25], o: DOOR(C.dark)},
          ...[19.15, 21.05, 23.00].flatMap(s => [
            {s, w: 1.05, y: [5.05, 7.75] as [number, number], o: SASH(2)},
            {s, w: 1.00, y: [8.65, 11.10] as [number, number], o: SASH(2)},
          ]),
        ],
      },
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0, 11.41, 11.35, 11.90, C.stone, 7);
      drawCornice(tools, F, 11.41, 17.98, 15.85, 16.65, C.stone, 5, 14.85);
      drawStoop(tools, F, 23.00, 1.75, 1.45, 1.20, true);
      drawGableTrim(tools, F, 21.05, 11.69, 4.10, 16.45, C.stone, true);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || w.yb > 0.5 || w.len < 2.8 || w.yt < 5.0;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: [0.8, 3.2], pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}},
      {y: [4.2, 6.8], pitch: 2.8, w: 1.00, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 10.2) rows.push({y: [7.8, 9.8], pitch: 2.8, w: 0.95, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fLeidse, fPrinsen],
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
