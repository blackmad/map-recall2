/**
 * Vondelparkpaviljoen, now IDFA's Documentaire Paviljoen (W. Hamer, 1881; BAG 0363100012237216).
 *
 * A raised terrace over a brick basement; on it a plastered Italian villa: a tall middle block with a sculpted crest, two open arcades of three
 * round arches on slim columns, and a square tower with a slate dome at each end. Outline and heights: BAG and 3DBAG (ground -1.514 m NAP,
 * terrace 3.0, wing roofs 13.7, domes 18.5, main roof 21.4). Read on metre grids flattened from Gemeente Amsterdam panoramas (CC BY 4.0):
 * park front recording_2025-07-31_06-12-14_00151 and b_20250115_1006_Track01_Sphere_00020, east side TMX7316010203-002059_pano_0000_003339.
 * INFERRED: the west side repeats the east side; the back cannot be seen from any street and has plain windows; so are the upper side windows
 * of the middle block, which stood behind scaffold netting in the only photo of that side.
 *
 * Native metres: x along the park front (bearing 116.4 degrees), z towards the park. Both halves mirror about x = C.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, round, type Col, type Hole, type P2} from './masonry-front-kit';

type P3 = [number, number, number];
const C = -0.15;
/** Front plane, arcade plane and back wall of the arcade; back of the wings, back of the middle block. */
const ZF = 5.6, ZL = 5.4, ZI = 2.0, ZB = -7.4, ZC = -12;
/** Half widths: middle block, whole house; the tower's inner side and its back. */
const MID = 4.95, END = 17.85, TIN = 13.95, TZ = 1.4;
const FLOOR = 3, CORNICE = 10.4, TOP = 16.85;
const PLASTER: Col = 'stone', GREY: Col = 'concrete', SHADE: Col = 'copper';

/** One lathe-turned baluster, four-sided. */
const baluster = (h: number, r: number) => new T.LatheGeometry([[r * 0.8, 0], [r, h * 0.36], [r * 0.5, h * 0.8], [r * 0.95, h]].map(p => new T.Vector2(...p as P2)), 4);

export function buildIdfaPavilion(b: BuildingTools) {
  const add = (g: T.BufferGeometry, c: Col) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); n.computeVertexNormals(); b.add(n, c); };
  const bx = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: Col) => add(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), c);
  const ball = (x: number, y: number, z: number, rx: number, ry: number, rz: number, c: Col, tilt = 0) => add(new T.SphereGeometry(1, 7, 5).scale(rx, ry, rz).rotateZ(tilt).translate(x, y, z), c);

  /** A box closed on all sides, for pieces that stand free of the wall. */
  const solid = (f: Front, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: Col) => f.put(new T.BoxGeometry(t1 - t0, y1 - y0, o1 - o0).translate((t0 + t1) / 2, (y0 + y1) / 2, (o0 + o1) / 2), c);

  /** A row of balusters between plinth and rail, with a pedestal at each of `posts`. */
  const balustrade = (f: Front, t0: number, t1: number, y0: number, y1: number, o: number, c: Col, posts: number[] = [], pitch = 0.62, pw = 0.42) => {
    solid(f, t0, t1, y0, y0 + 0.16, o - 0.3, o, c); solid(f, t0, t1, y1 - 0.18, y1, o - 0.34, o + 0.04, c);
    const cuts = [t0, ...posts.flatMap(p => [p - pw / 2, p + pw / 2]), t1];
    for (let i = 0; i < cuts.length; i += 2) {
      const [p, q] = [cuts[i], cuts[i + 1]], n = Math.floor((q - p) / pitch);
      for (let k = 0; k < n; k++) f.put(baluster(y1 - y0 - 0.34, 0.1).translate(p + (k + 0.5) * (q - p) / n, y0 + 0.16, o - 0.15), c);
    }
    for (const p of posts) { solid(f, p - pw / 2, p + pw / 2, y0, y1 + 0.02, o - 0.36, o + 0.05, c); }
  };
  /** Architrave, garlands, dentils and the deep cornice at the top of the main storey. */
  const entablature = (f: Front, t0: number, t1: number, breaks: number[] = [], o = 0, swags: number[] = []) => {
    f.band(t0, t1, 8.88, 9.02, 0.1, PLASTER, o);
    f.dentils(t0, t1, 9.72, 9.92, 0.6, 0.5, 0.2, PLASTER, o);
    const profile = (e: number): P2[] => [[0, 9.92], [e + 0.24, 9.92], [e + 0.3, 10.05], [e + 0.66, 10.12], [e + 0.7, CORNICE], [0, CORNICE]];
    f.run(profile(o), t0, t1, PLASTER);
    for (const t of breaks) { f.run(profile(o + 0.14), t - 0.42, t + 0.42, PLASTER); f.box(t - 0.32, t + 0.32, 9.02, 9.92, o, o + 0.14, PLASTER); }
    // garlands hung between three tabs
    for (const t of swags) for (const s of [-0.5, 0.5]) f.slab([[t + s - 0.44, 9.42], [t + s - 0.2, 9.18], [t + s + 0.2, 9.18], [t + s + 0.44, 9.42], [t + s + 0.2, 9.29], [t + s - 0.2, 9.29]], o, o + 0.07, PLASTER);
    for (const t of swags) for (const s of [-1, 0, 1]) f.box(t + s - 0.07, t + s + 0.07, 9.15, 9.5, o, o + 0.09, PLASTER);
  };
  /** Corinthian pilaster of the main storey on its pedestal. */
  const pilaster = (f: Front, t: number, w = 0.62, o = 0) => {
    f.box(t - w / 2 - 0.1, t + w / 2 + 0.1, FLOOR, 3.95, o, o + 0.3, PLASTER);
    f.box(t - w / 2, t + w / 2, 3.95, 8.25, o, o + 0.18, PLASTER);
    f.band(t - w / 2 - 0.03, t + w / 2 + 0.03, 5.35, 5.5, 0.23, PLASTER, o);
    f.run([[o, 8.25], [o + 0.2, 8.25], [o + 0.24, 8.45], [o + 0.36, 8.72], [o + 0.36, 8.88], [o, 8.88]], t - w / 2 - 0.09, t + w / 2 + 0.09, PLASTER);
  };
  /** Glazed double door under a stone transom and a round light, in rusticated jambs. */
  const bay = (t: number): Hole => round(t, 1.7, FLOOR + 0.05, 7.97);
  const dressBay = (f: Front, h: Hole, o = 0) => {
    f.glaze({t: h.t, w: h.w, y0: h.y0, y1: 6.25}, {frame: 'bronze', lights: 2, transoms: [h.y0 + 0.75], bar: 0.13}, o);
    f.box(h.t - h.w / 2, h.t + h.w / 2, 6.25, 6.66, o - 0.24, o + 0.05, PLASTER);
    f.glaze({...h, y0: 6.66}, {frame: 'frame', lights: 1, bar: 0.09}, o);
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const w = i % 2 ? 0.26 : 0.4, a = h.t + s * h.w / 2, c = a + s * w; f.box(Math.min(a, c), Math.max(a, c), 3.1 + i * 0.58, 3.58 + i * 0.58, o, o + 0.06, PLASTER); }
    f.voussoirs(h, PLASTER, 5, 0, 0.42, 0.06, o); f.keystone(h, PLASTER, 0.34, 0, 0.78, 0.13, o);
  };
  /** Low cellar light with its brick arch and white keystone. */
  const cellar = (t: number): Hole => ({t, w: 1.6, y0: 1.0, y1: 1.98, rise: 0.24});
  /** Basement wall under the terrace: grey plinth, brick, grey piers and coping. */
  const basement = (f: Front, lights: number[], piers: number[] = [], doors: number[] = []) => {
    const L = f.len, holes = [...lights.map(cellar), ...doors.map((t): Hole => ({t, w: 1.55, y0: 0.02, y1: 2.2, rise: 0.16}))];
    f.wall(rect(0, L, 0, FLOOR), holes, 'ochre');
    for (const h of holes.slice(0, lights.length)) f.glaze(h, {frame: 'dark', lights: 3, bar: 0.06});
    for (const h of holes.slice(lights.length)) f.glaze(h, {frame: 'dark', lights: 2, transoms: [1.75], bar: 0.08});
    for (const h of holes) { f.keystone(h, PLASTER, 0.42, 0.02, 0.6, 0.1); }
    const cuts = [0, ...doors.flatMap(t => [t - 0.78, t + 0.78]).sort((p, q) => p - q), L];
    for (let i = 0; i < cuts.length; i += 2) if (cuts[i + 1] - cuts[i] > 0.05) f.box(cuts[i], cuts[i + 1], 0, 0.86, 0, 0.09, GREY);
    f.box(0, L, 2.66, FLOOR + 0.02, 0, 0.14, GREY);
    for (const t of piers) f.box(t - 0.24, t + 0.24, 0, 2.66, 0, 0.13, GREY);
  };
  /** Upright side of a stair: a polygon in (z, y) between x0 and x1. */
  const cheek = (x0: number, x1: number, ring: P2[], c: Col) => {
    const s = new T.Shape(ring.map(([z, y]) => new T.Vector2(-z, y)));
    add(new T.ExtrudeGeometry(s, {depth: x1 - x0, bevelEnabled: false}).rotateY(Math.PI / 2).translate(x0, 0, 0), c);
  };
  const stairs = (x0: number, x1: number, z: number, runner: boolean) => {
    const n = 14, h = FLOOR / n, run = 0.27, f = new Front(b, [x0, z], [x1, z]), m = (x1 - x0) / 2;
    for (let i = 0; i < n; i++) {
      f.box(0, x1 - x0, i * h, (i + 1) * h, 0, (n - i) * run, GREY);
      if (runner) f.box(m - 0.48, m + 0.48, i * h, (i + 1) * h + 0.05, 0, (n - i) * run + 0.05, 'slate');
    }
    for (const s of [-1, 1]) {
      const a = s < 0 ? x0 - 0.45 : x1, lo = z + 2.3;
      cheek(a, a + 0.45, [[z, 0], [lo, 0], [lo, 1.35], [z, 3.4]], GREY);
      bx(a - 0.12, a + 0.57, 0, 1.55, lo, lo + 0.72, GREY); bx(a - 0.18, a + 0.63, 1.55, 1.72, lo - 0.06, lo + 0.78, GREY);
    }
  };
  /** Two-armed lamp on a terrace pedestal. */
  const lamp = (x: number, z: number, y: number) => {
    add(new T.CylinderGeometry(0.05, 0.1, 2.5, 6).translate(x, y + 1.25, z), 'paintBlack'); bx(x - 0.55, x + 0.55, y + 2.3, y + 2.36, z - 0.03, z + 0.03, 'paintBlack');
    for (const s of [-0.55, 0.55]) { add(new T.CylinderGeometry(0.2, 0.12, 0.42, 6).translate(x + s, y + 2.6, z), 'canopyGlass'); add(new T.ConeGeometry(0.25, 0.24, 6).translate(x + s, y + 2.93, z), 'paintBlack'); bx(x + s - 0.05, x + s + 0.05, y + 2.34, y + 2.42, z - 0.05, z + 0.05, 'paintBlack'); }
  };
  /** A pair of narrow round-headed tower windows under white imposts and keystones. */
  const pair = (t: number): Hole[] => [-0.46, 0.46].map(k => round(t + k, 0.6, 10.75, 12.8));
  const dressPair = (f: Front, hs: Hole[], o = 0) => {
    for (const h of hs) { f.glaze(h, {frame: 'frame', lights: 1, transoms: [11.4, 12.3], bar: 0.08, depth: 0.2}, o); f.keystone(h, PLASTER, 0.24, 0, 0.34, 0.08, o); }
    for (const k of [-0.92, 0, 0.92]) f.box(hs[0].t + 0.46 + k - 0.15, hs[0].t + 0.46 + k + 0.15, 12.44, 12.6, o, o + 0.07, PLASTER);
    f.box(hs[0].t - 0.42, hs[1].t + 0.42, 10.62, 10.75, o, o + 0.1, PLASTER);
  };

  // --- terrace ---------------------------------------------------------------------------------------------------------------------------
  const W = 21.95, half: P2[] = [[W, 2.8], [W, 9.5], [W - 0.9, 10.5], [17.35, 10.5]], inner: P2[] = [[15.05, 10.5], [9.15, 10.5], [8.85, 11.4], [8.0, 11.85], [8.0, 12.5], [2.4, 12.5]];
  const X = (s: number, m: number) => C + m * s, deck: P2[] = [...half, ...inner];
  roof(b, [[C - 2.4, FLOOR, 12.5], [C + 2.4, FLOOR, 12.5], [C + 2.4, FLOOR, ZF], [C - 2.4, FLOOR, ZF]], GREY);
  for (const m of [-1, 1]) {
    // the east terrace runs on along the side of the house; the west one stops behind the tower
    const back = m > 0 ? -10.4 : 2.8, ring = [[W, back], ...deck.slice(m > 0 ? 1 : 0), [2.4, ZF], [MID, ZF], [MID, ZI], [TIN, ZI], [TIN, ZF], [END, ZF], [END, back]] as P2[];
    const s = new T.Shape(ring.map(([u, z]) => new T.Vector2(X(u, m), -z))), g = new T.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, FLOOR, 0);
    b.add((() => { const n = g.toNonIndexed(); n.deleteAttribute('uv'); return n; })(), GREY);
    const seg = (p: P2, q: P2) => { const [u, v] = m < 0 ? [p, q] : [q, p]; return new Front(b, [X(u[0], m), u[1]], [X(v[0], m), v[1]]); };
    /** Distance along a front of the point `u` metres off the middle line. */
    const along = (f: Front, u: number) => Math.abs(X(u, m) - f.a[0]);
    const pts = m > 0 ? [[W, back], ...half.slice(1)] as P2[] : half;
    pts.slice(1).forEach((q, i) => {
      const f = seg(pts[i], q), side = i === 0, L = f.len;
      const zs = side ? (m > 0 ? [6.4, 3.4, 0.4, -2.6, -5.6, -9.0] : [6.2]) : [], at = (z: number) => Math.abs(z - f.a[1]);
      basement(f, side ? zs.map(at) : i === 2 ? [L / 2] : [], side ? [...zs.slice(1).map(z => at(z + 1.5)), 0.24, L - 0.24] : []);
      balustrade(f, 0, L, FLOOR + 0.02, 4.05, 0.05, GREY, side ? [...zs.slice(1).map(z => at(z + 1.5)), 0.25, L - 0.25] : [0.25, L - 0.25].slice(i === 1 ? 2 : 0));
    });
    if (m < 0) { const f = new Front(b, [X(END, m), 2.8], [X(W, m), 2.8]); const g2 = new Front(b, f.e, f.a); basement(g2, [], [0.24]); balustrade(g2, 0, g2.len, FLOOR + 0.02, 4.05, 0.05, GREY, [0.25]); }
    else { const f = new Front(b, [X(W, m), back], [X(17.1 - C, m), back]); basement(f, [], [0.24]); balustrade(f, 0, f.len, FLOOR + 0.02, 4.05, 0.05, GREY, [0.25]); }
    inner.slice(1).forEach((q, i) => {
      const f = seg(inner[i], q), L = f.len;
      if (i === 0) { basement(f, [12.5, 10.3].map(u => along(f, u)), [14.75, 11.4].map(u => along(f, u))); balustrade(f, 0, L, FLOOR + 0.02, 4.05, 0.05, GREY, [14.8, 11.4, 9.4].map(u => along(f, u))); }
      else if (i === 4) { basement(f, [6.35].map(u => along(f, u)), [7.76, 4.85].map(u => along(f, u)), [along(f, 3.62)]); balustrade(f, 0, L, FLOOR + 0.02, 4.05, 0.05, GREY, [7.75, 5.0, 2.65].map(u => along(f, u))); }
      else { basement(f, []); balustrade(f, 0, L, FLOOR + 0.02, 4.05, 0.05, GREY); }
    });
    // pedestals beside the stairs carry the lamps
    for (const [u, z] of [[2.7, 12.35], [14.8, 10.35], [17.6, 10.35]] as P2[]) { bx(X(u, m) - 0.34, X(u, m) + 0.34, FLOOR, 4.2, z - 0.34, z + 0.34, GREY); bx(X(u, m) - 0.42, X(u, m) + 0.42, 4.2, 4.34, z - 0.42, z + 0.42, GREY); }
    lamp(X(2.7, m), 12.35, 4.34); lamp(X(17.6, m), 10.35, 4.34);
    stairs(m > 0 ? X(15.1, 1) : X(17.3, -1), m > 0 ? X(17.3, 1) : X(15.1, -1), 10.5, false);
  }
  stairs(C - 1.95, C + 1.95, 12.5, true);

  // --- middle block ------------------------------------------------------------------------------------------------------------------------
  const front = new Front(b, [C - MID, ZF], [C + MID, ZF]), bays = [-3.07, 0, 3.07].map(t => t + MID), piers = [-4.62, -1.55, 1.55, 4.62].map(t => t + MID);
  const ground = bays.map(bay), upper = bays.map(t => round(t, 1.5, 11.57, 14.45));
  front.wall(rect(0, front.len, FLOOR, CORNICE), ground, PLASTER); ground.forEach(h => dressBay(front, h)); piers.forEach(t => pilaster(front, t));
  entablature(front, 0, front.len, piers, 0, bays);
  /** The upper storey of the middle block: brick panels between pilasters, windows under white keystones, the second entablature. */
  const upperStorey = (f: Front, holes: Hole[], posts: number[]) => {
    const L = f.len;
    f.wall(rect(0, L, CORNICE, 15.1), holes, 'brick'); f.box(0, L, CORNICE, 11.45, 0, 0.12, PLASTER);
    for (const h of holes) {
      f.glaze(h, {frame: 'frame', lights: 2, transoms: [13.52], bar: 0.14}); f.keystone(h, PLASTER, 0.26, 0.1, 0.62, 0.1); f.box(h.t - 0.95, h.t + 0.95, 11.4, 11.57, 0, 0.2, PLASTER);
      f.hood(h, 'ochre', 0.24, 0.05); f.dentils(h.t - 0.8, h.t + 0.8, 10.62, 11.25, 0.3, 0.5, 0.18, PLASTER);
    }
    for (const t of posts) {
      f.box(t - 0.38, t + 0.38, CORNICE, 11.5, 0, 0.34, PLASTER); f.box(t - 0.29, t + 0.29, 11.5, 14.6, 0, 0.18, PLASTER);
      f.run([[0, 14.6], [0.2, 14.6], [0.24, 14.75], [0.34, 15.0], [0.34, 15.1], [0, 15.1]], t - 0.37, t + 0.37, PLASTER); f.box(t - 0.3, t + 0.3, 15.1, 16.1, 0, 0.14, PLASTER);
    }
    f.face(rect(0, L, 15.1, TOP), [], 0.02, PLASTER); f.band(0, L, 15.1, 15.24, 0.12, PLASTER);
    for (const h of holes) for (const s of [-0.62, 0, 0.62]) f.slab([[h.t + s - 0.24, 15.55], [h.t + s, 15.42], [h.t + s + 0.24, 15.55], [h.t + s, 15.7]], 0.02, 0.08, PLASTER);
    f.dentils(0, L, 15.86, 16.16, 0.55, 0.5, 0.3, PLASTER);
  };
  /** The upper cornice, mitred by overlapping the corners. */
  const crown = (f: Front, breaks: number[] = []) => {
    const p = (e: number): P2[] => [[0, 16.16], [e + 0.34, 16.16], [e + 0.42, 16.34], [e + 0.78, 16.46], [e + 0.84, TOP], [0, TOP]];
    f.run(p(0), -0.84, f.len + 0.84, PLASTER); for (const t of breaks) f.run(p(0.12), t - 0.42, t + 0.42, PLASTER);
  };
  upperStorey(front, upper, piers); crown(front, piers);
  /** Red cloth awning: a hoop swung out from the window arch, scalloped along its hem. */
  const awning = (f: Front, t: number, w: number, y: number, h: number) => {
    const N = 8, M = 4, p = (i: number, j: number): P3 => { const a = Math.PI * i / N, q = Math.PI / 2 * j / M, u = h * Math.sin(a); return [t - w / 2 * Math.cos(a), y + u * Math.cos(q), 0.09 + 0.9 * Math.sin(a) * Math.sin(q)]; }, tri: P3[] = [];
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const [A, B, D, E] = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)]; tri.push(A, E, D, A, D, B, A, D, E, A, B, D); }
    for (let i = 0; i < N; i++) { const [A, B] = [p(i, M), p(i + 1, M)], lo = (v: P3): P3 => [v[0], v[1] - 0.24, v[2]]; tri.push(lo(A), lo(B), B, lo(A), B, A, lo(B), lo(A), A, lo(B), A, B); }
    f.tris(tri, 'red');
  };
  upper.forEach(h => awning(front, h.t, 1.62, 13.35, 1.25));
  for (const m of [-1, 1]) {
    const f = m > 0 ? new Front(b, [X(MID, 1), ZF], [X(MID, 1), ZC]) : new Front(b, [X(MID, -1), ZC], [X(MID, -1), ZF]), t = (z: number) => Math.abs(z - f.a[1]);
    upperStorey(f, [1.4, -3.1, -7.6].map(z => round(t(z), 1.5, 11.57, 14.45)), [5.27, 3.55, -0.85, -5.35, -9.85, -11.67].map(t)); crown(f);
    f.face(rect(Math.min(t(ZB), t(ZC)), Math.max(t(ZB), t(ZC)), 6, CORNICE), [], 0, PLASTER);
    balustrade(f, 0, f.len, TOP, 17.75, -0.1, PLASTER, [t(ZF) + (m > 0 ? 0.36 : -0.36), t(-3.1), t(ZC) + (m > 0 ? -0.36 : 0.36)], 0.66, 0.7);
  }
  const rear = new Front(b, [C + MID, ZC], [C - MID, ZC]);
  rear.face(rect(0, rear.len, 6, CORNICE), [], 0, PLASTER); upperStorey(rear, bays.map(t => round(t, 1.5, 11.57, 14.45)), piers); crown(rear); balustrade(rear, 0, rear.len, TOP, 17.75, -0.1, PLASTER, [0.36, rear.len - 0.36], 0.9, 0.7);
  roof(b, [[C - MID - 0.8, TOP, ZF + 0.8], [C + MID + 0.8, TOP, ZF + 0.8], [C + MID + 0.8, TOP, ZC - 0.8], [C - MID - 0.8, TOP, ZC - 0.8]], PLASTER);

  // parapet, lions and the crest over the park front
  balustrade(front, 0, front.len, TOP, 17.75, -0.1, PLASTER, [0.36, front.len - 0.36], 0.4, 0.7);
  const cz = ZF - 0.25;
  for (const m of [-1, 1]) {
    const x = X(MID - 0.36, m);
    bx(x - 0.42, x + 0.42, 17.72, 17.9, cz - 0.42, cz + 0.42, PLASTER);
    ball(x, 18.2, cz - 0.05, 0.27, 0.36, 0.32, PLASTER); ball(x, 18.55, cz + 0.05, 0.2, 0.32, 0.2, PLASTER); ball(x, 18.92, cz + 0.12, 0.24, 0.26, 0.24, PLASTER); ball(x, 18.86, cz + 0.32, 0.12, 0.11, 0.12, PLASTER);
    for (const s of [-0.12, 0.12]) bx(x + s - 0.06, x + s + 0.06, 17.9, 18.5, cz + 0.16, cz + 0.28, PLASTER);
  }
  const K = MID, crest: Hole = round(K, 2.1, 18.15, 20.85);
  solid(front, K - 1.8, K + 1.8, TOP, 18.0, -0.75, 0.12, PLASTER); solid(front, K - 1.9, K + 1.9, 18.0, 18.15, -0.8, 0.2, PLASTER); front.dentils(K - 1.5, K + 1.5, 17.1, 17.75, 0.33, 0.5, 0.2, PLASTER);
  front.slab(outline(crest, 0, 14), -0.6, -0.1, PLASTER); new Front(b, front.e, front.a).face(outline(crest, 0, 14), [], 0.6, PLASTER);
  front.slab([...outline({...crest, y0: 19.8}, 0.32, 14).slice(2), ...outline({...crest, y0: 19.8}, 0, 14).slice(2).reverse()], -0.62, 0.28, PLASTER);
  for (const s of [-1, 1]) {
    solid(front, K + s * 1.28 - 0.32, K + s * 1.28 + 0.32, 19.62, 19.86, -0.62, 0.32, PLASTER); front.slab(s < 0 ? [[K - 1.75, 18.15], [K - 1.0, 18.15], [K - 1.0, 19.62]] : [[K + 1.0, 18.15], [K + 1.75, 18.15], [K + 1.0, 19.62]], -0.55, -0.12, PLASTER);
    // a reclining figure on each side of the arms
    const x = C + s * 0.95;
    ball(x, 18.75, ZF + 0.1, 0.24, 0.42, 0.24, PLASTER, s * 0.25); ball(x - s * 0.08, 19.28, ZF + 0.14, 0.15, 0.18, 0.15, PLASTER); ball(x + s * 0.38, 18.4, ZF + 0.14, 0.55, 0.2, 0.24, PLASTER, -s * 0.2); ball(x - s * 0.3, 18.85, ZF + 0.18, 0.3, 0.09, 0.1, PLASTER, s * 0.5);
  }
  front.slab([[K - 0.42, 19.75], [K - 0.42, 18.95], [K, 18.55], [K + 0.42, 18.95], [K + 0.42, 19.75]], -0.1, 0.14, PLASTER); front.slab([[K - 0.32, 19.68], [K - 0.32, 19.0], [K, 18.7], [K + 0.32, 19.0], [K + 0.32, 19.68]], 0.14, 0.2, 'red');
  front.box(K - 0.12, K + 0.12, 18.85, 19.68, 0.2, 0.25, 'paintBlack');
  for (const y of [19.02, 19.27, 19.52]) for (const s of [-1, 1]) front.slab([[K - 0.09, y - s * 0.09 - 0.03], [K + 0.09, y + s * 0.09 - 0.03], [K + 0.09, y + s * 0.09 + 0.03], [K - 0.09, y - s * 0.09 + 0.03]], 0.25, 0.29, PLASTER);
  front.box(K - 0.24, K + 0.24, 19.78, 19.95, -0.05, 0.2, 'gold'); for (const s of [-0.17, 0, 0.17]) front.box(K + s - 0.05, K + s + 0.05, 19.95, 20.12, 0, 0.14, 'gold');

  // slate roof behind the parapet: white hips, a flat top under a moulded edge, two pedimented dormers a side
  const lo: P3[] = [[C - 4.35, TOP + 0.05, 4.95], [C + 4.35, TOP + 0.05, 4.95], [C + 4.35, TOP + 0.05, -11.4], [C - 4.35, TOP + 0.05, -11.4]], hi: P3[] = [[C - 2.15, 21.22, 3.5], [C + 2.15, 21.22, 3.5], [C + 2.15, 21.22, -8.8], [C - 2.15, 21.22, -8.8]];
  lo.forEach((p, i) => { const n = (i + 1) % 4; roof(b, [p, lo[n], hi[n], hi[i]], 'slate'); });
  bx(C - 2.35, C + 2.35, 21.22, 21.48, -9.0, 3.7, PLASTER);
  lo.forEach((p, i) => { const d = new T.Vector3(...hi[i]).sub(new T.Vector3(...p)), g = new T.BoxGeometry(0.2, d.length(), 0.2).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())); add(g.translate(p[0] + d.x / 2, p[1] + d.y / 2, p[2] + d.z / 2), PLASTER); });
  for (const m of [-1, 1]) for (const z of [0.9, -7.0]) {
    const f = m > 0 ? new Front(b, [X(4.1, 1), z + 1.05], [X(4.1, 1), z - 1.05]) : new Front(b, [X(4.1, -1), z - 1.05], [X(4.1, -1), z + 1.05]), h = round(1.05, 0.95, 17.75, 19.2);
    f.wall(rect(0, 2.1, 17.0, 19.45), [h], PLASTER, 0, 0.14); f.glaze(h, {frame: 'frame', lights: 2, transoms: [18.7], bar: 0.08, depth: 0.14}); f.slab([[-0.15, 19.45], [2.25, 19.45], [1.05, 20.05]], -1.6, 0.12, PLASTER);
    for (const p of [0, 2.1]) { const a = f.at(p, 0), e = f.at(p, -1.6); const s = p === 0 ? new Front(b, e, a) : new Front(b, a, e); s.face(rect(0, 1.6, 17.0, 19.45), [], 0, PLASTER); }
  }

  // --- wings: arcade, tower, side --------------------------------------------------------------------------------------------------------------
  for (const m of [-1, 1]) {
    /** A front facing the park between `u0` and `u1` metres off the middle line. */
    const parkFront = (u0: number, u1: number, z: number) => (m > 0 ? new Front(b, [X(u0, 1), z], [X(u1, 1), z]) : new Front(b, [X(u1, -1), z], [X(u0, -1), z]));
    const T_ = (f: Front, u: number) => Math.abs(X(u, m) - f.a[0]);
    // arcade: three round arches on slim columns with real depth behind them
    const a = parkFront(MID, TIN, ZL), L = a.len, arches = [6.45, 9.45, 12.45].map(u => T_(a, u)).sort((p, q) => p - q), arch = (t: number) => round(t, 2.56, 6, 8.34);
    const spring = 8.34 - 1.28, lower: P2[] = [[0, spring], ...arches.flatMap(t => outline(arch(t), 0, 14).slice(2).reverse()), [L, spring]];
    const ring: P2[] = [...lower, [L, CORNICE], [0, CORNICE]];
    a.slab(ring, -0.45, 0, PLASTER); { const r = new Front(b, a.at(L, -0.45), a.at(0, -0.45)); r.face(ring.map(([t, y]): P2 => [L - t, y]).reverse(), [], 0, PLASTER); }
    for (const t of arches) { a.hood(arch(t), PLASTER, 0.2, 0.08); a.keystone(arch(t), PLASTER, 0.26, 0, 0.42, 0.14); }
    for (const t of [arches[0] + 1.5, arches[1] + 1.5]) a.slab([[t - 0.26, 8.28], [t, 7.85], [t + 0.26, 8.28], [t, 8.42]], 0, 0.06, PLASTER);
    for (const [k, t] of [arches[0] - 1.5, arches[0] + 1.5, arches[1] + 1.5, arches[2] + 1.5].entries()) {
      const c = k === 0 ? t + 0.17 : k === 3 ? t - 0.17 : t;
      solid(a, c - 0.28, c + 0.28, FLOOR, 3.32, -0.52, 0.06, PLASTER); a.column(c, -0.23, 3.32, 6.62, 0.17, PLASTER, 10);
      a.put(new T.CylinderGeometry(0.33, 0.18, 0.34, 8).translate(c, 6.76, -0.23), PLASTER); solid(a, c - 0.33, c + 0.33, 6.9, spring + 0.01, -0.54, 0.08, PLASTER);
      if (k === 0 || k === 3) { const e = k === 0 ? 0 : L, u = k === 0 ? c - 0.12 : c + 0.12; solid(a, Math.min(e, u), Math.max(e, u), FLOOR, spring, -0.45, -0.02, PLASTER); }
    }
    a.dentils(0, L, 9.2, 9.55, 0.55, 0.62, 0.05, PLASTER); entablature(a, 0, L);
    // back wall, ceiling and the thin black screen of today's cafe
    const i = parkFront(MID, TIN, ZI), doors = [6.45, 9.45, 12.45].map(u => round(T_(i, u), 1.55, FLOOR + 0.05, 7.6));
    i.wall(rect(0, L, FLOOR, 8.75), doors, SHADE); doors.forEach(h => { i.glaze(h, {frame: 'bronze', lights: 2, transoms: [3.75, 6.2], bar: 0.11}); i.hood(h, PLASTER, 0.18, 0.07); });
    bx(Math.min(X(MID, m), X(TIN, m)), Math.max(X(MID, m), X(TIN, m)), 8.7, 8.85, ZI, ZL - 0.4, SHADE);
    for (const u of [MID, TIN]) { const inside = u === MID ? m : -m, x = X(u, m), f = inside > 0 ? new Front(b, [x, ZL], [x, ZI]) : new Front(b, [x, ZI], [x, ZL]); f.face(rect(0, f.len, FLOOR, 8.75), [], 0, SHADE); }
    const s = parkFront(MID, TIN, 4.35); s.box(0, L, 6.24, 6.34, 0, 0.08, 'paintBlack'); for (const t of arches) for (const k of [-1.5, -0.55, 0.55]) s.box(Math.max(0, t + k - 0.04), t + k + 0.04, FLOOR, k < -1 ? 6.24 : 8.7, 0, 0.08, 'paintBlack'); s.box(L - 0.08, L, FLOOR, 6.24, 0, 0.08, 'paintBlack');
    // roof terrace: parapet with urns, sloping glass behind it
    balustrade(a, 0, L, CORNICE, 11.5, 0.05, PLASTER, [arches[0] + 1.5, arches[1] + 1.5], 0.42, 0.5);
    for (const t of [arches[0] + 1.5, arches[1] + 1.5]) a.put(new T.LatheGeometry([[0.12, 0], [0.07, 0.14], [0.26, 0.42], [0.24, 0.6], [0.14, 0.68], [0.2, 0.76], [0.02, 0.92]].map(p => new T.Vector2(...p as P2)), 8).translate(t, 11.5, -0.15), PLASTER);
    const gx = (k: number) => X(MID + (TIN - MID) * k / 6, m), G0: P2 = [4.75, 10.6], G1: P2 = [3.2, 12.5];
    roof(b, [[gx(0), G0[1], G0[0]], [gx(6), G0[1], G0[0]], [gx(6), G1[1], G1[0]], [gx(0), G1[1], G1[0]]], 'canopyGlass');
    for (let k = 0; k <= 6; k++) { const x = Math.min(Math.max(gx(k), Math.min(gx(0), gx(6)) + 0.05), Math.max(gx(0), gx(6)) - 0.05); roof(b, [[x - 0.05, G0[1] + 0.05, G0[0]], [x + 0.05, G0[1] + 0.05, G0[0]], [x + 0.05, G1[1] + 0.05, G1[0]], [x - 0.05, G1[1] + 0.05, G1[0]]], 'paintBlack'); }
    bx(Math.min(gx(0), gx(6)), Math.max(gx(0), gx(6)), 12.42, 12.64, 2.95, 3.25, PLASTER);
    bx(Math.min(gx(0), gx(6)), Math.max(gx(0), gx(6)), CORNICE - 0.05, 10.6, 4.7, ZL + 0.6, PLASTER);

    // tower
    const x0 = Math.min(X(TIN, m), X(END, m)), x1 = Math.max(X(TIN, m), X(END, m)), tw = x1 - x0, td = ZF - TZ;
    const tf = new Front(b, [x0, ZF], [x1, ZF]), h0 = bay(tw / 2); tf.wall(rect(0, tw, FLOOR, CORNICE), [h0], PLASTER); dressBay(tf, h0); for (const t of [0.34, tw - 0.34]) pilaster(tf, t); entablature(tf, 0, tw, [0.34, tw - 0.34], 0, [tw / 2]);
    const faces: [Front, boolean][] = [[tf, true], [new Front(b, [x1, ZF], [x1, TZ]), m > 0], [new Front(b, [x1, TZ], [x0, TZ]), false], [new Front(b, [x0, TZ], [x0, ZF]), m < 0]];
    for (const [f, open] of faces) {
      const hs = open ? pair(f.len / 2) : [], l = f.len;
      f.wall(rect(0, l, CORNICE, 13.3), hs, 'brick', 0, 0.2); if (open) dressPair(f, hs);
      for (const t of [0.31, l - 0.31]) { f.box(t - 0.31, t + 0.31, CORNICE, 12.95, 0, 0.12, PLASTER); f.box(t - 0.31, t + 0.31, 12.95, 13.3, 0, 0.22, PLASTER); }
      f.face(rect(0, l, 13.3, 14.7), [], 0.01, PLASTER); f.band(-0.1, l + 0.1, 13.3, 13.44, 0.14, PLASTER); f.dentils(0, l, 13.98, 14.18, 0.42, 0.5, 0.16, PLASTER);
      f.run([[0, 14.18], [0.26, 14.18], [0.32, 14.3], [0.56, 14.38], [0.6, 14.65], [0, 14.65]], -0.6, l + 0.6, PLASTER);
      balustrade(f, 0.2, l - 0.2, 14.65, 15.5, 0, PLASTER, [], 0.46);
      const [px, pz] = f.at(0.2, -0.2); bx(px - 0.3, px + 0.3, 14.65, 15.62, pz - 0.3, pz + 0.3, PLASTER); add(new T.CylinderGeometry(0.03, 0.24, 1.05, 4).rotateY(Math.PI / 4).translate(px, 16.15, pz), PLASTER);
    }
    roof(b, [[x0 - 0.5, 14.66, ZF + 0.5], [x1 + 0.5, 14.66, ZF + 0.5], [x1 + 0.5, 14.66, TZ - 0.5], [x0 - 0.5, 14.66, TZ - 0.5]], PLASTER);
    const cx = (x0 + x1) / 2, cy = (ZF + TZ) / 2, rx = tw / 2 - 0.3, rz = td / 2 - 0.3, R = 7;
    const at = (j: number, k: number, g = 0): P3 => { const q = j / R * Math.PI / 2, c = Math.max(0.09, Math.cos(q)); return [cx + [-1, 1, 1, -1][k] * (rx * c + g), 14.8 + 3.65 * Math.sin(q), cy + [1, 1, -1, -1][k] * (rz * c + g)]; };
    for (let k = 0; k < 4; k++) for (let j = 0; j < R; j++) {
      const n = (k + 1) % 4; roof(b, [at(j, k), at(j, n), at(j + 1, n), at(j + 1, k)], 'slate');
      const p = new T.Vector3(...at(j, k)), d = new T.Vector3(...at(j + 1, k)).sub(p); add(new T.BoxGeometry(0.13, d.length() + 0.04, 0.13).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())).translate(p.x + d.x / 2, p.y + d.y / 2, p.z + d.z / 2), 'greyBrick');
    }
    add(new T.LatheGeometry([[0.5, 0], [0.26, 0.2], [0.5, 0.42], [0.5, 0.58], [0.16, 0.86], [0.2, 1.0], [0.06, 1.2], [0.015, 2.0]].map(p => new T.Vector2(...p as P2)), 8).translate(cx, 18.35, cy), 'green');

    // side: the tower bay and three more, then the lower garden rooms behind
    const xs = X(END, m), depth = ZF - ZB, sf = m > 0 ? new Front(b, [xs, ZF], [xs, ZB]) : new Front(b, [xs, ZB], [xs, ZF]), z2 = (z: number) => Math.abs(z - sf.a[1]);
    const sideBays = [3.5, 0.2, -2.7, -5.6].map(z => bay(z2(z))), sidePiers = [5.27, 1.72, -1.25, -4.15, -7.07].map(z2);
    sf.wall(rect(0, depth, FLOOR, CORNICE), sideBays, PLASTER); sideBays.forEach(h => dressBay(sf, h)); sidePiers.forEach(t => pilaster(sf, t)); entablature(sf, 0, depth, sidePiers, 0, sideBays.map(h => h.t));
    { const p = Math.min(z2(TZ), z2(ZB)), q = Math.max(z2(TZ), z2(ZB)); balustrade(sf, p, q, CORNICE, 11.5, 0.05, PLASTER, [-1.25, -4.15, -7.1].map(z2), 0.55, 0.55); }
    const wb = m > 0 ? new Front(b, [X(END, 1), ZB], [X(MID, 1), ZB]) : new Front(b, [X(MID, -1), ZB], [X(END, -1), ZB]);
    wb.face(rect(0, wb.len, FLOOR, CORNICE), [], 0, PLASTER); entablature(wb, 0, wb.len); balustrade(wb, 0, wb.len, CORNICE, 11.5, 0.05, PLASTER, [0.3, wb.len / 2, wb.len - 0.3], 0.9, 0.55);
    if (m < 0) { const g = new Front(b, [xs, ZB], [xs, 2.8]); basement(g, [0.2, -2.7, -5.6].map(z => z - ZB), [-1.25, -4.15].map(z => z - ZB)); }
    // mansard over the wing
    const e0: P3[] = [[X(MID, m), 11.0, 3.2], [X(END - 0.7, m), 11.0, 3.2], [X(END - 0.7, m), 11.0, ZB + 0.7], [X(MID, m), 11.0, ZB + 0.7]], e1: P3[] = [[X(MID, m), 13.0, 3.1], [X(END - 1.7, m), 13.0, 3.1], [X(END - 1.7, m), 13.0, ZB + 1.7], [X(MID, m), 13.0, ZB + 1.7]];
    roof(b, [[X(MID, m), CORNICE, 4.8], [X(END, m), CORNICE, 4.8], [X(END, m), CORNICE, ZB], [X(MID, m), CORNICE, ZB]], PLASTER);
    for (let k = 0; k < 3; k++) roof(b, [e0[k], e0[k + 1], e1[k + 1], e1[k]], 'slate');
    roof(b, [e1[0], e1[1], [X(END - 3.6, m), 13.7, -2], [X(MID, m), 13.7, -2]], 'slate'); roof(b, [e1[3], e1[2], [X(END - 3.6, m), 13.7, -2], [X(MID, m), 13.7, -2]], 'slate'); roof(b, [e1[1], e1[2], [X(END - 3.6, m), 13.7, -2]], 'slate');
  }

  // --- garden rooms at the back -------------------------------------------------------------------------------------------------------------------
  /** A low block: walls from the pavement with plain windows, a small cornice, a shallow roof. `sides` lists the walls that stand free, `plain` those half behind another room. */
  const room = (rx0: number, rx1: number, z0: number, z1: number, top: number, crest: number, sides: ('n' | 'e' | 'w')[], segmental = false, plain: ('n' | 'e' | 'w')[] = []) => {
    for (const k of sides) {
      const f = k === 'n' ? new Front(b, [rx1, z0], [rx0, z0]) : k === 'e' ? new Front(b, [rx1, z1], [rx1, z0]) : new Front(b, [rx0, z0], [rx0, z1]);
      const n = Math.max(1, Math.round(f.len / 3)), hs = plain.includes(k) ? [] : Array.from({length: n}, (_, i): Hole => ({t: (i + 0.5) * f.len / n, w: Math.min(1.8, f.len / n - 0.9), y0: FLOOR + 0.05, y1: segmental ? 7.15 : Math.min(top - 1, 5.9)}));
      const cellars = hs.map(h => ({...cellar(h.t), w: Math.min(1.5, h.w)}));
      f.wall(rect(0, f.len, FLOOR, top), hs, PLASTER); f.wall(rect(0, f.len, 0, FLOOR), cellars, 'ochre'); cellars.forEach(h => { f.glaze(h, {frame: 'dark', lights: 2, bar: 0.06}); f.keystone(h, PLASTER, 0.36, 0.02, 0.5, 0.08); });
      f.box(0, f.len, 0, 0.86, 0, 0.07, GREY); f.box(0, f.len, 2.7, 3.0, 0, 0.1, GREY);
      for (const h of hs) { f.glaze(h, {frame: 'bronze', lights: 2, transoms: [h.y0 + 0.75, h.y1 - 0.95], bar: 0.12}); f.surround(h, PLASTER, 0.16, 0.05); if (segmental) f.hood({...h, y1: h.y1 + 0.75, rise: 0.4}, PLASTER, 0.22, 0.09); }
      f.run([[0, top - 0.5], [0.12, top - 0.5], [0.2, top - 0.2], [0.4, top - 0.14], [0.4, top], [0, top]], -0.4, f.len + 0.4, PLASTER);
    }
    const d = Math.min(1.6, (z1 - z0) * 0.4), q = 0.4;
    const eave: P3[] = [[rx0 - q, top, z1 + q], [rx1 + q, top, z1 + q], [rx1 + q, top, z0 - q], [rx0 - q, top, z0 - q]], up: P3[] = [[rx0 + d, crest, z1], [rx1 - d, crest, z1], [rx1 - d, crest, z0 + d], [rx0 + d, crest, z0 + d]];
    eave.forEach((p, i) => { const n = (i + 1) % 4; roof(b, [p, eave[n], up[n], up[i]], 'slate'); }); roof(b, up, 'slate');
    { const g = new T.PlaneGeometry(rx1 - rx0 + 2 * q, z1 - z0 + 2 * q).rotateX(Math.PI / 2).translate((rx0 + rx1) / 2, top, (z0 + z1) / 2); add(g, PLASTER); } // soffit
  };
  room(X(END, -1), C - MID, -11.4, ZB, 6.75, 7.1, ['n', 'w']);
  room(7.1, 17.1, -13.9, ZB, 9.3, 10.0, ['n', 'e', 'w'], true, ['n', 'w']);
  room(-6.5, 7.1, -17.1, ZC, 7.4, 7.8, ['n', 'e', 'w'], false, ['e']);
  room(7.1, 13.3, -16.6, -13.9, 6.35, 6.6, ['n', 'e']);
}
