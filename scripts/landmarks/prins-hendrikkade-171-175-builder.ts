import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, roofSlope, type Front, type P2, type Win} from './hand-block-kit';
import {houseShells} from './canal-ensemble-kit';
import {stoop} from './canal-front-kit';
import source from './prins-hendrikkade-171-175-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Prins Hendrikkade 171-175 (monument ensembles, lane mon-rapenburg-20261209): the quay row between 170 and the VOC
 * warehouses at 176, five BAG panden on the street and the low rear building of 174-175. Rijksmonuments 4200 (171), 4201
 * (172), 4202 (173) and 4203 (174-175 with the rear pand). BAG addresses per pand: 0 = PH 171, 1 = PH 172, 2 = PH 173,
 * 3 = PH 174, 4 = PH 175, 5 = the rear pand of 174-175 (no address).
 *
 * Laid out from rectified Gemeente Amsterdam panoramas (CC BY 4.0) on a metre grid: the leaf-off frontal view across the
 * quay TMX7316010203-002032_pano_0000_000088 (2021-03-08, heights; its published camera height puts the foot at 1.41 m NAP,
 * the pands' 3DBAG ground is 1.28-1.95) and the closer leaf-off b_20250108_1041_Track08_Sphere_00231 (2025-01-08, cornice
 * detail; colour from the sunlit recording_2025-06-30_05-16-46_02127). t runs along the quay from 171's west corner.
 * Register (RCE): 171 "gevel onder zandstenen triglyfenlijst met consoles en balustrade waarin een schip enz. (plm 1750);
 * Louis XV stoep"; 172 "gevel onder rechte lijst met consoles, met versierde stoep en flesbalusters (XVIIIb)"; 173 "gevel
 * (XVIII) onder rechte lijst met consoles (XIXa); empire deurpartij"; 174-175 "twee huizen met gemeenschappelijke gevel
 * onder later ten dele afgeschuinde, ten dele horizontale bekroning ... bij nr 175 nog een empire bovenlicht".
 *  - 171 (0..6.34): brown brick over a grey basement, three bays (door with a light over it on the right) on four storeys, the
 *    sandstone entablature with triglyphs 16.9..19.1, a balustrade with end piers and vases, the ship group on its middle;
 *  - 172 (6.34..13.37): painted charcoal, the stoop before the left-hand door, three bays on four storeys, a stone frieze with
 *    four consoles and a lambrequin under a cornice at 19.1, the hoist hood on top;
 *  - 173 (13.37..19.13): grey-brown brick, two cross-framed ground windows and the empire door case on the right, three bays
 *    on five storeys, a white entablature with four consoles and a hoist beam, cornice 19.8;
 *  - 174-175 (19.13..27.99): one light-brown brick front, four bays: two doors (175's with the fanlight), two upper storeys of
 *    four, the gable with two windows a storey and two oculi, chamfered shoulders from 12.3 to a flat top at 16.1 with two hoist
 *    beams (one roof over both, `across`).
 * Roofs: one per house (`houseShells`); 174 and 175 share one. The side walls are plain (party walls and the new block
 * east of 172's yard). Not drawn: lamps, the flagpole, bicycles, anchors.
 */
const C = {
  b171: 'brick',
  b172: 'greyBrick',
  b173: 'blue',
  b174: 'red',
  stone: 'stone',
  base: 'concrete',
  frame: 'frame',
  dark: 'dark',
  slate: 'slate',
  tile: 'copper',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (cols = 2, rows = 2): OpenOpts => ({depth: 0.17, edge: 0.08, bar: 0.05, frame: C.frame, cols, rows, ...slimSash(cols, rows)});
const DOOR = (back: Col = C.dark, transom?: number, cols = 1): OpenOpts =>
  ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: transom === undefined ? [] : [transom], back});
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts): Win[] => ys.flatMap(y => cols.map(s => ({s, w, y, o})));

/** The BAG front with its stoop notches (1.3 m out) pressed back onto the street line: every vertex within `tol` behind or any
 * distance before the line goes onto it, repeated and in-line vertices are dropped. */
function cutStoops(ring: number[][], a: P2, n: P2, tol = 0.4): number[][] {
  const off = (p: number[]) => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1];
  const snapped = ring.map(p => { const o = off(p); return o > -tol ? [p[0] - n[0] * o, p[1] - n[1] * o] : p; })
    .filter((p, i, r) => { const q = r[(i + r.length - 1) % r.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-3; });
  const on = (p: number[]) => Math.abs(off(p)) < 1e-6;
  return snapped.filter((p, i) => !(on(p) && on(snapped[(i + snapped.length - 1) % snapped.length]) && on(snapped[(i + 1) % snapped.length])));
}

/** 174 and 175 under one front and one roof: their BAG outlines joined along the shared wall */
const U174_175 = [[24.84, -0.97], [23.57, -1.69], [22.91, -0.52], [21.72, -1.18], [22.39, -2.37], [20.7, -3.33], [20.0, -2.15], [6.11, 21.7],
  [5.85, 21.55], [5.41, 22.3], [3.9, 24.89], [-1.45, 34.32], [0.8, 35.7], [10.1, 24.14], [19.17, 12.85], [27.55, 2.47], [27.73, 2.19],
  [26.6, 1.56], [25.34, 0.85], [26.0, -0.31]];

/** a light in the gable above the eaves (the wall there is the shell's gable, not a rebuilt front): dark glass in a white frame */
function gableLight(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, out: number, mull = 1) {
  const e = 0.08;
  slab(b, F.f, s, y0 + e, w - 2 * e, y1 - y0 - 2 * e, 0.06, C.dark, out);
  for (const t of [s - w / 2 + e / 2, s + w / 2 - e / 2]) slab(b, F.f, t, y0, e, y1 - y0, 0.1, C.frame, out);
  for (const y of [y0, y1 - e]) slab(b, F.f, s, y, w - 2 * e, e, 0.1, C.frame, out);
  for (let k = 1; k <= mull; k++) slab(b, F.f, s - w / 2 + (w * k) / (mull + 1), y0 + e, 0.05, y1 - y0 - 2 * e, 0.1, C.frame, out);
  slab(b, F.f, s, (y0 + y1) / 2 - 0.025, w - 2 * e, 0.05, 0.1, C.frame, out);
}

/** a row of bottle balusters between y0 and y1 from t0 to t1 */
function balusters(tools: BuildingTools, F: FR, t0: number, t1: number, y0: number, y1: number, out: number) {
  const n = Math.max(1, Math.round((t1 - t0) / 0.3));
  for (let k = 0; k < n; k++) {
    const t = t0 + ((k + 0.5) * (t1 - t0)) / n;
    poly(tools, F.f, t, y0, [[-0.06, 0], [0.06, 0], [0.09, (y1 - y0) * 0.35], [0.05, y1 - y0], [-0.05, y1 - y0], [-0.09, (y1 - y0) * 0.35]], 0.16, C.stone, out);
  }
}

/**
 * The kit runs a front's t along its normal turned clockwise (x = n.z, z = -n.x), here from 175 to 171. The layout below is
 * written from 171's west corner (the reading order of the photo grid); `mirrored` turns it round: segments and openings at
 * len - t, and `extra` places its parts through the same map `m` (asymmetric polygons are drawn with their x negated).
 */
type Extra = (b: BuildingTools, F: FR, m: (t: number) => number) => void;
function mirrored(F: Omit<Front, 'extra'> & {extra: Extra}): Front {
  const L = Math.hypot(F.b[0] - F.a[0], F.b[1] - F.a[1]);
  const m = (t: number) => L - t;
  return {
    ...F, a: F.b, b: F.a,
    segs: F.segs.map(g => ({...g, s: [m(g.s[1]), m(g.s[0])] as [number, number], wins: g.wins.map(w => ({...w, s: m(w.s)}))})).reverse(),
    extra: F.extra && ((tools, K) => (F.extra as Extra)(tools, K, m)),
  };
}

/** A stoop laid out in the photo's reading order (landing a..b, a flight at x descending d), drawn through the mirror `m`. */
function stoopM(b: BuildingTools, F: FR, m: (t: number) => number, a: number, c: number, top: number, flights: [number, -1 | 1, number][]) {
  stoop(b, F.f, {t0: m(c), t1: m(a), top, depth: 1.3, flights: flights.map(([x, d, n]) => ({t: m(x), dir: (-d) as -1 | 1, n})), stone: C.base, rail: C.slate});
}

export function buildPrinsHendrikkade171175(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const A: P2 = [3.39, -11.62];
  const L = Math.hypot(24.34, 13.81);
  const U: P2 = [24.34 / L, 13.81 / L];
  const N: P2 = [U[1], -U[0]];
  const street = {a: A, n: N};
  // 175's surfaces join 174's: one house for the roof
  const pandOf = raw0.surfacePand.map(p => (p === 4 ? 3 : p));
  const rings = raw0.nativeRings.map((r, i) => cutStoops(i === 3 ? U174_175 : r, A, N));
  const roofs = houseShells(feet, pandOf, rings, street, {
    0: {depth: 13.8, eaves: 18.8, ridge: 21.4, rear: 17.3},
    1: {depth: 29, eaves: 18.9, ridge: 19.6, run: 4, rear: 3.5},
    2: {depth: 12.6, eaves: 19.5, ridge: 20.1, run: 2, rear: 17},
    3: {depth: 14, eaves: 12.3, ridge: 15.2, run: 2.0, across: true, rear: 9},
  });
  const src: Src = {...raw0, surfacePand: roofs.pands, surfaces: roofs.surfaces};

  const k171 = [1.3, 3.35, 5.45], k172 = [7.8, 10.1, 12.3], k173 = [14.6, 16.5, 18.4], k174 = [20.3, 22.4, 24.6, 26.6];
  const fQuay: Front = mirrored({
    tag: 'w04-30',
    a: A,
    b: [A[0] + U[0] * 28.0, A[1] + U[1] * 28.0],
    n: N,
    ownEdge: true,
    segs: [
      { // 171: grey basement, three bays on four storeys, door on the right
        s: [0, 6.34],
        bands: [[2.9, C.base], [99, C.b171]],
        wins: [
          ...cells(k171.slice(0, 2), 1.1, [[0.4, 1.9]], SASH(2, 1)),
          ...cells(k171.slice(0, 2), 1.25, [[3.1, 6.7]], SASH(2, 3)),
          {s: k171[2], w: 1.15, y: [2.9, 5.4], o: DOOR(C.dark, undefined, 2)},
          {s: k171[2], w: 1.15, y: [5.6, 6.7], o: SASH(2, 1)},
          ...cells(k171, 1.25, [[7.8, 10.4], [11.3, 13.6], [14.5, 16.4]], SASH(2, 2)),
        ],
      },
      { // 172: painted charcoal, door on the left behind the stoop, three bays on four storeys
        s: [6.34, 13.37],
        bands: [[2.6, C.base], [99, C.b172]],
        wins: [
          ...cells(k172.slice(1), 1.1, [[0.3, 1.9]], SASH(2, 1)),
          {s: k172[0], w: 1.2, y: [2.7, 5.1], o: DOOR(C.dark, undefined, 2)},
          {s: k172[0], w: 1.2, y: [5.3, 6.8], o: SASH(2, 1)},
          ...cells(k172.slice(1), 1.35, [[3.2, 6.8]], SASH(2, 3)),
          ...cells(k172, 1.35, [[7.8, 10.7]], SASH(2, 3)),
          ...cells(k172, 1.35, [[11.5, 13.5], [14.3, 15.9]], SASH(3, 2)),
        ],
      },
      { // 173: grey-brown brick, cross-framed ground windows, the empire door case, three bays on five storeys
        s: [13.37, 19.13],
        bands: [[2.3, C.base], [99, C.b173]],
        wins: [
          ...cells(k173.slice(0, 2), 1.1, [[0.4, 1.9]], SASH(2, 1)),
          {s: k173[2], w: 0.95, y: [0.3, 2.0], o: DOOR(C.dark)},
          ...cells(k173.slice(0, 2), 1.25, [[3.1, 6.3]], {...SASH(2, 2), bar: 0.09}),
          {s: k173[2], w: 1.1, y: [2.4, 5.0], o: DOOR(C.dark, undefined, 2)},
          {s: k173[2], w: 1.1, y: [5.2, 6.3], o: SASH(2, 1)},
          ...cells(k173, 1.2, [[7.2, 9.75], [10.4, 12.5], [13.2, 14.9], [15.6, 17.1]], SASH(2, 2)),
        ],
      },
      { // 174-175: one front, two doors, four bays, the gable windows and oculi
        s: [19.13, 28.0],
        bands: [[1.9, C.base], [99, C.b174]],
        wins: [
          ...cells([k174[1], k174[3]], 1.1, [[0.3, 1.6]], SASH(2, 1)),
          {s: k174[0], w: 1.05, y: [2.0, 4.1], o: DOOR(C.dark)},
          {s: k174[0], w: 1.05, y: [4.3, 5.0], o: SASH(2, 1)},
          {s: k174[2], w: 1.05, y: [2.0, 4.0], o: DOOR(C.dark)},
          {s: k174[2], w: 1.05, y: [4.2, 5.2], o: {...SASH(3, 1), back: C.dark}, head: {spring: 4.7, seg: 6, segmental: true}},
          ...cells([k174[1], k174[3]], 1.35, [[2.85, 5.2]], SASH(2, 2)),
          ...cells(k174, 1.35, [[6.2, 8.4], [9.0, 11.1]], SASH(2, 2)),
        ],
      },
    ],
    extra: (tools, F, m = (t: number) => t) => {
      // 171: stoop, the sandstone entablature with triglyphs and consoles, the balustrade, vases and the ship group
      // 171's landing beside 172's, its flight down west along the front, iron rails (b_20250108_1041_Track15_Sphere_00002)
      stoopM(tools, F, m, 4.6, 6.3, 2.9, [[4.6, -1, 8]]);
      longBand(tools, F, m(6.34), m(0), 16.9, 18.3, 0.12, C.stone);
      for (const s of [0.35, 1.9, 3.2, 4.5, 6.0]) slab(tools, F.f, m(s), 17.0, 0.32, 1.3, 0.22, C.stone, 0.12);
      longBand(tools, F, m(6.34), m(0), 18.3, 19.1, 0.45, C.stone);
      longBand(tools, F, m(6.34), m(0), 19.1, 19.3, 0.3, C.stone);
      balusters(tools, F, m(1.6), m(0.4), 19.3, 19.8, 0.1);
      balusters(tools, F, m(5.85), m(4.5), 19.3, 19.8, 0.1);
      longBand(tools, F, m(6.15), m(0.2), 19.8, 20.0, 0.3, C.stone);
      for (const s of [0.2, 6.1]) {
        slab(tools, F.f, m(s), 19.1, 0.4, 1.0, 0.4, C.stone, 0);
        poly(tools, F.f, m(s), 20.1, [[-0.12, 0], [0.12, 0], [0.2, 0.25], [0.12, 0.55], [0, 0.7], [-0.12, 0.55], [-0.2, 0.25]], 0.3, C.stone, 0.05);
      }
      // the ship group: a pedestal in the balustrade, the hull and its sails in a rounded stone mass
      slab(tools, F.f, m(3.05), 19.3, 2.9, 0.9, 0.4, C.stone, 0);
      poly(tools, F.f, m(3.05), 20.2, [[-1.3, 0], [1.3, 0], [1.25, 0.8], [0.9, 1.4], [0.4, 1.9], [-0.2, 2.0], [-0.8, 1.6], [-1.2, 0.9]], 0.5, C.stone, -0.05);
      poly(tools, F.f, m(3.05), 20.35, [[-1.0, 0.25], [1.0, 0.25], [0.75, 0], [-0.75, 0]], 0.1, C.base, 0.45);
      // 172: the stoop, the frieze with four consoles and recessed panels, the lambrequin, the cornice and the hoist hood
      // 172's landing beside 171's, its flight down east along the front, iron rails (Track15_Sphere_00002)
      stoopM(tools, F, m, 6.38, 8.7, 2.6, [[8.7, 1, 8]]);
      longBand(tools, F, m(13.37), m(6.34), 16.2, 18.4, 0.1, C.stone);
      for (const s of [6.6, 8.95, 11.15, 13.1]) slab(tools, F.f, m(s), 15.9, 0.36, 2.5, 0.3, C.stone, 0.1);
      for (const [s0, s1] of [[6.8, 8.75], [9.15, 10.95], [11.35, 12.9]]) slab(tools, F.f, m((s0 + s1) / 2), 16.55, s1 - s0, 1.4, 0.04, C.base, 0.1);
      poly(tools, F.f, m(10.05), 15.7, [[-1.0, 0.5], [1.0, 0.5], [0.8, 0.2], [0.45, 0.05], [0, 0.25], [-0.45, 0.05], [-0.8, 0.2]], 0.1, C.stone, 0.1);
      longBand(tools, F, m(13.37), m(6.34), 18.4, 19.1, 0.5, C.stone);
      slab(tools, F.f, m(10.05), 19.1, 0.6, 0.55, 0.6, C.stone, -0.1);
      // 173: the stoop, the empire door case, the entablature with consoles and the hoist beam
      // the landing before the empire door case, its flight down west along the front, rails (Track15_Sphere_00004)
      stoopM(tools, F, m, 17.7, 19.1, 2.3, [[17.7, -1, 7]]);
      for (const d of [-1, 1]) slab(tools, F.f, m(k173[2] + d * 0.72), 2.3, 0.22, 4.3, 0.12, C.stone, 0);
      slab(tools, F.f, m(k173[2]), 6.6, 1.95, 0.4, 0.2, C.stone, 0);
      longBand(tools, F, m(19.13), m(13.37), 17.6, 19.0, 0.1, C.stone);
      for (const s of [13.7, 15.6, 17.45, 18.95]) slab(tools, F.f, m(s), 17.6, 0.3, 1.4, 0.28, C.stone, 0.1);
      longBand(tools, F, m(19.13), m(13.37), 19.0, 19.8, 0.5, C.stone);
      slab(tools, F.f, m(16.4), 18.4, 0.22, 0.3, 1.0, C.stone, 0.4);
      // 174-175: two stoops, the oculi, the chamfered gable's copings, the flat top and its hoist beams
      // both doors' landings with their flights down east along the front, rails (Track15_Sphere_00004/00005)
      for (const s of [k174[0], k174[2]]) stoopM(tools, F, m, s - 0.7, s + 0.7, 1.9, [[s + 0.7, 1, 6]]);
      for (const s of [20.45, 26.75]) {
        const ring = Array.from({length: 12}, (_, k) => { const a = 2 * Math.PI * k / 12; return [0.3 * Math.cos(a), 0.3 + 0.3 * Math.sin(a)] as [number, number]; });
        poly(tools, F.f, m(s), 12.2, ring, 0.08, C.stone, 0.02);
        poly(tools, F.f, m(s), 12.28, ring.map(([x, y]) => [x * 0.72, y * 0.72] as [number, number]), 0.06, C.dark, 0.06);
      }
      for (const [t0, y0, t1, y1] of [[19.13, 12.3, 21.13, 15.2], [27.99, 12.3, 25.99, 15.2]] as [number, number, number, number][]) {
        const q: [number, number][] = [[0, 0], [t1 - t0, y1 - y0], [t1 - t0, y1 - y0 + 0.22], [0, 0.22]];
        poly(tools, F.f, m(t0), y0, (t1 > t0 ? q : q.slice().reverse()).map(([x, y]) => [-x, y] as [number, number]).reverse(), 0.3, C.stone, 0);
      }
      for (const s of [k174[1], k174[2]]) {
        gableLight(tools, F, m(s), 1.25, 12.1, 13.4, 0);
        gableLight(tools, F, m(s), 1.0, 14.1, 15.0, 0);
      }
      slab(tools, F.f, m(23.56), 15.2, 4.86, 0.9, 0.35, C.b174, -0.35);
      longBand(tools, F, m(26.1), m(21.0), 16.1, 16.25, 0.4, C.stone);
      for (const s of [22.6, 24.9]) slab(tools, F.f, m(s), 15.75, 0.22, 0.25, 1.2, C.dark, -0.1);
    },
  });

  buildHandBlock(b, {
    src: src as never,
    fronts: [fQuay],
    wall: C.b172,
    roof: C.slate,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.b172,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    wallFor: w => {
      // each house's side and back walls in its own brick
      const t = (w.cx - A[0]) * U[0] + (w.cz - A[1]) * U[1];
      return t < 6.34 ? C.b171 : t < 13.37 ? C.b172 : t < 19.13 ? C.b173 : C.b174;
    },
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.slate),
    plain: () => true,
  });
}
