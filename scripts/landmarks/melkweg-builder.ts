/**
 * Melkweg, Lijnbaansgracht 234a and Marnixstraat 405-417 (dairy hall and the row of houses behind it; BAG 0363100012168735 and
 * 0363100012169859).
 *
 * Canal side, from the viewer's left: the two-storey wing with its industrial windows, the gable with the neon script and stars over a black
 * glass foyer, and the low hall with blind arches under a tiled slope. Marnixstraat side: six four-storey houses in brick with grey stone
 * bands, each with its own gable. Outline: BAG; heights: 3DBAG LoD2.2 (ground +0.226 m NAP). Fronts measured on rectified Gemeente Amsterdam
 * panoramas (CC BY 4.0): b_20241203_0939_Track07_Sphere_00018 and _00012 (canal), recording_2025-07-14_05-25-22_01915, _01916, _01918
 * and _01871 (Marnixstraat). The dark Rabozaal beside the wing belongs to the Stadsschouwburg model.
 *
 * Native metres from the anchor, x east, z south.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, round, type Col, type Hole, type P2} from './masonry-front-kit';

type P3 = [number, number, number];
const EAVE = 16.3, DEPTH = 12;

/** The neon script, one stroke: x to the right, y up, the height of a small letter is 1. */
const SCRIPT: P2[] = [[0, 0.1], [0.3, 0], [0.7, 0.8], [1.1, 2], [1.3, 2.1], [1.32, 1.2], [1.3, 0.1], [1.65, 0.9], [2.1, 2], [2.35, 2.1], [2.36, 1.1], [2.35, 0.2], [2.55, 0], [2.85, 0.25],
  [3.3, 0.62], [3.4, 0.9], [3.15, 1], [2.95, 0.6], [3, 0.15], [3.3, 0], [3.7, 0.25], [4.2, 1.2], [4.35, 1.9], [4.15, 2.15], [3.97, 1.4], [3.95, 0.3], [4.15, 0], [4.45, 0.2], [4.9, 1.2], [5.05, 1.9], [4.85, 2.15], [4.67, 1.4], [4.62, 0.05],
  [4.7, 0.6], [5, 1], [5.2, 0.85], [4.98, 0.55], [4.8, 0.5], [5.1, 0.1], [5.35, 0], [5.65, 0.3], [5.85, 0.95], [5.85, 0.3], [6.05, 0], [6.3, 0.3], [6.45, 0.95], [6.45, 0.3], [6.65, 0], [6.9, 0.3], [7, 0.9], [7.2, 0.75],
  [7.3, 0.35], [7.7, 0.62], [7.8, 0.9], [7.55, 1], [7.38, 0.6], [7.45, 0.15], [7.75, 0], [8.05, 0.3], [8.4, 0.95], [8.7, 0.9], [8.4, 0.95], [8.2, 0.5], [8.4, 0.05], [8.7, 0.4], [8.82, 0.95], [8.78, -0.3], [8.5, -1], [8.22, -0.9], [8.35, -0.4], [8.85, 0], [9.25, 0.35]];

export function buildMelkweg(b: BuildingTools) {
  const p3 = (p: P2, y: number): P3 => [p[0], y, p[1]];
  /** An upright strip of wall between two plan points, seen with `a` on the left. */
  const plain = (a: P2, e: P2, y0: number, y1: number, c: Col) => { const f = new Front(b, a, e); f.patch(0, f.len, y0, y1, 0, c); };
  /** The underside of a roof: a level sheet facing down. */
  const under = (pts: P2[], y: number, c: Col) => { const f = pts.map(p => p3(p, y)), ccw = pts.reduce((k, p, i) => { const q = pts[(i + 1) % pts.length]; return k + p[0] * q[1] - q[0] * p[1]; }, 0) > 0, v = ccw ? f : [...f].reverse(), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v.slice(1, -1).flatMap((q, i) => [...v[0], ...q, ...v[i + 2]]), 3)); g.computeVertexNormals(); b.add(g, c); };
  /** Grey stone courses that stop at the openings. */
  const courses = (f: Front, t0: number, t1: number, ys: number[], holes: Hole[], c: Col, o = 0, h = 0.2, clear = 0.02) => {
    for (const y of ys) {
      let from = t0;
      for (const q of holes.filter(k => y + h > k.y0 - 0.05 && y < k.y1 + 0.05).sort((m, n) => m.t - n.t)) { const l = q.t - q.w / 2 - clear; if (l - from > 0.12) f.box(from, l, y, y + h, o, o + 0.05, c); from = Math.max(from, q.t + q.w / 2 + clear); }
      if (t1 - from > 0.12) f.box(from, t1, y, y + h, o, o + 0.05, c);
    }
  };

  // --- canal side ---------------------------------------------------------------------------------------------------------------------------
  const L = new Front(b, [21.85, 8.95], [-9.87, -29.94]), W0 = 0.9, G0 = 14.2, G1 = 27.1, H1 = L.len, APEX = 20.65, SILL = 10.7, TOP = 15.95;
  const steel = (h: Hole, lights: number, rows: number, o = 0) => {
    L.glaze(h, {lights, transoms: Array.from({length: rows - 1}, (_, i) => h.y0 + (h.y1 - h.y0) * (i + 1) / rows), frame: 'dark', bar: 0.07}, o);
    L.box(h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, h.y0 - 0.14, h.y0, o, o + 0.1, 'dark');
  };
  const arch = (h: Hole) => { L.keystone(h, 'stone', 0.34, -0.02, 0.45, 0.1); for (const s of [-1, 1]) { const t = h.t + s * (h.w / 2 + 0.17), y = h.y1 - (h.rise ?? 0); L.box(t - 0.17, t + 0.17, y - 0.16, y + 0.16, 0, 0.06, 'stone'); } L.hood(h, 'brick', 0.24, 0.05); };
  const pier = (t: number, y1: number) => { L.box(t - 0.32, t + 0.32, 0, y1, 0, 0.12, 'brick'); L.disc(t, y1 - 0.02, 0.2, 0.17, 'dark', 8); L.box(t - 0.05, t + 0.05, y1 - 0.4, y1 + 0.36, 0.12, 0.2, 'dark'); L.box(t - 0.3, t + 0.3, y1 - 0.06, y1 + 0.04, 0.12, 0.2, 'dark'); };
  /** Toothed brick frieze under a moulding. */
  const frieze = (t0: number, t1: number, y: number) => { L.band(t0, t1, y, y + 0.1, 0.07, 'red'); L.dentils(t0, t1, y + 0.1, y + 0.3, 0.3, 0.55, 0.1, 'red'); L.band(t0, t1, y + 0.3, y + 0.42, 0.14, 'red'); };

  // wing
  const wingUp: Hole[] = [2.7, 7.1, 11.75].map(t => ({t, w: 2.9, y0: 6.5, y1: 9.5})), lunettes = [round(7.1, 1.8, 2.7, 3.75), ...[1.75, 3.25, 10.95, 12.45].map(t => round(t, 1.1, 2.7, 3.35))];
  L.wall(rect(W0, G0, 0, 10.4), [...wingUp, ...lunettes], 'brick');
  wingUp.forEach(h => steel(h, 5, 4)); lunettes.forEach(h => { L.glaze(h, {lights: h.w > 1.5 ? 3 : 2, frame: 'white', bar: 0.07}); arch(h); });
  frieze(W0, G0, 4.85); L.band(W0, G0, 5.85, 6.05, 0.12, 'red');
  for (const t of [4.75, 9.4]) pier(t, 4.6);
  L.run([[0, 10.15], [0.14, 10.15], [0.32, 10.4], [0.32, 10.62], [0, 10.62]], W0, G0 - 0.35, 'white');
  L.column(4.4, 0.14, 2.8, 10.2, 0.06, 'dark', 6);
  // gable
  const slope = (t: number) => TOP - Math.abs(t - APEX) * (TOP - SILL) / (APEX - G0), big: Hole[] = [16.9, 20.5, 24.25].map(t => ({t, w: 2.7, y0: 6.5, y1: 9.55}));
  const vents: Hole[] = [16.2, 19.9, 22.4, 26.1].map(t => ({t, w: 0.36, y0: 4.98, y1: 5.34}));
  const eye: Hole = {t: APEX, w: 1.16, y0: 11.4, y1: 12.56};
  const eyeRing = Array.from({length: 18}, (_, k) => [APEX + 0.58 * Math.cos(k * Math.PI / 9), 11.98 + 0.58 * Math.sin(k * Math.PI / 9)] as P2);
  const cut = [...big, ...vents].map(h => outline(h));
  L.face([[G0, 0], [G1, 0], [G1, slope(G1)], [APEX, TOP], [G0, slope(G0)]], [...cut, eyeRing], 0, 'brick');
  for (const r of [...cut, eyeRing]) L.rim(r, -0.24, 0, 'brick', true);
  big.forEach(h => steel(h, 5, 4)); vents.forEach(h => L.face(outline(h), [], -0.12, 'dark'));
  L.face(eyeRing, [], -0.2, 'white');
  { const ring = (r: number) => eyeRing.map(([t, y]) => [APEX + (t - APEX) * r, 11.98 + (y - 11.98) * r] as P2); L.slab(ring(1.24), 0, 0.07, 'stone', [ring(1)]); L.box(eye.t - 0.03, eye.t + 0.03, 11.46, 12.5, -0.2, -0.13, 'stone'); }
  for (const s of [-1, 1]) { // coping over a stepped stone corbel table
    const e = s < 0 ? G0 - 0.25 : G1 + 0.25, r: P2[] = [[APEX, slope(APEX)], [e, slope(e)], [e, slope(e) + 0.3], [APEX, slope(APEX) + 0.34]];
    L.slab(s < 0 ? [...r].reverse() : r, -0.35, 0.28, 'concrete');
    for (let i = 0; i < 11; i++) { const t = APEX + s * (0.45 + i * 0.55); L.box(t - 0.16, t + 0.16, slope(t) - 0.42, slope(t) - 0.08, 0, 0.1, 'stone'); }
  }
  for (const [t, w] of [[G0 + 0.02, 0.5], [G1 - 0.02, 0.5]]) for (let i = 0; i < 11; i++) { const g = i % 2 ? 0.07 : 0; L.box(t - w / 2 - g, t + w / 2 + g, i * 0.95, i * 0.95 + 0.9, 0, 0.1, i % 3 ? 'stone' : 'brick'); }
  // neon script and stars
  {
    const c = new T.CatmullRomCurve3(SCRIPT.map(([x, y]) => new T.Vector3(18.35 + x * 0.49, 10.28 + y * 0.44, 0)), false, 'centripetal'), pts = c.getPoints(SCRIPT.length * 2), w = 0.05;
    for (let i = 1; i < pts.length; i++) {
      const [p, q] = [pts[i - 1], pts[i]], l = p.distanceTo(q); if (l < 1e-4) continue;
      const dx = (q.x - p.x) / l * w, dy = (q.y - p.y) / l * w, r: P2[] = [[p.x - dx * 0.6 + dy, p.y - dy * 0.6 - dx], [q.x + dx * 0.6 + dy, q.y + dy * 0.6 - dx], [q.x + dx * 0.6 - dy, q.y + dy * 0.6 + dx], [p.x - dx * 0.6 - dy, p.y - dy * 0.6 + dx]];
      L.face(r, [], 0.1, 'white'); L.rim(r, 0, 0.1, 'white', false, (_, n) => n === r[0] || n === r[2]);
    }
    for (const [t, y] of [[17.2, 10.55], [17.95, 12.1], [19.4, 12.95], [20.65, 14.4], [22.1, 13.35], [23.1, 11.7], [25.1, 10.55]]) for (let k = 0; k < 3; k++) {
      const a = Math.PI / 2 + k * Math.PI / 3, u = Math.cos(a) * 0.33, v = Math.sin(a) * 0.33, m = 0.035, n = [-Math.sin(a) * m, Math.cos(a) * m];
      L.slab([[t - u - n[0], y - v - n[1]], [t + u - n[0], y + v - n[1]], [t + u + n[0], y + v + n[1]], [t - u + n[0], y - v + n[1]]], 0, 0.09 + k * 0.03, 'white');
    }
  }
  // hall
  const pairs = (m: number): Hole[] => [round(m - 0.82, 1.12, 0.6, 3.25), round(m + 0.82, 1.12, 0.6, 3.25)];
  const blind: Hole[] = [...pairs(29.72), round(34.25, 1.95, 0.6, 3.7), ...pairs(39), round(43.85, 1.95, 0.6, 3.7), ...pairs(48.3)];
  L.wall(rect(G1, H1, 0, 5.7), blind, 'brick', 0, 0.14);
  blind.forEach((h, i) => { L.blind(h, 'red', 0.14); arch(h); if ([0, 3, 5].includes(i)) { const w = h.w - 0.1; L.box(h.t - w / 2, h.t + w / 2, 0, 1.95, -0.14, 0.05, 'bronze'); L.box(h.t - w / 2 - 0.1, h.t + w / 2 + 0.1, 1.95, 2.12, -0.14, 0.09, 'dark'); if (w > 1.5) L.box(h.t - 0.03, h.t + 0.03, 0.05, 1.95, 0.05, 0.1, 'dark'); } });
  frieze(G1, H1, 4.75);
  for (const t of [31.9, 36.6, 41.4, 46.2]) pier(t, 4.6);
  for (const t of [31.3, 32.5, 36, 37.2, 40.8, 42, 45.6, 46.8]) L.box(t - 0.2, t + 0.2, 5.24, 5.44, 0, 0.05, 'dark');
  L.run([[0, 5.5], [0.12, 5.5], [0.3, 5.66], [0.3, 5.84], [0, 5.84]], G1, H1, 'white');
  L.column(49.95, 0.14, 0, 5.5, 0.06, 'concrete', 6);

  // side and back of the three volumes
  const at = (t: number, o: number, y: number): P3 => p3(L.at(t, o), y), side = (t: number, d: number, out: boolean) => (out ? new Front(b, L.at(t, 0), L.at(t, -d)) : new Front(b, L.at(t, -d), L.at(t, 0)));
  const HD = 14, GD = 15, WD = 14;
  side(W0, WD, false).face(rect(0, WD, 0, 10.4), [], 0, 'brick');
  new Front(b, L.at(G0, -WD), L.at(W0, -WD)).face(rect(0, G0 - W0, 0, 10.4), [], 0, 'brick');
  roof(b, [at(W0, 0, 10.4), at(G0, 0, 10.4), at(G0, -WD, 10.4), at(W0, -WD, 10.4)], 'bronze');
  side(G0, GD, false).face(rect(0, GD, 9, slope(G0)), [], 0, 'brick'); side(G1, GD, true).face(rect(0, GD, 5, slope(G1)), [], 0, 'brick');
  new Front(b, L.at(G1, -GD), L.at(G0, -GD)).face([[0, 0], [G1 - G0, 0], [G1 - G0, slope(G0)], [G1 - APEX, TOP], [0, slope(G1)]], [], 0, 'brick');
  for (const s of [G0 - 0.25, G1 + 0.25]) { roof(b, [at(APEX, -0.3, TOP), at(s, -0.3, slope(s)), at(s, -GD, slope(s)), at(APEX, -GD, TOP)], 'slate'); const f = side(s, GD, s > APEX); f.band(0.3, GD, slope(s) - 0.24, slope(s) + 0.02, 0.06, 'white', -0.03); }
  // slope of the hall between its stone-capped ends, the white fascia above it and the flat roof behind
  const RISE = -3.2, HB = 10.6;
  roof(b, [at(G1, 0.2, 5.75), at(H1 - 0.3, 0.2, 5.75), at(H1 - 0.3, RISE, 9.7), at(G1, RISE, 9.7)], 'slate');
  { const f = new Front(b, L.at(G1, RISE), L.at(H1, RISE)); f.patch(0, f.len, 9.5, 10.3, 0, 'white'); f.band(0, f.len - 0.02, 10.1, 10.42, 0.2, 'white'); f.band(4.2, 5.7, 8.65, 9.35, 0.62, 'concrete'); f.patch(4.3, 5.6, 8.72, 9.28, 0.68, 'glass'); }
  roof(b, [at(G1, RISE, 10.3), at(H1, RISE, 10.3), at(H1, -HB, 10.3), at(G1, -HB, 10.3)], 'bronze');
  roof(b, [at(G1, -HB, 10.3), at(H1 - 0.3, -HB, 10.3), at(H1 - 0.3, -HD, 6), at(G1, -HD, 6)], 'slate');
  const end = side(H1, HD, true), prof: P2[] = [[0, 0], [HD, 0], [HD, 6], [HB, 10.3], [3.2, 10.3], [0, 5.95]], rose = {t: 7.6, w: 1.1, y0: 8, y1: 9.3, rise: 0.55}, dutch: Hole = {t: 1.9, w: 1.3, y0: 0.1, y1: 2.2};
  const ends = [6, 10].map(t => round(t, 1.95, 0.6, 3.2)); end.wall(prof, [rose, dutch, ...ends], 'brick'); ends.forEach(h => { end.blind(h, 'red', 0.24); end.hood(h, 'brick', 0.24, 0.05); }); end.glaze(rose, {lights: 2, transoms: [8.7], frame: 'white', bar: 0.09}); end.hood(rose, 'red', 0.22, 0.06); end.box(rose.t - 0.7, rose.t + 0.7, 7.86, 8, 0, 0.1, 'stone'); end.face(outline(dutch), [], -0.2, 'bronze'); end.box(1.15, 2.65, 2.2, 2.36, 0, 0.08, 'stone');
  end.band(0, HD, 4.75, 5.1, 0.1, 'red');
  end.slab([[0, 5.75], [3.2, 9.95], [3.2, 10.6], [-0.1, 6.15]], -0.32, 0.1, 'concrete'); end.slab([[HB, 9.95], [HD, 5.65], [HD + 0.1, 6.05], [HB, 10.6]], -0.32, 0.1, 'concrete'); end.band(3.2, HB, 10.1, 10.6, 0.1, 'copper');
  // steel flue and the big air duct on the end wall
  end.column(4.6, 0.32, 3.4, 11.4, 0.2, 'concrete', 10); end.box(4.3, 4.9, 11.3, 11.5, 0.02, 0.62, 'concrete'); for (const y of [5.6, 8.2, 10]) end.box(4.36, 4.84, y, y + 0.1, 0, 0.56, 'dark'); end.box(3.6, 11.2, 3.6, 4.3, 0, 0.75, 'concrete');
  new Front(b, L.at(H1, -HD), L.at(G1, -HD)).face(rect(0, H1 - G1, 0, 6), [], 0, 'brick');
  // grey ventilation shaft standing on the tiles against the gable
  { const f = new Front(b, L.at(29.1, -0.6), L.at(31.3, -0.6)), D = 3.4; f.patch(0, f.len, 5.9, 10.9, 0, 'concrete'); for (const [t, out] of [[29.1, false], [31.3, true]] as const) { const a = L.at(t, -0.6), e = L.at(t, -0.6 - D); plain(out ? a : e, out ? e : a, 5.9, 10.9, 'concrete'); } plain(L.at(31.3, -0.6 - D), L.at(29.1, -0.6 - D), 9.5, 10.9, 'concrete'); roof(b, [at(29.1, -0.6, 10.9), at(31.3, -0.6, 10.9), at(31.3, -0.6 - D, 10.9), at(29.1, -0.6 - D, 10.9)], 'concrete'); f.band(0, f.len, 10.6, 10.9, 0.05, 'dark'); }
  // ducts on the wing
  { const g = (t0: number, t1: number, o0: number, o1: number, y1: number) => { const f = new Front(b, L.at(t0, o1), L.at(t1, o1)), d = o1 - o0; f.box(0, f.len, 10.4, y1, -d, 0, 'concrete'); new Front(b, L.at(t1, o0), L.at(t0, o0)).patch(0, f.len, 10.4, y1, 0, 'concrete'); }; g(2.4, 10.6, -4.4, -2.4, 11.5); g(4.6, 8, -7.6, -5.2, 12); }

  // black glass foyer before the gable, and the lower glazed terrace along the wing
  const glassBox = (t0: number, t1: number, d: number, h: number, rows: number[], doors: [number, number] | null) => {
    const f = new Front(b, L.at(t0, d), L.at(t1, d)), l = new Front(b, L.at(t0, 0), L.at(t0, d)), r = new Front(b, L.at(t1, d), L.at(t1, 0));
    for (const q of [f, l, r]) {
      const n = Math.max(2, Math.round(q.len / 1.5)), dw = q === f ? doors : null, w = q.len / n, ys = [0.12, ...rows, h - 0.08], cells: Hole[] = [];
      for (let i = 0; i < n; i++) for (let j = 1; j < ys.length; j++) { const t = (i + 0.5) * w; if (dw && t > dw[0] && t < dw[1] && ys[j] < 2.9) continue; cells.push({t, w: w - 0.12, y0: ys[j - 1] + 0.05, y1: ys[j] - 0.05}); }
      q.wall(rect(0, q.len, 0, h), cells, 'bronze', 0, 0.14); for (const c of cells) q.face(outline(c), [], -0.14, 'canopyGlass');
    }
    f.box(-0.12, f.len + 0.12, h - 0.02, h + 0.24, -d, 0.12, 'bronze');
    if (doors) {
      const n = 5, w = (doors[1] - doors[0]) / n; f.box(doors[0], doors[1], 0.05, 2.7, 0, 0.05, 'dark');
      for (let i = 0; i < n; i++) { const m = doors[0] + (i + 0.5) * w; if (i) f.box(m - w / 2 - 0.05, m - w / 2 + 0.05, 0.1, 2.7, 0.05, 0.12, 'bronze'); f.box(m - 0.02, m + 0.02, 0.1, 2.6, 0.05, 0.1, 'bronze'); for (const s of [-1, 1]) { const ring = (q: number) => Array.from({length: 10}, (_, k) => [m + s * 0.2 + q * Math.cos(k * Math.PI / 5), 1.45 + q * Math.sin(k * Math.PI / 5)] as P2); f.slab(ring(0.15), 0.05, 0.11, 'gold', [ring(0.1)]); } if (i % 2 === 0) f.box(m - 0.2, m + 0.2, 1.85, 2.3, 0.05, 0.1, 'white'); }
    }
  };
  glassBox(15.1, 25.5, 4.9, 4.5, [0.95, 1.85, 2.75, 3.6], [2.98, 10.34]);
  glassBox(W0, 14.9, 2.2, 2.45, [0.9, 1.85], null);

  // --- Marnixstraat -----------------------------------------------------------------------------------------------------------------------
  const A: P2 = [-36.1, -7.39], B: P2 = [-32.09, -1.35], C: P2 = [-27.71, 4.46], D: P2 = [-12.97, 20.25], E: P2 = [-3.46, 30.61];
  const s2 = new Front(b, C, D), s3 = new Front(b, D, E), Q: P2[] = [A, B, C, s2.at(6.9), D, s3.at(7.06), E];
  const norm = (i: number) => { const v = [Math.max(0, i - 1), Math.min(Q.length - 2, i)].map(k => { const l = Math.hypot(Q[k + 1][0] - Q[k][0], Q[k + 1][1] - Q[k][1]); return [-(Q[k + 1][1] - Q[k][1]) / l, (Q[k + 1][0] - Q[k][0]) / l]; }); const n = [v[0][0] + v[1][0], v[0][1] + v[1][1]], l = Math.hypot(n[0], n[1]); return [n[0] / l, n[1] / l]; };
  const R = Q.map((q, i) => { const n = norm(i); return [q[0] - n[0] * DEPTH, q[1] - n[1] * DEPTH] as P2; });

  type Head = 'none' | 'brick' | 'shell' | 'lintel';
  /** Dutch T-window: a fixed light over two casements, stone sill, corner blocks and keystone. */
  const win = (f: Front, h: Hole, head: Head, o = 0, blocks = false) => {
    const x0 = h.t - h.w / 2, x1 = h.t + h.w / 2, tr = h.y0 + (h.y1 - h.y0) * 0.64;
    f.glaze(h, {lights: 1, transoms: [tr], frame: 'white', bar: 0.085}, o); f.patch(h.t - 0.055, h.t + 0.055, h.y0 + 0.08, tr, o - 0.17, 'white');
    f.box(x0 - 0.12, x1 + 0.12, h.y0 - 0.14, h.y0, o, o + 0.12, 'stone');
    const y = h.rise ? h.y1 - h.rise : h.y1, a: Hole = h.rise ? h : {t: h.t, w: h.w, y0: y, y1: y + (head === 'lintel' ? 0.22 : 0.62), rise: head === 'lintel' ? 0.12 : 0.56};
    if (head === 'none') return;
    f.hood(a, 'red', 0.24, 0.05, 0, o); f.keystone(a, 'stone', 0.3, -0.04, 0.36, 0.11, o);
    for (const s of [-1, 1]) { const t = h.t + s * (h.w / 2 + 0.17); f.box(t - 0.17, t + 0.17, y - 0.02, y + 0.22, o, o + 0.08, 'stone'); if (blocks) f.box(t - 0.15, t + 0.15, h.y0 + 0.5, h.y0 + 0.7, o, o + 0.06, 'stone'); }
    if (head === 'shell') { f.slab(outline(a, 0, 8), o, o + 0.06, 'ochre'); for (let k = 0; k < 5; k++) { const g = Math.PI * (0.14 + k * 0.18), c = Math.cos(g) * h.w * 0.44, v = Math.sin(g) * 0.5, m = 0.035; f.slab([[h.t - m, y + 0.05], [h.t + m, y + 0.05], [h.t + c + m, y + 0.05 + v], [h.t + c - m, y + 0.05 + v]], o, o + 0.1, 'white'); } }
  };
  const string = (f: Front, t0: number, t1: number, y: number, o = 0) => f.run([[o, y], [o + 0.08, y], [o + 0.18, y + 0.14], [o + 0.18, y + 0.24], [o, y + 0.3]], t0, t1, 'stone');
  const doorway = (f: Front, h: Hole, frame: Col = 'white') => { const m = 2.35; f.glaze(h, {lights: 2, transoms: [m], frame, bar: 0.11}); for (const s of [-1, 1]) { const c = h.t + s * (h.w / 4 - 0.01); f.box(c - h.w / 4 + 0.14, c + h.w / 4 - 0.14, h.y0 + 0.1, m - 0.08, -0.24, -0.15, 'bronze'); f.box(c - 0.16, c + 0.16, 1.3, 2.05, -0.15, -0.1, 'dark'); } };
  const shop = (f: Front, h: Hole) => { f.glaze(h, {lights: Math.max(3, Math.round(h.w / 0.62)), transoms: [0.32, 0.62, 0.82].map(k => h.y0 + (h.y1 - h.y0) * k), frame: 'dark', bar: 0.07}); };
  const vent = (f: Front, ts: number[], y: number) => { for (const t of ts) f.box(t - 0.14, t + 0.14, y, y + 0.16, 0, 0.05, 'dark'); };
  const balcony = (f: Front, h: Hole) => { const a = h.t - h.w / 2 - 0.18, e = h.t + h.w / 2 + 0.18, y = h.y0 - 0.12; f.box(a, e, y - 0.1, y, 0, 0.42, 'stone'); f.box(a, e, y + 0.88, y + 0.95, 0.36, 0.42, 'dark'); for (const t of [a, e - 0.05]) f.box(t, t + 0.05, y + 0.88, y + 0.95, 0, 0.36, 'dark'); const n = 9; for (let i = 0; i <= n; i++) { const t = a + 0.03 + i * (e - a - 0.06) / n; f.box(t - 0.02, t + 0.02, y, y + 0.88, 0.37, 0.41, 'dark'); } };
  const anchor = (f: Front, t: number, y: number, o = 0) => { f.box(t - 0.04, t + 0.04, y - 0.3, y + 0.3, o, o + 0.07, 'dark'); for (const s of [-1, 1]) f.box(t - 0.2, t + 0.2, y + s * 0.13 - 0.035, y + s * 0.13 + 0.035, o, o + 0.09, 'dark'); };
  const beam = (f: Front, t: number, y: number, o = 0) => f.box(t - 0.09, t + 0.09, y, y + 0.2, o, o + 0.95, 'dark');
  /** A house's back: rows of plain windows that show over the hall. */
  const back = (k: number, ring: (w: number) => P2[], cols: number, top: Hole[] = []) => {
    const f = new Front(b, R[k + 1], R[k]), hs: Hole[] = [...top];
    for (let i = 0; i < cols; i++) for (const y of [7.4, 10.9, 13.9]) hs.push({t: f.len * (i + 0.5) / cols, w: 1.05, y0: y, y1: y + 1.8});
    f.wall(ring(f.len), hs, 'greyBrick', 0, 0.18); hs.forEach(h => { f.glaze(h, {lights: 2, transoms: [h.y0 + (h.y1 - h.y0) * 0.66], frame: 'white', depth: 0.18, bar: 0.08}); f.box(h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, h.y0 - 0.12, h.y0, 0, 0.08, 'stone'); });
    return f;
  };
  const lerp = (p: P2, q: P2, k: number): P2 => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  /** A saddle roof across the depth of house `k`, between fractions of its front. */
  const saddle = (k: number, c: Col, a = 0, z = 1, eave = EAVE, ridge = 20.4) => { const m = (a + z) / 2, F = (u: number) => lerp(Q[k], Q[k + 1], u), K = (u: number) => lerp(R[k], R[k + 1], u), n = 0.02; under([F(a), F(z), K(z), K(a)], eave - 0.02, 'stone'); for (const u of [a, z]) roof(b, [p3(lerp(F(u), K(u), n), eave), p3(K(u), eave), p3(K(m), ridge), p3(lerp(F(m), K(m), n), ridge)], c); };
  /** The front wall with its three storeys of three windows. */
  const front = (k: number, ring: P2[], up: {h: Hole; head: Head}[], low: Hole[], ys: number[], blocks = false) => {
    const f = new Front(b, Q[k], Q[k + 1]), holes = [...up.map(u => u.h), ...low];
    f.wall(ring, holes, 'greyBrick'); up.forEach(u => win(f, u.h, u.head, 0, blocks));
    courses(f, 0.12, f.len - 0.12, ys, holes, 'stone', 0, 0.2, 0.02);
    f.column(0.02, 0.12, 0, 15.6, 0.07, 'dark', 6);
    return f;
  };
  const row = (ts: number[], w: number, y0: number, y1: number, head: Head, arched = false) => ts.map(t => ({h: arched ? round(t, w, y0, y1) : {t, w, y0, y1}, head}));

  /** A small white dormer on a mansard slope. */
  const dormer = (f: Front, t: number, y: number, w = 0.48) => { const h: Hole = {t, w: w * 2 - 0.36, y0: y + 0.2, y1: y + 0.95}; f.box(t - w, t + w, y, y + 1.1, -1.4, -0.3, 'copper'); f.wall(rect(t - w, t + w, y, y + 1.1), [h], 'copper', -0.12, 0.1); f.rim(rect(t - w, t + w, y, y + 1.1), -0.3, -0.12, 'copper'); f.face(outline(h), [], -0.2, 'glass'); f.slab([[t - w - 0.12, y + 1.1], [t + w + 0.12, y + 1.1], [t, y + 1.55]], -1.4, 0, 'copper'); };

  // no. 405: round-headed top windows, mansard with one brick dormer
  {
    const ts = [1.85, 3.97, 6.08], len = 7.25, up = [...row(ts, 1.15, 5.85, 7.9, 'brick'), ...row(ts, 1.15, 9.05, 11.1, 'brick'), ...row(ts, 1.1, 12.4, 14.35, 'brick', true)];
    for (const i of [1, 4, 7]) up[i].h.y0 -= 0.6;
    const door: Hole = {t: 1.9, w: 1.9, y0: 0.15, y1: 3.4, rise: 0.12}, sh: Hole = {t: 5.25, w: 3, y0: 0.45, y1: 3.25};
    const f = front(0, rect(0, len, 0, EAVE), up, [door, sh], [2.6, 6.1, 7.05, 9.3, 10.25, 11.75, 12.65, 13.55]);
    doorway(f, door); shop(f, sh); f.hood(door, 'stone', 0.34, 0.08); f.band(0.1, len, 0, 0.75, 0.05, 'concrete'); string(f, 0, len, 5.1); string(f, 0, len, 8.45); vent(f, [3.3, 5, 6.6], 4.4);
    f.slab([[1.4, 4.6], [2.3, 4.6], [2.45, 5.05], [2.1, 5.3], [1.6, 5.3], [1.25, 5.05]].map(([t, y]) => [t, y - 0.28] as P2), 0, 0.12, 'ochre');
    for (const i of [1, 4, 7]) balcony(f, up[i].h);
    f.dentils(0, len, 14.98, 15.4, 0.44, 0.5, 0.08, 'red'); f.run([[0, 15.5], [0.12, 15.5], [0.42, 16], [0.42, EAVE], [0, EAVE]], 0, len, 'stone');
    const y1 = 18.7, d = 1.5, fr = d / DEPTH, a = lerp(Q[0], R[0], fr), e = lerp(Q[1], R[1], fr);
    roof(b, [p3(Q[0], EAVE), p3(Q[1], EAVE), p3(e, y1), p3(a, y1)], 'blue'); const ra = lerp(R[0], Q[0], fr), re = lerp(R[1], Q[1], fr); roof(b, [p3(a, y1), p3(e, y1), p3(re, y1), p3(ra, y1)], 'bronze'); roof(b, [p3(ra, y1), p3(re, y1), p3(R[1], EAVE), p3(R[0], EAVE)], 'blue');
    under([Q[0], Q[1], R[1], R[0]], EAVE, 'stone');
    for (const [i, out] of [[0, false], [1, true]] as const) { const g = out ? new Front(b, Q[1], R[1]) : new Front(b, R[0], Q[0]); g.face([[0, EAVE], [g.len, EAVE], [g.len - d, y1], [d, y1]], [], 0, i ? 'greyBrick' : 'greyBrick'); }
    for (const g of [new Front(b, a, e), new Front(b, re, ra)]) g.band(0, g.len, y1 - 0.1, y1 + 0.14, 0.12, 'copper');
    { const g = new Front(b, R[1], R[0]), m = g.len / 2; dormer(g, m, 16.75, 0.42); }
    const lt = round(3.97, 1.05, 16.9, 18.4); f.wall([[2.65, EAVE - 0.1], [5.3, EAVE - 0.1], [5.3, 18.9], [3.97, 20.1], [2.65, 18.9]], [lt], 'greyBrick', 0.05); win(f, lt, 'brick', 0.05);
    f.run([[0.05, 18.75], [0.15, 18.75], [0.3, 19], [0.05, 19]], 2.55, 5.4, 'stone'); for (const s of [-1, 1]) { const r: P2[] = [[3.97, 20.1], [3.97 + s * 1.5, 18.98], [3.97 + s * 1.5, 19.2], [3.97, 20.4]]; f.slab(s < 0 ? [...r].reverse() : r, -0.1, 0.3, 'stone'); const q = 3.97 + s * 1.325, g = new Front(b, f.at(q, s < 0 ? -3 : 0.05), f.at(q, s < 0 ? 0.05 : -3)); g.patch(0, g.len, EAVE - 0.1, 18.9, 0, 'greyBrick'); roof(b, [p3(f.at(3.97, 0), 20.1), p3(f.at(q, 0), 18.9), p3(f.at(q, -3), 18.9), p3(f.at(3.97, -3), 20.1)], 'blue'); }
    { const g = new Front(b, f.at(5.3, -3), f.at(2.65, -3)); g.face([[0, 18.6], [2.65, 18.6], [2.65, 18.9], [1.33, 20.1], [0, 18.9]], [], 0, 'greyBrick'); }
    beam(f, 3.97, 19.3, 0.05);
    back(0, w => rect(0, w, 0, EAVE), 3);
  }

  // the two houses with a triangular gable under a small pediment: no. 407 and the restaurant at 417
  const pointed = (k: number, dy: number) => {
    const len = Math.hypot(Q[k + 1][0] - Q[k][0], Q[k + 1][1] - Q[k][1]), x = len / 2, ts = [x - 2.12, x, x + 2.12], attic: Hole[] = [{t: x - 1.45, w: 0.62, y0: 16.75, y1: 17.7}, {t: x, w: 0.78, y0: 16.75, y1: 18.35}, {t: x + 1.45, w: 0.62, y0: 16.75, y1: 17.7}];
    const up = [...row(ts, 1.15, 5.9 + dy, 7.85 + dy, 'shell'), ...row(ts, 1.15, 9.25 + dy, 11.15 + dy, 'brick'), ...row(ts, 1.15, 12.55 + dy, 14.35 + dy, 'shell')];
    const gable: P2[] = [[0, 0], [len, 0], [len, EAVE], [x + 2, 19], [x + 1.75, 19], [x + 1, 21.2], [x - 1, 21.2], [x - 1.75, 19], [x - 2, 19], [0, EAVE]];
    const low: Hole[] = k === 1 ? [{t: 2.6, w: 2.95, y0: 0.45, y1: 3.3}, {t: 5.82, w: 1.75, y0: 0.15, y1: 3.4}] : [{t: 1.5, w: 1.75, y0: 0.15, y1: 3.4}, {t: 4, w: 1.15, y0: 1.75, y1: 3.95}, {t: 5.75, w: 1.15, y0: 1.75, y1: 3.95}];
    const f = front(k, gable, [...up, ...attic.map(h => ({h, head: 'none' as Head}))], low, [2.3, 6.3 + dy, 7 + dy, 9.6 + dy, 10.3 + dy, 12.9 + dy, 13.5 + dy, 17.1, 17.9]), door = low[k === 1 ? 1 : 0];
    doorway(f, door); if (k === 1) shop(f, low[0]); else for (const h of low.slice(1)) { win(f, h, 'none'); f.splayed(h, 'white', 0.42, 0.06); f.box(h.t - 0.6, h.t + 0.6, 0.2, 1.3, 0, 0.06, 'bronze'); }
    // grey stone portal
    for (const s of [-1, 1]) { const c = door.t + s * (door.w / 2 + 0.17); f.box(c - 0.16, c + 0.16, 0, 3.4, 0, 0.16, 'stone'); f.box(c - 0.2, c + 0.2, 3.1, 3.4, 0, 0.24, 'stone'); }
    f.box(door.t - 1.25, door.t + 1.25, 3.42, 3.95, 0, 0.2, 'stone'); f.run([[0, 3.95], [0.3, 3.95], [0.4, 4.1], [0, 4.1]], door.t - 1.35, door.t + 1.35, 'stone'); f.slab([[door.t - 1.05, 4.1], [door.t + 1.05, 4.1], [door.t, 5.0]], 0, 0.22, 'stone'); f.slab([[door.t - 0.6, 4.24], [door.t + 0.6, 4.24], [door.t, 4.76]], 0, 0.26, 'concrete');
    f.band(0, door.t - door.w / 2 - 0.4 > 1 ? door.t - door.w / 2 - 0.4 : 0.05, 0, 0.42, 0.06, 'concrete'); vent(f, k === 1 ? [1.4, 3.6] : [3.2, 6.3], 4.4);
    string(f, 0, len, 5.25 + dy); string(f, 0, len, 8.75 + dy); string(f, 0, len, 12.05 + dy); f.dentils(0, len, 15.05, 15.35, 0.32, 0.55, 0.07, 'red');
    f.run([[0, 15.5], [0.12, 15.5], [0.4, 15.95], [0.4, 16.2], [0, 16.3]], 0, len, 'stone');
    f.run([[0, 18.75], [0.1, 18.75], [0.3, 19], [0.3, 19.2], [0, 19.25]], x - 2.15, x + 2.15, 'stone');
    for (const s of [-1, 1]) { const lo: P2[] = [[x + s * 2.02, 19], [x + s * (x + 0.02), EAVE - 0.05], [x + s * (x + 0.02), EAVE + 0.3], [x + s * 2.02, 19.3]], hi: P2[] = [[x + s * 1, 21.2], [x + s * 1.75, 19.2], [x + s * 1.98, 19.2], [x + s * 1.22, 21.2]]; for (const r of [lo, hi]) f.slab(s < 0 ? [...r].reverse() : r, -0.3, 0.12, 'stone'); f.disc(x + s * 1.45, 18.3, 0.3, 0.06, 'stone', 10); }
    f.box(x - 1.15, x + 1.15, 21.2, 21.5, -0.3, 0.3, 'stone'); f.slab([[x - 1.1, 21.5], [x + 1.1, 21.5], [x, 22.3]], -0.3, 0.2, 'stone'); beam(f, x, 20.4);
    // the free back of the gable over the roof
    new Front(b, f.at(len, -0.3), f.at(0, -0.3)).face([[0, EAVE], [len, EAVE], [x + 2, 19], [x + 1, 21.5], [x, 22.3], [x - 1, 21.5], [x - 2, 19]], [], 0, 'greyBrick');
    saddle(k, 'slate'); back(k, w => [[0, 0], [w, 0], [w, EAVE], [w / 2, 20.4], [0, EAVE]], 3, [-0.62, 0.62].map(q => ({t: 3.55 + q, w: 0.85, y0: 17, y1: 18.4})));
  };
  pointed(1, 0); pointed(5, -0.3);

  // the two stepped gables: no. 409 and the hotel at 415
  const stepped = (k: number, dy: number) => {
    const len = Math.hypot(Q[k + 1][0] - Q[k][0], Q[k + 1][1] - Q[k][1]), x = len / 2 + 0.12, ts = [x - 2.12, x, x + 2.12];
    const up = [...row(ts, 1.12, 5.85 + dy, 7.6 + dy, 'shell'), ...row(ts, 1.12, 9.2 + dy, 11.1 + dy, 'brick'), ...row(ts, 1.12, 12.45 + dy, 14.3 + dy, 'brick')];
    const steps: [number, number][] = [[2.95, 17.75], [2.3, 18.9], [1.7, 20.1], [1.2, 21.2], [0.7, 22.2]], right: P2[] = [], left: P2[] = []; let prev = EAVE;
    for (const [w, y] of steps) { right.push([x + w, prev], [x + w, y]); left.unshift([x - w, y], [x - w, prev]); prev = y; }
    const ring: P2[] = [[0, 0], [len, 0], [len, EAVE], ...right, ...left, [0, EAVE]], tri: Hole = {t: x, w: 2.5, y0: 15.95, y1: 17.65}, small: Hole = {t: x, w: 0.72, y0: 18.75, y1: 19.85};
    const low: Hole[] = k === 2 ? [{t: 1.45, w: 1.9, y0: 0.15, y1: 3.35}, {t: 4.75, w: 2.9, y0: 0.45, y1: 3.2}] : [{t: 1.45, w: 1.35, y0: 1.45, y1: 3.95}, {t: 3.45, w: 1.35, y0: 1.45, y1: 3.95}, {t: 5.75, w: 1.9, y0: 0.15, y1: 3.3}];
    const f = front(k, ring, [...up, {h: small, head: 'lintel'}], [...low, tri], [2.3, 3.05], true);
    f.glaze(tri, {lights: 3, transoms: [17.15], frame: 'white', bar: 0.12}); f.box(x - 1.4, x + 1.4, 17.65, 17.9, 0, 0.14, 'white'); f.box(x - 1.4, x + 1.4, 15.78, 15.95, 0, 0.14, 'white');
    if (k === 2) { doorway(f, low[0]); shop(f, low[1]); f.splayed(low[0], 'white', 0.55, 0.07); vent(f, [3.5, 5.9], 3.6); } else { for (const h of low.slice(0, 2)) f.glaze(h, {lights: 1, transoms: [3.1], frame: 'white', bar: 0.09}); f.band(0, 4.4, 4.05, 4.25, 0.07, 'white'); f.band(0, 4.4, 1.2, 1.4, 0.09, 'white'); f.band(0, 4.4, 0, 0.75, 0.06, 'concrete'); doorway(f, low[2]); f.splayed(low[2], 'white', 0.6, 0.07); }
    f.dentils(0, len, 4.42, 4.72, 0.24, 0.5, 0.06, 'red'); string(f, 0, len, 4.78); string(f, 0, len, 8.65 + dy); f.dentils(0.1, len - 0.1, 15.2, 15.5, 0.42, 0.5, 0.08, 'red');
    balcony(f, up[0].h); balcony(f, up[2].h);
    for (const s of [-1, 1]) { anchor(f, x + s * 2.05, 16.9); anchor(f, x + s * 0.95, 19.2); }
    prev = EAVE; let q = len / 2 + 0.02; // stone caps on the steps
    for (const [w, y] of steps) { for (const s of [-1, 1]) f.box(x + (s < 0 ? -w - 0.08 : w - 0.62), x + (s < 0 ? -w + 0.62 : w + 0.08), y - 0.02, y + 0.16, -0.3, 0.1, 'stone'); q = w; prev = y; }
    for (const s of [-1, 1]) f.box(s < 0 ? 0 : x + 2.95, s < 0 ? x - 2.95 : len, EAVE - 0.02, EAVE + 0.16, -0.3, 0.1, 'stone');
    f.box(x - q - 0.05, x + q + 0.05, prev, prev + 0.22, -0.3, 0.14, 'stone'); f.slab([[x - 0.72, prev + 0.22], [x + 0.72, prev + 0.22], [x, prev + 0.8]], -0.3, 0.1, 'stone'); beam(f, x, 21.1);
    { const g = new Front(b, f.at(len, -0.3), f.at(0, -0.3)), m = ring.slice(2).map(([t, y]) => [len - t, y] as P2).reverse(); g.face(m, [], 0, 'greyBrick'); let p0 = EAVE; for (const [w, y] of steps) { for (const s of [-1, 1]) plain(f.at(x + s * w, s < 0 ? -0.3 : 0), f.at(x + s * w, s < 0 ? 0 : -0.3), p0, y, 'greyBrick'); p0 = y; } }
    saddle(k, 'slate'); back(k, w => [[0, 0], [w, 0], [w, EAVE], [w / 2 + 2, 18.1], [w / 2 + 2, 18.6], [w / 2 + 1.2, 18.6], [w / 2 + 1.2, 20], [w / 2 + 0.6, 20], [w / 2 + 0.6, 21.3], [w / 2 - 0.6, 21.3], [w / 2 - 0.6, 20], [w / 2 - 1.2, 20], [w / 2 - 1.2, 18.6], [w / 2 - 2, 18.6], [w / 2 - 2, 18.1], [0, EAVE]], 3, [-0.62, 0.62].map(d => ({t: 3.48 + d, w: 0.85, y0: 17, y1: 18.4})));
  };
  stepped(2, 0); stepped(4, -0.15);

  // the broad house in the middle, no. 411-413: its centre stands forward on consoles and carries a tall steep gable
  {
    const k = 3, f = new Front(b, Q[k], Q[k + 1]), len = f.len, c0 = 4.27, c1 = 11.35, x = (c0 + c1) / 2, O = 0.6, U = 3.75, TOPW = 17.75;
    const storeys: [number, number][] = [[4.65, 6.7], [7.8, 9.8], [11.05, 13.05], [14.2, 16]], wide: [number, number][] = [[4.8, 6.95], [8.1, 10.35], [11.6, 13.7], [15.1, 17]];
    for (const [t0, t1, ts, w] of [[0, c0, [1.62, 2.93], 0.92], [c1, len, [len - 2.68, len - 1.4], 0.84]] as const) {
      const hs: Hole[] = storeys.flatMap(([y0, y1]) => ts.map(t => ({t, w, y0, y1}))), sh: Hole = {t: (ts[0] + ts[1]) / 2, w: t0 ? 2.3 : 2.7, y0: 0.45, y1: 3.2};
      f.wall(rect(t0, t1, 0, TOPW), [...hs, sh], 'greyBrick'); hs.forEach(h => win(f, h, 'lintel')); shop(f, sh);
      courses(f, t0 + 0.12, t1 - 0.02, storeys.flatMap(([y]) => [y + 0.25, y + 1.2]).concat([2.2]), [...hs, sh], 'stone', 0, 0.22, 0.02);
      string(f, t0, t1, 3.95); for (const y of [7.35, 10.6, 13.75]) string(f, t0, t1, y);
      f.dentils(t0, t1, 16.75, 17.05, 0.3, 0.5, 0.07, 'red'); f.run([[0, 17.15], [0.14, 17.15], [0.45, 17.5], [0.45, 17.8], [0, 17.85]], t0, t1, 'copper');
      // mansard with a small dormer
      const q0 = f.at(t0), q1 = f.at(t1), r0 = f.at(t0, -1.4), r1 = f.at(t1, -1.4), b0 = lerp(R[k], R[k + 1], t0 / len), b1 = lerp(R[k], R[k + 1], t1 / len), y1 = 20;
      const s0 = lerp(b0, q0, 1.4 / DEPTH), s1 = lerp(b1, q1, 1.4 / DEPTH), g = new Front(b, b1, b0);
      roof(b, [p3(q0, TOPW), p3(q1, TOPW), p3(r1, y1), p3(r0, y1)], 'slate'); roof(b, [p3(r0, y1), p3(r1, y1), p3(s1, y1), p3(s0, y1)], 'bronze'); roof(b, [p3(s0, y1), p3(s1, y1), p3(b1, TOPW), p3(b0, TOPW)], 'slate');
      under([q0, q1, b1, b0], TOPW - 0.02, 'stone'); f.box(t0, t1, y1 - 0.05, y1 + 0.18, -1.5, -1.28, 'copper'); g.box(0, g.len, y1 - 0.05, y1 + 0.18, -1.5, -1.28, 'copper');
      { const w = t0 ? new Front(b, q1, b1) : new Front(b, b0, q0), n = w.len; w.face([[0, EAVE - 0.6], [n, EAVE - 0.6], [n, TOPW], [n - 1.4, y1], [1.4, y1], [0, TOPW]], [], 0, 'greyBrick'); }
      dormer(f, (ts[0] + ts[1]) / 2, 18.1); dormer(g, g.len / 2, 18.1);
    }
    f.column(0.02, 0.12, 0, 17, 0.07, 'dark', 6); f.column(len, 0.12, 0, 17, 0.07, 'dark', 6);
    // ground floor under the bay: two white-framed double doors between consoles
    const doors: Hole[] = [{t: c0 + 1.6, w: 2, y0: 0.15, y1: 3.2}, {t: c1 - 1.75, w: 2, y0: 0.15, y1: 3.2}];
    f.wall(rect(c0, c1, 0, U), doors, 'greyBrick'); doors.forEach(h => doorway(f, h)); f.quad([c0, U, 0], [c1, U, 0], [c1, U, O], [c0, U, O], 'stone');
    for (const t of [c0 + 0.32, x, c1 - 0.32]) { f.box(t - 0.2, t + 0.2, 2.9, 3.48, 0, 0.52, 'ochre'); f.box(t - 0.16, t + 0.16, 2.5, 2.9, 0, 0.3, 'ochre'); f.box(t - 0.24, t + 0.24, 3.5, U - 0.02, 0, 0.58, 'copper'); }
    const hs: Hole[] = wide.flatMap(([y0, y1]) => [x - 1.65, x + 1.65].map(t => ({t, w: 1.42, y0, y1})));
    const gx = (y: number) => 3.1 - (y - 19.2) * 0.41, YT = 23.6, light: Hole[] = [-0.55, 0.55].map(d => ({t: x + d, w: 0.62, y0: 19.75, y1: 21.3}));
    f.wall([[c0, U], [c1, U], [c1, 19.2], [x + 3.1, 19.2], [x + gx(YT), YT], [x - gx(YT), YT], [x - 3.1, 19.2], [c0, 19.2]], [...hs, ...light], 'greyBrick', O);
    for (const [t, out] of [[c0, false], [c1, true]] as const) { const g = out ? new Front(b, f.at(t, O), f.at(t, 0)) : new Front(b, f.at(t, 0), f.at(t, O)); g.patch(0, O, U, 19.2, 0, 'greyBrick'); }
    hs.forEach(h => win(f, h, 'lintel', O)); light.forEach(h => win(f, h, 'brick', O));
    courses(f, c0 + 0.5, c1 - 0.5, wide.flatMap(([y]) => [y + 0.3, y + 1.35]), hs, 'stone', O, 0.22, 0.02); courses(f, x - 2.2, x + 2.2, [19.9, 20.8], light, 'stone', O, 0.2, 0.02); f.box(x - 1.4, x + 1.4, 22.3, 22.5, O, O + 0.05, 'stone');
    for (const t of [c0, c1]) for (let i = 0; i < 15; i++) { const s = t === c0 ? 1 : -1, w = i % 2 ? 0.5 : 0.34, y = 4.3 + i * 0.92; f.box(Math.min(t, t + s * w), Math.max(t, t + s * w), y, y + 0.46, O, O + 0.07, 'stone'); f.box(Math.min(t, t - s * 0.07), Math.max(t, t - s * 0.07), y, y + 0.46, 0, O + 0.07, 'stone'); }
    for (const y of [3.85, 7.6, 11.1, 14.6]) string(f, c0 - 0.1, c1 + 0.1, y, O);
    f.dentils(c0, c1, 17.95, 18.35, 0.36, 0.5, 0.08, 'ochre', O); f.run([[O, 18.4], [O + 0.14, 18.4], [O + 0.5, 18.85], [O + 0.5, 19.15], [O, 19.25]], c0 - 0.3, c1 + 0.3, 'copper');
    for (const [t, out] of [[c0, false], [c1, true]] as const) { const s = out ? 1 : -1; f.box(Math.min(t, t + s * 0.3), Math.max(t, t + s * 0.3), 18.85, 19.22, -0.6, O, 'copper'); const a = f.at(t, 0), e = lerp(R[k], R[k + 1], t / len); plain(out ? a : e, out ? e : a, 17, 19.2, 'greyBrick'); }
    // cream ornaments between the windows
    const orn = (pts: [number, number][], y: number) => { const r: P2[] = [...pts.map(([w, v]) => [x + w, y + v] as P2), ...[...pts].reverse().map(([w, v]) => [x - w, y + v] as P2)]; f.slab(r, O, O + 0.14, 'ochre'); };
    orn([[0.24, 0], [0.24, 0.3], [0.14, 0.4], [0.22, 0.6], [0.06, 1.35]], 4.75); for (const y of [8.6, 15.45]) orn([[0.05, 0], [0.12, 0.6], [0.26, 0.85], [0.26, 1.2], [0.1, 1.35], [0.14, 1.65], [0.05, 2.05]], y); orn([[0.2, 0], [0.42, 0.25], [0.55, 0.6], [0.42, 1], [0.25, 0.85]], 12.7);
    // grey copings and the cap
    for (const s of [-1, 1]) { const r: P2[] = [[x + s * gx(YT), YT], [x + s * 3.1, 19.25], [x + s * 3.42, 19.25], [x + s * (gx(YT) + 0.3), YT]]; f.slab(s < 0 ? [...r].reverse() : r, O - 0.4, O + 0.14, 'stone'); }
    f.box(x - 1.65, x + 1.65, YT, YT + 0.3, O - 0.4, O + 0.25, 'stone'); f.slab([[x - 1.55, YT + 0.3], [x + 1.55, YT + 0.3], [x, YT + 1.3]], O - 0.4, O + 0.15, 'stone'); beam(f, x, 22.75, O);
    { const g = new Front(b, f.at(c1, O - 0.4), f.at(c0, O - 0.4)), h = (c1 - c0) / 2; g.face([[0, 19], [2 * h, 19], [2 * h, 19.2], [h + 3.1, 19.2], [h + gx(YT), YT], [h - gx(YT), YT], [h - 3.1, 19.2], [0, 19.2]], [], 0, 'greyBrick'); }
    saddle(k, 'slate', c0 / len, c1 / len, 19.2, 22.9);
    const g = new Front(b, R[k + 1], R[k]), wB = g.len, m0 = wB * (1 - c1 / len), m1 = wB * (1 - c0 / len), m = (m0 + m1) / 2;
    back(k, w => [[0, 0], [w, 0], [w, TOPW], [m1, TOPW], [m1, 19.2], [m + 1, 21.76], [m + 1, 22.3], [m + 0.5, 22.3], [m + 0.5, 23.3], [m - 0.5, 23.3], [m - 0.5, 22.3], [m - 1, 22.3], [m - 1, 21.76], [m0, 19.2], [m0, TOPW], [0, TOPW]], 6, [-0.62, 0.62].map(d => ({t: m + d, w: 0.85, y0: 18.6, y1: 20.1})));
  }

  // end walls of the row and chimneys on the party walls
  plain(R[0], Q[0], 0, EAVE, 'greyBrick'); plain(Q[6], R[6], 0, EAVE, 'greyBrick');
  const stack = (k: number, u: number, y0: number, y1: number, s = 0.45) => { const c = lerp(Q[k], R[k], u), a = new Front(b, Q[Math.min(k, 5)], Q[Math.min(k, 5) + 1]), n = a.at(0, 0), t = [(a.at(1, 0)[0] - n[0]), (a.at(1, 0)[1] - n[1])], o = [-t[1], t[0]], v = (i: number, j: number): P2 => [c[0] + (t[0] * i + o[0] * j) * s, c[1] + (t[1] * i + o[1] * j) * s]; for (const [p, q] of [[v(-1, 1), v(1, 1)], [v(1, 1), v(1, -1)], [v(1, -1), v(-1, -1)], [v(-1, -1), v(-1, 1)]]) { const f = new Front(b, p, q); f.patch(0, f.len, y0, y1, 0, 'greyBrick'); f.box(-0.08, f.len + 0.08, y1 - 0.02, y1 + 0.2, -0.2, 0.08, 'stone'); } roof(b, [p3(v(-1, 1), y1 + 0.1), p3(v(1, 1), y1 + 0.1), p3(v(1, -1), y1 + 0.1), p3(v(-1, -1), y1 + 0.1)], 'dark'); };
  for (const [k, u] of [[1, 0.35], [1, 0.8], [2, 0.75], [3, 0.4], [4, 0.8], [5, 0.5]] as const) stack(k, u, 16, k === 3 || k === 4 ? 21.6 : 20.2);

  // --- low roofs between the hall and the houses ----------------------------------------------------------------------------------------------
  const low: P2[] = [L.at(H1, -HD), [-23.4, -18.73], R[0], R[1], R[2], R[3], R[4], [-0.97, 8.95], [0.73, 8.76], [8.8, 18.7], L.at(W0, -WD)], shape = low.map(([x, z]) => new T.Vector2(x, z));
  for (const t of T.ShapeUtils.triangulateShape(shape, [])) roof(b, t.map(i => p3(low[i], 5.6)), 'bronze');
  { const f = new Front(b, low[1], low[2]), hs: Hole[] = [1.6, 3.6, 5.6].filter(t => t < f.len - 0.8).map(t => ({t, w: 1.1, y0: 1.6, y1: 3.6})); f.wall(rect(0, f.len, 0, 5.6), hs, 'brick'); hs.forEach(h => f.glaze(h, {lights: 2, transoms: [2.9], frame: 'white', bar: 0.08})); }
  plain(low[0], low[1], 0, 5.6, 'brick'); plain(low[6], low[7], 0, 5.6, 'brick'); plain(low[7], low[8], 0, 5.6, 'brick'); plain(low[8], low[9], 0, 5.6, 'brick'); plain(low[9], low[10], 0, 5.6, 'brick');
}
