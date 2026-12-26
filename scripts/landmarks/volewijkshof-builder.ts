/**
 * Volewijkshof 1-45, Amsterdam-Noord (pand 0363100012243823, 2016): 180 m of flats over shops along the Mosveld.
 *
 * Every opening is placed where the rectified street panoramas show it (Gemeente Amsterdam, CC BY 4.0; metres along each front from its
 * left corner as seen from outside): Mosveld fronts recording_2025-06-30_10-32-24_00399 to _00480 and _07-34-08_00592 to _00609, tree-hidden
 * bays from the leafless 2019-12-12 and 2021-12-24 runs; back recording_2025-06-30_11-38-09_01466 to _01499 and 2025-10-01_11-02-55_00245 to
 * _00265; tower 2025-06-30_10-32-24_00376 and _11-38-09_01461/_01466; south-east end 2025-06-30_07-34-08_00494.
 *  - warm red-brown brick, 3 and 4 storeys, tall one- and two-leaf windows in dark frames with a frosted lower light, wide recessed loggias with
 *    bar railings and pale ceilings;
 *  - one shop floor of glass between thin dark mullions; the supermarket stands forward at the east end under a brick band with a terrace on it;
 *  - an open passage with a timber ceiling: two escalators and a stair up to the parking deck, a rounded brick corner on its right;
 *  - the shop floor under the car park: a glass front on the square under a deep brick band (_10-32-24_00386 and _00389), the exit ramp's outer
 *    wall on the Wingerdweg with its slatted doors (_07-34-08_00492, recording_2024-10-21_11-57-59_02312), a wall round the cars;
 *  - the brick tower at the north-west corner, leaning out over the square from 12.6 m up, with three oval holes.
 * Plan and heights: BAG outline and 3DBAG LoD2.2 (volewijkshof-footprints.json), the 3DBAG chords straightened to one line per front.
 *
 * Native frame: x east, z south, metres from the BAG ring vertex average; y up from the 3DBAG ground (Mosveld).
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import type {Surf} from './canal-front-kit';
import type {Face} from './ijdock-builder';
import {upwardRoofPlane} from './house-geometry';
import {Front, outline, rect, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';

/**
 * One frame per distinct wall plane of the shell (its own Newell normal; walls within 0.5 deg and 5 cm share a plane), from the
 * plane's lowest t. The curved south-west front comes as several straight 3DBAG walls at small angles to the BAG edge, so the
 * facade ring's edge frames miss most of them; each wall's own plane takes its openings.
 */
export function wallPlanes(surfaces: Surf[]): Face[] {
  const out: (Face & {off: number})[] = [];
  for (const x of surfaces) {
    if (x.type !== 'WallSurface') continue;
    const r = x.rings[0];
    let nx = 0, nz = 0;
    for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length]; nx += (a[1] - c[1]) * (a[2] + c[2]); nz += (a[0] - c[0]) * (a[1] + c[1]); }
    const nl = Math.hypot(nx, nz);
    if (nl < 1e-6) continue;
    const n: [number, number] = [nx / nl, nz / nl], tangent: [number, number] = [n[1], -n[0]];
    const ts = r.map(p => p[0] * tangent[0] + p[2] * tangent[1]), ys = r.map(p => p[1]);
    const off = r.reduce((a, p) => a + p[0] * n[0] + p[2] * n[1], 0) / r.length;
    const t0 = Math.min(...ts), t1 = Math.max(...ts);
    const same = out.find(f => f.F.n[0] * n[0] + f.F.n[1] * n[1] > Math.cos(0.5 * Math.PI / 180) && Math.abs(f.off - off) < 0.05);
    if (same) {
      const ft0 = same.F.origin[0] * same.F.tangent[0] + same.F.origin[1] * same.F.tangent[1];
      const lo = Math.min(ft0, t0), hi = Math.max(ft0 + same.len, t1);
      same.F = {...same.F, origin: [same.F.tangent[0] * lo + same.F.n[0] * same.off, same.F.tangent[1] * lo + same.F.n[1] * same.off]};
      same.len = hi - lo; same.low = Math.min(same.low, ...ys); same.top = Math.max(same.top, ...ys);
      continue;
    }
    out.push({F: {origin: [tangent[0] * t0 + n[0] * off, tangent[1] * t0 + n[1] * off], tangent, n}, len: t1 - t0, edge: null, low: Math.min(...ys), top: Math.max(...ys), off});
  }
  return out;
}

const LOW = 11.12, HIGH = 13.95, SHOP = 3.45, SOFFIT = 7.1, DECK = 4.4;
/** Sill and head of the three housing storeys. */
const STOREYS: [number, number][] = [[4.68, 7.05], [7.62, 10.0], [10.55, 12.95]];
/** Openings of one storey: `one`/`two`-leaf windows by their left edge, loggias by both edges and their railing. */
interface Row {one?: number[]; two?: number[]; loggias?: [number, number, ('bars' | 'dark' | 'reed')?][]}
interface Shop {t0: number; t1: number; door?: [number, number]; name?: string; panel?: Col; ink?: Col; film?: Col; strip?: Col; cap?: number}

const W_ROWS: Row[] = [
  {two: [1.0, 4.1, 6.8, 9.05, 15.3, 46.9, 50.2, 57.7, 82.6, 93.4], one: [12.2, 20.1, 23.6, 28.6, 31.8, 33.5, 36.5, 39.7, 59.8, 61.5, 63.15, 64.6, 66.75, 79.3, 90.1], loggias: [[41.65, 46.0, 'reed'], [52.4, 56.9, 'reed'], [68.5, 72.9], [73.9, 78.4], [84.7, 89.2]]},
  {two: [1.0, 9.05, 17.1, 33.4, 52.4, 55.7, 73.9, 77.2], one: [31.8, 61.2, 71.9, 93.4], loggias: [[4.1, 8.1, 'reed'], [12.2, 16.4], [20.1, 24.3], [25.2, 29.3], [36.4, 40.6], [41.65, 46.0], [46.9, 51.3], [57.8, 60.3], [63.1, 67.7], [68.5, 71.0], [79.2, 83.8], [84.7, 89.2], [90.1, 92.6, 'dark']]},
  {two: [44.75, 46.9, 57.7, 66.5, 68.5, 79.3, 88.0, 90.1], one: [41.65, 50.5, 61.5, 63.15, 72.3, 83.1, 84.7, 93.85], loggias: [[52.4, 56.9], [73.9, 78.4]]},
];
const E_ROWS: Row[] = [
  {two: [16.4, 19.75, 25.15, 32.7, 54.35], one: [21.8, 34.8, 36.4, 43.4, 45.5, 47.2, 56.4, 57.95], loggias: [[27.2, 31.8], [38.0, 42.6], [48.8, 53.3], [59.5, 63.9]]},
  {two: [5.5, 27.2, 30.45, 48.8, 52.0], one: [1.0, 2.7, 8.1, 35.8, 57.4], loggias: [[11.1, 15.7, 'dark'], [16.4, 21.0], [21.8, 26.4], [32.6, 35.0], [38.1, 42.6, 'reed'], [43.4, 47.9], [54.35, 56.8], [59.5, 63.9]]},
  {two: [11.1, 16.4, 19.75, 21.8, 32.7, 38.1, 41.35, 43.4, 54.35, 62.7], one: [14.8, 25.6, 36.4, 47.2, 58.0, 59.6], loggias: [[27.2, 31.8], [48.8, 53.3]]},
];
const S_ROWS: Row[] = [
  {two: [4.05, 6.2, 14.1, 25.2, 33.1], one: [0.7, 28.6, 36.1], loggias: [[9.3, 13.2], [17.1, 21.4]]},
  {two: [6.2, 14.1, 28.2, 36.1], loggias: [[0.6, 5.3], [9.35, 13.35], [17.1, 21.4], [22.2, 26.4], [30.2, 34.4]]},
  {two: [0.6, 4.05]},
];
/** The back, seen from the parking deck: garden storey, then two storeys above it. */
const B1_ROWS: Row[] = [
  {two: [4.4, 13.3, 18.9, 25.4, 31.1], one: [1.0, 7.4, 16.0, 23.4, 28.6]},
  {two: [4.4, 13.3, 18.9, 23.2, 25.4, 31.1], one: [1.0, 7.4, 10.4, 15.5, 17.2, 28.6]},
];
const B2_ROWS: Row[] = [
  {two: [2.4, 7.8, 13.2, 18.6, 27.7, 36.4, 47.3, 51.3, 56.1], one: [5.9, 16.0, 24.2, 30.5, 34.7, 40.7, 44.6, 54.7]},
  {two: [2.4, 5.9, 7.8, 13.2, 25.6, 27.7, 36.4, 38.4, 45.3, 47.3, 51.3, 56.1], one: [4.5, 15.35, 17.0, 18.6, 24.0, 29.9, 34.7, 40.7, 49.35, 54.7, 57.95]},
  {two: [6.1, 14.8, 16.9, 25.6, 36.4, 38.4, 47.2, 49.3], one: [0.65, 4.4, 9.9, 11.5, 20.7, 22.3, 27.7, 31.5, 33.1, 42.2, 44.0, 53.0, 54.7, 58.0]},
];
const B3_ROWS: Row[] = [
  {two: [2.0, 6.1, 14.8, 18.5, 23.9, 27.7, 34.7, 42.6, 47.2], one: [4.1, 9.2, 12.8, 17.0, 26.0, 30.6, 38.4, 51.6]},
  {two: [2.0, 6.1, 14.8, 18.5, 23.9, 27.7, 34.7, 38.4, 45.0, 47.2, 50.7], one: [4.1, 8.2, 13.0, 16.9, 22.3, 25.9, 29.8, 33.1, 36.9, 40.6, 49.25]},
  {two: [6.1, 14.8, 16.9, 25.5, 27.6, 36.4, 38.4, 46.9, 49.2], one: [1.1, 4.0, 9.8, 11.5, 20.6, 22.2, 31.4, 33.1, 42.2, 43.9, 53.0]},
];
const B4_ROWS: Row[] = [
  {two: [2.1, 8.6, 12.9, 18.4, 26.5, 34.3], one: [0.5, 6.6, 16.0, 22.4, 30.2]},
  {two: [2.1, 6.45, 8.6, 12.9, 18.4, 26.5, 35.6], one: [0.5, 15.2, 16.8, 21.8, 24.9, 30.2, 32.8]},
];

const W_SHOPS: Shop[] = [
  {t0: 0.6, t1: 8.6, door: [4.4, 6.2], name: 'VIS'},
  {t0: 9.9, t1: 24.85, door: [12.2, 16.2], name: 'VOMAR VOORDEELMARKT', strip: 'red', film: 'red', cap: 0.31},
  {t0: 25.15, t1: 40.9, strip: 'red', film: 'red'},
  {t0: 43.5, t1: 57.4, door: [48.8, 50.8], name: 'HEMA', panel: 'pink', ink: 'red', cap: 0.42},
  {t0: 57.7, t1: 62.5, door: [59.5, 61.5], name: 'SMAAK VAN NOORD', panel: 'pink', ink: 'bronze', cap: 0.21},
  {t0: 62.8, t1: 68.0, door: [65.1, 67.1], panel: 'pink', ink: 'bronze', film: 'blue', cap: 0.21},
  {t0: 68.3, t1: 73.55, door: [70.4, 72.5], name: 'PRIMERA', panel: 'stone', ink: 'bronze', film: 'gold', cap: 0.35},
  {t0: 73.85, t1: 78.85, door: [76.0, 78.0], name: 'AMI KAPPERS', cap: 0.28},
  {t0: 79.15, t1: 94.4, door: [90.9, 92.9], name: 'KRUIDVAT', panel: 'red', film: 'red', strip: 'red', cap: 0.35},
];
const E_SHOPS: Shop[] = [
  {t0: 12.2, t1: 21.35, door: [15.5, 17.4], name: 'DE BAKKERS ZONEN', cap: 0.25},
  {t0: 21.65, t1: 26.4, door: [23.4, 25.3], panel: 'stone'},
  {t0: 26.7, t1: 31.6, door: [28.5, 30.5], film: 'ochre', panel: 'ochre'},
  {t0: 31.9, t1: 37.1, door: [34.2, 36.1]},
  {t0: 37.4, t1: 42.7, door: [39.6, 41.5], film: 'blue', panel: 'blue'},
  {t0: 43.0, t1: 48.2, door: [45.1, 47.0], panel: 'stone'},
  {t0: 48.5, t1: 53.6, door: [50.2, 52.1]},
  {t0: 53.9, t1: 63.9, door: [56.4, 58.6], name: 'ALBERT HEIJN', panel: 'blue', film: 'blue', cap: 0.35},
];

export function buildVolewijkshof(_w: number, _d: number, b: BuildingTools) {
  const A: P2 = [-94, -25.75], C: P2 = [-11.8, 22.4], D: P2 = [40.38, 60.34], S1: P2 = [71.55, 82.4], S2: P2 = [77.36, 73.27];
  const G: P2 = [50.73, 54.09], H: P2 = [2.83, 19.6], I: P2 = [-6.28, 13.03], J: P2 = [-53, -14.18], K: P2 = [-85.2, -33.4], H0: P2 = [39.96, 66.7], H1: P2 = [69.54, 85.58];
  const west = new Front(b, A, C), east = new Front(b, C, D), south = new Front(b, D, S1), end = new Front(b, H1, S2), shop = new Front(b, H0, H1);
  /** The tower's outer face: its left corner, flush with the square front. */
  const T0: P2 = [-89.2, -35.1], TW = 6.1, TD = 2.7, square = new Front(b, T0, A);
  const TR = square.at(0, -TD), tr2 = square.at(TW, -TD);
  const W_STEP = 41.2, E_STEP = 10.2, S_STEP = 5.85;

  const plane = (pts: P2[], y: number, c: Col, down = false) => {
    const g = upwardRoofPlane(new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))), y);
    if (down) { const x = g.index!; for (let i = 0; i < x.count; i += 3) { const k = x.getX(i + 1); x.setX(i + 1, x.getX(i + 2)); x.setX(i + 2, k); } g.computeVertexNormals(); }
    b.add(g, c);
  };
  const label = strokeLetters;
  /** Bar railing in the plane `o` between t0 and t1, standing on y. */
  const railing = (f: Front, t0: number, t1: number, y: number, o: number, kind: 'bars' | 'dark' | 'reed' = 'bars', h = 1.02) => {
    f.box(t0, t1, y + h - 0.06, y + h, o - 0.03, o + 0.03, 'bronze');
    if (kind === 'reed') { f.box(t0, t1, y + 0.06, y + h - 0.06, o - 0.02, o + 0.02, 'ochre'); const n = Math.max(2, Math.round((t1 - t0) / 0.75)); for (let i = 0; i <= n; i++) { const t = t0 + 0.03 + (t1 - t0 - 0.06) * i / n; f.box(t - 0.03, t + 0.03, y, y + h - 0.05, o + 0.02, o + 0.07, 'bronze'); } return; }
    f.box(t0, t1, y + 0.06, y + 0.11, o - 0.02, o + 0.02, 'bronze');
    const n = Math.round((t1 - t0) / (kind === 'dark' ? 0.09 : 0.17));
    for (let i = 0; i <= n; i++) { const w = kind === 'dark' ? 0.03 : 0.015, t = t0 + w + (t1 - t0 - 2 * w) * i / n; f.face(rect(t - w, t + w, y, y + h - 0.05), [], o, 'bronze'); }
  };
  /** Tall window: dark frame, a wide centre post between two leaves, the lower light behind a frosted rail-high pane. */
  const tall = (f: Front, h: Hole) => {
    const two = h.w > 1, l = h.t - h.w / 2, r = h.t + h.w / 2, z = -0.2;
    f.face(outline(h), [], z, 'glass');
    const post = 0.11, panes: P2[][] = two ? [rect(l + 0.08, h.t - post, h.y0 + 0.08, h.y1 - 0.08), rect(h.t + post, r - 0.08, h.y0 + 0.08, h.y1 - 0.08)] : [rect(l + 0.08, r - 0.08, h.y0 + 0.08, h.y1 - 0.08)];
    f.face(outline(h), panes, z + 0.05, 'frame');
    f.face(rect(l + 0.03, r - 0.03, h.y0 + 0.05, h.y0 + 0.98), [], z + 0.1, 'canopyGlass');
    f.box(l + 0.03, r - 0.03, h.y0 + 0.98, h.y0 + 1.02, z + 0.06, z + 0.13, 'frame');
    f.box(l - 0.04, r + 0.04, h.y0 - 0.07, h.y0, 0, 0.06, 'bronze');
  };
  /** Recessed balcony: brick cheeks, pale ceiling, a glazed back wall between its brick ends. */
  const loggia = (f: Front, h: Hole, kind?: 'bars' | 'dark' | 'reed', depth = 1.6) => {
    const l = h.t - h.w / 2, r = h.t + h.w / 2, ring = outline(h);
    f.rim(ring, -depth, 0, 'brick', true, (p, q) => Math.abs(p[1] - q[1]) < 1e-6);
    f.quad([l, h.y1, 0], [l, h.y1, -depth], [r, h.y1, -depth], [r, h.y1, 0], 'stone');
    f.quad([l, h.y0, 0], [r, h.y0, 0], [r, h.y0, -depth], [l, h.y0, -depth], 'copper');
    const g: Hole = {t: (l + 0.45 + r - 0.12) / 2, w: h.w - 0.57, y0: h.y0 + 0.06, y1: h.y0 + 2.12};
    f.face(ring, [outline(g)], -depth, 'brick'); f.rim(outline(g), -depth - 0.12, -depth, 'brick', true);
    f.glaze(g, {lights: Math.max(2, Math.round(g.w / 1.15)), frame: 'frame', depth: 0.12, bar: 0.07}, -depth);
    railing(f, l + 0.02, r - 0.02, h.y0, -0.07, kind);
    f.box(l, r, h.y0 - 0.06, h.y0, 0, 0.05, 'bronze');
  };
  /** Cuts of the housing storeys and, after the wall, their fittings. */
  const housing = (f: Front, rows: Row[], from = 0) => {
    const windows: Hole[] = [], deep: {h: Hole; kind?: 'bars' | 'dark' | 'reed'}[] = [];
    rows.forEach((row, i) => {
      const [y0, y1] = STOREYS[i + from], at = (t: number, w: number): Hole => ({t: t + w / 2, w, y0, y1});
      for (const t of row.one ?? []) windows.push(at(t, 0.86));
      for (const t of row.two ?? []) windows.push(at(t, 1.26));
      for (const [t0, t1, kind] of row.loggias ?? []) deep.push({h: at(t0, t1 - t0), kind});
    });
    return {holes: windows, deep: deep.map(d => d.h), fit: () => { windows.forEach(h => tall(f, h)); deep.forEach(d => loggia(f, d.h, d.kind)); }};
  };
  /** A wall with window reveals, deep loggias (which bring their own cheeks) and shop holes. */
  const brick = (f: Front, ring: P2[], h: ReturnType<typeof housing>, shops: Hole[] = []) => {
    f.face(ring, [...h.holes, ...h.deep, ...shops].map(x => outline(x)), 0, 'brick');
    for (const x of h.holes) f.rim(outline(x), -0.2, 0, 'brick', true);
    for (const x of shops) f.rim(outline(x), -0.32, 0, 'bronze', true);
    h.fit();
  };
  const shopHole = (s: Shop): Hole => ({t: (s.t0 + s.t1) / 2, w: s.t1 - s.t0, y0: 0.12, y1: SHOP});
  const shopfront = (f: Front, s: Shop) => {
    const h = shopHole(s), z = -0.32, [d0, d1] = s.door ?? [s.t1, s.t1];
    f.face(outline(h), [], z, 'glass');
    const bars: number[] = [], span = (a: number, c: number) => { const n = Math.max(1, Math.round((c - a) / 1.12)); for (let i = 0; i <= n; i++) bars.push(a + (c - a) * i / n); };
    if (!s.door) span(s.t0 + 0.08, s.t1 - 0.08); else { if (d0 - s.t0 > 0.5) span(s.t0 + 0.08, d0); if (s.t1 - d1 > 0.5) span(d1, s.t1 - 0.08); }
    if (s.t1 - d1 > 0.5) span(d1, s.t1 - 0.08); else bars.push(s.t1 - 0.08);
    for (const t of new Set(bars)) { if (s.door && (t === d0 || t === d1)) continue; const w = Math.min(t - s.t0, s.t1 - t) < 0.1 ? 0.075 : 0.045; f.box(t - w, t + w, h.y0, h.y1, z, z + 0.06, 'frame'); }
    f.box(s.t0, s.t1, h.y0, h.y0 + 0.16, z, z + 0.07, 'frame'); f.box(s.t0, s.t1, h.y1 - 0.09, h.y1, z, z + 0.07, 'frame');
    f.box(s.t0, d0, 2.54, 2.61, z, z + 0.05, 'frame'); if (d1 < s.t1) f.box(d1, s.t1, 2.54, 2.61, z, z + 0.05, 'frame');
    if (s.film) {
      // posters and window film behind every other pane
      const ts = [...new Set(bars)].sort((p, q) => p - q);
      ts.slice(1).forEach((t, i) => { const a = ts[i]; if (t - a > 1.4 || (a >= d0 - 0.01 && t <= d1 + 0.01) || i % 3 === 1) return; f.face(rect(a + 0.12, t - 0.12, i % 2 ? 0.75 : 1.15, i % 2 ? 1.7 : 2.25), [], z + 0.042, s.film!); });
    }
    if (s.strip) f.box(s.t0, s.t1, 3.18, 3.36, z, z + 0.16, s.strip);
    if (s.door) {
      const m = (d0 + d1) / 2;
      f.box(d0, d1, 2.45, 2.6, z, z + 0.16, s.strip ?? 'frame'); f.box(m - 0.05, m + 0.05, 0.12, 2.45, z, z + 0.13, 'frame');
      for (const t of [d0, d1]) f.box(t - 0.07, t + 0.07, 0.12, 2.6, z, z + 0.16, s.strip ?? 'frame');
      for (const t of [m - 0.16, m + 0.16]) f.box(t - 0.02, t + 0.02, 0.95, 1.45, z, z + 0.18, 'stone');
      f.box(d0 - 0.07, d1 + 0.07, 2.62, 3.34, z, z + 0.22, s.panel ?? 'bronze');
      if (s.name) label(f, s.name, m, 2.98, z + 0.27, s.cap ?? 0.38, s.ink ?? 'pink', d1 - d0 - 0.45);
    }
  };
  /** The pale posts between shops. */
  const posts = (f: Front, shops: Shop[]) => shops.slice(1).forEach((s, i) => { const p = shops[i]; if (s.t0 - p.t1 < 0.5) f.box(p.t1 + 0.04, s.t0 - 0.04, 0, SHOP, 0, 0.05, 'stone'); });
  const coping = (f: Front, t0: number, t1: number, y: number) => { f.box(t0, t1, y - 0.03, y + 0.1, -0.32, 0.06, 'bronze'); f.quad([t1, y - 0.03, -0.32], [t0, y - 0.03, -0.32], [t0, y + 0.1, -0.32], [t1, y + 0.1, -0.32], 'bronze'); };

  // --- Mosveld, west part ---------------------------------------------------------------------------------------------------------------------
  const w = housing(west, W_ROWS);
  brick(west, [[0, 0], [west.len, 0], [west.len, HIGH], [W_STEP, HIGH], [W_STEP, LOW], [0, LOW]], w, W_SHOPS.map(shopHole));
  W_SHOPS.forEach(s => shopfront(west, s)); posts(west, W_SHOPS);
  coping(west, 0, W_STEP, LOW); coping(west, W_STEP, west.len, HIGH);
  // the grey service bays between the shops
  west.box(8.72, 9.78, 0, SHOP, 0, 0.05, 'stone');
  west.box(41.0, 43.4, 0, SHOP, 0, 0.05, 'stone'); west.box(41.35, 42.35, 0.1, 2.35, 0.05, 0.1, 'bronze');

  // --- Mosveld, east part, with the housing bridge over the passage -------------------------------------------------------------------------------
  const CORNER = 8.5, LEFT = 7.3, R = CORNER - LEFT, TER: [number, number] = [4.72, 15.7], BACK = -10.85;
  const e = housing(east, E_ROWS);
  brick(east, [[CORNER, 0], [east.len, 0], [east.len, HIGH], [E_STEP, HIGH], [E_STEP, LOW], [0, LOW], [0, SOFFIT], [TER[1], SOFFIT], [TER[1], TER[0]], [CORNER, TER[0]]], e, E_SHOPS.map(shopHole));
  E_SHOPS.forEach(s => shopfront(east, s)); posts(east, E_SHOPS);
  coping(east, 0, E_STEP, LOW); coping(east, E_STEP, east.len, HIGH);
  // lift doors and its sign
  east.box(8.85, 10.25, 0, 2.45, 0, 0.05, 'bronze'); for (const t of [9.2, 9.9]) east.box(t - 0.32, t + 0.32, 0.05, 2.3, 0.05, 0.1, 'stone'); east.box(10.5, 11.6, 0, 2.45, 0, 0.05, 'bronze');
  label(east, 'LIFT', 9.55, 2.95, 0.05, 0.42, 'pink', 1.6);
  // rounded corner, then the passage's right-hand wall
  const arc = Array.from({length: 7}, (_, i) => { const a = Math.PI / 2 * i / 6; return [CORNER - R * Math.sin(a), -R + R * Math.cos(a)] as P2; });
  for (let i = 0; i < 6; i++) {
    const [p, q] = [arc[i + 1], arc[i]], f = new Front(b, east.at(...p), east.at(...q));
    f.face(rect(0, f.len, 0, TER[0]), [], 0, 'brick'); railing(f, 0, f.len, TER[0], -0.06, 'dark', 1.0);
  }
  const right = new Front(b, east.at(LEFT, BACK), east.at(LEFT, -R)), rl = right.len;
  right.face([[0, 0], [rl, 0], [rl, TER[0]], [rl - 0.8, TER[0]], [rl - 0.8, SOFFIT], [0, SOFFIT]], [], 0, 'brick');
  railing(right, rl - 0.8, rl, TER[0], -0.06, 'dark', 1.0); railing(east, CORNER, TER[1] - 0.02, TER[0], -0.06, 'dark', 1.0);
  east.box(CORNER, TER[1], TER[0] - 0.06, TER[0], 0, 0.05, 'bronze');
  // the corner terrace under the bridge
  const terrace = new Front(b, east.at(LEFT, -2), east.at(TER[1], -2)), glassWall: Hole = {t: 5.2, w: 5.0, y0: TER[0] + 0.06, y1: 6.85};
  terrace.wall(rect(0, terrace.len, TER[0], SOFFIT), [glassWall], 'brick', 0, 0.12); terrace.glaze(glassWall, {lights: 4, frame: 'frame', depth: 0.12});
  east.quad([TER[1], TER[0], -2], [TER[1], TER[0], 0], [TER[1], SOFFIT, 0], [TER[1], SOFFIT, -2], 'brick');
  plane([east.at(TER[1], 0), east.at(TER[1], -2), east.at(LEFT, -2), ...[...arc].reverse().map(p => east.at(...p))], TER[0], 'copper');
  // boarded timber ceiling: the bridge's underside, battens running into the passage
  const ceiling = [C, east.at(TER[1], 0), east.at(TER[1], -2), east.at(LEFT, -2), east.at(LEFT, BACK), I];
  plane(ceiling, SOFFIT, 'gold', true);
  for (let i = 1; i < 12; i++) { const t = LEFT * i / 12; east.box(t - 0.03, t + 0.03, SOFFIT - 0.05, SOFFIT, BACK + 0.05, -0.05, 'ochre'); }
  for (const o of [-3.2, -7]) for (const t of [2, 5.2]) east.box(t - 0.12, t + 0.12, SOFFIT - 0.1, SOFFIT, o - 0.12, o + 0.12, 'pink');
  const left = new Front(b, C, I);
  left.face(rect(0, left.len, 0, SOFFIT), [], 0, 'brick'); left.face(rect(0, left.len, LOW, HIGH), [], 0, 'brick'); coping(left, 0, left.len, HIGH);
  const rightStep = new Front(b, H, east.at(E_STEP)); rightStep.face(rect(0, rightStep.len, LOW, HIGH), [], 0, 'brick'); coping(rightStep, 0, rightStep.len, HIGH);
  // stairs and two escalators up to the parking deck
  const RUN0 = -1.4, RUN1 = -10.1, STEPS = 15, rise = DECK / STEPS, going = (RUN0 - RUN1) / STEPS, ST: [number, number] = [3.75, LEFT];
  for (let i = 0; i < STEPS; i++) {
    const o = RUN0 - i * going, y = i * rise;
    east.quad([ST[0], y, o], [ST[1], y, o], [ST[1], y + rise, o], [ST[0], y + rise, o], 'stone');
    east.quad([ST[0], y + rise, o], [ST[1], y + rise, o], [ST[1], y + rise, o - going], [ST[0], y + rise, o - going], 'copper');
  }
  const slope = (o: number) => (RUN0 - o) / (RUN0 - RUN1) * DECK;
  /** A box following the climb: between heights a and c above the slope. */
  const raker = (t0: number, t1: number, a: number, c: number, col: Col, o0 = RUN0, o1 = RUN1) => {
    const p = (t: number, o: number, d: number): [number, number, number] => [t, slope(o) + d, o];
    east.quad(p(t0, o0, c), p(t1, o0, c), p(t1, o1, c), p(t0, o1, c), col); east.quad(p(t0, o0, a), p(t1, o0, a), p(t1, o0, c), p(t0, o0, c), col);
    east.quad(p(t0, o1, a), p(t1, o1, a), p(t1, o0, a), p(t0, o0, a), col); east.quad(p(t1, o1, a), p(t0, o1, a), p(t0, o1, c), p(t1, o1, c), col);
    east.quad(p(t0, o1, a), p(t0, o0, a), p(t0, o0, c), p(t0, o1, c), col); east.quad(p(t1, o0, a), p(t1, o1, a), p(t1, o1, c), p(t1, o0, c), col);
  };
  for (const t of [0.35, 2.05]) {
    raker(t, t + 1.25, 0.0, 0.12, 'bronze');
    for (const s of [t - 0.12, t + 1.25]) { raker(s, s + 0.12, 0, 0.85, 'stone'); raker(s - 0.02, s + 0.14, 0.88, 0.98, 'bronze', RUN0 + 0.25, RUN1 - 0.1); }
  }
  raker(ST[0] + 0.02, ST[0] + 0.08, 0.95, 1.02, 'bronze'); raker(ST[1] - 0.06, ST[1], 0.95, 1.02, 'bronze');
  for (let i = 0; i < 6; i++) { const o = RUN0 - 0.2 - i * 1.65; east.box(ST[0] + 0.03, ST[0] + 0.07, slope(o), slope(o) + 0.97, o - 0.02, o + 0.02, 'bronze'); }


  // --- upper deck at the back: the canopy over the head of the stairs --------------------------------------------------------------------------
  const P0 = east.at(LEFT, BACK), Q1: P2 = [5.71, 5.75], Q2: P2 = [0.31, 2.57], canopy = [P0, Q1, Q2, I];
  plane([P0, Q1, Q2, I, east.at(0, RUN1), east.at(LEFT, RUN1)], DECK, 'copper');
  plane(canopy, 7.9, 'concrete'); plane(canopy, 6.6, 'gold', true);
  ([[P0, Q1], [Q1, Q2], [Q2, I]] as [P2, P2][]).forEach(([p, q], i) => {
    const f = new Front(b, p, q), L = f.len;
    f.face(rect(0, L, 0, DECK), [], 0, 'brick'); f.box(-0.02, L + 0.02, DECK - 0.22, DECK + 0.03, 0, 0.06, 'copper');
    f.face(rect(0, L, 6.6, 7.92), [], 0, 'brick'); coping(f, 0, L, 7.92);
    railing(f, 0.1, L - 0.1, DECK, -0.12);
    // raking steel posts in pairs
    for (const t of i === 1 ? [1.1, L - 1.1] : [L / 2]) for (const s of [-1, 1]) f.slab([[t + s * 0.1 - 0.09, DECK], [t + s * 0.1 + 0.09, DECK], [t + s * 0.75 + 0.09, 6.62], [t + s * 0.75 - 0.09, 6.62]], -0.5, -0.3, 'bronze');
  });
  { const f = new Front(b, P0, Q1), g = new Front(b, Q1, Q2), k = new Front(b, Q2, I); }
  { const f = new Front(b, I, P0); f.face(rect(0, f.len, SOFFIT, 7.9), [], 0, 'brick'); }

  // --- the supermarket: glass under a brick band that carries a terrace ---------------------------------------------------------------------------
  const BAND = 4.78, S_IN = 5.95, s = housing(south, S_ROWS), ah: Shop = {t0: 0.65, t1: S_IN - 0.15, film: 'blue'};
  brick(south, [[0, 0], [S_IN, 0], [S_IN, SHOP], [south.len, SHOP], [south.len, LOW], [S_STEP, LOW], [S_STEP, HIGH], [0, HIGH]], s, [shopHole(ah)]);
  shopfront(south, ah); coping(south, 0, S_STEP, HIGH); coping(south, S_STEP, south.len, LOW);
  const bandSide = new Front(b, south.at(3.1), H0), G0 = 2.6, G1 = 31.45;
  shop.face(rect(0, shop.len, SHOP, BAND), [], 0, 'brick'); coping(shop, 0, shop.len, BAND);
  bandSide.face(rect(0, bandSide.len, SHOP, BAND), [], 0, 'brick'); coping(bandSide, 0, bandSide.len, BAND);
  plane([H0, H1, S1, south.at(3.1)], 4.76, 'concrete'); plane([H0, H1, S1, south.at(3.1)], SHOP, 'stone', true);
  const glassFront = (f: Front, t0: number, t1: number, cols: number[], door?: [number, number]) => {
    const z = -0.1, n = Math.max(1, Math.round((t1 - t0) / 1.42));
    f.face(rect(t0, t1, 0, SHOP), [rect(t0 + 0.02, t1 - 0.02, 0.1, SHOP - 0.06)], 0, 'bronze'); f.face(rect(t0 + 0.02, t1 - 0.02, 0.1, SHOP - 0.06), [], z, 'glass'); f.rim(rect(t0 + 0.02, t1 - 0.02, 0.1, SHOP - 0.06), z, 0, 'bronze', true);
    for (let i = 0; i <= n; i++) {
      const t = t0 + 0.05 + (t1 - t0 - 0.1) * i / n; f.box(t - 0.04, t + 0.04, 0.1, SHOP - 0.06, z, z + 0.14, 'frame');
      if (i === n) continue;
      const a = t + 0.07, c = t + (t1 - t0 - 0.1) / n - 0.07;
      if (door && c > door[0] && a < door[1]) { f.box(a, c, 2.35, 2.45, z, z + 0.12, 'frame'); f.box((a + c) / 2 - 0.04, (a + c) / 2 + 0.04, 0.1, 2.35, z, z + 0.12, 'frame'); continue; }
      f.face(rect(a, c, 0.18, 2.5), [], z + 0.04, 'blue');
      // the fruit and vegetables printed on the film
      if (i % 4 !== 3) for (let k = 0; k < 4; k++) { const u = a + 0.2 + ((k * 7 + i * 5) % 9) / 9 * (c - a - 0.4), v = 0.55 + ((k * 5 + i * 3) % 7) * 0.26; f.disc(u, v, 0.1 + 0.03 * (k % 3), z + 0.075, (['gold', 'red', 'green', 'ochre'] as const)[(k + i) % 4], 7); }
    }
    for (const t of cols) f.box(t - 0.17, t + 0.17, 0, SHOP, 0.02, 0.12, 'stone');
  };
  const glassLine = new Front(b, shop.at(G0, -0.35), shop.at(shop.len, -0.35)), returnLine = new Front(b, south.at(S_IN, 0), shop.at(G0, -0.35));
  glassFront(glassLine, 0, G1 - G0, [0.45, 8.4, 15.7, 24.4], [13.9, 15.1]); glassFront(returnLine, 0, returnLine.len, []);
  // garage gate at the corner: steel mesh between posts, dark behind
  const mesh = (f: Front, h: Hole, depth: number, o = 0) => {
    f.rim(outline(h), o - depth, o, 'copper', true); f.face(outline(h), [], o - depth, 'slate');
    const l = h.t - h.w / 2, r = h.t + h.w / 2, n = Math.max(2, Math.round(h.w / 1.1));
    for (let i = 0; i <= n; i++) { const t = l + 0.05 + (h.w - 0.1) * i / n; f.box(t - 0.045, t + 0.045, h.y0, h.y1, o - 0.16, o - 0.05, 'bronze'); }
    const m = Math.round((h.y1 - h.y0) / 0.24);
    for (let i = 0; i <= m; i++) { const y = h.y0 + 0.02 + (h.y1 - h.y0 - 0.05) * i / m; f.face(rect(l, r, y, y + 0.035), [], o - 0.1, 'bronze'); }
  };
  { const t1 = glassLine.len, g: Hole = {t: G1 - G0 + (t1 - G1 + G0) / 2 + 0.1, w: t1 - G1 + G0 - 0.8, y0: 0.05, y1: 3.4}; glassLine.wall(rect(G1 - G0, t1, 0, SHOP), [g], 'stone', 0, 0.01); mesh(glassLine, g, 0.9); }
  label(shop, 'PARKEERGARAGE MOSVELD', shop.len - 2.3, 4.1, 0.05, 0.3, 'pink', 4.0);
  // terrace railing on the band, a timber screen along half of it
  railing(shop, 5.2, 11.3, BAND + 0.1, -0.2, 'bars', 0.95); railing(shop, 11.3, 20.6, BAND + 0.1, -0.2, 'reed', 0.95);
  { const f = new Front(b, south.at(8.2), shop.at(5.2, -0.2)); railing(f, 0.1, f.len, 4.75, 0, 'bars', 1.05); }

  // --- south-east end -------------------------------------------------------------------------------------------------------------------------
  const X = 3.77, bays: Hole[] = [{t: 2.3, w: 1.9, y0: 0.05, y1: SHOP}, {t: 6.45, w: 5.0, y0: 0.05, y1: SHOP}, {t: 11.9, w: 4.6, y0: 0.05, y1: SHOP}], loft: Hole = {t: 9.2, w: 8.8, y0: 8.1, y1: 10.65};
  end.face([[0, 0], [end.len, 0], [end.len, LOW], [X, LOW], [X, BAND], [0, BAND]], [...bays, loft].map(h => outline(h)), 0, 'brick');
  bays.forEach(h => mesh(end, h, 1.0)); for (const t of [3.6, 9.27]) end.box(t - 0.3, t + 0.3, 0, SHOP, 0, 0.05, 'stone');
  mesh(end, loft, 1.8); coping(end, X, end.len, LOW); coping(end, 0, X, BAND);
  const bridgeStep = new Front(b, south.at(S_STEP), G); bridgeStep.face(rect(0, bridgeStep.len, LOW, HIGH), [], 0, 'brick'); coping(bridgeStep, 0, bridgeStep.len, HIGH);

  // --- the back -------------------------------------------------------------------------------------------------------------------------------
  const back = (p: P2, q: P2, rows: Row[], top: number, seed: number) => {
    const f = new Front(b, p, q), h = housing(f, rows);
    brick(f, rect(0, f.len, 0, top), h); coping(f, 0, f.len, top);
    f.box(0, f.len, DECK - 0.24, DECK - 0.04, 0, 0.06, 'copper');
    // guard rails of the roof terraces, set back from the edge
    for (const [a, c] of [[0.24, 0.46], [0.6, 0.86]]) {
      const t0 = f.len * a, t1 = f.len * c, n = Math.round((t1 - t0) / 1.9);
      for (const y of [0.5, 0.95]) f.box(t0, t1, top + y, top + y + 0.05, -1.55, -1.5, 'bronze');
      for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n; f.box(t - 0.025, t + 0.025, top - 0.03, top + 0.95, -1.56, -1.51, 'bronze'); }
    }
    return f;
  };
  back(S2, G, B1_ROWS, LOW, 1); back(G, H, B2_ROWS, HIGH, 2); back(I, J, B3_ROWS, HIGH, 3); back(J, K, B4_ROWS, LOW, 4);
  const span = new Front(b, H, I), door = span.len - LEFT - 1.04, sp = housing(span, [{two: [1.4, 7.9], one: [4.4, 6.0]}], 1);
  brick(span, [[0, 0], [door, 0], [door, SOFFIT], [span.len, SOFFIT], [span.len, LOW], [0, LOW]], sp); coping(span, 0, span.len, LOW);

  // --- the shop floor under the car park: its glass front on the square, the ramp's outer wall, the wall round the deck ------------------------
  /** Tops: the shops' glass, the brick band over it (0.9 m over the cars), the ramp's wall on the Wingerdweg. */
  const GLASS = 3.75, RIM = 5.6, RAMP = 5.4, LOW_WALL = 5.05, N: P2 = [-76.3, -59.7];
  /** A thin brick wall between two heights that shows both sides, capped. */
  const rim = (f: Front, y0: number, y1: number, t0 = 0, t1 = f.len) => {
    f.face(rect(t0, t1, y0, y1), [], 0, 'brick'); coping(f, t0, t1, y1);
    f.quad([t1, DECK - 1, -0.24], [t0, DECK - 1, -0.24], [t0, y1 - 0.03, -0.24], [t1, y1 - 0.03, -0.24], 'brick');
  };
  const plaza = new Front(b, N, [-89.05, -34.85]), pl = plaza.len, cafe: P2 = [17.7, 18.75];
  rim(plaza, GLASS, RIM);
  {
    const z = -0.35, y0 = 0.12, n = 25, W = pl - 2.1, at = (i: number) => 0.3 + (W - 0.3) * i / n;
    plaza.face(rect(0, pl, 0, GLASS), [rect(0.3, W, y0, GLASS)], 0, 'bronze'); plaza.rim(rect(0.3, W, y0, GLASS), z, 0, 'bronze', true); plaza.face(rect(0.3, W, y0, GLASS), [], z, 'glass');
    for (let i = 0; i <= n; i++) plaza.box(at(i) - 0.035, at(i) + 0.035, y0, GLASS, z, z + 0.12, 'frame');
    plaza.box(0.3, W, 2.95, 3.03, z, z + 0.08, 'frame');
    for (const t of cafe) plaza.box(t - 0.07, t + 0.07, y0, 2.6, z, z + 0.16, 'frame'); plaza.box(cafe[0], cafe[1], 2.5, 2.62, z, z + 0.16, 'frame'); plaza.box(cafe[0] + 0.12, cafe[0] + 0.17, 0.95, 1.45, z, z + 0.18, 'stone');
    plaza.disc(20.2, 1.95, 1.42, z + 0.15, 'red', 22); label(plaza, 'PIZZA', 20.2, 1.9, z + 0.19, 0.72, 'pink', 2.3);
    label(plaza, 'PIZZA BROTHERS', 24.5, 3.38, z + 0.15, 0.26, 'pink', 2.5);
    for (const y of [RIM + 0.35, RIM + 0.6]) plaza.box(0, pl, y, y + 0.04, -0.3, -0.26, 'bronze');
    for (let t = 0.1; t < pl; t += 2.17) plaza.box(t - 0.02, t + 0.02, RIM, RIM + 0.62, -0.3, -0.26, 'bronze');
  }
  /** The wall outside the exit ramp stands 3.7 m before the building's own end. */
  const E0: P2 = [88.9, 54.5], own = new Front(b, S2, E0), ramp = new Front(b, own.at(-0.6, 3.7), own.at(own.len + 0.4, 3.7)), rt = (t: number) => t + 0.6;
  {
    const slats: P2[] = [[rt(10.15), 0.05], [rt(20.95), 0.05], [rt(20.95), 2.98], [rt(16.6), 2.98], [rt(10.15), 2.28]], band: P2[] = [[rt(0.5), 1.45], [rt(7.55), 2.2], [rt(7.55), 3.6], [rt(0.5), 3.6]];
    ramp.face(rect(0, ramp.len, 0, RAMP), [slats, band], 0, 'brick'); coping(ramp, 0, ramp.len, RAMP); ramp.quad([ramp.len, DECK - 1, -0.24], [0, DECK - 1, -0.24], [0, RAMP - 0.03, -0.24], [ramp.len, RAMP - 0.03, -0.24], 'brick');
    for (const h of [slats, band]) { ramp.rim(h, -0.3, 0, 'brick', true); ramp.face(h, [], -0.3, 'slate'); }
    const top = (t: number) => Math.min(2.98, 2.28 + (t - rt(10.15)) * 0.7 / 6.45), foot = (t: number) => 1.45 + (t - rt(0.5)) * 0.75 / 7.05;
    for (let y = 0.2; y < 2.9; y += 0.19) { const t0 = Math.max(rt(10.15), rt(10.15) + (y + 0.1 - 2.28) * 6.45 / 0.7); ramp.box(t0, rt(20.95), y, y + 0.07, -0.3, -0.2, 'bronze'); }
    for (let i = 0; i <= 6; i++) { const t = rt(10.2) + 10.7 * i / 6; ramp.box(t - 0.03, t + 0.03, 0.05, top(t), -0.3, -0.17, 'frame'); }
    for (let i = 0; i < 6; i++) { const t = rt(0.55) + 6.95 * i / 6; ramp.box(t - 0.05, t + 0.05, foot(t), 3.6, -0.3, -0.14, 'frame'); }
    const door = new Front(b, ramp.at(rt(21.05), 0), ramp.at(ramp.len, 0)); door.box(0.05, Math.min(1.05, door.len - 0.05), 0.05, 2.3, 0, 0.05, 'bronze');
    for (const [p, q] of [[own.at(-0.6, 0), ramp.at(0)], [ramp.at(ramp.len), own.at(own.len + 0.4, 0)]] as [P2, P2][]) { const f = new Front(b, p, q); f.face(rect(0, f.len, 0, RAMP), [], 0, 'brick'); coping(f, 0, f.len, RAMP); }
  }
  // the deck where the ground under it falls away to the square and the Wingerdweg
  const slabs: P2[][] = [[N, plaza.at(0, -6.5), plaza.at(pl - 5.5, -6.5), [-83.9, -33.4], plaza.at(pl - 1.6)], [own.at(-0.6, 3.7), own.at(-0.6, 0), own.at(0.1, 0), own.at(0.9, -6.5), own.at(own.len, -6.5), own.at(own.len + 0.4, 3.7)]];
  for (const p of slabs) plane(p, DECK + 0.32, 'concrete');
  // the brick wall between the cars and the Johan van Hasseltweg, from the ramps to the square; the way in has the name on its wall
  const LOT: P2[] = [[70.5, 30.4], [60.4, 24.6], [40.4, 13.8], [20.4, 1.0], [8.3, -7.4]], LOT2: P2[] = [[-0.6, -12.6], [-19.6, -23.4], [-39.6, -37], [-59.6, -50.9], N];
  for (const line of [LOT, LOT2]) line.slice(1).forEach((q, i) => rim(new Front(b, line[i], q), 0, LOW_WALL));
  for (const [p, q] of [[[8.3, -7.4], [5.4, -4.6]], [[73.6, 40.6], [70.5, 30.4]]] as [P2, P2][]) rim(new Front(b, p, q), 0, RIM);
  { const f = new Front(b, LOT[3], LOT[4]), r = f.len; f.box(r - 8.6, r, 0, RIM, -0.42, 0.14, 'brick'); f.box(r - 8.66, r + 0.04, RIM, RIM + 0.1, -0.48, 0.2, 'bronze'); f.box(r - 1.75, r - 0.35, 4.02, 5.42, 0.14, 0.22, 'blue'); label(f, 'P', r - 1.05, 4.72, 0.27, 0.95, 'pink', 1.1); label(f, 'MOSVELD', r - 5.1, 4.72, 0.19, 0.85, 'stone', 5.6); }

  // --- the square front and the tower --------------------------------------------------------------------------------------------------------------
  const corner: Hole = {t: 8.1, w: 2.0, y0: 4.68, y1: 7.05}, vis: Shop = {t0: 1.3, t1: square.len - 0.6, film: 'green'}, KNEE = 12.6, TOP = 18.7, LEAN = 1.5;
  square.face([[0, 0], [square.len, 0], [square.len, LOW], [TW, LOW], [TW, KNEE], [0, KNEE]], [outline(corner), outline(shopHole(vis))], 0, 'brick');
  square.rim(outline(corner), -0.2, 0, 'brick', true); square.rim(outline(shopHole(vis)), -0.32, 0, 'bronze', true);
  square.glaze(corner, {lights: 3, frame: 'frame', depth: 0.2, bar: 0.08}); square.box(7.06, 9.14, 4.61, 4.68, 0, 0.06, 'bronze');
  shopfront(square, vis); square.box(0, 1.15, 0, SHOP, 0, 0.05, 'bronze'); coping(square, TW, square.len, LOW);
  const lean = (y: number) => LEAN * (y - KNEE) / (TOP - KNEE);
  const oval = (t: number, y: number, a: number, c: number, turn: number): P2[] => Array.from({length: 14}, (_, i) => { const q = 2 * Math.PI * i / 14, u = a * Math.cos(q), v = c * Math.sin(q); return [t + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn)] as P2; });
  const eyes = [oval(1.75, 15.85, 0.85, 0.45, 0.95), oval(3.05, 17.3, 0.5, 0.42, -0.5), oval(4.6, 16.45, 0.55, 0.36, 0.5)];
  {
    // the leaning outer face with its holes lined in dark metal
    const outer = rect(0, TW, KNEE, TOP).map(p => new T.Vector2(...p)), holes = eyes.map(r => r.map(p => new T.Vector2(...p))), pts = [...outer, ...holes.flat()];
    const at = (p: T.Vector2, d = 0): [number, number, number] => [p.x, p.y, lean(p.y) - d];
    square.tris(T.ShapeUtils.triangulateShape(outer, holes).flatMap(t => t.map(i => at(pts[i]))), 'brick');
    for (const h of holes) {
      h.forEach((p, i) => { const q = h[(i + 1) % h.length]; square.quad(at(q), at(q, 0.55), at(p, 0.55), at(p), 'bronze'); });
      square.tris(h.slice(2).flatMap((p, i) => [at(h[0], 0.55), at(h[i + 1], 0.55), at(p, 0.55)]), 'slate');
    }
    const v = (t: number, y: number, o: number): [number, number, number] => [t, y, o + (y > KNEE ? lean(y) : 0)];
    square.quad(v(0, 0, -TD), v(0, 0, 0), v(0, KNEE, 0), v(0, KNEE, -TD), 'brick'); square.quad(v(0, KNEE, -TD), v(0, KNEE, 0), v(0, TOP, 0), v(0, TOP, -TD), 'brick');
    square.quad(v(TW, LOW, 0), v(TW, LOW, -TD), v(TW, KNEE, -TD), v(TW, KNEE, 0), 'brick'); square.quad(v(TW, KNEE, 0), v(TW, KNEE, -TD), v(TW, TOP, -TD), v(TW, TOP, 0), 'brick');
    square.quad(v(TW, LOW, -TD), v(0, LOW, -TD), v(0, KNEE, -TD), v(TW, KNEE, -TD), 'brick'); square.quad(v(TW, KNEE, -TD), v(0, KNEE, -TD), v(0, TOP, -TD), v(TW, TOP, -TD), 'brick');
    square.box(-0.06, TW + 0.06, TOP - 0.02, TOP + 0.1, LEAN - TD - 0.06, LEAN + 0.06, 'bronze');
  }
  { const f = new Front(b, K, TR); f.face(rect(0, f.len, 0, LOW), [], 0, 'brick'); coping(f, 0, f.len, LOW); }

  // --- flat roofs --------------------------------------------------------------------------------------------------------------------------------
  const step = west.at(W_STEP), up = LOW - 0.02, hi = HIGH - 0.02;
  { const f = new Front(b, J, step); f.face(rect(0, f.len, LOW, HIGH), [], 0, 'brick'); coping(f, 0, f.len, HIGH); }
  plane([A, step, J, K, TR, tr2, square.at(TW)], up, 'concrete'); plane([step, C, I, J], hi, 'concrete');
  plane([C, east.at(E_STEP), H, I], up, 'concrete'); plane([east.at(E_STEP), D, south.at(S_STEP), G, H], hi, 'concrete');
  plane([south.at(S_STEP), S1, S2, G], up, 'concrete');
}
