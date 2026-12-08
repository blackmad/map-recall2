import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './oudezijds-achterburgwal-74-82-footprints.json';

/**
 * Oudezijds Achterburgwal 74-82 & Oudezijds Voorburgwal 101 through-lot ensemble (6 contiguous
 * panden, 5 Rijksmonumenten RM 94, 96, 97, 98, 99, 6055 anchored at BAG 0363100012178290).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/oudezijds-achterburgwal-74-82-brief.md:
 *  - Oudezijds Achterburgwal SE canal front (w02-123 + w04-123 extended across #82-#74, 32.6 m):
 *     * #82 (s 0..5.56, RM 99): brown brick 3-bay house with stone souterrain, left raised doorway,
 *       white console cornice and triangular-pediment roof dormer;
 *     * #80 (s 5.56..11.30, RM 98): 1651 pilaster-halsgevel with sandstone horizontal bands,
 *       festoons, A° 1651 date tablet, hoist beam and stone stoop;
 *     * #78 (s 11.29..18.39, RM 97): 3-bay warm brick house with grey stone souterrain plinth, tall
 *       multipane sashes and white crowning cornice;
 *     * #76 (s 18.56..25.97, RM 96): tall 1575 Rectorswoning pakhuis with central stacked loft doors,
 *       flanking red-curtain sash windows and scrolled sandstone klokgevel;
 *     * #74A-74 (s 26.15..32.62, RM 94): white-plastered shopfront with bold red sign fascia under
 *       3-bay brick upper and sandstone oval-medallion neck gable beside Stoofsteeg corner halsgevel.
 *  - Oudezijds Voorburgwal 101 NW canal front (w03-308, RM 6055): 3-bay brick house with grey stone
 *    souterrain, carved doorway surround, stone stoop and richly sculpted sandstone klokgevel.
 *  - Stoofsteeg alley fronts (w01-26 & w05-25): white shopfronts with red curtains and charcoal brick.
 */
const C = {
  brick: 'brick',
  red: 'red',
  charcoal: 'greyBrick',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  walnut: 'bronze',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const R1: [number, number] = [4.05, 6.55];
const R2: [number, number] = [7.25, 9.45];
const R3: [number, number] = [10.05, 11.65];

const SASH = (cols = 2, back?: Col): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [1.05], ...(back ? {back} : {})});
const DOOR = (back: Col = C.walnut): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.15], back});
const SHOP = (cols = 3, back?: Col): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: [2.15], ...(back ? {back} : {})});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

function stripCollinearVerts(surfaces: Surface[]): Surface[] {
  return surfaces.map(s => {
    if (s.type !== 'WallSurface' || s.rings.length !== 1 || s.rings[0].length <= 4) return s;
    const r = s.rings[0];
    const kept = r.filter((p, i) => {
      const a = r[(i + r.length - 1) % r.length], c = r[(i + 1) % r.length];
      const dx = c[0] - a[0], dy = c[1] - a[1], dz = c[2] - a[2], L2 = dx * dx + dy * dy + dz * dz;
      if (L2 < 1e-6) return false;
      const u = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy + (p[2] - a[2]) * dz) / L2;
      if (u <= 0 || u >= 1) return true;
      return Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dy, p[2] - a[2] - u * dz) > 0.02;
    });
    return kept.length >= 3 ? {...s, rings: [kept]} : s;
  });
}

export function buildOudezijdsAchterburgwal7482(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(stripCollinearVerts(feet) as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: stripCollinearVerts(weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never)) as never};

  // Oudezijds Achterburgwal SE canal front (#82..#74, len 32.62 m)
  const fCanalSE: Front = {
    tag: 'w02-123',
    a: [8.33, 20.84],
    b: [26.46, -6.28],
    n: norm2(0.84, 0.54),
    ownEdge: true,
    segs: [
      // #82 (pand 4, s 0..5.56; splits at 1.91, 4.69)
      {
        s: [0, 5.56],
        bands: [[1.40, C.stone], [99, C.brick]],
        wins: [
          {s: 0.95, w: 1.05, y: [1.55, 4.05], o: DOOR(C.dark)},
          {s: 2.65, w: 1.05, y: [1.55, 3.85], o: SASH(2)},
          {s: 3.95, w: 1.05, y: [1.55, 3.85], o: SASH(2)},
          {s: 3.30, w: 1.45, y: [0.15, 1.05], o: SASH(2)},
          ...[0.95].flatMap(s => [[4.60, 7.05], [7.75, 9.85], [10.45, 12.25]].map(y => ({s, w: 0.95, y: y as [number, number], o: SASH(2)}))),
          ...[2.65, 3.95].flatMap(s => [[4.60, 7.05], [7.75, 9.85], [10.45, 12.25]].map(y => ({s, w: 0.95, y: y as [number, number], o: SASH(2)}))),
        ],
      },
      // #80 1651 pilaster-halsgevel (pand 2, s 5.56..11.30)
      {
        s: [5.56, 11.30],
        bands: [[1.35, C.stone], [99, C.brick]],
        wins: [
          {s: 6.50, w: 1.05, y: [1.50, 4.10], o: SASH(2)},
          {s: 7.90, w: 1.05, y: [1.50, 4.10], o: SASH(2)},
          ...[6.50, 7.90].flatMap(s => [[4.95, 7.35], [8.25, 10.25]].map(y => ({s, w: 1.02, y: y as [number, number], o: SASH(2)}))),
          {s: 7.20, w: 1.05, y: [11.00, 12.40], o: SASH(2)},
        ],
      },
      // #78 (pand 0, s 11.29..18.39, single rect!)
      {
        s: [11.29, 18.45],
        bands: [[1.35, C.plinth], [99, C.brick]],
        wins: [
          {s: 12.45, w: 1.15, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...[12.45, 14.85, 17.25].flatMap(s =>
            [[3.50, 6.35], [7.15, 9.65], [10.35, 12.45]].map(y => ({s, w: 1.35, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      // #76 1575 Rectorswoning pakhuis (pand 1, s 18.56..25.97; split at 22.46)
      {
        s: [18.45, 26.05],
        bands: [[99, C.brick]],
        wins: [
          {s: 19.70, w: 1.35, y: [0.35, 2.95], o: SHOP(2, C.dark)},
          {s: 21.35, w: 1.25, y: [0.35, 2.95], o: DOOR(C.dark)},
          {s: 24.40, w: 0.90, y: [0.35, 2.75], o: DOOR(C.dark)},
          ...[19.70, 24.40].flatMap(s =>
            [[3.65, 5.75], [6.45, 8.35], [9.05, 10.65]].map(y => ({s, w: 0.90, y: y as [number, number], o: SASH(2, C.red)})),
          ),
          ...[21.35].flatMap(s =>
            [[3.65, 6.05], [6.75, 9.05], [9.75, 11.20]].map(y => ({s, w: 1.15, y: y as [number, number], o: SASH(2, C.red)})),
          ),
        ],
      },
      // #74A-74 medallion neck gable + corner (pand 3 s 26.15..31.12, pand 5 s 31.12..32.62)
      {
        s: [26.05, 32.62],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 28.40, w: 1.85, y: [0.20, 2.65], o: SHOP(3, C.dark)},
          {s: 30.25, w: 0.95, y: [0.20, 2.65], o: DOOR(C.dark)},
          ...[27.75, 29.05, 30.35].flatMap(s =>
            [[4.45, 6.85], [7.45, 8.85]].map(y => ({s, w: 0.92, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
    ],
    extra: (tools, F) => {
      // #82 white console cornice + triangular-pediment roof dormer (sunk into sloped roof)
      longBand(tools, F, 0.0, 5.56, 12.90, 13.75, 0.30, C.stone);
      slab(tools, F.f, 2.78, 13.65, 2.20, 2.20, 1.80, C.stone, -1.45);
      slab(tools, F.f, 2.78, 14.15, 1.45, 1.35, 0.14, C.charcoal, 0.28);
      // #80 sandstone horizontal bands, A° 1651 tablet, scrolled halsgevel + stoop
      for (const yb of [4.35, 7.65, 10.65]) longBand(tools, F, 5.56, 11.30, yb, yb + 0.30, 0.18, C.stone);
      slab(tools, F.f, 7.90, 7.65, 0.95, 0.45, 0.22, C.stone, -0.16);
      slab(tools, F.f, 6.20, 12.20, 0.50, 2.20, 0.22, C.stone, -0.18);
      slab(tools, F.f, 8.20, 12.20, 0.50, 2.20, 0.22, C.stone, -0.18);
      slab(tools, F.f, 7.20, 14.80, 1.65, 0.55, 0.24, C.stone, -0.18);
      // #78 deep white crowning cornice (sunk behind F since #78 steps ~0.27 m back from F)
      slab(tools, F.f, 14.84, 13.10, 7.00, 0.90, 0.72, C.stone, -0.38);
      // #76 Rectorswoning pakhuis sandstone klokgevel scrolls & stacked loft shutters
      slab(tools, F.f, 22.25, 11.55, 0.55, 3.20, 0.24, C.stone, -0.18);
      slab(tools, F.f, 19.65, 12.10, 0.65, 2.60, 0.24, C.stone, -0.18);
      slab(tools, F.f, 24.85, 12.10, 0.65, 2.60, 0.24, C.stone, -0.18);
      slab(tools, F.f, 22.25, 16.40, 2.60, 0.85, 0.26, C.stone, -0.18);
      // #74A bold red sign fascia + sandstone oval-medallion neck gable (anchored to cornice & roof)
      longBand(tools, F, 26.80, 31.10, 3.05, 3.55, 0.24, C.red);
      longBand(tools, F, 27.10, 31.12, 9.05, 9.55, 0.24, C.stone);
      slab(tools, F.f, 29.10, 9.45, 1.95, 3.00, 1.40, C.brick, -1.28);
      slab(tools, F.f, 29.10, 11.25, 0.90, 0.95, 0.22, C.stone, -0.02);
      slab(tools, F.f, 29.10, 12.45, 2.15, 0.55, 0.36, C.stone, -0.22);
    },
  };

  // Oudezijds Voorburgwal 101 NW canal front (w03-308, pand 0, RM 6055)
  const fCanalNW: Front = {
    tag: 'w03-308',
    a: [-14.16, -10.46],
    b: [-18.74, -4.60],
    n: norm2(-0.789, -0.614),
    ownEdge: true,
    segs: [{
      s: [0, 7.45],
      bands: [[1.35, C.plinth], [99, C.brick]],
      wins: [
        ...[1.35, 3.45].map(s => ({s, w: 1.15, y: [1.60, 4.10] as [number, number], o: SASH(2)})),
        {s: 5.55, w: 1.25, y: [1.55, 4.20], o: DOOR(C.dark)},
        ...[1.35, 3.45].map(s => ({s, w: 1.10, y: [0.20, 1.05] as [number, number], o: SASH(2)})),
        ...[1.35, 3.45, 5.55].flatMap(s =>
          [[4.80, 7.25], [8.00, 10.10], [10.75, 12.25]].map(y => ({s, w: 1.12, y: y as [number, number], o: SASH(2)})),
        ),
      ],
    }],
    extra: (tools, F) => {
      slab(tools, F.f, 5.55, 0, 2.10, 1.35, 1.25, C.plinth, -0.24);
      slab(tools, F.f, 5.55, 4.20, 1.75, 0.45, 0.36, C.stone, -0.22);
      // Richly scrolled sandstone klokgevel
      slab(tools, F.f, 1.85, 12.80, 0.65, 2.20, 0.24, C.stone, -0.18);
      slab(tools, F.f, 5.05, 12.80, 0.65, 2.20, 0.24, C.stone, -0.18);
      slab(tools, F.f, 3.45, 13.00, 1.35, 1.65, 0.14, C.charcoal, -0.02);
      slab(tools, F.f, 3.45, 16.30, 2.20, 0.85, 0.28, C.stone, -0.18);
    },
  };

  // Stoofsteeg NE alley front (#93/#74, pand 5, [28.04,-10.26] -> [20.80,-13.82], len 8.06 m)
  const fAlleyNE: Front = {
    tag: 'w01-26',
    a: [28.04, -10.26],
    b: [20.80, -13.82],
    n: norm2(0.4417, -0.8972),
    ownEdge: true,
    segs: [
      {
        s: [0, 8.06],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          ...[2.2, 5.5].map(s => ({s, w: 1.55, y: [0.35, 2.95] as [number, number], o: SHOP(2, C.red)})),
          ...[2.2, 5.5].flatMap(s => [R1, R2].map(y => ({s, w: 1.15, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      longBand(tools, F, 0.2, 7.8, 3.05, 3.45, 0.22, C.stone);
    },
  };

  // Stoofsteeg 93 charcoal-brick & white fascia mezzanine shopfront (pand 3, [20.32,-13.21] -> [14.44,-15.98])
  const fAlley93: Front = {
    tag: 'w05-25',
    a: [20.32, -13.21],
    b: [14.44, -15.98],
    n: norm2(0.426, -0.905),
    ownEdge: true,
    segs: [{
      s: [0, 6.50],
      bands: [[99, C.charcoal]],
      wins: [
        {s: 1.05, w: 1.05, y: [0.25, 2.95], o: DOOR(C.dark)},
        {s: 3.40, w: 2.35, y: [0.35, 2.95], o: SHOP(3, C.dark)},
        {s: 1.05, w: 0.95, y: [3.85, 5.85], o: SASH(2)},
        {s: 3.40, w: 2.35, y: [3.85, 5.85], o: SASH(3)},
        {s: 1.05, w: 0.95, y: [6.75, 8.75], o: SASH(2)},
        {s: 3.40, w: 2.35, y: [6.75, 8.75], o: SASH(3)},
      ],
    }],
    extra: (tools, F) => {
      slab(tools, F.f, 3.00, 3.15, 5.40, 0.45, 0.72, C.stone, -0.45);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 2.2 || w.yt - w.yb < 3.0 || (w.cx < 4 && w.cz > 10);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 1.10, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.8, w: 1.05, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanalSE, fCanalNW, fAlleyNE, fAlley93],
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
