/**
 * De Papegaai (Sint-Petrus-en-Pauluskerk), Kalverstraat 58 (G. Moele, 1848; front 1899). BAG 0363100012253747.
 *
 * A hidden church: the only street front is a 4.2 m neo-gothic stone entrance between two shops, with the parrot that gave it its name in
 * the left niche and Saint Joseph in the right one. Behind it a passage leads to the hall, seen only over the roofs. Plan: BAG; heights:
 * 3DBAG LoD2.2 (ground +1.33 m NAP). Front read from Gemeente Amsterdam panoramas (CC BY 4.0) TMX7316010203-001659_pano_0000_000187 and
 * _000188 (2020-04-21), b_20250120_0926_Track02_Sphere_00105 and recording_2025-06-30_05-16-46_01047.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, round, type Col, type Hole, type P2} from './masonry-front-kit';

const PASSAGE = 9.0, EAVE = 14.2, RIDGE = 18.4;

/** Pointed arch, counter-clockwise from its lower left; `g` grows it at the sides and head. */
const pointed = (t: number, w: number, y0: number, spring: number, y1: number, g = 0, n = 5): P2[] => {
  const h = w / 2 + g, top = y1 + g * 1.2, side = (s: number) => Array.from({length: n + 1}, (_, k) => { const u = k / n; return [t + s * h * (1 - u * u * 0.55 - u * 0.45), spring + (top - spring) * (1 - (1 - u) ** 1.7)] as P2; });
  return [[t - h, y0], [t + h, y0], ...side(1), ...side(-1).reverse().slice(1)];
};
const ellipse = (t: number, y: number, rx: number, ry: number, n = 14): P2[] => Array.from({length: n}, (_, k) => [t + rx * Math.cos(2 * Math.PI * k / n), y + ry * Math.sin(2 * Math.PI * k / n)] as P2);

export function buildDePapegaai(b: BuildingTools) {
  // the front reaches 0.38 m past the BAG corner, up to the neighbour's wall: Saint Joseph's niche stands on that pier
  const A: P2 = [25.45, 1.34], Z: P2 = [26.14, -2.77], f = new Front(b, A, [26.2, -3.14]), L = f.len, C = L / 2, G = 0.16;
  const eave = 8.55, apex = 9.45, coping = (t: number) => eave + (apex - eave) * Math.max(0, 1 - Math.abs(t - C) / 1.75) ** 1.25;
  const top = (t0: number, t1: number, dy = 0, n = 14): P2[] => Array.from({length: n + 1}, (_, k) => { const t = t0 + (t1 - t0) * k / n; return [t, coping(t) + dy]; });

  // --- the wall: brick at the shoulders, stone below and round the great window -------------------------------------------------------------
  const win: Hole = {t: C, w: 2.8, y0: 5.85, y1: 8.85, rise: 1.0}, door: Hole = {t: C, w: 2.8, y0: 0.05, y1: 2.86};
  const shoulders: P2[] = [[0, 5.85], [L, 5.85], ...top(0, L).reverse()];
  f.face(shoulders, [outline(win, 0.3)], G, 'brick'); f.rim(shoulders, -0.6, G, 'brick', false, (p, q) => p[1] < 5.9 && q[1] < 5.9);
  f.surround({...win, w: win.w, y0: 5.85}, 'stone', 0.3, 0.1, G); f.rim(outline(win), -0.12, G + 0.1, 'stone', true);
  // the lights in the entrance gable: a middle window between two quarter rounds, let into the wall behind the gable
  const sq: Hole = {t: C, w: 0.62, y0: 3.62, y1: 4.72};
  const quarter = (s: number, g: number): P2[] => { const p: P2[] = [[C + s * (0.45 - g), 3.62], [C + s * (1.0 + g), 3.62], ...Array.from({length: 6}, (_, k) => { const u = Math.PI / 2 * k / 5; return [C + s * (0.45 + (0.55 + g) * Math.cos(u)), 3.7 + (0.68 + g) * Math.sin(u)] as P2; }), [C + s * (0.45 - g), 4.38 + g]]; return s > 0 ? p : p.reverse(); };
  const lights = [outline(sq), quarter(-1, 0), quarter(1, 0)];
  f.face(rect(0, L, 0, 5.85), [outline(door), ...lights], G, 'stone'); f.rim(outline(door), G - 0.42, G, 'stone', true); f.rim(rect(0, L, 0, 5.85), -0.6, G, 'stone', false, (p, q) => p[1] === q[1]);
  for (const s of [-1, 1]) { const e = s < 0 ? 0 : L, i = C + s * 1.7; for (const y of [7.35, 5.85]) f.box(Math.min(e, i), Math.max(e, i), y, y + 0.34, G, G + 0.03, 'stone'); f.slab(ellipse(C + s * 1.68, 8.3, 0.26, 0.15), G, G + 0.07, 'stone', [ellipse(C + s * 1.68, 8.3, 0.17, 0.08)]); }
  // moulded coping with its cross flower
  { const n = 16, a = top(-0.06, L + 0.06, 0, n); for (let k = 0; k < n; k++) { const [p, q] = [a[k], a[k + 1]]; f.slab([[p[0], p[1] - 0.05], [q[0], q[1] - 0.05], [q[0], q[1] + 0.17], [p[0], p[1] + 0.17]], -0.3, G + 0.2, 'stone'); } }
  f.box(C - 0.09, C + 0.09, apex + 0.1, apex + 0.45, G - 0.1, G + 0.12, 'stone'); f.box(C - 0.3, C + 0.3, apex + 0.42, apex + 0.56, G - 0.1, G + 0.14, 'stone'); f.slab([[C - 0.13, apex + 0.56], [C + 0.13, apex + 0.56], [C, apex + 0.8]], G - 0.1, G + 0.12, 'stone');

  // --- the great window: leaded glass, stone mullions, tracery ---------------------------------------------------------------------------------
  const gz = -0.12, bar = 0.1, tr = 7.35, spring = win.y1 - 1.0, w4 = win.w / 4;
  f.face(outline(win), [], gz, 'glass');
  for (let i = 1; i < 4; i++) { const t = win.t - win.w / 2 + w4 * i, th = i === 2 ? bar * 1.7 : bar; f.box(t - th / 2, t + th / 2, win.y0, i === 2 ? spring + 0.42 : spring + 0.12, gz, i === 2 ? 0.2 : 0.06, 'stone'); }
  f.box(win.t - win.w / 2, win.t + win.w / 2, tr - 0.09, tr + 0.09, gz, 0.12, 'stone');
  // lead lines, two per light, and a coloured band across each light
  for (let i = 0; i < 4; i++) { const t0 = win.t - win.w / 2 + w4 * i + 0.07, t1 = t0 + w4 - 0.14; for (const y of [6.3, 6.85]) f.face(rect(t0, t1, y - 0.02, y + 0.02), [], gz + 0.02, 'dark'); f.face(ellipse((t0 + t1) / 2, 6.57, 0.13, 0.13, 8), [], gz + 0.025, 'gold'); }
  // cusped heads of the four lights, the two arches over the pairs, the oval between them
  for (let i = 0; i < 4; i++) { const t = win.t - win.w / 2 + w4 * (i + 0.5), h = round(t, w4 - 0.1, spring, i === 0 || i === 3 ? spring + 0.28 : spring + 0.36); f.hood({...h, rise: h.y1 - spring}, 'stone', 0.08, 0.16, 0, gz); }
  for (const s of [-1, 1]) f.hood({t: C + s * w4, w: w4 * 2 - 0.16, y0: 0, y1: spring + 0.62, rise: 0.62}, 'stone', 0.09, 0.2, 0, gz);
  f.slab(ellipse(C, spring + 0.66, 0.5, 0.24), gz, 0.1, 'stone', [ellipse(C, spring + 0.66, 0.39, 0.15)]);

  // --- string course and blind arcade on both sides of the gable ---------------------------------------------------------------------------------
  f.run([[G, 5.62], [G + 0.12, 5.62], [G + 0.26, 5.82], [G + 0.26, 5.92], [G, 6.0]], 0.38, L - 0.38, 'stone'); f.dentils(0.42, L - 0.42, 5.5, 5.62, 0.21, 0.55, 0.13, 'stone', G);
  for (const s of [-1, 1]) for (const [k, y0] of [[1.53, 3.5], [1.14, 4.1], [0.75, 4.8]] as const) {
    const t = C + s * k, a = pointed(t, 0.27, y0, 5.12, 5.42, 0), o = pointed(t, 0.27, y0, 5.12, 5.42, 0.055); f.face(o, [a], G + 0.07, 'stone'); f.rim(o, G, G + 0.07, 'stone'); f.face(a, [], G + 0.032, 'concrete');
  }

  // --- the entrance gable ---------------------------------------------------------------------------------------------------------------------------
  const gy = 3.42, gt = 5.95, gw = 1.72, tri = (d: number): P2[] => [[C - gw + d * 1.75, gy + d * 0.6], [C + gw - d * 1.75, gy + d * 0.6], [C, gt - d * 1.72]];
  f.slab(tri(0), G, G + 0.42, 'stone', [tri(0.17)]); const tz = G + 0.14;
  f.face(tri(0.12), lights, tz, 'concrete'); for (const l of lights) { f.face(l, [], G - 0.08, 'glass'); f.rim(l, G - 0.08, tz, 'stone', true); }
  f.surround(sq, 'stone', 0.09, 0.2, tz); f.slab([[C - 0.17, 4.02], [C, 3.84], [C + 0.17, 4.02], [C + 0.17, 4.4], [C - 0.17, 4.4]], tz + 0.035, tz + 0.07, 'gold'); f.face([[C - 0.11, 4.04], [C, 3.92], [C + 0.11, 4.04], [C + 0.11, 4.34], [C - 0.11, 4.34]], [], tz + 0.1, 'blue');
  { const a = pointed(C, 0.42, 4.84, 4.96, 5.22), o = pointed(C, 0.42, 4.84, 4.96, 5.22, 0.07); f.slab(o, tz, tz + 0.16, 'stone', [a]); }
  for (const s of [-1, 1]) {
    f.slab(quarter(s, 0.07), tz, tz + 0.14, 'stone', [quarter(s, 0)]);
    // crockets up the rake
    for (let i = 1; i < 6; i++) { const u = i / 6.4, t = C + s * gw * (1 - u), y = gy + (gt - gy) * u; f.put(new T.IcosahedronGeometry(0.085, 0).translate(t + s * 0.05, y + 0.07, G + 0.32), 'stone'); }
  }
  f.box(C - 0.1, C + 0.1, 5.9, 6.2, G, G + 0.4, 'stone'); f.put(new T.IcosahedronGeometry(0.19, 0).translate(C, 6.32, G + 0.24), 'stone'); f.put(new T.IcosahedronGeometry(0.13, 0).translate(C, 6.56, G + 0.24), 'stone');

  // --- hood over the doors, clustered jambs, the doors -----------------------------------------------------------------------------------------------
  f.run([[G, 2.98], [G + 0.2, 2.98], [G + 0.46, 3.24], [G + 0.46, 3.36], [G, 3.46]], C - 1.82, C + 1.82, 'stone');
  for (const s of [-1, 1]) {
    const e = C + s * 1.4, k: P2[] = [[e, 2.86], [e, 2.32], [e - s * 0.12, 2.36], [e - s * 0.2, 2.5], [e - s * 0.2, 2.62], [e - s * 0.33, 2.7], [e - s * 0.38, 2.86]];
    f.slab(s < 0 ? k : [...k].reverse(), -0.1, G + 0.04, 'stone');
    for (const [d, o] of [[0.1, 0.09], [0.24, 0.13]] as const) { f.column(e + s * d, G + o - 0.05, 0.42, 2.12, 0.065, 'stone', 7); }
    f.box(Math.min(e, e + s * 0.36), Math.max(e, e + s * 0.36), 2.12, 2.32, G, G + 0.2, 'stone'); f.box(Math.min(e, e + s * 0.36), Math.max(e, e + s * 0.36), 0, 0.42, G, G + 0.2, 'stone');
  }
  const dz = -0.2; f.face(outline(door), [], dz, 'bronze');
  for (let i = -6; i <= 6; i++) f.face(rect(C + i * 0.215 - (i ? 0.009 : 0.022), C + i * 0.215 + (i ? 0.009 : 0.022), 0.06, 2.84), [], dz + 0.03, 'dark');
  for (const s of [-1, 1]) for (const y of [0.42, 1.35, 2.3]) {
    // wrought hinge: a strap that ends in curls
    f.box(Math.min(C + s * 1.38, C + s * 0.28), Math.max(C + s * 1.38, C + s * 0.28), y - 0.028, y + 0.028, dz, dz + 0.05, 'dark');
    for (const [t, d] of [[1.05, 1], [0.72, 1], [0.42, 1], [1.05, -1], [0.72, -1], [0.42, -1]] as const) { const q: P2[] = [[C + s * t - 0.03, y], [C + s * t + 0.03, y], [C + s * (t - 0.1) + 0.03, y + d * 0.17], [C + s * (t - 0.1) - 0.03, y + d * 0.17]]; f.slab(d > 0 ? q : q.reverse(), dz, dz + 0.04, 'dark'); }
  }
  f.box(C + 0.07, C + 0.13, 1.0, 1.2, dz, dz + 0.09, 'gold');

  // --- the niches ---------------------------------------------------------------------------------------------------------------------------------------
  const niche = (t: number, w: number, y0: number, y1: number, o: number) => {
    f.box(t - w / 2, t + w / 2, y0 - 0.16, y0, G, G + o, 'stone'); f.slab([[t - w * 0.32, y0 - 0.42], [t + w * 0.32, y0 - 0.42], [t + w * 0.46, y0 - 0.16], [t - w * 0.46, y0 - 0.16]], G, G + o * 0.7, 'stone');
    const a = pointed(t, w * 0.68, y0, y1 - 0.35, y1), r: P2[] = [[t - w / 2, y0], [t + w / 2, y0], [t + w / 2, y1 - 0.1], [t, y1 + 0.42], [t - w / 2, y1 - 0.1]];
    f.face(a, [], G + 0.035, 'concrete'); f.slab(r, G, G + o * 0.55, 'stone', [a]);
  };
  const lt = 0.27, rt = L - 0.28;
  niche(lt, 0.5, 3.5, 4.75, 0.3); niche(rt, 0.52, 3.4, 5.35, 0.36);
  f.box(rt - 0.09, rt + 0.09, 5.6, 6.35, G, G + 0.22, 'stone'); f.slab([[rt - 0.13, 6.35], [rt + 0.13, 6.35], [rt, 6.75]], G, G + 0.22, 'stone');
  // the parrot on its perch
  f.box(lt - 0.05, lt + 0.05, 3.5, 3.78, G + 0.06, G + 0.16, 'stone'); f.put(new T.SphereGeometry(1, 8, 6).scale(0.115, 0.24, 0.12).rotateX(-0.2).translate(lt, 4.02, G + 0.14), 'green'); f.put(new T.SphereGeometry(0.095, 8, 6).translate(lt, 4.3, G + 0.17), 'green');
  f.put(new T.ConeGeometry(0.045, 0.12, 5).rotateX(2.3).translate(lt, 4.27, G + 0.28), 'gold'); f.put(new T.ConeGeometry(0.06, 0.34, 5).rotateX(Math.PI).translate(lt, 3.72, G + 0.1), 'green');
  // Saint Joseph: robe, shoulders, arms with the child's cloth, head
  f.put(new T.CylinderGeometry(0.125, 0.17, 0.95, 9).translate(rt, 3.88, G + 0.17), 'white'); f.put(new T.SphereGeometry(1, 9, 6).scale(0.165, 0.2, 0.12).translate(rt, 4.38, G + 0.17), 'white'); f.put(new T.SphereGeometry(0.095, 8, 6).translate(rt, 4.68, G + 0.18), 'white');
  f.box(rt - 0.14, rt + 0.1, 4.2, 4.3, G + 0.2, G + 0.32, 'white'); f.slab([[rt - 0.13, 3.45], [rt - 0.05, 3.45], [rt + 0.02, 4.2], [rt - 0.1, 4.2]], G + 0.2, G + 0.32, 'white');
  for (const t of [lt, rt]) f.box(t - 0.16, t + 0.16, 0, 0.5, G, G + 0.1, 'concrete');

  // --- the passage and the hidden hall ---------------------------------------------------------------------------------------------------------------------
  const wallOf = (r: P2[], y: number, c: Col, skip: number[] = [], y0 = 0) => r.forEach((p, i) => { if (skip.includes(i)) return; const w = new Front(b, p, r[(i + 1) % r.length]); w.face(rect(0, w.len, y0, y), [], 0, c); });
  const p1: P2 = [16.98, -0.29], p2: P2 = [16.2, 3.63], sunk = (q: P2): P2 => [q[0] - 0.55, q[1]];
  const pass: P2[] = [sunk(A), sunk(Z), p1, p2]; wallOf(pass, 8.4, 'brick', [0, 2]); roof(b, pass.map(([x, z]) => [x, 8.4, z]), 'slate');
  const back = new Front(b, sunk(Z), sunk(A)); back.face(rect(0, back.len, 5, 8.5), [], 0, 'brick');
  // hall: three aisles under one slate roof, ridge along the building
  const E1: P2 = [13.17, -9.45], W1: P2 = [-16.0, -0.75], W2: P2 = [-11.3, 14.9], E2: P2 = [17.4, 3.95], hall: P2[] = [E1, W1, W2, E2];
  const mid = (p: P2, q: P2, u = 0.5): P2 => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u], re = mid(E1, E2), rw = mid(W1, W2), hipE = mid(re, rw, 0.12), hipW = mid(rw, re, 0.18);
  wallOf(hall, EAVE, 'brick');
  const at = (p: P2, y: number): [number, number, number] => [p[0], y, p[1]];
  roof(b, [at(E1, EAVE), at(hipE, RIDGE), at(hipW, RIDGE), at(W1, EAVE)], 'slate'); roof(b, [at(E2, EAVE), at(hipE, RIDGE), at(hipW, RIDGE), at(W2, EAVE)], 'slate'); roof(b, [at(hipE, RIDGE), at(E1, EAVE), at(E2, EAVE)], 'slate'); roof(b, [at(hipW, RIDGE), at(W1, EAVE), at(W2, EAVE)], 'slate');
  for (const [p, q] of [[E1, W1], [W2, E2]] as const) { const w = new Front(b, p, q); w.run([[0, EAVE - 0.35], [0.12, EAVE - 0.35], [0.3, EAVE - 0.08], [0.3, EAVE + 0.02], [0, EAVE + 0.02]], 0, w.len, 'stone'); }
  // low sacristy buildings at the west end
  const west: P2[] = [[-13.0, -2.0], [-22.47, 1.49], [-20.65, 6.84], [-22.0, 11.5], [-18.78, 14.89], [-11.5, 12.2]]; wallOf(west, 13.4, 'brick'); roof(b, west.map(([x, z]) => [x, 13.4, z]), 'slate');
  // three lower back wings, seen only over the roofs (3DBAG: 7.7, 9 and 11.9 m)
  const wing = (r: P2[], y: number) => { wallOf(r, y, 'brick'); roof(b, r.map(([x, z]) => [x, y, z]), 'slate'); };
  wing([[-5.3, -1.4], [-8.0, -9.0], [-13.4, -6.97], [-11.4, -1.0]], 7.7);
  wing([[-21.0, 13.3], [-18.6, 14.7], [-16.8, 19.9], [-12.0, 18.0], [-13.6, 12.3]], 9.0);
  wing([[-13.0, 14.6], [-12.0, 18.0], [-4.4, 14.9], [-5.3, 11.6], [-12.0, 12.0]], 11.9);
}
