import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, longBand, roofSlope, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {houseShells} from './canal-ensemble-kit';
import {gableSeat, scrollNeckGable} from './canal-gables';
import source from './prins-hendrikkade-162-170-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Prins Hendrikkade 162-170 (monument ensembles, lane mon-rapenburg-20261209): the quay row west of 171, seven BAG panden.
 * Rijksmonuments 4193 (162-164), 4194 (165), 4196 (167), 4197 (168), 4198 (169-170), 4199 (170); 166 (no monument) closes
 * the row. BAG addresses per pand: 0 = PH 162-164, 1 = PH 165 (with 166C), 2 = PH 166, 3 = PH 167 (with 168A), 4 = PH 168,
 * 5 = PH 169 (with 170-2/3), 6 = PH 170.
 *
 * Laid out from rectified Gemeente Amsterdam panoramas (CC BY 4.0) on a metre grid: the leaf-off frontal view across the
 * quay TMX7316010203-002032_pano_0000_000094 (2021-03-08, heights) and the closer leaf-off b_20250108_1041_Track08_Sphere_00226
 * (2025-01-08, detail where the 2021 trees hide it). t runs along the quay from 162's west corner. Register (RCE): 162 "gevel
 * onder rechte lijst met rij consoles"; 165 "vierraamsgevel onder rechte lijst (XIX A)"; 167 "rijk gebeeldhouwde halsgevel
 * (XVIIIb); empire deurpartij"; 168 "gevel onder rechte lijst met rozetten (XIXa)"; 169 "gesneden rechte lijst"; 170 "rechte lijst".
 *  - 162 (0..6.2): charcoal front over a grey stone ground storey with the arched gateway, three bays on four storeys, the
 *    white entablature with consoles to 18.4 and a balustrade with a solid middle panel;
 *  - 165 (6.2..12.54): charcoal, four bays (the door on the east bay), the same entablature line;
 *  - 166 (12.54..18.72): charcoal, three bays on four storeys, a white attic with two small lights, the round-headed middle
 *    light and a curved crest;
 *  - 167 (18.72..23.41): the neck gable with white claws and crown, the round-arched door case on the west bay;
 *  - 168 (23.41..28.21): brown brick, three bays, a grey ground storey with its door and garage doors, the white cornice with rosettes;
 *  - 169, 170 (28.21..37.49): brown brick, two bays each, a grey basement, white cornices at 15.4.
 * Roofs: one per house (`houseShells`). Not drawn: lamps, the hoist hooks, the carving of the neck gable and the crest.
 */
const C = {
  b162: 'greyBrick',
  b168: 'brick',
  b169: 'red',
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
 * The kit runs a front's t along its normal turned clockwise (x = n.z, z = -n.x), here from 170 to 162. The layout below is
 * written from 162's west corner (the reading order of the photo grid); `mirrored` turns it round: segments and openings at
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

export function buildPrinsHendrikkade162170(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const A: P2 = [4.206, -13.953];
  const L = Math.hypot(32.61, 18.48);
  const U: P2 = [32.61 / L, 18.48 / L];
  const N: P2 = [U[1], -U[0]];
  const rings = raw0.nativeRings.map(r => cutStoops(r, A, N));
  // a gable stands on its house's cut-down front, 0.3 m past the party lines; the roof runs back from it
  const seat = (s0: number, s1: number, y: number) => ({across: true, acrossOnFront: true, steps: [gableSeat([A[0] + U[0] * (s0 - 0.3), A[1] + U[1] * (s0 - 0.3)], [A[0] + U[0] * (s1 + 0.3), A[1] + U[1] * (s1 + 0.3)], y)]});
  const roofs = houseShells(feet, raw0.surfacePand, rings, {a: A, n: N}, {
    0: {depth: 14, eaves: 18.4, ridge: 20.6, rear: 12},
    1: {depth: 11.5, eaves: 18.2, ridge: 18.8, run: 3, rear: 16.5},
    2: {depth: 13.3, eaves: 16.0, ridge: 17.0},
    3: {depth: 14, eaves: 13.4, ridge: 16.4, rear: 10, ...seat(18.72, 23.41, 13.35)},
    4: {depth: 14.4, eaves: 15.9, ridge: 17.0, rear: 3.0},
    5: {depth: 14.6, eaves: 15.4, ridge: 17.0, run: 3},
    6: {depth: 15, eaves: 15.4, ridge: 16.4, run: 2},
  });
  const src: Src = {...raw0, surfacePand: roofs.pands, surfaces: roofs.surfaces};

  const k162 = [1.2, 3.1, 5.05], k165 = [6.85, 8.3, 9.75, 11.3], k166 = [13.5, 15.6, 17.7], k167 = [19.62, 21.14, 22.7];
  const k168 = [24.4, 25.9, 27.4], k169 = [29.6, 31.7], k170 = [34.4, 36.4];
  const ARCH = {spring: 1.9, seg: 6, segmental: true};
  const fQuay: Front = mirrored({
    tag: 'w07-29',
    a: A,
    b: [A[0] + U[0] * 37.48, A[1] + U[1] * 37.48],
    n: N,
    ownEdge: true, joinSplit: true,
    segs: [
      { // 162-164: grey stone ground storey with the gateway, three bays on four storeys
        s: [0, 6.2],
        bands: [[3.4, C.base], [99, C.b162]],
        wins: [
          {s: k162[0], w: 1.0, y: [1.4, 3.2], o: SASH(2, 2)},
          {s: 4.25, w: 2.2, y: [0.05, 3.0], o: DOOR(C.dark, undefined, 2), head: ARCH},
          ...cells(k162, 1.15, [[4.6, 7.0], [8.1, 9.9], [10.8, 13.0], [13.9, 15.8]], SASH(2, 2)),
        ],
      },
      { // 165: four bays, the door on the east bay
        s: [6.2, 12.54],
        bands: [[1.2, C.base], [99, C.b162]],
        wins: [
          ...cells(k165.slice(0, 3), 1.0, [[2.7, 5.3]], SASH(2, 3)),
          {s: k165[3], w: 1.0, y: [1.4, 4.3], o: DOOR(C.dark)},
          {s: k165[3], w: 1.0, y: [4.5, 5.3], o: SASH(2, 1)},
          ...cells(k165, 1.0, [[6.2, 8.2], [8.6, 10.5], [10.9, 12.9], [13.9, 15.7]], SASH(2, 2)),
        ],
      },
      { // 166: three bays on four storeys under the white attic
        s: [12.54, 18.72],
        bands: [[1.2, C.base], [13.2, C.b162], [99, C.stone]],
        wins: [
          ...cells(k166, 1.3, [[2.0, 4.8], [5.3, 7.8]], SASH(2, 3)),
          ...cells(k166, 1.3, [[8.3, 10.3], [11.0, 12.8]], SASH(2, 2)),
          ...cells([k166[0], k166[2]], 1.0, [[13.8, 14.4]], SASH(2, 1)),
          {s: k166[1], w: 1.2, y: [13.6, 15.2], o: SASH(2, 2), head: {spring: 14.6, seg: 6, segmental: true}},
        ],
      },
      { // 167: the round-arched door case on the west bay, three bays (wide middle) below the neck gable
        s: [18.72, 23.41],
        bands: [[1.2, C.base], [99, C.b162]],
        wins: [
          {s: k167[0], w: 0.95, y: [1.9, 4.2], o: DOOR(C.dark, 1.75)},
          ...cells(k167.slice(1), 1.05, [[1.7, 4.9]], SASH(2, 3)),
          ...cells([k167[0], k167[2]], 1.0, [[5.8, 7.8], [8.7, 10.5], [11.3, 12.8]], SASH(2, 2)),
          ...cells([k167[1]], 1.25, [[5.8, 7.8], [8.7, 10.5], [10.9, 12.85]], SASH(2, 2)),
        ],
      },
      { // 168: brown brick over a grey ground storey: the front door on the east side, two garage doors beside it (b_20250108_1041_Track12_Sphere_00013)
        s: [23.41, 28.21],
        bands: [[2.9, C.base], [99, C.b168]],
        wins: [
          {s: 25.2, w: 2.3, y: [0.05, 2.25], o: DOOR(C.dark, undefined, 2)},
          {s: 27.45, w: 0.8, y: [0.05, 2.25], o: DOOR(C.dark)},
          ...cells(k168, 1.0, [[3.2, 5.9]], SASH(2, 3)),
          ...cells(k168, 1.0, [[6.9, 9.2], [10.2, 11.9], [12.9, 14.1]], SASH(2, 2)),
        ],
      },
      { // 169: two bays
        s: [28.21, 33.11],
        bands: [[2.3, C.base], [99, C.b169]],
        wins: [
          ...cells(k169, 1.1, [[0.4, 1.9]], SASH(2, 1)),
          ...cells(k169, 1.1, [[3.0, 5.6]], SASH(2, 3)),
          ...cells(k169, 1.1, [[6.9, 9.0], [10.1, 11.9], [13.1, 14.2]], SASH(2, 2)),
        ],
      },
      { // 170: two bays
        s: [33.11, 37.49],
        bands: [[2.3, C.base], [99, C.b169]],
        wins: [
          ...cells(k170, 1.1, [[0.4, 1.9]], SASH(2, 1)),
          ...cells(k170, 1.1, [[3.0, 5.6]], SASH(2, 3)),
          ...cells(k170, 1.1, [[6.9, 9.0], [10.1, 11.9], [13.1, 14.2]], SASH(2, 2)),
        ],
      },
    ],
    extra: (tools, F, m = (t: number) => t) => {
      // 162-165: one entablature line with consoles; 162's balustrade with its solid middle panel
      longBand(tools, F, m(12.54), m(0), 16.4, 17.9, 0.1, C.stone);
      for (let t = 0.25; t < 12.4; t += 1.05) slab(tools, F.f, m(t), 16.5, 0.22, 1.3, 0.25, C.stone, 0.1);
      longBand(tools, F, m(12.54), m(0), 17.9, 18.4, 0.45, C.stone);
      longBand(tools, F, m(6.2), m(0), 18.4, 18.6, 0.3, C.stone);
      balusters(tools, F, m(2.2), m(0.3), 18.6, 19.6, 0.1);
      balusters(tools, F, m(6.0), m(4.0), 18.6, 19.6, 0.1);
      slab(tools, F.f, m(3.1), 18.6, 1.8, 1.0, 0.3, C.stone, 0);
      for (const t of [0.15, 6.05]) slab(tools, F.f, m(t), 18.6, 0.3, 1.2, 0.35, C.stone, 0);
      longBand(tools, F, m(6.2), m(0), 19.6, 19.8, 0.3, C.stone);
      longBand(tools, F, m(6.2), m(0), 3.3, 3.5, 0.12, C.stone);
      // 166: the attic's cornice and the curved crest over the middle light
      longBand(tools, F, m(18.72), m(12.54), 15.9, 16.1, 0.3, C.stone);
      const arc = Array.from({length: 9}, (_, k) => { const a = Math.PI * k / 8; return [-1.35 * Math.cos(a), 0.85 * Math.sin(a)] as [number, number]; });
      poly(tools, F.f, m(15.6), 16.05, arc, 0.3, C.stone, -0.3);
      for (const t of [12.75, 18.5]) slab(tools, F.f, m(t), 13.2, 0.4, 2.7, 0.15, C.stone, 0);
      // 167: the neck gable with claws and crown, the door case
      scrollNeckGable(tools, F.f, {x0: m(23.39), x1: m(18.74), axis: m(21.14), neckHalf: 1.12, shoulderY: 13.4, clawTopY: 16.0, corniceY: 16.7, corniceH: 0.3, corniceHalf: 1.38, apexY: 17.75, crown: 'segment', thick: 0.45},
        {flush: true, brick: C.b162, stone: C.stone, frame: C.frame, footY: 13.35, scroll: 0.42, wingTop: 0.3, ledge: true, tympanum: C.stone, lights: [{s: m(21.14), w: 1.3, y: [13.6, 15.3], cols: 2, rows: 2, sill: C.stone}]});
      drawHoistBeam(tools, F, m(21.14), 16.35, {c: C.stone, hookC: C.stone, hood: {}, hook: {}});
      for (const d of [-1, 1]) slab(tools, F.f, m(k167[0] + d * 0.6), 1.2, 0.2, 3.0, 0.12, C.stone, 0);
      // the door case's round arch over the fanlight
      poly(tools, F.f, m(k167[0]), 4.2, Array.from({length: 13}, (_, k) => { const a = Math.PI * k / 12; return [0.7 * Math.cos(a), 0.7 * Math.sin(a)] as [number, number]; })
        .concat(Array.from({length: 13}, (_, k) => { const a = Math.PI * (12 - k) / 12; return [0.48 * Math.cos(a), 0.48 * Math.sin(a)] as [number, number]; })), 0.12, C.stone, 0);
      // 168: the cornice with rosettes; 169-170: white cornices; the stoops of 165 and 167 (168-170 have none, and no door on the quay at 169-170)
      longBand(tools, F, m(28.21), m(23.41), 14.8, 16.0, 0.1, C.stone);
      for (const t of [24.0, 25.2, 26.6, 27.8]) slab(tools, F.f, m(t), 15.2, 0.35, 0.35, 0.1, C.slate, 0.1);
      longBand(tools, F, m(28.21), m(23.41), 16.0, 16.3, 0.4, C.stone);
      longBand(tools, F, m(37.49), m(28.21), 14.6, 15.2, 0.1, C.stone);
      longBand(tools, F, m(37.49), m(28.21), 15.2, 15.5, 0.4, C.stone);
      for (const t of [k165[3], k167[0]]) slab(tools, F.f, m(t), 0, 1.6, 1.3, 1.2, C.base, 0);
    },
  });

  // houseShells splits a front wall at its neighbours' roof corners: an opening across such a split is one window cut on both pieces
  for (const g of fQuay.segs) g.wins = g.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {
    src: src as never,
    fronts: [fQuay],
    wall: C.b162,
    roof: C.slate,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.b162,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    wallFor: w => ((w.cx - A[0]) * U[0] + (w.cz - A[1]) * U[1] < 23.41 ? C.b162 : C.b168),
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.slate),
    // 162's west side above its lower neighbour (w03-299; only a 60 deg oblique of it): the front's storeys as an inferred grid
    zoned: (w): Zone | null => {
      const t = (w.cx - A[0]) * U[0] + (w.cz - A[1]) * U[1];
      if (w.n[0] * U[0] + w.n[1] * U[1] > -0.95 || Math.abs(t) > 0.6 || w.len < 2.5) return null;
      const ys = ([[1.4, 3.0], [4.6, 7.0], [8.1, 9.9], [10.8, 13.0], [13.9, 15.8]] as [number, number][]).filter(y => y[0] >= w.yb + 0.3 && y[1] < w.yt - 0.4);
      return {bands: [[3.4, C.base], [99, C.b162]], rows: ys.map(y => ({y, pitch: 2.6, w: 1.1, o: {...SASH(2), depth: 0.15}}))};
    },
    plain: w => { const t = (w.cx - A[0]) * U[0] + (w.cz - A[1]) * U[1]; return !(w.n[0] * U[0] + w.n[1] * U[1] < -0.95 && Math.abs(t) < 0.6 && w.len >= 2.5); },
  });
}
