import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './keizersgracht-662-670-footprints.json';
import {C, DOOR, drawCornice, drawStoop, isBlockedAlongWall, norm2, prepareEnsembleShell, SASH, type MultiPandSrc} from './ag06-em-kit';

/**
 * Keizersgracht 662-670 (2 panden: #662-664 1755 RM 2692/2693 + #670 1675 RM 2694).
 *
 * Read from Gemeente Amsterdam panoramas (w01-13 2021/2023, tmp-kg670 w01-12 2021/2023):
 *  - #670 (pand 1, E s=0..15.00, yt=15.52): 5-bay classical white-stuccoed mansion (C.stone) over grey
 *    stone souterrain with iron grilles; twin-column projecting entrance portico supporting a first-floor
 *    balustrade balcony, radial fanlight over dark double doors, twin carriage lanterns, sculpted caryatid
 *    & attic oculus surrounds in the central bay, deep bracketed dentil cornice & semicircular arched pediment.
 *  - #664-668 (pand 0 E part, s=15.00..37.04, yt=17.15): 7-bay dark charcoal brick palace (C.charcoal)
 *    over grey ashlar souterrain plinth, central double-flight stone stoop, bronze double entrance doors,
 *    projecting stone balcony on consoles, 24 frieze consoles & central semicircular crest.
 *  - #662-664W (pand 0 W part, s=37.04..47.95):
 *      * s=37.04..43.40 (yt=16.58): 3-bay warm brown brick (C.brick) with right doorway + golden-scrolled
 *        fanlight, sculpted semicircular arched pediment crest & projecting hoist beam.
 *      * s=43.40..47.95 (yt=14.46): 3-bay dark charcoal brick (C.charcoal) over grey plinth, left stoop &
 *        projecting white cornice.
 */
export function buildKeizersgracht662670(_w: number, _d: number, b: BuildingTools) {
  const src0 = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  // Square 8cm top-corner bevels on the #664-666 (22m) and #670 (8.55m) front quads so wallInfo treats them as rect=true
  const src: MultiPandSrc = {
    ...src0,
    surfaces: src0.surfaces.map(s => {
      if (s.type !== 'WallSurface' || s.rings[0].length !== 4) return s;
      const r = s.rings[0];
      const foot = r.filter(p => p[1] < 0.05);
      const top = r.filter(p => p[1] > 10);
      if (foot.length !== 2 || top.length !== 2) return s;
      const len = Math.hypot(foot[1][0] - foot[0][0], foot[1][2] - foot[0][2]);
      if (len < 7) return s;
      const yt = Math.max(...top.map(p => p[1]));
      const ring = r.map(p => {
        if (p[1] < 0.05) return [p[0], 0, p[2]];
        const near = Math.hypot(p[0] - foot[0][0], p[2] - foot[0][2]) < Math.hypot(p[0] - foot[1][0], p[2] - foot[1][2]) ? foot[0] : foot[1];
        return Math.hypot(p[0] - near[0], p[2] - near[2]) < 0.15 ? [near[0], yt, near[2]] : p;
      });
      return {...s, rings: [ring]};
    }),
  };
  const fCanal: Front = {
    tag: 'w01-13',
    a: [36.39, -0.27],
    b: [-10.42, -10.93],
    n: norm2(0.2190, -0.9757),
    ownEdge: true,
    segs: [
      {
        // #670 E wing (0..4.54)
        s: [0, 4.54],
        bands: [[1.95, C.plinth], [99, C.stone]],
        wins: [
          ...[1.35, 3.35].map(s => ({s, w: 1.30, y: [0.30, 1.45] as [number, number], o: SASH(2)})),
          ...[1.35, 3.35].map(s => ({s, w: 1.35, y: [2.40, 5.70] as [number, number], o: SASH(3)})),
          ...[1.35, 3.35].map(s => ({s, w: 1.35, y: [6.70, 9.65] as [number, number], o: SASH(3)})),
          ...[1.35, 3.35].map(s => ({s, w: 1.30, y: [10.60, 12.90] as [number, number], o: SASH(2)})),
          ...[1.35, 3.35].map(s => ({s, w: 1.25, y: [13.55, 14.55] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #670 central portico bay (no plinth seam crossing door)
        s: [6.20, 8.95],
        bands: [[99, C.stone]],
        wins: [
          {s: 7.55, w: 1.75, y: [0.25, 3.30], o: DOOR(C.dark)},
          {s: 7.55, w: 1.70, y: [3.45, 4.55], o: {kind: 'arch' as const, cols: 4, rows: 1, back: C.dark}},
          {s: 7.55, w: 1.45, y: [6.70, 9.65], o: SASH(3)},
          {s: 7.55, w: 1.40, y: [10.60, 12.90], o: SASH(2)},
        ],
      },
      {
        // #670 W wing (8.95..15.00)
        s: [8.95, 15.00],
        bands: [[1.95, C.plinth], [99, C.stone]],
        wins: [
          ...[10.65, 13.25].map(s => ({s, w: 1.40, y: [0.30, 1.45] as [number, number], o: SASH(2)})),
          ...[10.65, 13.25].map(s => ({s, w: 1.45, y: [2.40, 5.70] as [number, number], o: SASH(3)})),
          ...[10.65, 13.25].map(s => ({s, w: 1.45, y: [6.70, 9.65] as [number, number], o: SASH(3)})),
          ...[10.65, 13.25].map(s => ({s, w: 1.40, y: [10.60, 12.90] as [number, number], o: SASH(2)})),
          ...[10.65, 13.25].map(s => ({s, w: 1.35, y: [13.55, 14.55] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #664-666 E wing
        s: [15.00, 24.55],
        bands: [[2.55, C.plinth], [99, C.charcoal]],
        wins: [
          ...[17.15, 19.95, 22.75].map(s => ({s, w: 1.50, y: [0.40, 1.65] as [number, number], o: SASH(2)})),
          ...[17.15, 19.95, 22.75].map(s => ({s, w: 1.65, y: [3.20, 6.85] as [number, number], o: SASH(3)})),
          ...[17.15, 19.95, 22.75].map(s => ({s, w: 1.55, y: [8.00, 11.20] as [number, number], o: SASH(3)})),
          ...[17.15, 19.95, 22.75].map(s => ({s, w: 1.45, y: [12.30, 14.40] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #664-666 central portico bay
        s: [24.55, 27.50],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 26.02, w: 2.05, y: [2.75, 5.95], o: DOOR(C.walnut)},
          {s: 26.02, w: 1.55, y: [8.00, 11.20], o: SASH(3)},
          {s: 26.02, w: 1.45, y: [12.30, 14.40], o: SASH(2)},
        ],
      },
      {
        // #664-666 W wing
        s: [27.50, 37.04],
        bands: [[2.55, C.plinth], [99, C.charcoal]],
        wins: [
          ...[29.25, 32.05, 34.85].map(s => ({s, w: 1.50, y: [0.40, 1.65] as [number, number], o: SASH(2)})),
          ...[29.25, 32.05, 34.85].map(s => ({s, w: 1.65, y: [3.20, 6.85] as [number, number], o: SASH(3)})),
          ...[29.25, 32.05, 34.85].map(s => ({s, w: 1.55, y: [8.00, 11.20] as [number, number], o: SASH(3)})),
          ...[29.25, 32.05, 34.85].map(s => ({s, w: 1.45, y: [12.30, 14.40] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #664W W bays (37.04..41.20)
        s: [37.04, 41.20],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          ...[38.30, 40.15].map(s => ({s, w: 1.25, y: [1.60, 4.90] as [number, number], o: SASH(3)})),
          ...[38.30, 40.15].map(s => ({s, w: 1.25, y: [5.80, 8.65] as [number, number], o: SASH(3)})),
          ...[38.30, 40.15].map(s => ({s, w: 1.20, y: [9.50, 11.95] as [number, number], o: SASH(2)})),
          ...[38.30, 40.15].map(s => ({s, w: 1.15, y: [12.80, 14.35] as [number, number], o: SASH(2)})),
        ],
      },
      {
        // #664W E door bay (41.20..43.40)
        s: [41.20, 43.40],
        bands: [[99, C.brick]],
        wins: [
          {s: 42.15, w: 1.15, y: [1.55, 4.75], o: DOOR(C.dark)},
          {s: 42.15, w: 1.25, y: [5.80, 8.65], o: SASH(3)},
          {s: 42.15, w: 1.20, y: [9.50, 11.95], o: SASH(2)},
          {s: 42.15, w: 1.15, y: [12.80, 14.35], o: SASH(2)},
        ],
      },
      {
        // #662 (p=0 W 4.55m, yt=14.46)
        s: [43.40, 47.95],
        bands: [[1.85, C.plinth], [99, C.charcoal]],
        wins: [
          ...[44.30, 45.75, 47.20].map(s => ({s, w: 0.95, y: [2.25, 5.15] as [number, number], o: SASH(2)})),
          ...[44.30, 45.75, 47.20].map(s => ({s, w: 0.95, y: [6.05, 8.65] as [number, number], o: SASH(2)})),
          ...[44.30, 45.75, 47.20].map(s => ({s, w: 0.90, y: [9.55, 11.65] as [number, number], o: SASH(2)})),
        ],
      },
    ],
    extra: (tools, F) => {
      const off = (F.f.origin[0] - fCanal.a[0]) * fCanal.n[0] + (F.f.origin[1] - fCanal.a[1]) * fCanal.n[1];
      const oAt = (d: number) => d - off - 0.08;
      // #670 portico columns, balcony entablature, wall lanterns, cornice + semicircular arched pediment
      for (const ds of [-1.45, 1.45]) slab(tools, F.f, 7.50 + ds, 0, 0.50, 4.95, 0.85, C.stone, oAt(0.05));
      slab(tools, F.f, 7.50, 4.90, 3.60, 0.35, 0.95, C.stone, oAt(0.05));
      slab(tools, F.f, 7.50, 5.25, 3.45, 0.80, 0.90, C.stone, oAt(0.05));
      for (const ls of [5.85, 9.15]) slab(tools, F.f, ls, 3.80, 0.24, 0.42, 0.36, C.dark, oAt(0.05));
      drawCornice(tools, F, 0, 15.00, 14.70, 15.50, C.stone, 18);
      slab(tools, F.f, 7.50, 15.50, 4.40, 1.35, 0.36, C.stone, oAt(0.05));
      slab(tools, F.f, 7.50, 16.85, 2.80, 0.65, 0.32, C.stone, oAt(0.05));
      // #664-666 double-flight stoop, overhanging balcony portico, lanterns & 24-console cornice
      drawStoop(tools, F, 26.02, 4.80, 2.55, 2.15, true);
      for (const ds of [-1.25, 1.25]) slab(tools, F.f, 26.02 + ds, 2.55, 0.38, 4.20, 0.45, C.stone, oAt(0));
      slab(tools, F.f, 26.02, 6.75, 3.30, 0.36, 1.15, C.stone, oAt(0));
      slab(tools, F.f, 26.02, 7.10, 3.20, 0.85, 1.05, C.stone, oAt(0));
      drawCornice(tools, F, 15.00, 37.04, 15.65, 17.05, C.stone, 22);
      slab(tools, F.f, 26.02, 17.05, 3.10, 0.75, 0.30, C.stone, oAt(0));
      // #664W stoop, semicircular pediment crest + hoist beam
      drawStoop(tools, F, 42.15, 1.90, 1.45, 1.25, true);
      drawCornice(tools, F, 37.04, 43.40, 15.45, 16.45, C.stone, 6, 40.22);
      slab(tools, F.f, 40.22, 16.45, 2.40, 0.85, 0.30, C.stone, oAt(0));
      // #662 cornice
      drawCornice(tools, F, 43.40, 47.95, 13.55, 14.40, C.stone, 4);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || w.yb > 0.5 || w.len < 2.8 || w.yt < 8.0;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const col = w.cx > 21.75 ? C.stone : C.brick;
    const rows: Zone['rows'] = [
      {y: [2.2, 5.2], pitch: 2.9, w: 1.15, o: {...SASH(2), depth: 0.16}},
      {y: [6.4, 9.2], pitch: 2.9, w: 1.15, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 12.4) rows.push({y: [10.2, 12.2], pitch: 2.9, w: 1.05, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, col]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal],
    wall: C.charcoal,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.charcoal,
    wallFor: w => (w.cx > 21.75 ? C.stone : w.cx < 0.2 ? C.brick : C.charcoal),
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
