import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './kerkstraat-335-345-footprints.json';
import {C, DOOR, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, RIBBON, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/** Kerkstraat 335-345 (2 panden): #335-#343 cream brick apartments with green balcony rails & dark corner base, paired with #345 modern grey-brown block. */
export function buildKerkstraat335345(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fKerk: Front = {
    tag: 'w01-163',
    a: [-8.28, 15.36],
    b: [27.17, 4.56],
    n: norm2(0.2914, 0.9566),
    ownEdge: true,
    segs: [
      // #335-#343 (p0, s=0..24.25, yt=12.57 then 16.36)
      {
        s: [0, 24.25],
        bands: [[3.15, C.dark], [99, C.brick]],
        wins: [
          {s: 4.50, w: 2.80, y: [0.20, 2.85], o: SHOP(3)},
          {s: 14.50, w: 1.85, y: [0.20, 2.85], o: DOOR(C.dark)},
          ...[1.70, 7.60, 10.20, 17.50, 20.20, 22.80].flatMap(s => [
            {s, w: 1.55, y: [0.40, 2.75] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.55, y: [3.65, 5.75] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.55, y: [6.75, 8.85] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.50, y: [9.85, 11.85] as [number, number], o: RIBBON(2, 1)},
          ]),
          ...[14.50, 17.50, 20.20, 22.80].map(s => ({s, w: 1.45, y: [12.95, 15.15] as [number, number], o: RIBBON(2, 1)})),
          {s: 4.50, w: 2.55, y: [3.65, 5.75], o: RIBBON(3, 1)},
          {s: 4.50, w: 2.55, y: [6.75, 8.85], o: RIBBON(3, 1)},
          {s: 4.50, w: 2.35, y: [9.85, 11.85], o: RIBBON(3, 1)},
        ],
      },
      // #345 (p1, s=24.25..37.06, yt=12.76)
      {
        s: [24.25, 37.06],
        bands: [[3.15, C.charcoal], [99, C.red]],
        wins: [
          {s: 29.80, w: 2.60, y: [0.20, 2.75], o: SHOP(3)},
          ...[26.20, 33.40, 35.60].flatMap(s => [
            {s, w: 1.65, y: [0.45, 2.75] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.65, y: [3.65, 5.85] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.65, y: [6.85, 8.95] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.60, y: [9.85, 11.95] as [number, number], o: RIBBON(2, 1)},
          ]),
          {s: 29.80, w: 2.25, y: [3.65, 5.85], o: RIBBON(3, 1)},
          {s: 29.80, w: 2.25, y: [6.85, 8.95], o: RIBBON(3, 1)},
          {s: 29.80, w: 2.25, y: [9.85, 11.95], o: RIBBON(3, 1)},
        ],
      },
    ],
    extra: (tools, F) => {
      // #335-#343 stone floor slabs + signature green balcony balustrades
      for (const yB of [3.20, 6.30, 9.40]) {
        slab(tools, F.f, 12.10, yB, 22.80, 0.18, 0.20, C.stone, -0.10);
        slab(tools, F.f, 4.50, yB + 0.18, 3.60, 0.72, 0.28, C.walnut, -0.04);
        slab(tools, F.f, 14.50, yB + 0.18, 2.80, 0.72, 0.28, C.walnut, -0.04);
      }
      // #345 horizontal concrete terrace bands
      for (const yB of [3.20, 6.40, 9.50, 12.40]) {
        slab(tools, F.f, 30.65, yB, 12.20, 0.22, 0.18, C.plinth, -0.04);
      }
    },
  };

  const fEast: Front = {
    tag: 'w02-74',
    a: [26.95, 3.71],
    b: [23.43, -9.45],
    n: norm2(0.966, -0.258),
    ownEdge: true,
    segs: [{
      s: [0, 13.62],
      bands: [[3.15, C.charcoal], [99, C.red]],
      wins: [2.20, 5.50, 8.80, 11.80].flatMap(s => [
        {s, w: 1.25, y: RG, o: RIBBON(2, 1)},
        {s, w: 1.25, y: R1, o: RIBBON(2, 1)},
        {s, w: 1.25, y: R2, o: RIBBON(2, 1)},
        {s, w: 1.20, y: R3, o: RIBBON(2, 1)},
      ]),
    }],
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.5, w: 1.15, o: {...RIBBON(2, 1), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.5, w: 1.15, o: {...RIBBON(2, 1), depth: 0.16}});
    if (w.yt > 13.0) rows.push({y: [12.9, 14.7], pitch: 2.5, w: 1.15, o: {...RIBBON(2, 1), depth: 0.16}});
    return {bands: [[99, w.yb > 12.2 ? C.stone : C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fKerk, fEast],
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 12.6,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.flatRoof : C.plinth),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
