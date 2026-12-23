/**
 * Portuguese Synagogue (Esnoga), Mr. Visserplein 3 (Elias Bouman, 1671-1675): the great brick hall under a hidden four-ridged roof, inside
 * the ring of low tiled ranges on the Mr. Visserplein, the Muiderstraat and the Jonas Daniël Meijerplein. BAG 0363100012170255 (hall),
 * ...170253, ...170258 and ...181882 (ranges), ...170254 (caretaker's house, 1938).
 *
 * Outline: OpenStreetMap / BAG; heights: 3DBAG LoD2.2 (street +1.76 m NAP). Fronts measured on elevations rectified from Gemeente Amsterdam
 * panoramas (CC BY 4.0): b_20250130_1255_Track01_Sphere_00057 and recording_2025-06-19_06-21-49_00604/_00607 (Muiderstraat),
 * TMX7316010203-002541_pano_0000_001031/_001032 and recording_2025-06-19_06-21-49_00595 (Mr. Visserplein),
 * recording_2025-06-19_03-28-47_03000/_02994 and b_20241203_1333_Track01_Sphere_00156 (Jonas Daniël Meijerplein).
 * The hall's south-east side is not seen from a street; it repeats the north-west side.
 *
 * Corners are given in metres east and south of the anchor and turned into the model's axes by `g`.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {upwardRoofPlane} from './house-geometry';
import {Front, outline, rect, roof, round, type Col, type Hole, type P2} from './masonry-front-kit';

/** Metres east and south of the anchor in the model's own axes, which the catalogue turns back by its north offset (28.67 degrees). */
const TURN = 28.672090322555675 * Math.PI / 180;
const g = (x: number, z: number): P2 => [x * Math.cos(TURN) + z * Math.sin(TURN), z * Math.cos(TURN) - x * Math.sin(TURN)];
/** The hall's corners. */
const HN: P2 = g(4.3, -14.3), HE: P2 = g(36.2, 3.2), HS: P2 = g(22.9, 28.5), HW: P2 = g(-9.3, 10.4);
/** Street corners of the ranges. */
const W: P2 = g(-45.4, -1.05), N: P2 = g(-6.6, -28.6), E: P2 = g(33.8, -5.6), S: P2 = g(4.5, 26.6), S1: P2 = g(4.3, 27.0), S2: P2 = g(17.6, 34.3), S3: P2 = g(19.7, 30.6), S4: P2 = g(6.4, 23.4);
/** Court side of the ranges, from the Muiderstraat end round to the Meijerplein end. */
const COURT: P2[] = [g(31.9, -2.3), g(3.6, -18.2), g(-7.3, -23.6), g(-9.3, -22.3), g(-16.4, -12.0), g(-23.6, 2.4), g(-23.2, 6.0), g(-12.9, 11.8), S4];
/** Ridge and gutter, metres behind and before the wall of a range. */
const D = 2.3, ov = 0.38;
const EAVE = 3.7, RIDGE = 6.05, CORNICE = 18.6, TOP = 20.0;

export function buildPortugueseSynagogue(b: BuildingTools) {
  const solid = (f: Front, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: Col) => { f.box(t0, t1, y0, y1, o0, o1, c); if (o0 <= 0) f.quad([t1, y0, o0], [t0, y0, o0], [t0, y1, o0], [t1, y1, o0], c); };
  const lift = ([x, z]: P2, y: number): [number, number, number] => [x, y, z];
  const flat = (ring: P2[], y: number, c: Col) => b.add(upwardRoofPlane(new T.Shape(ring.map(p => new T.Vector2(p[0], p[1]))), y), c);
  /** A front 3 mm clear of its neighbours at the corners, so that every wall stays a sheet of its own. */
  const own = (p: P2, q: P2) => { const f = new Front(b, p, q); return new Front(b, f.at(0, 0.003), f.at(f.len, 0.003)); };

  // --- the hall ---------------------------------------------------------------------------------------------------------------------------------
  /** Leaded window: iron grid in a dark frame. */
  const leaded = (f: Front, h: Hole, rows: number) => {
    const arch = (h.rise ?? 0) > 0.5, top = arch ? h.y1 - h.w / 2 : h.y1;
    f.glaze(h, {frame: 'dark', glass: 'glass', depth: 0.26, lights: 5, transoms: Array.from({length: rows - 1}, (_, i) => h.y0 + (top - h.y0) * (i + 1) / (arch ? rows - 1 : rows)), bar: 0.055});
    f.box(h.t - h.w / 2 - 0.12, h.t + h.w / 2 + 0.12, h.y0 - 0.2, h.y0, 0, 0.12, 'stone');
    if (arch) f.hood(h, 'brick', 0.32, 0.05, 0.02); else f.box(h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, h.y1, h.y1 + 0.32, 0, 0.05, 'brick');
  };
  const pot = (f: Front, t: number, o: number, y: number) => { const [x, z] = f.at(t, o); b.add(new T.CylinderGeometry(0.42, 0.26, 0.55, 8), 'stone', x, y + 0.42, z); b.add(new T.CylinderGeometry(0.5, 0.5, 0.14, 8), 'stone', x, y + 0.74, z); b.add(new T.CylinderGeometry(0.24, 0.32, 0.16, 8), 'stone', x, y + 0.08, z); };
  interface Side {axes: number[]; wide?: number; piers: number[]; rails: [number, number][]; oculus?: number; ends: number}
  const hall = (f: Front, s: Side) => {
    const L = f.len, holes = s.axes.map(t => round(t, t === s.wide ? 2.6 : 2.36, 5.75, t === s.wide ? 12.3 : 12.2)), upper: Hole[] = s.axes.map(t => ({t, w: t === s.wide ? 2.6 : 2.3, y0: 13.65, y1: 16.05}));
    f.wall(rect(0, L, 0, 18.4), [...holes, ...upper], 'brick', 0, 0.26);
    holes.forEach(h => leaded(f, h, 7)); upper.forEach(h => leaded(f, h, 4));
    const strips: [number, number][] = [[0, 1.35], ...s.piers.map(t => [t - 0.75, t + 0.75] as [number, number]), [L - 1.35, L]];
    f.box(0, L, 0, 0.9, 0, 0.12, 'stone');
    for (const [a, z] of strips) {
      f.box(a, z, 0, 16.75, 0, 0.3, 'brick'); f.box(a - 0.05, z + 0.05, 0, 0.9, 0.3, 0.38, 'stone'); f.box((a + z) / 2 - 0.04, (a + z) / 2 + 0.04, 13.0, 14.1, 0.3, 0.37, 'dark'); f.box((a + z) / 2 - 0.04, (a + z) / 2 + 0.04, 15.6, 16.5, 0.3, 0.37, 'dark');
    }
    // entablature: architrave, frieze and a far-projecting cornice that breaks forward over the pilasters
    const moulding = (o: number): P2[] => [[0, 16.75], [o + 0.12, 16.75], [o + 0.16, 17.2], [o + 0.08, 17.25], [o + 0.08, 17.85], [o + 0.35, 18.0], [o + 0.8, 18.3], [o + 0.85, CORNICE], [0, CORNICE]];
    f.run(moulding(0), s.ends ? -0.85 : 0, s.ends ? L + 0.85 : L, 'stone');
    for (const [a, z] of strips) f.run(moulding(0.3).map(([o, y]) => [o, y === CORNICE ? y + 0.02 : y === 16.75 ? y - 0.02 : y] as P2), a - 0.06 - (a < 0.1 && s.ends ? 1.1 : 0), z + 0.06 + (z > L - 0.1 && s.ends ? 1.1 : 0), 'stone');
    // attic: piers with stone pots, open balustrades at the ends, panelled brick between
    const back = -0.55;
    for (const [a, z] of strips) { solid(f, a, z, CORNICE, TOP - 0.18, back, 0.12, 'brick'); solid(f, a - 0.07, z + 0.07, TOP - 0.18, TOP + 0.02, back - 0.07, 0.2, 'stone'); pot(f, (a + z) / 2, -0.2, TOP); }
    const [m0, m1] = [s.piers[0] + 0.75, s.piers[1] - 0.75];
    solid(f, m0, m1, CORNICE, TOP - 0.22, back + 0.08, 0.02, 'brick'); solid(f, m0, m1, TOP - 0.22, TOP - 0.04, back, 0.1, 'stone');
    const n = 3, p = (m1 - m0) / n; for (let i = 0; i < n; i++) if (!(s.oculus && i === 1)) { const h: Hole = {t: m0 + p * (i + 0.5), w: p - 0.9, y0: 18.95, y1: 19.5}; f.slab([[h.t - h.w / 2 - 0.12, h.y0 - 0.12], [h.t + h.w / 2 + 0.12, h.y0 - 0.12], [h.t + h.w / 2 + 0.12, h.y1 + 0.12], [h.t - h.w / 2 - 0.12, h.y1 + 0.12]], 0.02, 0.09, 'brick', [outline(h)]); }
    for (const [a, z] of s.rails) {
      solid(f, a, z, CORNICE, 18.8, -0.35, 0.05, 'stone'); solid(f, a, z, 19.62, TOP - 0.18, -0.36, 0.06, 'stone');
      const k = Math.round((z - a) / 0.4); for (let i = 0; i < k; i++) { const t = a + (z - a) * (i + 0.5) / k; f.column(t, -0.15, 18.8, 19.62, 0.1, 'stone', 6); }
    }
    for (let i = 1; i < s.rails.length; i++) { const a = s.rails[i - 1][1], z = s.rails[i][0]; if (z - a < 1.5) { solid(f, a, z, CORNICE, TOP - 0.18, -0.4, 0.08, 'brick'); solid(f, a - 0.05, z + 0.05, TOP - 0.18, TOP - 0.02, -0.46, 0.14, 'stone'); } }
    if (s.oculus) { const c = s.oculus, y = 19.55; f.put(new T.CylinderGeometry(1.3, 1.3, 0.8, 20).rotateX(Math.PI / 2).translate(c, y, -0.2), 'brick'); solid(f, c - 0.98, c + 0.98, CORNICE, 20.42, -0.5, 0.22, 'brick'); f.disc(c, y, 0.86, 0.26, 'glass', 18); const ring = (q: number): P2[] => Array.from({length: 20}, (_, i) => [c + q * Math.cos(i * Math.PI / 10), y + q * Math.sin(i * Math.PI / 10)]); f.slab(ring(1.34), 0.1, 0.4, 'stone', [ring(0.84)]); for (const w of [-0.3, 0.3]) { f.box(c + w - 0.03, c + w + 0.03, y - 0.82, y + 0.82, 0.27, 0.33, 'dark'); f.box(c - 0.82, c + 0.82, y + w - 0.03, y + w + 0.03, 0.27, 0.34, 'dark'); } }
    for (const t of [1.6, L - 1.6]) f.column(t, 0.16, 0.2, 16.75, 0.09, 'dark', 6);
  };
  const long: Omit<Side, 'ends'> = {axes: [3.95, 8.45, 13.95, 17.85, 21.75, 27.4, 32.05], piers: [11.4, 24.15], rails: [[1.4, 5.7], [6.5, 10.6], [24.95, 29.2], [30.0, 35.0]]};
  const short: Omit<Side, 'ends'> = {axes: [4.2, 10.5, 14.2, 17.9, 24.1], wide: 14.2, piers: [7.35, 21.15], rails: [[1.4, 6.55], [21.95, 26.8]], oculus: 14.2};
  const ne = own(HE, HN), nw = own(HN, HW), sw = own(HW, HS), se = own(HS, HE);
  hall(ne, {...long, ends: 1}); hall(sw, {...long, ends: 1}); hall(nw, {...short, ends: 0}); hall(se, {...short, ends: 0});
  { // the court entrance under the middle window: a plain stone doorcase
    const c = 14.2; nw.box(c - 1.75, c + 1.75, 0.12, 4.6, 0.12, 0.35, 'ochre'); nw.box(c - 1.15, c + 1.15, 0.3, 3.9, 0.35, 0.42, 'bronze'); nw.box(c - 0.04, c + 0.04, 0.3, 3.9, 0.42, 0.48, 'dark'); nw.box(c - 2.0, c + 2.0, 4.6, 5.0, 0, 0.6, 'ochre'); solid(nw, c - 2.0, c + 2.0, 0, 0.25, 0, 1.2, 'ochre');
  }
  // The roof inside the attic: steep slopes on all four sides up to one level ridge, with three gutters sunk between them.
  const hl = ne.len, U: P2 = [(HE[0] - HN[0]) / hl, (HE[1] - HN[1]) / hl], V: P2 = [-U[1], U[0]], DV = nw.len;
  const R = (u: number, v: number, y: number): [number, number, number] => [HN[0] + U[0] * u + V[0] * v, y, HN[1] + U[1] * u + V[1] * v];
  const e0 = 0.5, e1 = 4.3, y0 = 18.75, y1 = 23.35, u1 = hl - e1, v1 = DV - e1;
  roof(b, [R(e0, e0, y0), R(hl - e0, e0, y0), R(u1, e1, y1), R(e1, e1, y1)], 'slate'); roof(b, [R(e0, DV - e0, y0), R(hl - e0, DV - e0, y0), R(u1, v1, y1), R(e1, v1, y1)], 'slate');
  roof(b, [R(e0, e0, y0 + 0.012), R(e0, DV - e0, y0 + 0.012), R(e1, v1, y1 + 0.012), R(e1, e1, y1 + 0.012)], 'slate'); roof(b, [R(hl - e0, e0, y0 + 0.012), R(hl - e0, DV - e0, y0 + 0.012), R(u1, v1, y1 + 0.012), R(u1, e1, y1 + 0.012)], 'slate');
  const prof: P2[] = [[e1, y1], [8.2, 19.6], [11.4, 23.1], [14.1, 21.3], [DV - 11.4, 23.1], [DV - 8.2, 19.6], [v1, y1]];
  for (let i = 1; i < prof.length; i++) roof(b, [R(e1, ...prof[i - 1]), R(u1, ...prof[i - 1]), R(u1, ...prof[i]), R(e1, ...prof[i])], 'slate');
  for (const u of [e1, u1]) { const g: number[] = []; for (let i = 0; i + 1 < prof.length; i++) { const p = [R(u, prof[i][0], y1), R(u, prof[i][0], prof[i][1]), R(u, prof[i + 1][0], prof[i + 1][1]), R(u, prof[i + 1][0], y1)], k = u === e1 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; for (const j of k) g.push(...p[j]); } const m = new T.BufferGeometry(); m.setAttribute('position', new T.Float32BufferAttribute(g, 3)); m.computeVertexNormals(); b.add(m, 'slate'); }
  flat([HN, HE, HS, HW], y0 - 0.02, 'copper'); flat([HN, HE, HS, HW], 18.395, 'copper');
  for (const [u, v] of [[e1, e1], [u1, e1], [e1, v1], [u1, v1]]) { const [x, , z] = R(u, v, 0); b.add(new T.CylinderGeometry(0.2, 0.34, 0.8, 8), 'stone', x, y1 + 0.35, z); b.add(new T.SphereGeometry(0.36, 8, 6), 'stone', x, y1 + 1.0, z); b.add(new T.ConeGeometry(0.12, 0.4, 6), 'stone', x, y1 + 1.5, z); }
  /** Low flat-roofed annexes and the passage between them, against the hall's south-east side. */
  const annex = (ring: P2[], h: number) => { ring.forEach((p, i) => { if (!i) return; const f = own(ring[i - 1], p), n = Math.max(1, Math.floor(f.len / 2.6)), hs: Hole[] = Array.from({length: n}, (_, k) => [0.9, 3.7].map(y => ({t: f.len * (k + 0.5) / n, w: 1.15, y0: y, y1: y + 1.9}))).flat(); f.wall(rect(0, f.len, 0, h), hs, 'brick', 0, 0.16); hs.forEach(x => sash(f, x, 2, 3)); f.box(0, f.len, h - 0.3, h + 0.08, 0, 0.12, 'stone'); }); flat(ring, h - 0.03, 'copper'); };

  // --- pieces of the low ranges ----------------------------------------------------------------------------------------------------------------------------
  /** White box-framed sash with small panes. */
  const sash = (f: Front, h: Hole, lights = 4, rows = 5, o = 0) => {
    f.glaze(h, {frame: 'white', glass: 'glass', depth: 0.12, lights, transoms: Array.from({length: rows - 1}, (_, i) => h.y0 + 0.06 + (h.y1 - h.y0 - 0.12) * (i + 1) / rows), bar: 0.05}, o);
    const w = 0.12, r = outline({...h, w: h.w - 2 * w, y0: h.y0 + w, y1: h.y1 - w}); f.slab(outline(h), o - 0.055, o + 0.05, 'white', [r]);
    f.box(h.t - h.w / 2 - 0.06, h.t + h.w / 2 + 0.06, h.y0 - 0.1, h.y0, o, o + 0.13, 'ochre');
  };
  /** Panelled street door in a white frame with a fanlight. */
  const door = (f: Front, h: Hole, o = 0) => {
    const y = h.y1 - 0.62; f.glaze({...h, y0: y}, {frame: 'white', depth: 0.12, lights: 3, bar: 0.06}, o); f.slab(outline(h), o - 0.055, o + 0.05, 'white', [outline({...h, w: h.w - 0.24, y1: h.y1 - 0.12})]);
    f.box(h.t - h.w / 2 + 0.12, h.t + h.w / 2 - 0.12, h.y0, y, o - 0.16, o - 0.08, 'bronze'); f.box(h.t - h.w / 2, h.t + h.w / 2, y - 0.04, y + 0.06, o - 0.16, o + 0.02, 'white');
    for (const [a, z] of [[0.15, 0.85], [1.0, y - h.y0 - 0.15]]) f.box(h.t - h.w / 2 + 0.26, h.t + h.w / 2 - 0.26, h.y0 + a, h.y0 + z, o - 0.08, o - 0.03, 'bronze');
  };
  const steps = (f: Front, t: number, w: number, y: number) => { const n = Math.max(1, Math.round(y / 0.2)); for (let i = 0; i < n; i++) solid(f, t - w / 2, t + w / 2, y * i / n, y * (i + 1) / n, 0, 0.28 * (n - i) + 0.35, 'ochre'); };
  const cellar = (f: Front, t: number) => { f.box(t - 0.68, t + 0.68, 0.12, 0.72, 0, 0.05, 'white'); for (const s of [-1, 1]) f.box(t + s * 0.31 - 0.25, t + s * 0.31 + 0.25, 0.2, 0.64, 0.05, 0.1, 'dark'); };
  /** Hatch dormer: a shuttered opening in the tiles under a lean-to of its own. */
  const hatch = (f: Front, t: number, round_ = false) => {
    const o = -0.3, back = (y: number) => -(D + ov) * (y - EAVE) / (RIDGE - EAVE) + ov, a = 4.05, z = 5.4;
    solid(f, t - 0.62, t + 0.62, a, z, back(z) - 0.1, o, 'concrete'); f.box(t - 0.64, t + 0.64, a + 0.36, z, o, o + 0.11, 'white'); f.box(t - 0.46, t + 0.46, a + 0.5, z - 0.14, o + 0.11, o + 0.16, round_ ? 'glass' : 'bronze'); if (!round_) f.box(t - 0.03, t + 0.03, a + 0.5, z - 0.14, o + 0.16, o + 0.2, 'dark');
    f.quad([t - 0.76, z, o + 0.28], [t + 0.76, z, o + 0.28], [t + 0.76, z + 0.3, back(z + 0.3) - 0.05], [t - 0.76, z + 0.3, back(z + 0.3) - 0.05], 'concrete'); f.box(t - 0.76, t + 0.76, z - 0.1, z, o - 0.1, o + 0.28, 'white');
  };
  const eaves = (f: Front, t0: number, t1: number, y = EAVE) => { f.box(t0, t1, y - 0.28, y - 0.02, 0, 0.2, 'white'); f.run([[0.2, y - 0.16], [0.36, y - 0.12], [0.4, y + 0.04], [0.2, y + 0.04]], t0, t1, 'dark'); };
  const down = (f: Front, t: number, top = EAVE - 0.3) => { f.column(t, 0.13, 0.1, top, 0.07, 'red', 6); f.box(t - 0.16, t + 0.16, top - 0.3, top, 0, 0.28, 'red'); };
  const railing = (f: Front, t0: number, t1: number, gaps: [number, number][] = []) => { let a = t0; for (const [g, z] of [...gaps, [t1, t1] as [number, number]]) { if (g - a > 0.4) { for (const y of [0.18, 0.98]) solid(f, a, g, y, y + 0.05, 0.92, 0.96, 'bronze'); for (const t of [a, g - 0.04]) f.box(t, t + 0.04, 0.98, 1.03, 0, 0.94, 'bronze'); const n = Math.round((g - a) / 0.36); for (let i = 0; i <= n; i++) { const t = a + 0.02 + (g - a - 0.04) * i / n; solid(f, t - 0.018, t + 0.018, 0, i % 5 ? 1.12 : 1.25, 0.925, 0.955, 'bronze'); } } a = z; } };

  // --- Mr. Visserplein: two runs of dwellings either side of the gate ------------------------------------------------------------------------------------------------
  const visser = own(N, W), Lv = visser.len, G0 = 21.6, G1 = 26.3, GC = 23.95;
  { const f = visser, ws = [2.3, 7.7, 11.3, 16.6, 19.4, 28.1, 31.2, 37.3, 40.2, 43.1, 45.7].map(t => ({t, w: 1.42, y0: 1.05, y1: 3.12} as Hole)), ds = [13.9, 34.6].map(t => ({t, w: 1.25, y0: 0.42, y1: 3.12} as Hole));
    const arch: Hole = {t: GC, w: 2.8, y0: 0, y1: 4.75, rise: 1.4}, inside = (t: number) => t < G0 || t > G1;
    f.wall(rect(0, G0, 0, EAVE), [...ws, ...ds].filter(h => inside(h.t) && h.t < G0), 'greyBrick', 0, 0.16); f.wall(rect(G1, Lv, 0, EAVE), [...ws, ...ds].filter(h => h.t > G1), 'greyBrick', 0, 0.16);
    ws.forEach(h => sash(f, h)); ds.forEach(h => { door(f, h); steps(f, h.t, 1.7, 0.42); });
    f.box(4.2, 5.6, 1.05, 3.12, 0, 0.05, 'greyBrick'); for (const t of [32.6, 36.0, 38.8, 41.7, 44.4, 18.0]) cellar(f, t);
    eaves(f, 0, G0); eaves(f, G1, Lv); for (const t of [6.2, 20.9, 27.0, 39.0]) down(f, t); for (const t of [8.0, 15.6, 36.3, 39.7]) hatch(f, t);
    railing(f, 10.2, G0 - 1.1, [[13.0, 14.8]]); railing(f, 30.0, Lv - 0.2, [[33.7, 35.5]]);
    // gate: brick front with swept shoulders and a flat stone cap
    const side: P2[] = [[G1, 0], [G1, 3.95], [G1 - 0.12, 4.65], [G1 - 0.42, 5.15], [G1 - 0.85, 5.4], [G1 - 0.85, 6.1]], mirror = side.map(([t, y]) => [2 * GC - t, y] as P2).reverse(), ring = [...side, ...mirror];
    f.slab(ring, -2.6, 0.22, 'greyBrick', [outline(arch, 0, 12)]); f.face([...ring].reverse(), [outline(arch, 0, 12)], -2.6, 'greyBrick');
    for (const half of [side, mirror]) for (let i = half === side ? 2 : 1; i < half.length - (half === side ? 1 : 1); i++) { const p = half[i - 1], q = half[i], d = Math.hypot(q[0] - p[0], q[1] - p[1]), n: P2 = [(q[1] - p[1]) / d * 0.16, -(q[0] - p[0]) / d * 0.16]; f.slab([p, [p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]], q], -0.3, 0.34, 'ochre'); }
    for (const s of [-1, 1]) solid(f, GC + s * 1.85 - 0.42, GC + s * 1.85 + 0.42, 5.4, 5.62, -0.2, 0.36, 'ochre');
    solid(f, GC - 1.7, GC + 1.7, 6.08, 6.34, -0.35, 0.45, 'ochre'); f.hood(arch, 'brick', 0.3, 0.07, 0.03, 0.22); f.keystone(arch, 'ochre', 0.42, -0.02, 0.62, 0.16, 0.22);
    f.face(outline(arch, 0, 12), [], -0.45, 'bronze'); for (const t of [-1.36, -0.7, 0, 0.7, 1.36]) f.box(GC + t - 0.035, GC + t + 0.035, 0, 3.35, -0.45, -0.38, 'dark'); f.box(GC - 1.4, GC + 1.4, 3.3, 3.45, -0.45, -0.36, 'dark'); f.box(GC - 1.4, GC + 1.4, 1.2, 1.3, -0.45, -0.37, 'dark');
  }

  // --- Muiderstraat: the panelled garden wall and its stone gate ---------------------------------------------------------------------------------------------------------
  const muider = own(E, N), Lm = muider.len, PC = 11.1;
  { const f = muider, arch = round(PC, 1.75, 0.02, 2.85);
    f.wall(rect(0, Lm, 0, EAVE), [arch], 'greyBrick', 0, 0.45); eaves(f, 0, PC - 1.75); eaves(f, PC + 1.75, Lm); f.box(0, PC - 1.7, 0, 0.45, 0, 0.1, 'greyBrick'); f.box(PC + 1.7, Lm, 0, 0.45, 0, 0.1, 'greyBrick');
    const posts = [0.35, 4.6, 9.0, 13.3, 17.7, 22.1, 26.5, 30.4, 33.9];
    posts.forEach((t, i) => { f.box(t - 0.3, t + 0.3, 0, EAVE - 0.3, 0, 0.16, 'greyBrick'); const z = posts[i + 1]; if (!z || (t < PC && z > PC)) return; const a = t + 0.75, c = z - 0.75, r = (x: number): P2[] => [[a + x, 0.95 + x], [c - x, 0.95 + x], [c - x, 2.75 - x], [a + x, 2.75 - x]]; f.slab(r(0), 0, 0.12, 'greyBrick', [r(0.28)]); });
    for (const t of [14.2, 26.9, 40.4]) down(f, t); hatch(f, 39.9);
    // stone gate with pediment and vase
    f.slab(rect(PC - 1.75, PC + 1.75, 0, 3.95), 0, 0.42, 'ochre', [outline(arch, 0, 12)]); f.face(outline(arch, 0, 12), [], -0.4, 'bronze'); f.box(PC - 0.03, PC + 0.03, 0.02, 2.8, -0.4, -0.34, 'dark'); f.hood(arch, 'ochre', 0.2, 0.08, 0.02, 0.42); f.keystone(arch, 'ochre', 0.36, -0.04, 0.5, 0.18, 0.42);
    for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) f.box(PC + s * 1.38 - 0.32, PC + s * 1.38 + 0.32, 0.12 + i * 0.52, 0.52 + i * 0.52, 0.42, 0.53, 'ochre'); f.box(PC + s * 1.38 - 0.4, PC + s * 1.38 + 0.4, 3.3, 3.5, 0.42, 0.62, 'ochre'); }
    solid(f, PC - 1.95, PC + 1.95, 3.95, 4.2, -0.3, 0.78, 'ochre'); f.slab([[PC - 1.7, 4.2], [PC + 1.7, 4.2], [PC, 5.0]], -0.2, 0.45, 'ochre'); for (const s of [-1, 1]) { const r: P2[] = [[PC, 5.0], [PC + s * 1.95, 4.2], [PC + s * 1.95, 4.38], [PC, 5.2]]; f.slab(s < 0 ? [...r].reverse() : r, -0.3, 0.75, 'ochre'); } f.disc(PC, 4.55, 0.2, 0.5, 'gold', 12);
    const [x, z] = f.at(PC, 0.2); b.add(new T.CylinderGeometry(0.2, 0.26, 0.3, 8), 'ochre', x, 5.3, z); b.add(new T.SphereGeometry(0.28, 8, 6), 'ochre', x, 5.65, z); b.add(new T.ConeGeometry(0.14, 0.4, 6), 'ochre', x, 6.0, z);
  }

  // --- Jonas Daniël Meijerplein ---------------------------------------------------------------------------------------------------------------------------------------------
  const meijer = own(W, S), Lj = meijer.len;
  { const f = meijer, ws = [1.6, 4.3, 9.8, 12.7, 15.5, 18.3, 27.4, 32.1, 35.8, 38.3, 42.0, 45.2, 48.6, 51.9].map(t => ({t, w: 1.48, y0: 1.25, y1: 3.3} as Hole)); ws.push({t: 24.8, w: 1.05, y0: 1.25, y1: 3.3});
    const d: Hole = {t: 7.4, w: 1.05, y0: 0.72, y1: 3.3}, porch = round(55.75, 1.3, 0.66, 3.25);
    f.wall(rect(0, Lj, 0, EAVE), [...ws, d, porch], 'greyBrick', 0, 0.16); ws.forEach(h => sash(f, h, h.w > 1.2 ? 4 : 3)); f.blind(porch, 'bronze', 0.15); f.hood(porch, 'brick', 0.22, 0.06, 0.02); f.box(porch.t - 0.03, porch.t + 0.03, 0.66, 3.2, -0.15, -0.09, 'dark'); steps(f, porch.t, 1.8, 0.66); door(f, d); steps(f, d.t, 1.9, 0.7);
    f.box(20.4, 22.0, 1.25, 3.3, 0, 0.05, 'greyBrick'); for (const t of [4.6, 9.9, 12.8, 15.5, 18.2, 22.9, 29.0, 33.1, 38.3, 45.2]) cellar(f, t);
    eaves(f, 0, Lj); for (const t of [14.1, 30.0, 34.4, 44.0]) down(f, t); hatch(f, 7.7); railing(f, 0.2, Lj, [[6.4, 8.5], [54.7, Lj]]);
  }
  const verger = own(S1, S2), Lh = verger.len;
  { const f = verger, ws = [1.7, 4.7, 8.0, 11.1, 12.95].map(t => ({t, w: 1.1, y0: 1.2, y1: 3.1} as Hole)), d: Hole = {t: 14.4, w: 0.95, y0: 0.45, y1: 3.1};
    f.wall(rect(0, Lh, 0, EAVE), [...ws, d], 'greyBrick', 0, 0.16);
    ws.forEach(h => sash(f, h, 2, 2)); door(f, d); steps(f, d.t, 1.4, 0.4); eaves(f, 0, Lh); down(f, 0.4); hatch(f, 7.6, true);
  }
  const step = own(S, S1); step.face(rect(0, step.len, 0, EAVE), [], 0, 'greyBrick');
  { const f = own(S2, S3), h: Hole = {t: f.len / 2, w: 0.9, y0: 4.0, y1: 5.1}; f.wall([[0, 0], [f.len, 0], [f.len, EAVE], [f.len - 1.75, RIDGE], [0, EAVE]], [h, {t: 1.2, w: 0.9, y0: 1.2, y1: 2.9}, {t: 3.1, w: 0.9, y0: 1.2, y1: 2.9}], 'greyBrick', 0, 0.16); for (const x of [h, {t: 1.2, w: 0.9, y0: 1.2, y1: 2.9}, {t: 3.1, w: 0.9, y0: 1.2, y1: 2.9}]) sash(f, x, 2, 2); }

  // --- roofs of the ranges: tiled slopes to a ridge, a flat roof with glass lanterns over the wide west corner ------------------------------------------------------------------
  const cut = (p: P2, q: P2, d: number, r: P2, s: P2, e: number): P2 => { // where two edges meet after moving d and e metres into the block
    const u = [q[0] - p[0], q[1] - p[1]], v = [s[0] - r[0], s[1] - r[1]], lu = Math.hypot(u[0], u[1]), lv = Math.hypot(v[0], v[1]), a = [p[0] + u[1] / lu * d, p[1] - u[0] / lu * d], c = [r[0] + v[1] / lv * e, r[1] - v[0] / lv * e];
    const k = ((c[0] - a[0]) * v[1] - (c[1] - a[1]) * v[0]) / (u[0] * v[1] - u[1] * v[0]); return [a[0] + u[0] * k, a[1] + u[1] * k];
  };
  // both cuts run against the viewer's order, so "into the block" is a negative step for the fronts
  const corner = (p: P2, q: P2, r: P2, s: P2, d: number) => cut(p, q, d, r, s, d);
  const oN = corner(E, N, N, W, -ov), oW = corner(N, W, W, S, -ov), rN = corner(E, N, N, W, D), rW = corner(N, W, W, S, D), oE = lift(muider.at(0, ov), 0), rE = muider.at(0, -D), rS = meijer.at(Lj, -D), oS = meijer.at(Lj, ov), o2: P2 = [oE[0], oE[2]];
  const slope = (p: P2, q: P2, r: P2, s: P2, k: number, lo = EAVE, c: Col = 'concrete') => roof(b, [lift(p, lo + k * 0.012), lift(q, lo + k * 0.012), lift(r, RIDGE + k * 0.012), lift(s, RIDGE + k * 0.012)], c);
  slope(o2, oN, rN, rE, 0); slope(oN, visser.at(G0, ov), visser.at(G0, -D), rN, 1); slope(visser.at(G1, ov), oW, rW, visser.at(G1, -D), 1);
  for (const [a, z] of [[G0, G0 + 0.8], [G1 - 0.8, G1]]) slope(visser.at(a, 0), visser.at(z, 0), visser.at(z, -D), visser.at(a, -D), 1, EAVE + (RIDGE - EAVE) * ov / (D + ov)); slope(oW, oS, rS, rW, 0);
  for (const [p, q] of [[o2, oN], [oN, visser.at(G0, ov)], [visser.at(G1, ov), oW], [oW, oS]] as [P2, P2][]) { const f = new Front(b, p, q); solid(f, 0, f.len, EAVE - 0.05, EAVE + 0.03, -0.12, 0.02, 'dark'); }
  const mN = muider.at(Lm - 6.2, -D), iN = COURT[2];
  slope(COURT[0], COURT[1], muider.at(33.0, -D), rE, 1, 3.4); slope(COURT[1], iN, mN, muider.at(33.0, -D), 0, 3.4); slope(COURT[8], COURT[7], meijer.at(38.0, -D), rS, 1, 3.4);
  flat([rW, rN, mN, COURT[2], COURT[3], COURT[4], COURT[5], COURT[6], COURT[7], meijer.at(38.0, -D)], RIDGE - 0.004, 'copper');
  for (const [f, a, z] of [[visser, 2.8, G0], [visser, G1, Lv - 2.8], [muider, 0, Lm - 2.8], [meijer, 2.8, Lj]] as [Front, number, number][]) solid(f, a, z, RIDGE - 0.02, RIDGE + 0.14, -D - 0.14, -D + 0.14, 'concrete');
  const vR = verger.at(0, -2.3), vR1 = verger.at(Lh, -2.3); slope(verger.at(0, ov), verger.at(Lh, ov), vR1, vR, 1); slope(S3, S4, vR, vR1, 0, 3.4);
  for (const f of [own(S4, S1), own(S, S4)]) { const west = f.len > 4, r = west ? f.len - 2.3 : D; f.face(west ? [[0, 0], [f.len, 0], [f.len, EAVE], [r, RIDGE], [0, 3.4]] : [[0, 0], [f.len, 0], [f.len, 3.4], [r, RIDGE], [0, EAVE]], [], 0.02, 'greyBrick'); }
  // court walls
  const flipped = [...COURT].reverse();
  for (let i = 1; i < flipped.length; i++) {
    const p = flipped[i - 1], q = flipped[i], f = own(q, p), tall = i > 1 && i < 7, y = tall ? RIDGE : 3.4, n = Math.floor(f.len / 3.1), hs: Hole[] = Array.from({length: n}, (_, k) => ({t: f.len * (k + 0.5) / n, w: tall ? 1.7 : 1.2, y0: tall ? 0.6 : 1.0, y1: tall ? 3.2 : 2.8}));
    f.wall(rect(0, f.len, 0, y), hs, 'greyBrick', 0, 0.16); hs.forEach(h => sash(f, h, 3, 4)); f.box(0, f.len, y - 0.2, y + 0.03, 0, 0.12, 'concrete');
  }
  { const f = own(S3, S4); f.wall(rect(0, f.len, 0, 3.4), [], 'greyBrick'); }
  for (const [e, n, r] of [[-26.7, -9.9, 1.9], [-23.4, -7.9, 1.9], [-26.9, -4.2, 1.75], [-28.9, -0.4, 1.75], [-30.9, -7.6, 1.0]]) { const [x, z] = g(e, n); b.add(new T.CylinderGeometry(r, r, 0.45, 8), 'white', x, RIDGE + 0.22, z); b.add(new T.ConeGeometry(r * 0.96, r * 0.62, 8), 'glass', x, RIDGE + 0.45 + r * 0.31, z); b.add(new T.SphereGeometry(0.14, 6, 4), 'white', x, RIDGE + 0.5 + r * 0.62, z); }

  // --- annexes and the caretaker's house ---------------------------------------------------------------------------------------------------------------------------------------
  annex([g(23.3, 27.9), g(28.6, 30.3), g(31.6, 24.9), g(28.2, 23.1), g(34.9, 10.9), g(38.2, 12.7), g(41.2, 7.3), g(35.8, 4.1)], 6.4);
  { const H0: P2 = g(39.3, -2.6), H1: P2 = E, H2: P2 = g(31.5, -1.7), H3: P2 = g(37.0, 1.4), y = 5.0, top = 6.75, front = own(H0, H1), L = front.len, hs: Hole[] = [1.0, 2.9].map(t => ({t, w: 1.25, y0: 0.85, y1: 2.3})), us: Hole[] = [1.1, 3.0, 4.9].map(t => ({t, w: 1.15, y0: 3.25, y1: 4.45})), d: Hole = {t: 5.3, w: 0.95, y0: 0.1, y1: 2.3};
    front.wall(rect(0, L, 0, y), [...hs, ...us, d], 'pink', 0, 0.16); [...hs, ...us].forEach(h => sash(front, h, 2, 2)); door(front, d); front.box(0, L, y - 0.22, y + 0.02, 0, 0.3, 'white'); front.box(0, L, 0, 0.4, 0, 0.08, 'ochre');
    for (const [p, q] of [[H1, H2], [H3, H0]]) { const f = own(p, q), l = f.len, w: Hole = {t: l / 2, w: 0.9, y0: 5.1, y1: 5.8, rise: 0.35}; f.wall([[0, 0], [l, 0], [l, y], [l / 2, top], [0, y]], [w], 'pink', 0, 0.14); f.glaze(w, {frame: 'white', depth: 0.14, lights: 2, bar: 0.07}); }
    const back = own(H2, H3), bs: Hole[] = [1.6, 4.4].flatMap(t => [0.9, 3.2].map(q => ({t, w: 1.2, y0: q, y1: q + 1.4}))); back.wall(rect(0, back.len, 0, y), bs, 'pink', 0, 0.16); bs.forEach(h => sash(back, h, 2, 2));
    const m0: P2 = [(H0[0] + H3[0]) / 2, (H0[1] + H3[1]) / 2], m1: P2 = [(H1[0] + H2[0]) / 2, (H1[1] + H2[1]) / 2], fo = front.at(0, 0.32), fe = front.at(L, 0.32), bo = back.at(back.len, 0.25), be = back.at(0, 0.25);
    roof(b, [lift(fo, y), lift(fe, y), lift(m1, top + 0.1), lift(m0, top + 0.1)], 'concrete'); roof(b, [lift(bo, y + 0.012), lift(be, y + 0.012), lift(m1, top + 0.112), lift(m0, top + 0.112)], 'concrete'); }
}
