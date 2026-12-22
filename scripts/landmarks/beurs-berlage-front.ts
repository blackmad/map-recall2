/**
 * Beurs van Berlage, the Beursplein front, its clock tower and the Damrak stair porch (H.P. Berlage, 1898-1903).
 *
 * Laid out from Gemeente Amsterdam panoramas (CC BY 4.0): b_20250108_1349_Track28_Sphere_00010, _00013, _00014 and _00019,
 * b_20250108_1349_Track26_Sphere_00052 (square-on, whole front), recording_2025-07-03_03-29-47_02711 and _02714, and
 * recording_2025-06-16_06-42-40_01867. The walls stand on the mapped ring; the massing behind them starts `DEEP` metres further in, so the
 * porches are really hollow.
 *
 * The Beursplein front, from the left: the clock tower with Gijsbrecht van Aemstel on its corner, a narrow bay, the gabled hall with three
 * porch arches, a stone frieze and one great window, a second narrow bay, and the plain corner block on the Beursstraat.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {buildBeursDamrak, NORTH_CORNER} from './beurs-berlage-damrak';
import {Front, outline, rect, round, type Col, type Hole, type P2} from './masonry-front-kit';

export const DEEP = 1.6;
const TOWER_CORNER: P2 = [-59.89, 55.32], SQUARE_CORNER: P2 = [-31.02, 77.59], STREET_END: P2 = [-27.4, 72.83], PORCH_START: P2 = [-50.9, 43.57], PORCH_END: P2 = [-55.85, 50.04];
/** Distance of a native point outside a wall line (negative: inside the building). */
const outside = (a: P2, e: P2, [x, z]: number[]) => { const l = Math.hypot(e[0] - a[0], e[1] - a[1]); return ((z - a[1]) * (e[0] - a[0]) - (x - a[0]) * (e[1] - a[1])) / l; };
const LINES: readonly (readonly [P2, P2])[] = [[TOWER_CORNER, SQUARE_CORNER], [SQUARE_CORNER, STREET_END], [NORTH_CORNER, PORCH_END]];
const along = (a: P2, e: P2, [x, z]: number[]) => ((x - a[0]) * (e[0] - a[0]) + (z - a[1]) * (e[1] - a[1])) / Math.hypot(e[0] - a[0], e[1] - a[1]);
/** Is this stretch of the outline one of the walls drawn here (the tower's own front included)? */
export function drawnHere(p: number[], q: number[]) {
  const on = (a: P2, e: P2, t0: number, t1: number) => [p, q].every(v => Math.abs(outside(a, e, v)) < 0.35 && along(a, e, v) > t0 - 0.3 && along(a, e, v) < t1 + 0.3);
  return on(TOWER_CORNER, SQUARE_CORNER, 0, 37) || on(SQUARE_CORNER, STREET_END, 0, 6.2) || on(PORCH_START, TOWER_CORNER, 0, 15) || on(NORTH_CORNER, PORCH_END, 0, 136);
}
/** A mapped part's outline with the walls drawn here pulled `DEEP` metres in. */
export function setBack(closed: number[][]): number[][] {
  const ring = closed.slice(0, -1), n = ring.length;
  // which of the lines an edge lies on, if any
  const lineOf = ring.map((p, i) => { const q = ring[(i + 1) % n]; return LINES.findIndex(([a, e]) => { const l = Math.hypot(e[0] - a[0], e[1] - a[1]), t = [along(a, e, p), along(a, e, q)]; return [p, q].every(v => Math.abs(outside(a, e, v)) < 0.35) && Math.min(l, Math.max(...t)) - Math.max(0, Math.min(...t)) > 1; }); });
  const move = (p: number[], k: number) => { const [a, e] = LINES[k], l = Math.hypot(e[0] - a[0], e[1] - a[1]); return [p[0] + (e[1] - a[1]) / l * DEEP, p[1] - (e[0] - a[0]) / l * DEEP]; };
  const out: number[][] = [];
  ring.forEach((p, i) => {
    let v = p; const own = new Set([lineOf[(i + n - 1) % n], lineOf[i]].filter(k => k >= 0 && along(LINES[k][0], LINES[k][1], p) > -0.5)); for (const k of own) v = move(v, k); out.push(v);
    // an edge that runs on past the start of the porch turns in there
    const k = lineOf[i], q = ring[(i + 1) % n]; if (k < 0) return; const [a, e] = LINES[k], t0 = along(a, e, p), t1 = along(a, e, q);
    if (t0 < -0.5) out.push([...a], move(a, k)); else if (t1 < -0.5) out.push(move(a, k), [...a]);
  });
  return [...out, out[0]];
}

const LANDING = 1.15;

export function buildBeursFront(b: BuildingTools) {
  buildBeursDamrak(b, PORCH_START);
  const f = new Front(b, TOWER_CORNER, SQUARE_CORNER), L = f.len;
  const T1 = 8.02, G0 = 13.3, G1 = 25.26, C0 = 30.5;

  /** A wall `DEEP` thick with its openings cut in: front, top, ends and the part of its back that shows over the roofs behind. */
  const thick = (w: Front, ring: P2[], holes: Hole[], back: number, o = 0) => {
    w.wall(ring, holes, 'brick', o, 0.34); w.rim(ring, -DEEP, o, 'brick', false, (p, q) => p[1] < 0.01 && q[1] < 0.01);
    backs.push([w, ring.map(([t, y]) => [t, Math.max(y, back)] as P2)]);
  };
  const backs: [Front, P2[]][] = [];
  /** Stone sill, lintel with two raised ends, timber frame and glass. */
  const light = (w: Front, h: Hole, lights = 1, o = 0, transoms: number[] = []) => {
    w.glaze(h, {frame: 'frame', glass: 'glass', depth: 0.34, lights, transoms, bar: 0.07}, o);
    w.box(h.t - h.w / 2 - 0.2, h.t + h.w / 2 + 0.2, h.y0 - 0.16, h.y0, o, o + 0.14, 'stone');
    w.box(h.t - h.w / 2 - 0.22, h.t + h.w / 2 + 0.22, h.y1, h.y1 + 0.3, o, o + 0.05, 'stone');
    for (const s of [-1, 1]) { const t = h.t + s * (h.w / 2 + 0.12); w.box(t - 0.12, t + 0.12, h.y1 - 0.22, h.y1, o, o + 0.05, 'stone'); }
  };
  /** Three lights in one stone-framed group, divided by stone posts. */
  const group = (w: Front, h: Hole, n: number, o = 0) => { light(w, h, 1, o); for (let i = 1; i < n; i++) { const t = h.t - h.w / 2 + h.w * i / n; w.box(t - 0.13, t + 0.13, h.y0, h.y1, o - 0.34, o - 0.04, 'stone'); w.box(t - 0.17, t + 0.17, h.y1 - 0.3, h.y1, o - 0.34, o, 'stone'); } };
  /** Battlemented parapet: brick teeth under a stone rail, on small corbels. */
  const battlement = (w: Front, t0: number, t1: number, y: number) => {
    w.dentils(t0, t1, y - 0.85, y - 0.45, 0.62, 0.5, 0.22, 'stone'); w.band(t0, t1, y - 0.45, y - 0.24, 0.3, 'stone'); w.dentils(t0, t1, y, y + 0.42, 0.62, 0.55, 0.12, 'brick'); w.band(t0, t1, y + 0.42, y + 0.6, 0.18, 'stone');
  };
  /** Rainwater pipe with its carved stone head and blue wall anchors. */
  const pipe = (w: Front, t: number, top: number) => {
    w.column(t, 0.14, LANDING, top, 0.085, 'concrete', 7); w.slab([[t - 0.2, top - 0.1], [t + 0.2, top - 0.1], [t + 0.42, top + 0.65], [t + 0.3, top + 0.95], [t - 0.3, top + 0.95], [t - 0.42, top + 0.65]], 0, 0.5, 'stone');
    for (const y of [4.6, 8.4, 12.2]) w.box(t - 0.14, t + 0.14, y, y + 0.12, 0, 0.26, 'concrete');
  };
  const anchor = (w: Front, t: number, y: number) => w.box(t - 0.1, t + 0.1, y, y + 0.62, 0, 0.12, 'blue');

  // --- narrow bays left and right of the hall ---------------------------------------------------------------------------------------------------
  const small = (y0: number, y1: number, w: number, t: number) => rect(t - w / 2, t + w / 2, y0, y1);
  for (const [t0, t1, c, doorT, doorW, winT, winW] of [[T1, G0, 10.75, 11.15, 1.05, 9.55, 1.05], [G1, C0, 27.75, 27.05, 1.35, 28.8, 1.4]] as const) {
    const upper = [-0.85, 0, 0.85].map(d => ({t: c + d, w: 0.52, y0: 12.6, y1: 14.7}) as Hole), lower: Hole = {t: c, w: 2.35, y0: 8.6, y1: 10.6};
    const door = round(doorT, doorW, LANDING, 4.35), win = round(winT, winW, 2.95, 4.75), peeps = [-0.42, 0, 0.42].map(d => round(winT + d, 0.24, 1.95, 2.35));
    thick(f, rect(t0, t1, 0, 17.6), [...upper, lower, door, win, ...peeps], 16);
    for (const h of upper) light(f, h); group(f, lower, 3); battlement(f, t0 + 0.1, t1 - 0.1, 17.6);
    // the arched door and window: brick arch on stone springers, orange-red ironwork in front
    for (const h of [door, win]) {
      const s = h.y1 - h.w / 2; f.hood(h, 'greyBrick', 0.2, 0.05); for (const k of [-1, 1]) { const e = h.t + k * h.w / 2; f.box(Math.min(e, e + k * 0.22), Math.max(e, e + k * 0.22), s - 0.32, s + 0.05, 0, 0.07, 'stone'); }
      if (h === door) f.face(outline(h), [], -0.32, 'bronze'); else f.glaze(h, {frame: 'frame', depth: 0.32, lights: 2, transoms: [s]});
      const n = Math.round(h.w / 0.2); for (let i = 0; i <= n; i++) { const t = h.t - h.w / 2 + 0.03 + (h.w - 0.06) * i / n, d = Math.abs(t - h.t), r = h.w / 2, y = s + Math.sqrt(Math.max(0, r * r - d * d)); f.box(t - 0.022, t + 0.022, h.y0 + 0.02, y, -0.14, -0.08, 'pink'); }
      for (const y of [h.y0 + 0.12, h.y0 + (s - h.y0) * 0.5, s - 0.05]) f.box(h.t - h.w / 2, h.t + h.w / 2, y - 0.04, y + 0.04, -0.13, -0.05, 'pink');
    }
    f.box(winT - winW / 2 - 0.16, winT + winW / 2 + 0.16, 2.75, 2.95, 0, 0.16, 'stone');
    f.slab(rect(winT - 0.72, winT + 0.72, 1.7, 2.6), 0, 0.07, 'stone', peeps.map(h => outline(h))); for (const h of peeps) f.face(outline(h), [], -0.2, 'dark');
  }

  // --- the gabled hall ----------------------------------------------------------------------------------------------------------------------------
  const M = (G0 + G1) / 2, half = (G1 - G0) / 2, rake: P2[] = [[half, 22.1], [half - 0.9, 22.1], [half - 0.9, 22.55], [2.7, 24.75], [2.7, 25.15], [1.75, 25.15], [0.75, 25.95], [0, 25.95]];
  const gable: P2[] = [[G0, 0], [G1, 0], ...rake.map(([d, y]) => [M + d, y] as P2), ...rake.slice(0, -1).reverse().map(([d, y]) => [M - d, y] as P2)];
  const porch = [-3.85, 0, 3.85].map(d => round(M + d, 2.85, LANDING, 6.35)), great: Hole = {t: M, w: 7.5, y0: 11.0, y1: 18.8};
  f.wall(gable, [great, ...porch], 'brick', 0, 0.45);
  // stone coping up the rakes, and the carved round panel in the head of the gable
  for (const s of [-1, 1]) for (let i = 0; i + 1 < rake.length; i++) { const [d0, y0] = rake[i], [d1, y1] = rake[i + 1], p: P2 = [M + s * d0, y0], q: P2 = [M + s * d1, y1]; if (Math.abs(d0 - d1) < 0.01) { f.box(Math.min(p[0], p[0] - s * 0.3), Math.max(p[0], p[0] - s * 0.3), y0, y1 + 0.02, 0, 0.16, 'stone'); continue; } const r: P2[] = [[p[0], p[1] - 0.34], [q[0], q[1] - 0.34], [q[0], q[1] + 0.1], [p[0], p[1] + 0.1]]; f.slab(s > 0 ? r.reverse() : r, 0, 0.2, 'stone'); }
  { const ring = (r: number, n = 18): P2[] => Array.from({length: n}, (_, k) => [M + r * Math.cos(2 * Math.PI * k / n), 23.55 + r * Math.sin(2 * Math.PI * k / n)] as P2);
    f.slab([[M - 2.5, 22.35], [M + 2.5, 22.35], [M + 2.5, 23.2], [M + 1.2, 24.6], [M - 1.2, 24.6], [M - 2.5, 23.2]], 0, 0.07, 'stone'); f.slab(ring(1.05), 0.07, 0.2, 'stone', [ring(0.8)]); f.slab(ring(0.5, 10), 0.07, 0.24, 'stone'); for (const s of [-1, 1]) f.slab(s < 0 ? [[M - 2.2, 22.6], [M - 1.35, 22.6], [M - 1.35, 23.3], [M - 2.2, 22.95]] : [[M + 1.35, 22.6], [M + 2.2, 22.6], [M + 2.2, 22.95], [M + 1.35, 23.3]], 0.07, 0.17, 'stone'); }
  // the great window: six lights by four, stone posts and rails
  f.face(outline(great), [], -0.45, 'glass'); f.surround(great, 'stone', 0.26, 0.06); f.box(great.t - great.w / 2 - 0.4, great.t + great.w / 2 + 0.4, great.y0 - 0.3, great.y0, 0, 0.2, 'stone');
  for (let i = 1; i < 6; i++) { const t = great.t - great.w / 2 + great.w * i / 6; f.box(t - 0.13, t + 0.13, great.y0, great.y1, -0.45, -0.06, 'stone'); }
  for (const y of [12.95, 14.9, 16.85]) f.box(great.t - great.w / 2, great.t + great.w / 2, y - 0.1, y + 0.1, -0.45, -0.12, 'stone');
  // the frieze: three stone panels crowded with figures
  f.box(M - 3.95, M + 3.95, 8.2, 8.42, 0, 0.18, 'stone'); f.box(M - 3.95, M + 3.95, 10.3, 10.5, 0, 0.14, 'stone');
  for (const k of [-1, 0, 1]) {
    const c = M + k * 2.62, w = 2.46; f.box(c - w / 2, c + w / 2, 8.42, 10.3, 0, 0.05, 'stone');
    for (let i = 0; i < 5; i++) { const t = c - w / 2 + w * (i + 0.5) / 5, h = 1.36 + 0.16 * ((i * 2 + k + 5) % 3), lean = (((i + k + 3) % 3) - 1) * 0.13; f.slab([[t - 0.17, 8.44], [t + 0.17, 8.44], [t + 0.13 + lean, 8.44 + h * 0.8], [t - 0.13 + lean, 8.44 + h * 0.8]], 0.05, 0.17, 'stone'); f.put(new T.IcosahedronGeometry(0.12, 0).translate(t + lean, 8.5 + h * 0.92, 0.12), 'stone'); f.slab([[t + lean, 9.1], [t + 0.34, 9.42], [t + 0.3, 9.54], [t + lean - 0.04, 9.26]], 0.05, 0.14, 'stone'); }
  }
  // the three porch arches: brick piers on stone feet, stone capitals, the doors deep inside
  for (const [k, h] of porch.entries()) {
    const s = h.y1 - h.w / 2, z = -1.5;
    f.face(outline(h), [], z, 'brick'); const d: Hole = {t: h.t, w: 2.3, y0: LANDING, y1: 5.5, rise: 0.9}; f.face(outline(d), [], z + 0.05, 'bronze'); f.surround(d, 'greyBrick', 0.18, 0.1, z);
    for (const e of [-1, 1]) { f.face(rect(h.t + e * 0.55 - 0.36, h.t + e * 0.55 + 0.36, 2.1, 3.9), [], z + 0.09, 'glass'); for (const q of [-0.36, 0, 0.36]) f.box(h.t + e * 0.55 + q - 0.035, h.t + e * 0.55 + q + 0.035, 2.05, 3.95, z + 0.05, z + 0.13, 'bronze'); }
    f.box(h.t - 0.05, h.t + 0.05, LANDING, 5.4, z + 0.05, z + 0.12, 'dark'); f.box(h.t - 1.15, h.t + 1.15, 4.12, 4.26, z + 0.05, z + 0.14, 'greyBrick');
    f.hood(h, 'greyBrick', 0.34, 0.05); f.slab([[h.t - 0.24, h.y1 - 0.1], [h.t + 0.24, h.y1 - 0.1], [h.t + 0.4, h.y1 + 0.62], [h.t - 0.4, h.y1 + 0.62]], 0, 0.2, 'stone');
    for (const e of [-1, 1]) { const j = h.t + e * h.w / 2, out = j + e * (k === 1 || (k === 0) === (e > 0) ? 0.5 : 0.42), a = Math.min(j, out), c = Math.max(j, out); f.box(a, c, s - 0.5, s + 0.06, 0, 0.12, 'stone'); f.box(a, c, LANDING, 2.2, 0, 0.1, 'stone'); f.box(Math.min(j, j - e * 0.1), Math.max(j, j - e * 0.1), s - 0.5, s - 0.05, -1.5, 0.12, 'stone'); f.box(Math.min(j, j - e * 0.08), Math.max(j, j - e * 0.08), LANDING, 2.2, -1.5, 0.1, 'stone'); }
  }
  pipe(f, G0 + 0.02, 16.9); pipe(f, G1 - 0.02, 16.9);

  // --- the corner block and its side on the Beursstraat -------------------------------------------------------------------------------------------------
  const EAVE = 19.2, singles = [7.3, 11.3, 15.2].map(y => ({t: 33.1, w: 0.78, y0: y, y1: y + 1.75}) as Hole), pair = [32.62, 33.58].map(t => ({t, w: 0.72, y0: 2.95, y1: 5.05}) as Hole);
  thick(f, rect(C0, L, 0, EAVE), [...singles, ...pair], EAVE); for (const h of [...singles, ...pair]) light(f, h);
  const g = new Front(b, SQUARE_CORNER, STREET_END), steps: Hole[] = [[2.6, 2.6], [6.6, 1.7], [10.4, 1.5], [14.3, 1.2]].flatMap(([y, h]) => [{t: 2.55, w: 0.75, y0: y, y1: y + h}, {t: 3.55, w: 0.75, y0: y + 0.35, y1: y + 0.35 + h}]);
  thick(g, rect(0, g.len, 0, EAVE), steps, EAVE); for (const h of steps) light(g, h);
  for (const [w, len, t0] of [[f, L, C0], [g, g.len, 0]] as const) { w.run([[0, EAVE - 0.55], [0.1, EAVE - 0.55], [0.34, EAVE - 0.18], [0.42, EAVE - 0.18], [0.42, EAVE + 0.08], [0, EAVE + 0.08]], t0, len + (w === f ? 0.42 : 0), 'stone'); for (const y of [5.6, 10.0, 14.0]) { anchor(w, w === f ? C0 + 0.25 : 0.7, y); } }
  g.box(2.4, 3.7, 0.95, 1.4, 0, 0.08, 'stone'); g.box(2.6, 3.5, 0.12, 0.95, 0, 0.05, 'dark');
  f.box(C0, L, 0, 0.55, 0, 0.1, 'stone'); g.box(0, 2.3, 0, 0.45, 0, 0.1, 'stone');

  // --- the landing, its steps, the two great lanterns, the café terrace ------------------------------------------------------------------------------------
  const l0 = T1 + 0.55, l1 = 29.9, out = 3.3, tread = 0.36, n = 5;
  f.box(l0, l1, 0, LANDING, 0, out, 'stone');
  for (let i = 1; i < n; i++) { const y = LANDING * (n - i) / n; f.box(l0 + 0.02 * i, 25.0 - 0.02 * i, 0, y, out + tread * (i - 1), out + tread * i, 'stone'); f.box(l1 + 0.3 * (i - 1), l1 + 0.3 * i, 0, y, 0.12, out - 0.4 - 0.02 * i, 'stone'); }
  const lantern = (t: number, o: number) => {
    f.box(t - 0.85, t + 0.85, 0, 1.3, o - 0.95, o + 0.85, 'stone'); f.box(t - 0.95, t + 0.95, 1.3, 1.5, o - 0.95, o + 0.95, 'stone');
    const y = 1.5; for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { f.box(t + a * 0.32 - 0.05, t + a * 0.32 + 0.05, y, y + 3.3, o + c * 0.32 - 0.05, o + c * 0.32 + 0.05, 'green'); f.box(t + a * 0.42 - 0.08, t + a * 0.42 + 0.08, y, y + 0.3, o + c * 0.42 - 0.08, o + c * 0.42 + 0.08, 'green'); }
    for (const [q, r] of [[0.35, 0.42], [1.1, 0.4], [1.85, 0.4], [2.6, 0.4], [3.25, 0.52]] as const) f.box(t - r, t + r, y + q, y + q + 0.1, o - r, o + r, 'green');
    f.column(t, o, y, y + 3.4, 0.13, 'green', 6);
    // the lantern: a bell of glass under an iron cap, held in a ring, with a crown on top
    f.put(new T.CylinderGeometry(0.3, 0.16, 0.6, 8).translate(t, y + 3.75, o), 'white'); f.put(new T.CylinderGeometry(0.1, 0.44, 0.42, 8).translate(t, y + 4.25, o), 'green'); f.put(new T.TorusGeometry(0.72, 0.045, 5, 18).translate(t, y + 4.1, o), 'green'); f.put(new T.CylinderGeometry(0.05, 0.05, 0.7, 6).translate(t, y + 4.75, o), 'green'); f.box(t - 0.2, t + 0.2, y + 4.97, y + 5.03, o - 0.03, o + 0.03, 'green'); f.put(new T.TorusGeometry(0.2, 0.035, 4, 10).rotateX(Math.PI / 2).translate(t, y + 5.0, o), 'green'); f.put(new T.IcosahedronGeometry(0.11, 0).translate(t, y + 5.2, o), 'green');
  };
  lantern(l0 + 0.2, out + 0.95); lantern(26.05, out + 0.95);
  // The café's tables stand along the edge of the landing. Each set is in line with a pier, chairs towards the wall and the square, so all three
  // doors and the steps before them stay free.
  for (const t of [M - 5.775, M - 1.925, M + 1.925, M + 5.775]) {
    const o = 2.35; f.box(t - 0.38, t + 0.38, LANDING + 0.7, LANDING + 0.75, o - 0.36, o + 0.36, 'ochre'); f.box(t - 0.04, t + 0.04, LANDING, LANDING + 0.7, o - 0.04, o + 0.04, 'green');
    for (const s of [-1, 1]) {
      const c = o + s * 0.66, back = c + s * 0.17; f.box(t - 0.2, t + 0.2, LANDING + 0.42, LANDING + 0.47, c - 0.2, c + 0.2, 'ochre');
      f.box(t - 0.2, t + 0.2, LANDING + 0.62, LANDING + 0.88, back - 0.025, back + 0.025, 'ochre');
      for (const e of [-1, 1]) { const q = t + e * 0.18; f.box(q - 0.02, q + 0.02, LANDING, LANDING + 0.88, back - 0.02, back + 0.02, 'ochre'); f.box(q - 0.02, q + 0.02, LANDING, LANDING + 0.42, c - s * 0.17 - 0.02, c - s * 0.17 + 0.02, 'ochre'); }
    }
  }

  // --- the porch beside the tower on the Damrak: two deep arches, one down to the street, one over a balustrade ---------------------------------------------
  const p = new Front(b, PORCH_START, PORCH_END), P = p.len, low = round(2.15, 3.1, 0.08, 5.4), high = round(6.05, 3.3, 1.9, 6.2);
  const tall: Hole = {t: 2.1, w: 2.3, y0: 11.6, y1: 15.1}, trio: Hole = {t: 2.1, w: 2.3, y0: 7.4, y1: 9.3}, rightHigh = [5.1, 6.05, 7.0].map(t => ({t, w: 0.55, y0: 12.6, y1: 14.7}) as Hole), rightLow = [5.1, 6.05, 7.0].map(t => ({t, w: 0.55, y0: 9.2, y1: 10.5}) as Hole);
  p.wall(rect(0, P, 0, 17.6), [tall, trio, ...rightHigh, ...rightLow, low, high], 'brick', 0, 0.34); p.rim(rect(0, P, 0, 17.6), -DEEP, 0, 'brick', false, (u, v) => u[1] < 0.01 && v[1] < 0.01); backs.push([p, rect(0, P, 15.9, 17.6)]);
  group(p, tall, 3); p.box(tall.t - 1.15, tall.t + 1.15, 13.2, 13.4, -0.34, -0.04, 'stone'); group(p, trio, 3); for (const h of [...rightHigh, ...rightLow]) light(p, h); battlement(p, 0.1, P - 0.1, 17.6);
  for (const h of [low, high]) { const s = h.y1 - h.w / 2; p.rim(outline(h), -1.5, -0.34, 'brick', true); p.face(outline(h), [], -1.5, 'brick'); p.hood(h, 'greyBrick', 0.34, 0.05); for (const e of [-1, 1]) { const j = h.t + e * h.w / 2; p.box(Math.min(j, j + e * 0.4), Math.max(j, j + e * 0.4), s - 0.45, s + 0.05, 0, 0.1, 'stone'); } }
  p.face(round2(low.t, 1.5, 0.1, 3.3), [], -1.44, 'dark'); p.face(round2(high.t, 1.4, 1.9, 4.6), [], -1.44, 'bronze');
  p.box(high.t - 1.75, high.t + 1.75, 1.62, 1.9, 0, 0.22, 'stone'); p.box(high.t - 1.75, high.t + 1.75, 2.72, 2.92, -0.1, 0.22, 'stone'); for (let i = 0; i < 7; i++) p.box(high.t - 1.55 + i * 0.5167 - 0.09, high.t - 1.55 + i * 0.5167 + 0.09, 1.9, 2.72, -0.02, 0.16, 'stone');
  p.box(0, 0.5, 0, 0.5, 0, 0.1, 'stone'); p.box(3.9, P, 0, 0.5, 0, 0.1, 'stone'); pipe(p, 0.12, 16.9);

  for (const h of porch) f.rim(outline(h), -1.5, -0.45, 'brick', true);
  f.rim(gable, -DEEP, 0, 'brick', false, (u, v) => u[1] < 0.01 && v[1] < 0.01); backs.push([f, gable.map(([t, y]) => [t, Math.max(y, 21.5)] as P2)]);
  // backs that show over the roofs
  for (const [w, r] of backs) { const y = Math.min(...r.map(q => q[1])), top = Math.max(...r.map(q => q[1])); if (top - y < 0.1) continue; const turned = new Front(b, w.at(w.len, -DEEP), w.at(0, -DEEP)); turned.face(r.map(([t, v]) => [w.len - t, v] as P2).reverse(), [], 0, 'brick'); }

  // --- the clock tower --------------------------------------------------------------------------------------------------------------------------------
  const tiny = (w: Front, t: number, y0: number, h = 1.3, ww = 0.62) => { const q: Hole = {t, w: ww, y0, y1: y0 + h}; w.box(t - ww / 2, t + ww / 2, y0, y0 + h, 0, 0.05, 'glass'); w.surround(q, 'stone', 0.14, 0.1); w.box(t - ww / 2 - 0.14, t + ww / 2 + 0.14, y0 - 0.16, y0, 0, 0.13, 'stone'); };
  tiny(f, 4.3, 21.2, 1.4); tiny(f, 3.95, 3.1, 1.5); tiny(f, 4.65, 3.1, 1.5); f.box(0.4, T1, 0, 0.55, 0, 0.12, 'stone');
  const side = new Front(b, PORCH_END, TOWER_CORNER), S = side.len; side.box(0, S - 0.4, 0, 0.55, 0, 0.12, 'stone');
  // summer and winter alike: a long festival banner on both street sides
  const banner = (w: Front, t0: number, t1: number, y0: number, y1: number) => {
    w.box(t0, t1, y0, y1, 0, 0.09, 'blue'); const c: Col[] = ['gold', 'pink', 'ochre'], nx = 3, ny = Math.round((y1 - y0) / ((t1 - t0) / nx)), dx = (t1 - t0) / nx, dy = (y1 - y0) / ny;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = t0 + (i + 0.5) * dx, y = y0 + (j + 0.5) * dy, u = j / ny; w.face([[x, y - dy / 2 + 0.02], [x + dx / 2 - 0.02, y], [x, y + dy / 2 - 0.02], [x - dx / 2 + 0.02, y]], [], 0.125, (j + i) % 4 === 3 ? 'greyBrick' : u < 0.34 ? 'pink' : c[(i + j) % 2 ? 0 : 2]); }
  };
  banner(f, 1.75, 6.35, 7.8, 18.3); banner(side, 1.3, 3.5, 9.6, 18.3);
  // the escape room behind the Damrak wall: gold letters, no shop front
  { const n = side.at(3.6, 0.07), m = side.at(4.6, 0.07); b.sign('SHERLOCKED', n[0], 2.8, n[1], 0.05, 'gold', 2.3, Math.atan2(-(m[1] - n[1]), m[0] - n[0])); }
  for (const y of [12.4, 15.9, 23.5]) anchor(side, S - 1.1, y);
  // Gijsbrecht van Aemstel (Lambertus Zijl) in his stone niche on the corner
  { const [cx, cz] = TOWER_CORNER, nx = -1, nz = 0.13, l = Math.hypot(nx, nz), q = new Front(b, [cx - nz / l * -1.15 + nx / l * -0.4, cz - 1.15 * 1], [cx + nz / l * -1.15 + nx / l * -0.4, cz + 1.15 * 1]), m = q.len / 2;
    q.box(m - 0.85, m + 0.85, 4.9, 6.1, -1.1, 0.3, 'stone'); q.box(m - 1.1, m + 1.1, 6.1, 11.2, -1.3, 0.05, 'stone'); q.slab([[m - 0.8, 11.2], [m + 0.8, 11.2], [m + 0.45, 12.3], [m - 0.45, 12.3]], -0.9, 0.12, 'stone');
    q.hood(round(m, 1.4, 6.1, 11.0), 'stone', 0.26, 0.4, 0, 0.05); for (const s of [-1, 1]) q.box(m + s * 0.83 - 0.13, m + s * 0.83 + 0.13, 6.1, 10.3, 0.05, 0.3, 'stone');
    q.put(new T.CylinderGeometry(0.36, 0.52, 2.5, 8).translate(m, 7.35, 0.22), 'stone'); q.put(new T.SphereGeometry(1, 8, 6).scale(0.55, 0.75, 0.36).translate(m, 8.95, 0.24), 'stone'); q.put(new T.SphereGeometry(0.27, 8, 6).translate(m, 9.95, 0.3), 'stone'); q.box(m - 0.09, m + 0.09, 6.5, 8.6, 0.55, 0.72, 'stone'); q.box(m - 0.3, m + 0.3, 8.35, 8.5, 0.5, 0.7, 'stone');
  }
}
const round2 = (t: number, w: number, y0: number, y1: number): P2[] => outline(round(t, w, y0, y1));
