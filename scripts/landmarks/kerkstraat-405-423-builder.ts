import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './kerkstraat-405-423-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, RIBBON, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/** Kerkstraat 405-423 (8 panden): #405 cantilevered balconies, #409 charcoal garage, #411-#413 Neo-Renaissance twins, #415-#423 ochre block. */
export function buildKerkstraat405423(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fKerk: Front = {
    tag: 'w01-163',
    a: [0.50, 13.33],
    b: [39.95, 1.59],
    n: norm2(0.2853, 0.9584),
    ownEdge: true,
    segs: [
      // #405 (p0, s=0..7.59, yt=12.57)
      {
        s: [0, 7.59],
        bands: [[3.25, C.brick], [99, C.brick]],
        wins: [
          {s: 4.85, w: 0.90, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...[1.00, 2.75, 6.60].map(s => ({s, w: 0.88, y: RG, o: SASH(2)})),
          ...[1.00, 2.75, 4.85, 6.60].flatMap(s => [
            {s, w: 0.85, y: R1, o: SASH(2)},
            {s, w: 0.85, y: R2, o: SASH(2)},
            {s, w: 0.82, y: R3, o: SASH(2)},
          ]),
        ],
      },
      // #407 (p1, s=7.59..11.34, yt=11.69, actual wall 7.59..9.73)
      {
        s: [7.59, 11.34],
        bands: [[99, C.brick]],
        wins: [
          {s: 8.22, w: 0.50, y: [0.25, 2.75], o: DOOR(C.dark)},
          {s: 9.10, w: 0.50, y: RG, o: SASH(1)},
          ...[8.22, 9.10].flatMap(s => [
            {s, w: 0.50, y: R1, o: SASH(1)},
            {s, w: 0.50, y: R2, o: SASH(1)},
            {s, w: 0.48, y: [9.85, 11.20] as [number, number], o: SASH(1)},
          ]),
        ],
      },
      // #409 (p2, s=11.34..15.21, st=10.78, yt=13.16)
      {
        s: [11.34, 15.21],
        bands: [[3.05, C.stone], [99, C.charcoal]],
        wins: [
          {s: 13.28, w: 2.35, y: [0.20, 2.75], o: SHOP(3)},
          ...[12.15, 13.28, 14.40].flatMap(s => [
            {s, w: 0.68, y: [3.65, 5.75] as [number, number], o: SASH(2)},
            {s, w: 0.68, y: [6.45, 8.35] as [number, number], o: SASH(2)},
            {s, w: 0.66, y: [9.00, 10.25] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #411-#413 (p3-p4, s=15.21..22.63, yt=16.89)
      {
        s: [15.21, 22.63],
        bands: [[3.30, C.brick], [99, C.red]],
        wins: [
          {s: 17.06, w: 0.82, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 20.77, w: 0.82, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...[15.95, 18.18, 19.65, 21.88].map(s => ({s, w: 0.68, y: RG, o: SASH(2)})),
          ...[15.95, 17.06, 18.18, 19.65, 20.77, 21.88].flatMap(s => [
            {s, w: 0.68, y: R1, o: SASH(2)},
            {s, w: 0.68, y: R2, o: SASH(2)},
            {s, w: 0.66, y: R3, o: SASH(2)},
          ]),
        ],
      },
      // #415-#423 (p5-p7, s=22.63..41.16, yt=11.86..12.11, inset 34.98..37.24 yt=8.98)
      {
        s: [22.63, 41.16],
        bands: [[99, C.tile]],
        wins: [
          {s: 29.00, w: 1.55, y: [0.20, 2.75], o: SHOP(2)},
          ...[23.80, 25.60, 27.30, 30.80, 32.50, 34.10, 38.20, 40.00].flatMap(s => [
            {s, w: 1.25, y: [0.55, 2.65] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.25, y: [3.65, 5.75] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.25, y: [6.75, 8.75] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.20, y: [9.45, 11.25] as [number, number], o: RIBBON(2, 1)},
          ]),
          {s: 29.00, w: 1.40, y: [3.65, 5.75], o: RIBBON(2, 1)},
          {s: 29.00, w: 1.40, y: [6.75, 8.75], o: RIBBON(2, 1)},
          {s: 36.10, w: 1.15, y: [0.55, 2.65], o: RIBBON(2, 1)},
          {s: 36.10, w: 1.15, y: [3.65, 5.75], o: RIBBON(2, 1)},
          {s: 36.10, w: 1.15, y: [6.55, 8.35], o: RIBBON(2, 1)},
        ],
      },
    ],
    extra: (tools, F) => {
      // #405 horizontal stone bands, cornice & cantilevered balconies
      for (const yB of [3.22, 6.45, 9.55]) slab(tools, F.f, 3.80, yB, 7.10, 0.18, 0.22, C.stone, -0.10);
      drawCornice(tools, F, 0.20, 7.45, 12.05, 12.50, C.stone, 5);
      for (const yB of [3.55, 6.75]) {
        slab(tools, F.f, 1.88, yB, 2.15, 0.18, 0.78, C.stone, -0.10);
        slab(tools, F.f, 1.88, yB + 0.18, 2.15, 0.80, 0.12, C.walnut, 0.56);
      }
      // #409 gable trim
      drawGableTrim(tools, F, 13.28, 10.75, 3.55, 12.95, C.stone, true);
      // #411-#413 stone bands, heavy eaves & hoist beams
      for (const yB of [3.25, 6.45]) slab(tools, F.f, 18.92, yB, 7.10, 0.18, 0.22, C.stone, -0.10);
      drawCornice(tools, F, 15.35, 18.80, 14.10, 14.65, C.stone, 4, 17.06);
      drawCornice(tools, F, 19.05, 22.50, 14.10, 14.65, C.stone, 4, 20.77);
      // #415-#423 projecting balcony decks & curved rails
      drawStoop(tools, F, 29.00, 2.0, 0.35, 0.75, false);
      for (const sx of [25.60, 32.20]) {
        for (const yB of [3.45, 6.55]) {
          slab(tools, F.f, sx, yB, 2.50, 0.18, 0.78, C.plinth, -0.10);
          slab(tools, F.f, sx, yB + 0.18, 2.50, 0.80, 0.12, C.walnut, 0.56);
        }
      }
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.7, w: 0.95, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fKerk],
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 12.2,
    setbackColour: C.tile,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.flatRoof : C.plinth),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
