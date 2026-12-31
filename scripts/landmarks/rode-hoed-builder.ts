/**
 * De Rode Hoed, Keizersgracht 102-104 (hidden Remonstrant church of 1630 behind three canal fronts; BAG 0363100012167695).
 *
 * Three fronts of their own: on the left a brick bell gable with segment-arched windows and white bands, in the middle the tall
 * nineteenth-century church front with two round doors, the white name board and two great round-headed windows, on the right a plain
 * house with a white cornice over a wide wooden shopfront. The church itself lies behind, inside the block. Outline: BAG. Roofs: 3DBAG
 * LoD2.2 (ground +0.75 m NAP; bell gable ridge 12.8 m, middle 15.3 m, right 14.4 m, church 16.7 m). Fronts measured on rectified Gemeente
 * Amsterdam panoramas (CC BY 4.0): TMX7316010203-001979_pano_0001_000505 (2021), TMX7316010203-002980_pano_0000_000043 (2023) and
 * TMX7316010203-002538_pano_0000_002881 (2022). The back fronts are not visible from any public place; their windows are inferred.
 *
 * Native metres from the anchor on the canal front, x along the front, z toward the canal; the building lies at negative z.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, round, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';

const X0 = -9.09, X1 = 9.01, A = 5.92, B = 12.72, L = X1 - X0;

export function buildRodeHoed(b: BuildingTools) {
  const f = new Front(b, [X0, 0.01], [X1, 0.01]);

  /** White box frame in the hole, glass and thin dark sash bars behind it. */
  const window = (w: Front, h: Hole, lights: number, transoms: number[], o: {edge?: number; frame?: Col; bar?: Col; depth?: number; sill?: boolean; thin?: number} = {}) => {
    const {edge = 0.1, frame = 'frame', bar = 'dark', depth = 0.24, sill = true, thin = 0.05} = o;
    const arc = h.rise ?? 0, inner: Hole = {...h, w: h.w - 2 * edge, y0: h.y0 + edge, y1: h.y1 - edge, rise: arc ? arc - (arc >= h.w / 2 - 1e-6 ? edge : 0) : 0};
    w.face(outline(h), [outline(inner)], -0.06, frame); w.rim(outline(inner), -depth, -0.06, frame, true);
    w.glaze(inner, {frame: bar, lights, transoms, depth, bar: thin});
    if (sill) w.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.14, h.y0, 0, 0.1, 'stone');
  };
  /** Forged wall anchor or its round boss. */
  const anchor = (t: number, y: number) => { f.box(t - 0.035, t + 0.035, y - 0.42, y + 0.42, 0, 0.07, 'copper'); f.box(t - 0.12, t + 0.12, y + 0.2, y + 0.28, 0, 0.07, 'copper'); f.box(t - 0.1, t + 0.1, y - 0.3, y - 0.22, 0, 0.07, 'copper'); };
  const boss = (t: number, y: number) => { f.put(new T.CylinderGeometry(0.11, 0.11, 0.08, 8).rotateX(Math.PI / 2).translate(t, y, 0.04), 'copper'); };

  // --- left: the bell gable -----------------------------------------------------------------------------------------------------------------
  const M = 2.86, half: P2[] = [[2.96, 9.15], [2.72, 9.3], [2.2, 9.72], [1.82, 10.3], [1.55, 10.95], [1.36, 11.65], [1.24, 12.2], [1.05, 12.8], [0.75, 13.2], [0.4, 13.42], [0, 13.5]];
  const crown: P2[] = [...half.map(([d, y]) => [Math.min(A, M + d), y] as P2), ...half.slice(0, -1).reverse().map(([d, y]) => [Math.max(0, M - d), y] as P2)];
  const bell: P2[] = [[0, 0], [A, 0], ...crown];
  const g1: Hole[] = [{t: 0.88, w: 1.4, y0: 1.75, y1: 4.55}, {t: 2.84, w: 1.4, y0: 1.75, y1: 4.55}], cellar: Hole[] = [{t: 0.88, w: 1.4, y0: 0.2, y1: 1.05}, {t: 2.84, w: 1.4, y0: 0.2, y1: 1.05}];
  const door: Hole = {t: 4.8, w: 1.42, y0: 0.6, y1: 4.6}, c3 = [0.95, 2.86, 4.77];
  const f1: Hole[] = c3.map(t => ({t, w: 1.36, y0: 5.78, y1: 7.62})), blinds: Hole[] = c3.map(t => ({t, w: 1.3, y0: 7.86, y1: 8.36, rise: 0.46, seg: 8}));
  const attic: Hole[] = [{t: 1.5, w: 0.8, y0: 8.9, y1: 10.05}, {t: M, w: 1.4, y0: 8.9, y1: 10.05}, {t: 4.22, w: 0.8, y0: 8.9, y1: 10.05}], top: Hole = {t: M, w: 0.86, y0: 10.95, y1: 11.95};
  f.wall(bell, [...g1, ...cellar, door, ...f1, ...blinds, ...attic, top], 'brick');
  f.rim(bell, -0.36, 0, 'brick', false, (p, q) => p[1] < 9 || q[1] < 9);
  f.tris(T.ShapeUtils.triangulateShape(crown.map(p => new T.Vector2(...p)), []).flatMap(k => [...k].reverse().map(i => [crown[i][0], crown[i][1], -0.36] as [number, number, number])), 'brick');
  // stone edge along the curve
  for (let i = 1; i < crown.length; i++) { const [p, q] = [crown[i - 1], crown[i]], d = Math.hypot(q[0] - p[0], q[1] - p[1]), n: P2 = [(q[1] - p[1]) / d * 0.1, -(q[0] - p[0]) / d * 0.1]; f.prism([p, [p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]], q], -0.4, 0.07, 'concrete'); }
  g1.forEach(h => window(f, h, 2, [3.55], {edge: 0.06, frame: 'copper', bar: 'dark'}));
  cellar.forEach(h => window(f, h, 4, [], {edge: 0.05, frame: 'copper', bar: 'copper', sill: false}));
  f.band(0, 4.0, 1.42, 1.62, 0.06, 'concrete'); f.band(0, 4.0, 0, 0.14, 0.08, 'concrete');
  // front door: fanlight with its oval, panelled leaf, three stone steps
  f.face(outline(door), [rect(4.22, 5.38, 0.64, 3.2), rect(4.17, 5.43, 3.46, 4.52)], -0.06, 'frame');
  for (const r of [rect(4.22, 5.38, 0.64, 3.2), rect(4.17, 5.43, 3.46, 4.52)]) f.rim(r, -0.24, -0.06, 'frame', true);
  f.patch(4.22, 5.38, 0.64, 3.2, -0.24, 'green'); for (const [y0, y1] of [[0.8, 1.5], [1.7, 3.0]]) f.box(4.42, 5.18, y0, y1, -0.24, -0.18, 'green');
  f.patch(4.17, 5.43, 3.46, 4.52, -0.24, 'glass');
  { const e = (r: number, s: number): P2[] => Array.from({length: 14}, (_, k) => [4.8 + r * s * Math.cos(k * Math.PI / 7), 3.99 + r * Math.sin(k * Math.PI / 7)] as P2); f.face(e(0.36, 1.25), [e(0.3, 1.27)], -0.17, 'frame'); for (const s of [-1, 1]) f.patch(4.8 + s * 0.53 - 0.09, 4.8 + s * 0.53 + 0.09, 3.96, 4.02, -0.17, 'frame'); }
  for (let i = 0; i < 3; i++) f.box(4.05, 5.6, i * 0.2, (i + 1) * 0.2 - (i === 2 ? 0.02 : 0), 0, 0.95 - i * 0.28, 'concrete');
  for (const t of [4.08, 5.57]) { f.box(t - 0.02, t + 0.02, 0.2, 1.35, 0.55, 0.59, 'copper'); f.box(t - 0.02, t + 0.02, 1.35, 1.4, 0, 0.6, 'copper'); }
  f.run([[0, 4.72], [0.08, 4.72], [0.1, 4.88], [0.26, 5.0], [0.26, 5.12], [0, 5.18]], 0, A, 'stone');
  for (const t of [1.86, 3.84]) f.box(t - 0.1, t + 0.1, 4.5, 4.72, 0, 0.1, 'stone');
  // the red hat on its white stone
  f.box(M - 0.26, M + 0.26, 5.2, 5.66, 0, 0.07, 'stone'); f.slab([[M - 0.17, 5.32], [M + 0.17, 5.32], [M + 0.17, 5.37], [M + 0.1, 5.39], [M + 0.08, 5.56], [M - 0.08, 5.56], [M - 0.1, 5.39], [M - 0.17, 5.37]], 0.07, 0.12, 'red');
  f1.forEach(h => window(f, h, 2, [7.0], {edge: 0.12}));
  // white bands between the windows, and the blind arches with their keystones
  const gaps: P2[] = [[0, 0.27], [1.63, 2.18], [3.54, 4.09], [5.45, A]];
  for (const [t0, t1] of gaps) { for (const [y0, y1] of [[5.78, 5.98], [6.82, 7.0]]) f.band(t0, t1, y0, y1, 0.05, 'stone'); }
  f.band(0, A, 7.62, 7.86, 0.07, 'stone');
  for (const h of blinds) { f.blind(h, 'brick', 0.12); f.slab([[h.t - 0.2, 8.3], [h.t + 0.2, 8.3], [h.t + 0.29, 8.72], [h.t - 0.29, 8.72]], 0, 0.08, 'stone'); }
  for (const t of [1.905, 3.815, 5.7]) { anchor(t, 8.3); anchor(t, 6.4); }
  attic.forEach((h, i) => window(f, h, i === 1 ? 2 : 1, [9.62], {edge: 0.1})); window(f, top, 1, [], {edge: 0.09});
  f.box(M - 0.09, M + 0.09, 12.5, 12.75, 0, 0.14, 'stone');

  // --- middle: the church front -------------------------------------------------------------------------------------------------------------
  const mid = (A + B) / 2 - 0.04, d2 = 1.5, bays = [mid - d2 - 0.02, mid + d2 + 0.02], W = 2.24, rake = (t: number) => 15.25 - Math.abs(t - mid) * 0.52;
  const portals = bays.map(t => round(t, W, 0.12, 3.68)), low: Hole[] = bays.map(t => ({t, w: W, y0: 4.62, y1: 7.45})), high = bays.map(t => round(t, W, 8.82, 12.08));
  const steps = [-1, 1].flatMap(s => [0.78, 1.58, 2.36].map(d => { const t = mid + s * d, y = rake(t) - 0.62; return round(t, 0.38, y - 0.62, y); }));
  const front: P2[] = [[A, 0], [B, 0], [B, rake(B)], [mid, rake(mid)], [A, rake(A)]];
  f.wall(front, [...portals, ...low, ...high, ...steps], 'greyBrick');
  f.tris([[B, 12.3, -0.36], [A, 12.3, -0.36], [A, rake(A), -0.36], [B, 12.3, -0.36], [A, rake(A), -0.36], [mid, rake(mid), -0.36], [B, 12.3, -0.36], [mid, rake(mid), -0.36], [B, rake(B), -0.36]], 'greyBrick');
  steps.forEach(h => { f.blind(h, 'greyBrick', 0.18); f.box(h.t - 0.25, h.t + 0.25, h.y0 - 0.1, h.y0, 0, 0.08, 'stone'); f.hood(h, 'brick', 0.09, 0.05); });
  for (const s of [-1, 1]) for (const d of [1.18, 1.98]) { const t = mid + s * d, y = rake(t) - 0.62; f.box(t - 0.14, t + 0.14, y - 0.02, y + 0.12, 0, 0.09, 'stone'); }
  const piers: P2[] = [[A + 0.02, bays[0] - W / 2 - 0.12], [bays[0] + W / 2 + 0.12, bays[1] - W / 2 - 0.12], [bays[1] + W / 2 + 0.12, B - 0.02]];
  for (const [i, [t0, t1]] of piers.entries()) {
    const P = 0.14, m = (t0 + t1) / 2, cap = i === 1 ? 15.95 : 14.35, c0 = i === 0 ? t0 : i === 1 ? m - 0.3 : t1 - 0.62, c1 = i === 0 ? t0 + 0.62 : i === 1 ? m + 0.3 : t1;
    f.box(t0, t1, 0, 11.5, 0, P, 'greyBrick'); f.box(t0 - 0.02, t1 + 0.02, 0, 0.35, 0, P + 0.06, 'concrete');
    f.box(t0 - 0.03, t1 + 0.03, 4.36, 4.54, 0, P + 0.12, 'stone');
    f.box(t0 - 0.04, t1 + 0.04, 7.52, 8.62, 0, P + 0.06, 'stone'); f.box(t0 - 0.1, t1 + 0.1, 8.62, 8.8, 0, P + 0.18, 'stone');
    if (i === 1) f.box(m - 0.24, m + 0.24, 7.12, 7.52, 0, P + 0.12, 'stone');
    // white impost on its bracket, then the slender pier up through the gable
    f.box(c0 - 0.06, c1 + 0.06, 12.0, 12.2, 0, P + 0.24, 'stone'); f.box(c0, c1, 11.72, 12.0, 0, P + 0.16, 'stone'); f.box(c0 + 0.1, c1 - 0.1, 11.4, 11.72, 0, P + 0.08, 'stone');
    f.box(c0 + 0.04, c1 - 0.04, 12.2, cap, 0, P + 0.06, 'greyBrick'); f.prism(rect(c0 + 0.04, c1 - 0.04, 12.6, cap), -0.4, 0.02, 'greyBrick'); f.prism(rect(c0 - 0.03, c1 + 0.03, cap, cap + 0.2), -0.46, P + 0.14, 'concrete');
  }
  for (const s of [-1, 1]) { const e = s < 0 ? A : B, r: P2[] = [[mid, rake(mid)], [e, rake(e)], [e, rake(e) + 0.17], [mid, rake(mid) + 0.17]]; f.prism(s < 0 ? [...r].reverse() : r, -0.42, 0.13, 'stone'); }
  bays.forEach((t, i) => {
    const p = portals[i], h = high[i];
    f.band(t - W / 2 - 0.12, t + W / 2 + 0.12, 4.36, 4.54, 0.12, 'stone');
    f.band(t - W / 2 - 0.12, t + W / 2 + 0.12, 7.56, 8.62, 0.06, 'stone'); f.band(t - W / 2 - 0.12, t + W / 2 + 0.12, 8.62, 8.76, 0.16, 'stone');
    strokeLetters(f, i ? 'Hoed' : 'Rode', t, 8.09, 0.12, 0.6, 'red', 1.8, 0.1);
    window(f, low[i], 4, [5.55, 6.5], {edge: 0.07, thin: 0.06, sill: false});
    window(f, h, 4, [9.75, 10.86], {edge: 0.07, thin: 0.06, sill: false});
    // intersecting tracery in the head
    for (const k of [-0.5, 0.5]) { const a = round(t + k * 1.04, 1.0, 10.8, 11.42); f.hood({...a, y1: 11.4}, 'dark', 0.05, 0.02, 0, -0.18); }
    f.hood(h, 'stone', 0.16, 0.1, 0.14); f.keystone(h, 'stone', 0.3, 0.1, 0.42, 0.16);
    f.hood(p, 'brick', 0.26, 0.05); f.box(t - 0.11, t + 0.11, 3.92, 4.22, 0, 0.1, 'stone');
    // double doors: arched frame, glazed heads, two panels a leaf
    f.face(outline(p), [], -0.42, 'green'); f.rim(outline(p), -0.42, -0.24, 'greyBrick', true);
    const q = round(t, W - 0.24, 0.2, 3.56); f.face(outline(p), [outline(q)], -0.3, 'green'); f.rim(outline(q), -0.42, -0.3, 'green', true);
    for (const s of [-1, 1]) {
      const quarter: P2[] = [[0.12, 2.42], [0.86, 2.42], ...Array.from({length: 6}, (_, k) => { const a = 0.05 + k * 0.265; return [0.84 * Math.cos(a), 2.52 + 0.84 * Math.sin(a)] as P2; }).filter(v => v[0] > 0.12), [0.12, 3.34]];
      const ring = quarter.map(([u, v]) => [t + s * u, v] as P2); f.face(s > 0 ? ring : [...ring].reverse(), [], -0.36, 'glass');
      for (const [y0, y1] of [[0.25, 1.05], [1.2, 2.2]]) f.box(Math.min(t + s * 0.14, t + s * 0.88), Math.max(t + s * 0.14, t + s * 0.88), y0, y1, -0.42, -0.36, 'green');
    }
    f.box(t - W / 2 - 0.1, t + W / 2 + 0.1, 0, 0.12, 0, 0.16, 'concrete');
    f.box(t - 0.05, t + 0.05, 0.12, 3.5, -0.42, -0.28, 'green'); f.box(t - W / 2, t + W / 2, 2.24, 2.36, -0.42, -0.27, 'green');
  });
  // globe lamps on the piers
  for (const [t0, t1] of piers) { const t = (t0 + t1) / 2; f.box(t - 0.03, t + 0.03, 2.6, 2.68, 0.14, 0.42, 'copper'); f.box(t - 0.03, t + 0.03, 1.7, 2.66, 0.14, 0.2, 'copper'); f.put(new T.IcosahedronGeometry(0.21, 1).translate(t, 2.84, 0.4), 'stone'); }

  // --- right: the plain house over a wooden shopfront -------------------------------------------------------------------------------------------
  const cs = [13.62, 15.33, 17.03], r1: Hole[] = cs.map(t => ({t, w: 1.12, y0: 4.32, y1: 6.68})), r2: Hole[] = cs.map(t => ({t, w: 1.12, y0: 7.5, y1: 9.76}));
  const t3: Hole[] = [{t: 14.25, w: 0.84, y0: 10.7, y1: 11.86}, {t: 15.33, w: 1.2, y0: 10.2, y1: 11.86}, {t: 16.41, w: 0.84, y0: 10.7, y1: 11.86}];
  const shop: Hole = {t: (B + L) / 2 + 0.02, w: L - B - 0.24, y0: 0.1, y1: 3.66}, s0 = shop.t - shop.w / 2, s1 = shop.t + shop.w / 2;
  const EV = 13.62;
  f.wall(rect(B, L, 0, EV), [shop, ...r1, ...r2, ...t3], 'brick');
  r1.forEach(h => window(f, h, 2, [5.62, 4.95], {edge: 0.1})); r2.forEach(h => window(f, h, 2, [8.9, 8.2], {edge: 0.1})); t3.forEach(h => window(f, h, 2, [], {edge: 0.11}));
  for (const t of [B + 0.24, 14.47, 16.18, L - 0.16]) { boss(t, 9.98); boss(t, 6.95); }
  f.band(B, L, 12.12, 12.82, 0.07, 'stone'); f.run([[0, 12.82], [0.14, 12.82], [0.2, 13.05], [0.42, 13.22], [0.5, 13.45], [0.5, EV], [0, EV]], B - 0.02, L, 'stone');
  // shopfront: wide posts, a glazed door with its light, the big window
  const post = 0.32, m0 = 14.62, m1 = 14.98, wd = [s0 + post, m0] as const, ww = [m1, s1 - post] as const, sh: P2[][] = [rect(wd[0], wd[0] + 0.98, 0.2, 3.3), rect(wd[0] + 1.08, wd[1], 0.75, 3.3), rect(ww[0], ww[1], 0.75, 3.3)];
  f.face(rect(s0, s1, 0.1, 3.66), sh, -0.05, 'frame'); sh.forEach(r => f.rim(r, -0.26, -0.05, 'frame', true));
  for (const [i, r] of sh.entries()) { const [[a, y0], [c], [, y1]] = r; f.glaze({t: (a + c) / 2, w: c - a, y0, y1}, {frame: 'copper', bar: 0.07, lights: i === 2 ? 2 : 1, transoms: [2.55], depth: 0.26}); }
  { const a = wd[0]; f.box(a + 0.07, a + 0.91, 0.2, 0.95, -0.26, -0.2, 'green'); }
  f.box(s0 + 0.02, s1 - 0.02, 0, 0.07, 0, 0.12, 'concrete'); f.box(wd[0] + 1.04, wd[1] + 0.04, 0.1, 0.62, -0.05, 0.02, 'stone'); f.box(ww[0] - 0.04, ww[1] + 0.04, 0.1, 0.62, -0.05, 0.02, 'stone');
  f.run([[0, 3.62], [0.12, 3.62], [0.3, 3.78], [0.3, 3.88], [0, 3.94]], B + 0.02, L, 'stone');

  // --- the volumes behind ---------------------------------------------------------------------------------------------------------------------
  /** One plain side: a ring of (t, y), an upright rectangle, or a rectangle under a gable. */
  const side = (p: P2, q: P2, ring: P2[], c: Col = 'brick') => new Front(b, p, q).face(ring, [], 0, c);
  const wall = (p: P2, q: P2, y1: number, y0 = 0, c: Col = 'brick') => { const w = new Front(b, p, q); w.face(rect(0, w.len, y0, y1), [], 0, c); };
  const gab = (p: P2, q: P2, eave: number, top0: number, at: number, y0 = 0, c: Col = 'brick') => { const w = new Front(b, p, q); w.face([[0, y0], [w.len, y0], [w.len, eave], [at, top0], [0, eave]], [], 0, c); };
  const flat = (x0: number, x1: number, z0: number, z1: number, y: number) => roof(b, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], 'slate');
  const xa = X0 + A, xb = X0 + B, zf = -0.3;
  // left house: saddle roof under the bell gable, gutter 8.6 m
  { const z1 = -12.05, r = X0 + M; wall([X0, z1], [X0, 0.01], 8.6); wall([xa, 0.01], [xa, z1], 8.6); gab([xa, z1], [X0, z1], 8.6, 12.75, xa - r);
    roof(b, [[X0, 8.6, zf], [r, 12.75, zf], [r, 12.75, z1], [X0, 8.6, z1]], 'ochre'); roof(b, [[xa, 8.6, zf], [r, 12.75, zf], [r, 12.75, z1], [xa, 8.6, z1]], 'ochre'); }
  // middle: saddle roof back to the church
  { const z1 = -26.1, r = X0 + mid, e = 12.35; wall([xa, z1], [xa, 0.01], e, 0, 'greyBrick'); wall([xb, 0.01], [xb, z1], e, 0, 'greyBrick'); gab([xb, z1], [xa, z1], e, 14.95, xb - r, 0, 'greyBrick');
    for (const s of [xa, xb]) roof(b, [[s, e, zf], [r, 14.95, zf], [r, 14.95, z1], [s, e, z1]], 'slate'); }
  // right: hipped behind the cornice
  { const z1 = -12.25, r = 6.4, y = 13.0, k = 14.4; wall([X1, 0.01], [X1, z1], EV); wall([X1, z1], [xb, z1], y); wall([xb, z1], [xb, 0.01], EV);
    flat(xb, X1, z1, 0, y); roof(b, [[xb, y, -0.4], [X1, y, -0.4], [r, k, -3.4]], 'slate'); roof(b, [[xb, y, -0.4], [r, k, -3.4], [r, k, z1], [xb, y, z1]], 'slate'); roof(b, [[X1, y, -0.4], [r, k, -3.4], [r, k, z1], [X1, y, z1]], 'slate'); gab([X1, z1], [xb, z1], y, k, X1 - r, y - 0.02);
    for (const [p, q] of [[[xb, -0.4], [X1, -0.4]]] as [P2, P2][]) { const w = new Front(b, q, p); w.face(rect(0, w.len, y, EV), [], 0, 'brick'); } roof(b, [[xb, EV, 0], [X1, EV, 0], [X1, EV, -0.4], [xb, EV, -0.4]], 'concrete'); }
  const stack = (x: number, z: number, w: number, d: number, y0: number, y1: number, c: Col = 'brick') => { for (const [p, q] of [[[x - w / 2, z + d / 2], [x + w / 2, z + d / 2]], [[x + w / 2, z + d / 2], [x + w / 2, z - d / 2]], [[x + w / 2, z - d / 2], [x - w / 2, z - d / 2]], [[x - w / 2, z - d / 2], [x - w / 2, z + d / 2]]] as [P2, P2][]) wall(p, q, y1, y0, c); b.box(x, y1, z, w + 0.16, 0.18, d + 0.16, 'concrete'); b.box(x - w * 0.2, y1 + 0.18, z, 0.22, 0.3, 0.22, 'ochre'); };
  stack(X0 + 0.55, -2.1, 0.75, 1.0, 8.4, 15.1); stack(7.0, -4.6, 0.75, 1.1, 13.4, 15.5); stack(8.3, -4.6, 0.7, 0.9, 12.8, 15.9);
  // right annex along the court
  { const y = 9.6; wall([7.2, -12.25], [7.2, -16.54], y); flat(xb, 7.2, -16.54, -12.25, y); wall([X1, -16.54], [X1, -22.76], 7); wall([X1, -22.76], [xb, -22.76], 7); wall([7.2, -16.54], [X1, -16.54], y); wall([xb, -16.54], [X1, -16.54], 10.6, y);
    new Front(b, [X1, -16.54], [X1, -20.9]).face([[0, 6.98], [4.36, 6.98], [1.06, 11.9], [0, 10.6]], [], 0, 'brick'); roof(b, [[xb, 10.6, -16.54], [X1, 10.6, -16.54], [X1, 11.9, -17.6], [xb, 11.9, -17.6]], 'ochre'); roof(b, [[xb, 11.9, -17.6], [X1, 11.9, -17.6], [X1, 7, -20.9], [xb, 7, -20.9]], 'ochre'); flat(xb, X1, -22.76, -20.9, 7);
    wall([7, -22.76], [7, -28.9], 10); wall([7, -28.9], [xb, -28.9], 10); wall([xb, -22.76], [7, -22.76], 10, 6.9); flat(xb, 7, -28.9, -22.76, 10); wall([7, -28.9], [6.95, -31.5], 2.65); wall([6.95, -31.5], [3.65, -31.5], 2.65); flat(3.65, 7, -31.5, -28.9, 2.65); }
  // left back buildings
  { wall([-7.58, -20], [-7.58, -13.37], 5.5); wall([-7.58, -13.37], [-5.55, -13.37], 5.5); wall([-5.55, -13.37], [-5.55, -12.05], 5.5); wall([xa, -20], [-7.58, -20], 5.5); flat(-7.58, xa, -20, -13.37, 5.5); flat(-5.55, xa, -13.37, -12.05, 5.5);
    wall([-9.16, -22.6], [-9.16, -21.5], 3); wall([-9.16, -21.5], [-7.58, -21.5], 3); wall([-7.58, -21.5], [-7.58, -20], 3); flat(-9.16, xa, -22.6, -21.5, 3); flat(-7.58, xa, -21.5, -20, 3); }
  // the church: a high tiled ridge across, lean-to toward the front, round-headed windows between the buttresses
  { const x0 = -17.1, x1 = 3.65, z0 = -22.6, z1 = -42.6, h0 = 7.8, h = 11.8, ridge = 16.7, zr = -34.05;
    const cx = [1.82, -1.54, -4.8, -8.18, -11.57, -14.82], back = new Front(b, [x1, z1], [x0, z1]), holes = cx.map(x => round(x1 - x, 1.5, 4.4, 9.5));
    back.wall(rect(0, back.len, 0, 10.8), holes, 'brick', 0, 0.3); holes.forEach(o => { back.glaze(o, {frame: 'frame', lights: 3, transoms: [5.7, 7.1, 8.6], depth: 0.3}); back.surround(o, 'stone', 0.14, 0.05); });
    for (const x of [3.6, 0.03, -3.12, -6.48, -9.89, -13.25, -16.4]) { const t = x1 - x; back.box(Math.max(0, t - 0.44), Math.min(back.len, t + 0.44), 0, 9.4, 0, 0.86, 'brick'); back.quad([Math.max(0, t - 0.44), 9.4, 0.86], [Math.min(back.len, t + 0.44), 9.4, 0.86], [Math.min(back.len, t + 0.44), 10.3, 0], [Math.max(0, t - 0.44), 10.3, 0], 'concrete'); }
    side([x0, z1], [x0, z0], [[0, 0], [20, 0], [20, h0], [16.55, h], [12.1, h], [8.55, ridge], [5.1, h], [0.75, h], [0, 10.8]]);
    side([x1, -26.1], [x1, z1], [[0, 0], [16.5, 0], [16.5, 10.8], [15.75, h], [11.4, h], [7.95, ridge], [4.4, h], [0, h]]);
    wall([x0, z0], [xa, z0], h0); wall([xb, -26.1], [x1, -26.1], h);
    roof(b, [[x0, h0, z0], [xa, h0, z0], [xa, h, -26.1], [x0, h, -26.1]], 'slate'); flat(x0, x1, -30.5, -26.1, h); roof(b, [[x0, h, -30.5], [x1, h, -30.5], [x1, ridge, zr], [x0, ridge, zr]], 'slate'); roof(b, [[x0, ridge, zr], [x1, ridge, zr], [x1, h, -37.5], [x0, h, -37.5]], 'slate'); flat(x0, x1, -41.85, -37.5, h); roof(b, [[x0, h, -41.85], [x1, h, -41.85], [x1, 10.8, z1], [x0, 10.8, z1]], 'slate');
    // side wing with its own steps, and the low house behind
    const w0 = -19.5; for (const [za, zb, y] of [[-22.7, -30.4, 3.3], [-30.4, -35.5, 11.8], [-35.5, -38.8, 3.6], [-38.8, -43.4, 10], [-43.4, -44.4, 2.8]]) { wall([w0, zb], [w0, za], y); wall([w0, za], [x0, za], y); wall([x0, zb], [w0, zb], y); if (zb < z1) wall([x0, Math.min(za, z1)], [x0, zb], y); flat(w0, x0, zb, za, y); }
    wall([w0, -50.15], [w0, -44.4], 4.3); wall([-15.1, -44.4], [-15.1, -50.15], 4.3); wall([-15.1, -50.15], [w0, -50.15], 4.3); wall([w0, -44.4], [-15.1, -44.4], 4.3); flat(w0, -15.1, -50.15, -44.4, 4.3); }
}
