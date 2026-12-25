/**
 * De Balie, Kleine-Gartmanplantsoen 10 (former court house, W.C. and G.B. Metzelaar, 1890s; BAG 0363100012168684).
 *
 * A two-storey brick and sandstone front in Dutch renaissance: five bays under a slate roof with three dormers, a stone portal in the
 * middle, and a gabled pavilion at each end. Two wings run back from the pavilions, with the theatre and low extensions between and
 * behind them. Outline and heights: BAG and 3DBAG LoD2.2 (ground +1.02 m NAP, eaves 13.2 m, roof plateau 17.9 m). Fronts read from
 * Gemeente Amsterdam panoramas (CC BY 4.0), rectified onto the BAG walls: TMX7316010203-002857_pano_0005_000071/_000076 (front, south
 * side), TMX7316010203-002985_pano_0003_000441 (north side), b_20241211_0954_Track09_Sphere_00067/_00210/_00217.
 *
 * Native metres from the anchor, x east, z south. Plan axes: s along the front from its south corner, d into the building.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';

const LEN = 31.41, PAV = 6.35, SET = 0.55, DEEP = 18, EAVE = 13.2, RIDGE = 17.9, OVER = 0.35;
type P3 = [number, number, number];
const ccw = (r: P2[]): P2[] => (r.reduce((t, p, i) => { const q = r[(i + 1) % r.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? r : [...r].reverse());

export function buildDeBalie(b: BuildingTools) {
  const P = (s: number, d: number): P2 => [25.3 - 0.4203 * s - 0.9074 * d, 8.7 - 0.9074 * s + 0.4203 * d];
  const Q = (s: number, d: number, y: number): P3 => { const [x, z] = P(s, d); return [x, y, z]; };

  /** Plan sheets and free triangles, in plain native metres. */
  const ground = new Front(b, [0, 0], [1, 0]), front3 = (p: P3[], c: Col) => ground.tris(p, c);

  /** Stone strip broken by the openings it meets. */
  const strip = (f: Front, t0: number, t1: number, y0: number, y1: number, gaps: [number, number][], out = 0.04, c0: Col = 'stone') => {
    let t = t0; for (const [a, c] of [...gaps].sort((p, q) => p[0] - q[0])) { if (a > t) f.band(t, a, y0, y1, out, c0); t = Math.max(t, c); }
    if (t1 > t) f.band(t, t1, y0, y1, out, c0);
  };
  /** The mullioned window: cream casements deep in the wall, stone posts, transom, lintel and jamb blocks. */
  const cross = (f: Front, h: Hole, lights: number, transom: number, sill = false) => {
    const l = h.t - h.w / 2, r = h.t + h.w / 2, cell = h.w / lights;
    f.glaze(h, {lights: 1, bar: 0.06, frame: 'frame', glass: 'glass', depth: 0.34});
    for (let i = 0; i < lights; i++) for (const [y0, y1] of [[h.y0, transom - 0.08], [transom + 0.08, h.y1]]) {
      const a = l + i * cell + (i ? 0.09 : 0), c = l + (i + 1) * cell - (i < lights - 1 ? 0.09 : 0);
      f.face(rect(a, c, y0, y1), [rect(a + 0.08, c - 0.08, y0 + 0.08, y1 - 0.08)], -0.27, 'frame');
    }
    for (let i = 1; i < lights; i++) f.box(l + i * cell - 0.09, l + i * cell + 0.09, h.y0, h.y1, -0.3, -0.04, 'stone');
    f.box(l, r, transom - 0.08, transom + 0.08, -0.3, 0, 'stone'); f.box(l - 0.12, r + 0.12, transom + 0.02, transom + 0.12, 0, 0.09, 'stone');
    f.box(l - 0.28, r + 0.28, h.y1, h.y1 + 0.2, 0, 0.06, 'stone'); f.box(l - 0.2, r + 0.2, h.y1 + 0.2, h.y1 + 0.32, 0, 0.13, 'stone');
    for (const y of [h.y0 + 0.02, transom - 0.12, transom - 1.35]) for (const s of [-1, 1]) { const e = s < 0 ? l : r; f.box(Math.min(e, e + s * 0.34), Math.max(e, e + s * 0.34), y, y + 0.24, 0, 0.045, 'stone'); }
    if (sill) f.box(l - 0.2, r + 0.2, h.y0 - 0.16, h.y0, -0.1, 0.14, 'stone');
  };
  /** Relieving arch over a sunk brick field, with a keystone, two arch stones and springers. */
  const relief = (f: Front, h: Hole, fan = false) => {
    const rise = h.rise ?? 1, w = h.w / 2, R = (w * w + rise * rise) / (2 * rise), cy = h.y1 - R, half = rise >= w - 1e-6 ? Math.PI / 2 : Math.asin(w / R), sp = h.y1 - rise;
    f.blind(h, 'brick', 0.14); f.hood(h, 'red', 0.3, 0.05);
    const stone = (a0: number, a1: number, q1: number, out: number) => { const p = (a: number, q: number): P2 => [h.t + (R + q) * Math.sin(a), cy + (R + q) * Math.cos(a)]; f.slab(ccw([p(a0, 0), p(a1, 0), p(a1, q1), p(a0, q1)]), 0, out, 'stone'); };
    const k = 0.13 / R; stone(-k, k, 0.42, 0.13); for (const s of [-1, 1]) stone(s * half * 0.52 - k, s * half * 0.52 + k, 0.34, 0.11);
    if (fan) for (const [t, r, y] of [[0, 0.62, 0.86], [-1.14, 0.44, 0.5], [1.14, 0.44, 0.5]]) {
      const arc = (q: number) => Array.from({length: 9}, (_, i) => [h.t + t + r * q * Math.cos(Math.PI * i / 8), sp + y * q * Math.sin(Math.PI * i / 8)] as P2);
      f.slab(arc(1), -0.14, -0.05, 'stone'); f.slab(arc(0.62), -0.05, -0.01, 'stone');
    }
  };
  /** Wrought-iron wall anchor in the shape of a lily. */
  const anchor = (f: Front, t: number, y: number, o = 0) => { f.box(t - 0.05, t + 0.05, y - 0.32, y + 0.34, o, o + 0.08, 'greyBrick'); f.box(t - 0.23, t + 0.23, y + 0.06, y + 0.16, o, o + 0.08, 'greyBrick'); for (const s of [-1, 1]) f.box(t + s * 0.2 - 0.05, t + s * 0.2 + 0.05, y + 0.1, y + 0.32, o, o + 0.08, 'greyBrick'); };
  /** Stone brackets under the gutter. */
  const eaves = (f: Front, t0: number, t1: number, pitch = 0.94) => { f.band(t0, t1, 12.55, 12.67, 0.05, 'stone'); f.dentils(t0, t1, 12.72, 13.0, pitch, 0.24, 0.26, 'stone'); f.run([[0, 13.0], [0.3, 13.0], [0.42, 13.12], [0.42, 13.24], [0, 13.24]], t0, t1, 'frame'); };
  const pipe = (f: Front, t: number) => { f.column(t, 0.12, 0.2, 12.95, 0.07, 'greyBrick', 6); f.box(t - 0.16, t + 0.16, 12.2, 12.5, 0.02, 0.26, 'greyBrick'); };

  // --- middle of the front -----------------------------------------------------------------------------------------------------------------
  const mid = new Front(b, P(PAV, SET), P(LEN - PAV, SET)), M = mid.len, bays = [-2, -1, 0, 1, 2].map(k => M / 2 + k * 3.74), mt = M / 2;
  const up = bays.map(t => ({t, w: 2.15, y0: 7.55, y1: 10.8})), low = bays.filter((_, i) => i !== 2).map(t => ({t, w: 2.15, y0: 2.25, y1: 5.7}));
  const upArch = bays.map(t => ({t, w: 2.15, y0: 11.12, y1: 12.05, rise: 0.88})), lowArch = low.map(h => ({t: h.t, w: 2.15, y0: 6.02, y1: 6.95, rise: 0.88}));
  const door: Hole = {t: mt, w: 2.1, y0: 0.15, y1: 4.2, rise: 1.05};
  mid.wall(rect(0, M, 0, EAVE), [...up, ...low, ...upArch, ...lowArch, door], 'brick', 0, 0.34);
  up.forEach(h => cross(mid, h, 2, 9.75)); low.forEach(h => cross(mid, h, 2, 4.6)); [...upArch, ...lowArch].forEach(h => relief(mid, h));
  const solid = bays.map(t => [t - 1.4, t + 1.4] as [number, number]), G: [number, number] = [mt - 1.85, mt + 1.85];
  strip(mid, 0, M, 11.02, 11.18, solid); strip(mid, 0, M, 5.92, 6.08, [...solid, G]); strip(mid, 0, M, 9.0, 9.12, solid, 0.05); strip(mid, 0, M, 3.5, 3.62, [...solid, G], 0.05);
  mid.run([[0, 7.2], [0.08, 7.2], [0.2, 7.36], [0.2, 7.46], [0, 7.52]], 0, M, 'stone');
  strip(mid, 0, M, 0, 1.45, [G], 0.12, 'concrete'); strip(mid, 0, M, 1.98, 2.12, [G], 0.17);
  for (let i = 0; i < 4; i++) { const t = (bays[i] + bays[i + 1]) / 2; anchor(mid, t, 11.85); if (i === 0 || i === 3) anchor(mid, t, 6.78); }
  eaves(mid, 0.05, M - 0.05); pipe(mid, 0.3); pipe(mid, M - 0.3);
  for (const [t, c] of [[(bays[0] + bays[1]) / 2, 'ochre'], [(bays[3] + bays[4]) / 2, 'blue']] as [number, Col][]) { mid.box(t - 0.42, t + 0.42, 3.0, 6.35, 0.45, 0.5, c); for (const y of [2.98, 6.35]) mid.box(t - 0.46, t + 0.46, y, y + 0.06, 0, 0.55, 'greyBrick'); for (const [w, y] of [[0.3, 5.9], [0.2, 5.6], [0.3, 4.4], [0.3, 4.2], [0.2, 4.0]]) mid.box(t - w, t + w, y, y + 0.1, 0.5, 0.55, c === 'ochre' ? 'greyBrick' : 'white'); }

  // --- stone portal ------------------------------------------------------------------------------------------------------------------------
  const PO = 0.4, arch = outline(door, 0, 14);
  mid.slab(rect(mt - 1.72, mt + 1.72, 0, 4.75), 0, PO, 'concrete', [arch]);
  mid.hood(door, 'stone', 0.4, 0.05, 0, PO); mid.keystone(door, 'concrete', 0.32, -0.05, 0.5, 0.16, PO);
  mid.glaze({...door, y0: 0.75}, {lights: 2, bar: 0.12, transoms: [3.05], frame: 'dark', depth: 0.24});
  mid.box(mt - 1.05, mt + 1.05, 0.2, 0.78, -0.24, -0.16, 'bronze');
  mid.box(mt - 1.02, mt + 1.02, 0, 0.22, -0.3, PO + 0.45, 'stone');
  for (const s of [-1, 1]) {
    const t = mt + s * 1.42;
    mid.box(t - 0.24, t + 0.24, 0, 0.9, PO, PO + 0.18, 'concrete'); mid.box(t - 0.18, t + 0.18, 0.9, 4.1, PO, PO + 0.13, 'concrete'); mid.box(t - 0.25, t + 0.25, 4.1, 4.38, PO, PO + 0.2, 'stone');
    mid.box(t - 0.26, t + 0.26, 4.72, 4.98, PO, PO + 0.24, 'concrete'); mid.box(t - 0.17, t + 0.17, 4.98, 5.9, PO, PO + 0.16, 'concrete');
    const v = mt + s * 1.72; mid.box(v - 0.17, v + 0.17, 6.25, 6.42, 0.05, 0.42, 'concrete'); mid.column(v, 0.24, 6.42, 6.78, 0.17, 'stone', 8); mid.box(v - 0.07, v + 0.07, 6.78, 6.98, 0.17, 0.31, 'stone');
  }
  mid.box(mt - 1.85, mt + 1.85, 4.55, 4.75, 0, PO + 0.18, 'stone'); mid.box(mt - 1.62, mt + 1.62, 4.75, 5.95, 0, PO, 'concrete');
  mid.box(mt - 1.24, mt + 1.24, 4.98, 5.82, PO, PO + 0.14, 'greyBrick'); strokeLetters(mid, 'deBALIE', mt, 5.4, PO + 0.17, 0.5, 'white', 2.45, 0.09);
  mid.box(mt - 1.95, mt + 1.95, 5.95, 6.22, 0, PO + 0.3, 'stone');
  mid.slab([[mt - 1.62, 6.22], [mt + 1.62, 6.22], [mt, 7.2]], 0, PO, 'concrete'); mid.slab([[mt - 0.8, 6.34], [mt + 0.8, 6.34], [mt, 6.86]], PO, PO + 0.06, 'stone');
  for (const s of [-1, 1]) mid.slab(ccw([[mt, 7.12], [mt + s * 1.78, 6.2], [mt + s * 1.78, 6.36], [mt, 7.34]]), 0, PO + 0.26, 'stone');

  // --- pavilions with their gables ---------------------------------------------------------------------------------------------------------
  const half: P2[] = [[3.3, 13.3], [3.3, 13.95], [2.95, 14.35], [2.68, 14.9], [2.6, 15.35], [2.6, 15.85], [2.2, 15.95], [1.86, 16.4], [1.62, 16.95], [1.6, 17.4], [1.24, 17.5], [0.86, 18.0], [0.5, 18.75], [0.46, 19.35]];
  for (const s0 of [0, LEN - PAV]) {
    const f = new Front(b, P(s0, 0), P(s0 + PAV, 0)), c = PAV / 2, W = 3.2;
    const u: Hole = {t: c, w: W, y0: 7.55, y1: 11.05}, l: Hole = {t: c, w: W, y0: 2.25, y1: 5.8}, ua: Hole = {t: c, w: W + 0.2, y0: 11.38, y1: 12.42, rise: 1.0}, la: Hole = {t: c, w: W + 0.2, y0: 6.13, y1: 7.1, rise: 0.95};
    const g: Hole = {t: c, w: 0.98, y0: 13.72, y1: 15.05};
    const edge: P2[] = [...half.map(([h, y]) => [c + Math.min(h, c), y] as P2), ...[...half].reverse().map(([h, y]) => [c - Math.min(h, c), y] as P2)];
    f.wall([[0, 0], [PAV, 0], ...edge], [u, l, ua, la, g], 'brick', 0, 0.34);
    cross(f, u, 3, 10.0); cross(f, l, 3, 4.6); relief(f, ua, true); relief(f, la, true);
    f.glaze(g, {lights: 2, bar: 0.08, frame: 'frame', depth: 0.3}); f.box(c - 0.72, c + 0.72, 13.52, 13.72, 0, 0.16, 'stone'); f.box(c - 0.7, c + 0.7, 15.05, 15.24, 0, 0.12, 'stone');
    f.hood({t: c, w: 1.0, y0: 15.24, y1: 15.68, rise: 0.42}, 'stone', 0.14, 0.12);
    f.disc(c, 16.95, 0.36, 0.05, 'stone', 14); f.disc(c, 16.95, 0.22, 0.1, 'red', 12);
    // back of the gable where it stands clear of the roof
    f.face([[0, 13.0], [PAV, 13.0], ...edge], [], -0.42, 'brick');
    for (const s of [-1, 1]) {
      half.slice(1).forEach(([h1, y1], i) => {
        const [h0, y0] = half[i], a: P2 = [c + s * h0, y0], e: P2 = [c + s * h1, y1], flat = Math.abs(y1 - y0) < 0.15, n: P2 = flat ? [0, 0.15] : [-s * 0.17, 0];
        if (i === 0) return f.slab(ccw([[c + s * 2.95, 13.3], [c + s * 3.36, 13.3], [c + s * 3.36, 13.95], [c + s * 2.95, 13.95]]), -0.42, 0.12, 'stone');
        f.slab(ccw(flat ? [a, e, [e[0], e[1] + n[1]], [a[0], a[1] + n[1]]] : [a, e, [e[0] + n[0], e[1]], [a[0] + n[0], a[1]]]), -0.46, 0.1, 'stone');
      });
      for (const [h, y] of [[2.62, 14.15], [1.55, 16.05]]) anchor(f, c + s * (h - 0.35), y);
      anchor(f, c + s * 2.42, 12.35); anchor(f, c + s * 2.42, 6.78);
      for (const y of [2.6, 4.2, 5.4, 8.1, 9.6]) f.box(c + s * (c - 0.22) - 0.22, c + s * (c - 0.22) + 0.22, y, y + 0.22, 0, 0.045, 'stone');
    }
    f.box(c - 0.5, c + 0.5, 18.72, 18.9, -0.46, 0.14, 'stone'); f.box(c - 0.62, c + 0.62, 19.35, 19.6, -0.55, 0.2, 'stone'); f.box(c - 0.34, c + 0.34, 19.6, 19.78, -0.4, 0.05, 'stone');
    f.box(c - 0.04, c + 0.04, 19.78, 20.4, -0.2, -0.12, 'greyBrick'); f.box(c - 0.22, c + 0.22, 20.02, 20.1, -0.2, -0.12, 'greyBrick');
    const wide: [number, number][] = [[c - 1.9, c + 1.9]];
    strip(f, 0, PAV, 11.28, 11.44, wide); strip(f, 0, PAV, 6.02, 6.18, wide); f.band(0, PAV, 12.78, 12.92, 0.05, 'stone'); f.band(0, PAV, 13.3, 13.44, 0.07, 'stone');
    strip(f, 0, PAV, 15.0, 15.16, [[-1, c - 2.55], [c - 0.7, c + 0.7], [c + 2.55, 9]]);
    f.run([[0, 7.2], [0.08, 7.2], [0.2, 7.36], [0.2, 7.46], [0, 7.52]], -0.1, PAV + 0.1, 'stone');
    f.band(-0.1, PAV + 0.1, 0, 1.45, 0.12, 'concrete'); f.run([[0, 1.95], [0.1, 1.95], [0.22, 2.08], [0.22, 2.16], [0, 2.2]], -0.1, PAV + 0.1, 'stone');
    for (const k of [-1.12, 0, 1.12]) { f.box(c + k - 0.43, c + k + 0.43, 0.3, 0.98, 0.12, 0.16, 'dark'); }
    // the short returns beside the recess
    const inner = s0 === 0 ? new Front(b, P(PAV, 0), P(PAV, SET + 0.4)) : new Front(b, P(s0, SET + 0.4), P(s0, 0));
    inner.face(rect(0, inner.len, 0, 13.95), [], 0, 'brick'); inner.band(0, inner.len, 0, 1.45, 0.05, 'concrete');
  }

  // --- side windows: brick arch over a sunk field, cream sashes ------------------------------------------------------------------------------
  const sash = (f: Front, h: Hole, transoms: number[]) => { f.glaze(h, {lights: 2, bar: 0.1, transoms, frame: 'frame', depth: 0.28}); f.box(h.t - h.w / 2 - 0.12, h.t + h.w / 2 + 0.12, h.y0 - 0.16, h.y0, 0, 0.14, 'stone'); };
  const crown = (h: Hole): Hole => ({t: h.t, w: h.w, y0: h.y1 + 0.16, y1: h.y1 + 0.16 + h.w * 0.44, rise: h.w * 0.42});
  const head = (f: Front, h: Hole) => { f.blind(h, 'brick', 0.13); f.hood(h, 'red', 0.24, 0.045); };

  // --- north side, beside the bank: cafe window, stair and door --------------------------------------------------------------------------------
  {
    const f = new Front(b, P(LEN, 0), P(LEN, DEEP)), t3 = [8.1, 11.9, 15.6], cafe: Hole = {t: 2.65, w: 3.4, y0: 2.15, y1: 5.65};
    const ups = t3.map(t => ({t, w: 2.05, y0: 7.35, y1: 11.0})), lows: Hole[] = t3.map((t, i) => ({t, w: 2.05, y0: i ? 2.2 : 1.35, y1: 5.6})), heads = [...ups, ...lows].map(crown);
    f.wall(rect(0, DEEP, 0, EAVE), [cafe, ...ups, ...lows, ...heads], 'brick', 0, 0.28); heads.forEach(h => head(f, h)); ups.forEach(h => sash(f, h, [8.45, 9.6]));
    sash(f, lows[1], [3.4, 4.5]); sash(f, lows[2], [3.4, 4.5]);
    f.glaze(lows[0], {lights: 2, bar: 0.12, transoms: [4.2, 4.85], frame: 'bronze', depth: 0.28}); for (const s of [-1, 1]) f.box(8.1 + s * 0.5 - 0.42, 8.1 + s * 0.5 + 0.42, 1.38, 2.2, -0.27, -0.2, 'bronze');
    f.glaze(cafe, {lights: 1, bar: 0.1, frame: 'dark', depth: 0.28}); f.box(0.85, 4.75, 5.65, 6.1, 0, 0.16, 'greyBrick'); f.box(0.85, 4.5, 2.03, 2.15, 0, 0.12, 'stone');
    strokeLetters(f, 'RESTAURANT', 2.5, 4.55, -0.2, 0.34, 'white', 2.5, 0.11); strokeLetters(f, 'CAFE', 2.5, 3.95, -0.2, 0.34, 'white', 2.5, 0.11); strokeLetters(f, 'deBALIE', 2.5, 3.3, -0.2, 0.34, 'white', 2.5, 0.1);
    // iron stair up to the door
    f.box(7.0, 9.2, 0, 1.3, 0, 1.25, 'greyBrick'); for (let i = 0; i < 6; i++) f.box(7.0 - (i + 1) * 0.28, 7.0 - i * 0.28, 0, 1.3 - (i + 1) * 0.19, 0, 1.25, 'greyBrick');
    f.slab(ccw([[5.3, 0.95], [7.0, 2.15], [7.0, 2.25], [5.3, 1.05]]), 1.18, 1.25, 'greyBrick'); f.box(7.0, 9.2, 2.15, 2.25, 1.18, 1.25, 'greyBrick'); f.box(9.13, 9.2, 2.15, 2.25, 0, 1.18, 'greyBrick'); for (const t of [5.33, 6.2, 7.0, 8.1, 9.13]) f.box(t, t + 0.07, 0.1, t < 7 ? 1.0 + (t - 5.33) * 0.7 : 2.2, 1.18, 1.25, 'greyBrick');
    f.box(-0.02, 0.05, 3.7, 4.4, 0, 0.75, 'greyBrick'); f.band(0, DEEP, 0, 1.3, 0.05, 'brick'); eaves(f, 0, DEEP); pipe(f, 0.42);
  }
  // --- south side, on the Max Euweplein: plastered behind the colonnade, then brick ---------------------------------------------------------------
  {
    const f = new Front(b, P(0, DEEP), P(0, 0)), L = f.len, edge = 9.75, w3 = [2.0, 5.6, 8.85];
    const ups = w3.map(t => ({t, w: 1.6, y0: 7.35, y1: 11.0})), lows = w3.map(t => ({t, w: 1.6, y0: 2.0, y1: 5.7})), heads = [...ups, ...lows].map(crown);
    f.wall(rect(0, edge, 0, EAVE), [...ups, ...lows, ...heads], 'brick', 0, 0.28); heads.forEach(h => head(f, h)); ups.forEach(h => sash(f, h, [8.6, 9.75])); lows.forEach(h => sash(f, h, [3.3, 4.55]));
    f.face(rect(edge, L, 0, EAVE), [], 0, 'brick'); f.box(edge, L - 0.95, 0, 13.0, 0, 0.12, 'white');
    f.band(0, edge, 0, 1.2, 0.06, 'concrete'); f.band(L - 0.95, L, 0, 1.45, 0.12, 'concrete'); eaves(f, 0, edge); f.run([[0, 13.0], [0.3, 13.0], [0.42, 13.12], [0.42, 13.24], [0, 13.24]], edge, L, 'frame');
    f.box(13.4, 13.5, 4.4, 4.5, 0.12, 0.75, 'greyBrick'); f.box(13.3, 13.6, 4.5, 4.95, 0.55, 0.85, 'greyBrick'); // wall lantern
  }

  // --- rear of the wings, court and theatre block ------------------------------------------------------------------------------------------------
  const plain = (s0: number, d0: number, s1: number, d1: number, y0: number, y1: number) => { const f = new Front(b, P(s0, d0), P(s1, d1)); f.face(rect(0, f.len, y0, y1), [], 0, 'brick'); return f; };
  const wing = 6.5, court = 14.95, T0 = 10, T1 = 22.4, TD = 29.6;
  for (const f of [plain(wing, DEEP, 0, DEEP, 0, EAVE), plain(LEN, DEEP, LEN - wing, DEEP, 0, EAVE)]) f.band(0, f.len, 13.0, EAVE, 0.3, 'frame');
  plain(wing, court - 0.3, wing, DEEP, 3, EAVE); plain(LEN - wing, DEEP, LEN - wing, court - 0.3, 3, EAVE);
  plain(LEN - wing, court, T1, court, 3, EAVE); plain(T0, court, wing, court, 3, EAVE);
  {
    const back = plain(T1, TD, T0, TD, 3, 10.3), c = (T1 - T0) / 2; back.face([[0, 10.3], [T1 - T0, 10.3], [c, 12.6]], [], 0, 'brick'); plain(T1, court, T1, TD, 3, 10.3); plain(T0, TD, T0, court, 3, 10.3);
    const m = (T0 + T1) / 2; for (const s of [T0 - 0.2, T1 + 0.2]) roof(b, [Q(s, court - 0.1, 10.25), Q(s, TD + 0.2, 10.25), Q(m, TD + 0.2, 12.7), Q(m, court - 0.1, 12.7)], 'copper');
    for (const d of [court - 0.1, TD + 0.2]) front3([Q(T0 - 0.2, d, 10.25), Q(T1 + 0.2, d, 10.25), Q(m, d, 12.7)], 'brick');
    ground.put(flat([P(T0 - 0.2, court - 0.1), P(T1 + 0.2, court - 0.1), P(T1 + 0.2, TD + 0.2), P(T0 - 0.2, TD + 0.2)], 10.25), 'copper');
  }

  // --- low buildings behind, on the rest of the outline --------------------------------------------------------------------------------------------
  type Low = {h: number; ring: P2[]; out: number; win?: number[]};
  const lows: Low[] = [
    {h: 6.6, out: 0, ring: [P(LEN - wing, court), P(wing, court), P(wing, 19.5), P(LEN - wing, 19.5)]},
    {h: 5.7, out: 3, win: [0], ring: [[-3.9, -11.3], [-12.7, -7.3], [-12.1, -6.2], [-17.7, -3.6], [-11.2, 0.6], [0.5, -3.5]]},
    {h: 5.4, out: 3, win: [0, 1, 2], ring: [[-17.7, -3.6], [-25.6, 0], [-27.5, 0.9], [-22.7, 5.5], [-16.6, 2.9], [-11.2, 0.6]]},
    {h: 3.3, out: 2, win: [0, 1], ring: [[-22.7, 5.5], [-16.7, 11.3], [-13.6, 9.8], [-13.3, 9.4], [-16.6, 2.9]]},
    {h: 5.7, out: 2, win: [0], ring: [[-13.6, 9.8], [-11.9, 13.4], [-7.2, 11.2], [-7, 5], [-11.2, 0.6], [-16.6, 2.9]]},
    {h: 3.4, out: 4, win: [1, 2], ring: [[-11.9, 13.4], [-8.3, 11.7], [-6.6, 15.3], [-2.9, 13.7], [-3.5, 11.5], [-7.2, 10.5]]},
    {h: 5.9, out: 8, win: [0, 3], ring: [[-2.9, 13.7], [-0.3, 19.2], [1, 18.6], [1.6, 20], [4.3, 21], [7.1, 19.7], [8.1, 17], [7.4, 15.6], [8.9, 15], [5.5, 7.5], [-3.5, 11.5]]},
  ];
  for (const {h, ring, out, win = []} of lows) {
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length], f = new Front(b, p, q), L = f.len, n = win.includes(i) ? Math.max(1, Math.floor((L - 0.6) / 2.3)) : 0;
      const tall = h > 4, holes: Hole[] = Array.from({length: n}, (_, k) => ({t: L * (k + 0.5) / n, w: 1.15, y0: tall ? 1.5 : 0.9, y1: tall ? 4.4 : 2.7}));
      f.wall(rect(0, L, 0, h), holes, 'brick', 0, 0.2);
      for (const w of holes) { f.glaze(w, {lights: 1, bar: 0.1, transoms: [w.y0 + (w.y1 - w.y0) * 0.55], frame: 'frame', depth: 0.2}); f.box(w.t - 0.7, w.t + 0.7, w.y0 - 0.12, w.y0, 0, 0.1, 'stone'); f.box(w.t - 0.72, w.t + 0.72, w.y1, w.y1 + 0.24, 0, 0.05, 'red'); }
      if (i < out) { f.band(0, L, h - 0.25, h + 0.1, 0.12, 'stone'); f.band(0, L, 0, 0.5, 0.05, 'concrete'); }
    });
    ground.put(flat(ring, h), 'copper');
  }

  // --- slate roofs: one closed hood over the front and both wings -----------------------------------------------------------------------------------
  const A = 3.18, e = EAVE + 0.02, o = OVER, N = LEN, back = 11.6, hip = DEEP - 3.2, F = SET + 3.2, ye = e - 0.05, W = wing + 0.1, V = PAV + 0.1, E0 = DEEP + o;
  for (const m of [false, true]) {
    const R = (s: number, d: number, y: number): P3 => Q(m ? N - s : s, d, y);
    roof(b, [R(-o, 0.4, ye), R(-o, E0, ye), R(A, hip, RIDGE), R(A, 0.4, RIDGE)], 'slate');
    roof(b, [R(-o, E0, ye), R(W, E0, ye), R(A, hip, RIDGE)], 'slate');
    roof(b, [R(A, back, RIDGE), R(A, hip, RIDGE), R(W, E0, ye), R(W, court, ye)], 'slate');
    roof(b, [R(A, 0.4, RIDGE), R(V, 0.4, ye), R(V, SET - o + 0.02, ye), R(A, F, RIDGE)], 'slate');
    front3([R(-o, 0.4, ye), R(V, 0.4, ye), R(A, 0.4, RIDGE)], 'brick');
  }
  roof(b, [Q(V, SET - o + 0.02, ye), Q(N - V, SET - o + 0.02, ye), Q(N - A, F, RIDGE), Q(A, F, RIDGE)], 'slate');
  roof(b, [Q(A, back, RIDGE), Q(N - A, back, RIDGE), Q(N - W, court, ye), Q(W, court, ye)], 'slate');
  roof(b, [Q(A, F, RIDGE), Q(N - A, F, RIDGE), Q(N - A, back, RIDGE), Q(A, back, RIDGE)], 'copper');
  // boarded floor under the eaves
  ground.put(flat(([[-o, 0.4], [V, 0.4], [V, SET - o + 0.02], [N - V, SET - o + 0.02], [N - V, 0.4], [N + o, 0.4], [N + o, E0], [N - W, E0], [N - W, court], [W, court], [W, E0], [-o, E0]] as P2[]).map(([s, d]) => P(s, d)), ye), 'frame');

  // --- dormers, chimneys ----------------------------------------------------------------------------------------------------------------------------
  /** Dormer on a roof slope whose eave line runs along f; the slope rises 4.7 over 3.2. */
  const dormer = (f: Front, t: number, d0: number) => {
    const y0 = e + (d0 + o) * 1.32, w = 0.6, y = y0 + 1.45, zf = -d0, zb = -d0 - 1.35;
    const h: Hole = {t, w: 0.74, y0: y0 + 0.22, y1: y - 0.18};
    f.wall(rect(t - w, t + w, y0 - 0.2, y), [h], 'frame', zf, 0.12); f.glaze(h, {lights: 1, bar: 0.06, frame: 'dark', depth: 0.12}, zf);
    for (const s of [-1, 1]) f.quad([t + s * w, y0 - 0.2, zf], [t + s * w, y0 - 0.2, zb], [t + s * w, y, zb], [t + s * w, y, zf], 'frame');
    const g = 0.82, eY = y - 0.04, pk = y + 0.85, apex: P3 = [t, pk, zf - 0.55], rear: P3 = [t, pk, zf - 1.95];
    f.tris([[t - g, eY, zf + 0.22], [t + g, eY, zf + 0.22], apex], 'slate');
    for (const s of [-1, 1]) f.quad([t + s * g, eY, zf + 0.22], [t + s * g, eY, zb], rear, apex, 'slate');
    f.quad([t - g, eY - 0.02, zf + 0.22], [t + g, eY - 0.02, zf + 0.22], [t + g, eY - 0.02, zb], [t - g, eY - 0.02, zb], 'frame');
    f.box(t - 0.03, t + 0.03, pk - 0.1, pk + 0.75, zf - 0.6, zf - 0.54, 'greyBrick');
  };
  for (const k of [-5.5, 0, 5.5]) dormer(mid, mt + k, 0.55);
  const north = new Front(b, P(LEN, 0), P(LEN, DEEP)), south = new Front(b, P(0, DEEP), P(0, 0)); dormer(north, 9.9, 0.55); dormer(south, 6.6, 0.55);
  const stack = (s: number, d: number, w: number, dp: number, y: number, top: number) => {
    const f = new Front(b, P(s - w / 2, d), P(s + w / 2, d));
    const box = (g: number, a: number, c: number, col: Col) => { f.box(-g, w + g, a, c, -dp - g, g, col); f.face(rect(-g, w + g, a, c), [], -dp - g, col); };
    box(0, y, top, 'brick'); box(0.12, top, top + 0.2, 'stone'); for (const t of [w * 0.25, w * 0.75]) f.box(t - 0.12, t + 0.12, top + 0.2, top + 0.6, -dp / 2 - 0.12, -dp / 2 + 0.12, 'red');
  };
  for (const s of [7.4, 13.7, 17.4, 24.0]) stack(s, F + 0.35, 0.75, 1.4, RIDGE - 0.4, RIDGE + 1.25);
  stack(N - A, 12.4, 0.8, 1.5, RIDGE - 0.6, RIDGE + 1.3); stack(A, 13.0, 0.8, 1.2, RIDGE - 0.6, RIDGE + 1.3);
}

/** Level sheet over a plan ring, facing up. */
function flat(ring: P2[], y: number) { return new T.ShapeGeometry(new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, y, 0); }
