import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './amstelveld-8-footprints.json';
import {C, DOOR, drawCornice, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, SASH, type MultiPandSrc} from './ag06-em-kit';

/** Amstelveld 8 (RM 269, 1718): 3-bay dark brick coach house with twin carriage doors, lantern, ochre plaques, shutters & dormer. */
export function buildAmstelveld8(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fWest: Front = {
    tag: 'w01-252',
    a: [-3.89, -3.98],
    b: [-1.51, 3.66],
    n: norm2(-0.9549, 0.2970),
    ownEdge: true,
    segs: [{
      s: [0, 8.00],
      bands: [[99, C.brick]],
      wins: [
        {s: 4.00, w: 1.95, y: [0.15, 2.72], o: DOOR(C.dark)},
        {s: 1.45, w: 1.05, y: [0.90, 2.65], o: SASH(2)},
        {s: 6.55, w: 1.05, y: [0.90, 2.65], o: SASH(2)},
        ...[1.45, 4.00, 6.55].map(s => ({s, w: 1.05, y: [3.15, 4.95] as [number, number], o: SASH(2)})),
      ],
    }],
    extra: (tools, F) => {
      // Pale painted lower plinth segments between bays, portal arch, shutters, lantern, ochre plaques, white cornice & dormer
      for (const [s0, s1] of [[0.10, 0.85], [2.05, 2.92], [5.08, 5.95], [7.15, 7.90]] as [number, number][]) {
        slab(tools, F.f, (s0 + s1) / 2, 0.0, s1 - s0, 0.86, 0.18, C.stone, -0.12);
      }
      slab(tools, F.f, 4.00, 2.76, 2.10, 0.20, 0.20, C.stone, -0.12);
      slab(tools, F.f, 4.00, 2.98, 2.20, 0.22, 0.18, C.charcoal, -0.12);
      for (const s of [1.45, 6.55]) {
        slab(tools, F.f, s - 0.78, 0.90, 0.30, 1.75, 0.18, C.walnut, -0.12);
        slab(tools, F.f, s + 0.78, 0.90, 0.30, 1.75, 0.18, C.walnut, -0.12);
      }
      slab(tools, F.f, 4.00, 2.98, 0.40, 0.52, 0.42, C.walnut, -0.12);
      slab(tools, F.f, 2.75, 3.25, 0.42, 0.58, 0.18, C.tile, -0.12);
      slab(tools, F.f, 5.25, 3.25, 0.42, 0.58, 0.18, C.tile, -0.12);
      drawCornice(tools, F, 0.05, 7.95, 5.10, 5.38, C.stone, 0);
      slab(tools, F.f, 4.00, 5.65, 1.35, 1.65, 2.20, C.stone, -1.40);
    },
  };

  const fSouth: Front = {
    tag: 'w02-164',
    a: [-1.32, 3.75],
    b: [3.74, 2.22],
    n: norm2(0.2881, 0.9576),
    ownEdge: true,
    segs: [{
      s: [0, 5.29],
      bands: [[2.45, C.stone], [99, C.brick]],
      wins: [
        {s: 2.45, w: 0.72, y: [3.25, 4.65], o: SASH(2)},
        {s: 4.35, w: 0.72, y: [3.25, 4.65], o: SASH(2)},
      ],
    }],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.05, 5.25, 5.10, 5.38, C.stone, 0);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    return {
      bands: [[99, C.brick]],
      rows: [{y: [3.20, 4.70], pitch: 2.6, w: 0.80, o: {...SASH(2), depth: 0.16}}],
    };
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fWest, fSouth],
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.frame,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.flatRoof : C.plinth),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
