/**
 * Jewish Museum (Joods Museum), Nieuwe Amstelstraat 1: four synagogues joined by glass streets (BAG 0363100012182037 and 0363100012182038).
 *
 * Nieuwe Sjoel (1752, left on the Jonas Daniel Meijerplein) with its balustrade, crest and domed lantern; Grote Sjoel (1671, right) with a
 * hipped tile roof, buttress pilasters and a pediment on the Nieuwe Amstelstraat; the low front with a columned porch before it; Obbene and
 * Dritt Sjoel behind; the 1987 glass connector and the brick-and-glass wing in the Nieuwe Amstelstraat. Outline from BAG, heights from
 * 3DBAG LoD2.2 (ground +1.15 m NAP: eaves 13.4 / 12.9 / 13.6 m, flats 16.9 / 16.8 m, Obbene ridge 19.0 m, dome 24.0 m). Fronts read from
 * Gemeente Amsterdam panoramas (CC BY 4.0): TMX7316010203-002042_pano_0000_000302 and _000310, b_20241203_1333_Track01_Sphere_00161,
 * b_20250109_1300_Track11_Sphere_00002, b_20250109_1300_Track12_Sphere_00071 / _00069 / _00074 / _00079 / _00084 / _00011,
 * recording_2025-06-19_03-28-47_04385.
 *
 * Native metres from the anchor: x along the Meijerplein front (viewer's left to right), z out of that front.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, round, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';

type P3 = [number, number, number];
const seg = (t: number, w: number, y0: number, y1: number, rise = 0.28): Hole => ({t, w, y0, y1, rise, seg: 5});
const arch = (t: number, w: number, y0: number, y1: number): Hole => ({...round(t, w, y0, y1), seg: 8});

/** The corner points of a ring (or open line) moved `o` metres outward, mitred. */
function offset(ring: P2[], o: number, closed: boolean): P2[] {
  const n = ring.length, normal = (a: P2, b: P2): P2 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  return ring.map((p, i) => {
    const before = closed || i > 0 ? normal(ring[(i + n - 1) % n], p) : null, after = closed || i < n - 1 ? normal(p, ring[(i + 1) % n]) : null;
    const a = before ?? after!, b = after ?? before!, k = o / (1 + a[0] * b[0] + a[1] * b[1]);
    return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k];
  });
}

export function buildJewishMuseum(b: BuildingTools) {
  const F = (a: P2, e: P2) => new Front(b, a, e);
  const tris = (f: P3[], c: Col) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f.flat(), 3)); g.computeVertexNormals(); b.add(g, c); };
  /** A moulding [o, y] run round a line of wall with mitred corners. */
  const moulding = (ring: P2[], profile: P2[], c: Col, closed = true) => {
    const lines = profile.map(([o]) => offset(ring, o, closed)), f: P3[] = [];
    for (let i = 0; i + (closed ? 0 : 1) < ring.length; i++) for (let k = 0; k + 1 < profile.length; k++) {
      const j = (i + 1) % ring.length, v = (m: number, p: number): P3 => [lines[m][p][0], profile[m][1], lines[m][p][1]];
      f.push(v(k, i), v(k, j), v(k + 1, j), v(k, i), v(k + 1, j), v(k + 1, i));
    }
    tris(f, c);
    if (!closed) for (const [i, s] of [[0, 1], [ring.length - 1, -1]] as const) for (const k of T.ShapeUtils.triangulateShape(profile.map(p => new T.Vector2(...p)), [])) tris((s > 0 ? k : [...k].reverse()).map(m => [lines[m][i][0], profile[m][1], lines[m][i][1]] as P3), c);
  };
  const flat = (ring: P2[], y: number, c: Col) => {
    const f: P3[] = [];
    for (const k of T.ShapeUtils.triangulateShape(ring.map(p => new T.Vector2(...p)), [])) {
      const [p, q, r] = k.map(i => ring[i]), up = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]) >= 0;
      for (const v of up ? [p, q, r] : [p, r, q]) f.push([v[0], y, v[1]]);
    }
    tris(f, c);
  };
  /** Sloping roof from an eaves ring to a smaller ring of as many points. */
  const slopes = (lo: P2[], y0: number, hi: P2[], y1: number, c: Col, skip = -1) => lo.forEach((p, i) => {
    if (i === skip) return;
    const j = (i + 1) % lo.length, q = lo[j], u = hi[i], v = hi[j], same = Math.hypot(u[0] - v[0], u[1] - v[1]) < 0.01;
    roof(b, same ? [[p[0], y0, p[1]], [q[0], y0, q[1]], [v[0], y1, v[1]]] : [[p[0], y0, p[1]], [q[0], y0, q[1]], [v[0], y1, v[1]], [u[0], y1, u[1]]], c);
  });
  const ball = (x: number, y: number, z: number, h: number, c: Col) => {
    b.add(new T.CylinderGeometry(h * 0.16, h * 0.26, h * 0.5, 8), c, x, y + h * 0.25, z); b.add(new T.SphereGeometry(h * 0.27, 8, 6), c, x, y + h * 0.73, z);
  };
  const bars = (h: Hole, pitch = 0.78) => { const n = Math.round((h.y1 - h.y0) / pitch); return Array.from({length: n - 1}, (_, k) => h.y0 + (h.y1 - h.y0) * (k + 1) / n).filter(y => y < h.y1 - (h.rise ?? 0) + 0.15); };
  /** A dark leaded window with a stone sill and a rubbed brick head. */
  const leaded = (f: Front, h: Hole, head: Col, lights = 4) => {
    f.glaze(h, {lights, transoms: bars(h), bar: 0.055, depth: 0.28});
    f.box(h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, h.y0 - 0.15, h.y0, 0, 0.1, 'concrete');
    if (h.rise) f.hood(h, head, 0.26, 0.05); else f.box(h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, h.y1, h.y1 + 0.28, 0, 0.05, head);
  };
  /** A white sash in a cream box frame. */
  const sash = (f: Front, h: Hole, lights = 3, rows = 2, o = 0) => {
    f.glaze(h, {lights, transoms: Array.from({length: rows - 1}, (_, k) => h.y0 + (h.y1 - h.y0) * (k + 1) / rows), bar: 0.07, frame: 'white', depth: 0.14}, o);
    f.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.14, h.y0, o, o + 0.1, 'concrete');
  };
  const doorIn = (f: Front, h: Hole, o = 0) => { f.blind(h, 'bronze', 0.2, o); f.surround(h, 'stone', 0.13, 0.05, o); f.box(h.t - 0.03, h.t + 0.03, h.y0, h.y1, o - 0.2, o - 0.15, 'dark'); };

  /** Glass in a grid of black steel: a steel border with the glass set into it, `z` the face of the steel. */
  const curtain = (g: Front, t0: number, t1: number, y0: number, y1: number, z: number, nx: number, ny: number) => {
    const e = 0.07, h: Hole = {t: (t0 + t1) / 2, w: t1 - t0 - 2 * e, y0: y0 + e, y1: y1 - e};
    g.wall(rect(t0, t1, y0, y1), [h], 'paintBlack', z, 0.1); g.patch(t0, t1, y0, y1, z - 0.2, 'concrete');
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) g.patch(Math.max(t0 + e, t0 + (t1 - t0) * i / nx + 0.02), Math.min(t1 - e, t0 + (t1 - t0) * (i + 1) / nx - 0.02), Math.max(y0 + e, y0 + (y1 - y0) * j / ny + 0.02), Math.min(y1 - e, y0 + (y1 - y0) * (j + 1) / ny - 0.02), z - 0.1, 'glass');
    for (let i = 1; i < nx; i++) { const t = t0 + (t1 - t0) * i / nx; g.box(t - 0.035, t + 0.035, y0 + e, y1 - e, z - 0.1, z - 0.02, 'paintBlack'); }
    for (let i = 1; i < ny; i++) { const y = y0 + (y1 - y0) * i / ny, k = i % 5 === 0 ? 0.08 : 0.035; g.box(t0 + e, t1 - e, y - k, y + k, z - 0.1, z, 'paintBlack'); }
  };

  // --- Nieuwe Sjoel ----------------------------------------------------------------------------------------------------------------------
  const NE = 13.4, N: P2[] = [[-24.75, 14.85], [-4.5, 17.25], [-2.2, -3.1], [-22.25, -5.7]];
  {
    const f = F(N[0], N[1]), L = f.len, c = L / 2, P = 0.14, C0 = c - 3.1, C1 = c + 3.1;
    const up = [c - 7.65, c - 4.55, c + 4.55, c + 7.65].map(t => arch(t, 2.2, 7.0, 11.1)), low = up.map(h => seg(h.t, 2.2, 2.35, 4.5));
    const big = arch(c, 2.7, 7.15, 11.35), door: Hole = {t: c, w: 2.2, y0: 0.56, y1: 5.05};
    f.wall(rect(0, C0, 0, NE), [up[0], up[1], low[0], low[1]], 'brick'); f.wall(rect(C1, L, 0, NE), [up[2], up[3], low[2], low[3]], 'brick');
    f.wall(rect(C0, C1, 0, NE), [big, door], 'brick', P); f.box(C0, C0 + 0.02, 0, NE, 0, P, 'brick'); f.box(C1 - 0.02, C1, 0, NE, 0, P, 'brick');
    for (const h of [...up, ...low]) leaded(f, h, 'red');
    f.glaze(big, {lights: 4, transoms: bars(big), bar: 0.06, depth: 0.28}, P); f.surround(big, 'stone', 0.34, 0.1, P); f.hood(big, 'stone', 0.12, 0.17, 0.24, P);
    f.slab([[c - 0.42, 11.45], [c + 0.42, 11.45], [c + 0.3, 12.0], [c, 12.2], [c - 0.3, 12.0]], P, P + 0.3, 'stone');
    // cornerstones: courses of brick standing forward
    for (const [t0, t1] of [[0, 1.05], [L - 1.05, L]]) for (let k = 0; k < 22; k++) f.box(t0, t1, 0.35 + k * 0.54, 0.35 + k * 0.54 + 0.44, 0, 0.07, 'brick');
    f.band(0, C0, 0, 0.35, 0.09, 'concrete'); f.band(C1, L, 0, 0.35, 0.09, 'concrete');
    // portal: two Ionic columns, dentilled entablature, stepped foot under the great window
    f.face(outline(door), [], P - 0.28, 'bronze'); f.glaze({...door, y0: 4.05}, {lights: 3, bar: 0.07, depth: 0.2}, P); f.box(c - 1.1, c + 1.1, 3.9, 4.1, P - 0.28, P + 0.02, 'stone');
    f.box(c - 0.03, c + 0.03, 0.5, 3.9, P - 0.28, P - 0.2, 'dark'); for (const s of [-1, 1]) for (const [y0, y1] of [[0.8, 1.9], [2.15, 3.6]]) f.box(c + s * 0.54 - 0.36, c + s * 0.54 + 0.36, y0, y1, P - 0.28, P - 0.22, 'dark');
    for (const s of [-1, 1]) {
      const t = c + s * 1.68;
      f.box(t - 0.55, t + 0.55, 0, 5.2, P, P + 0.2, 'concrete'); f.box(t - 0.36, t + 0.36, 0, 0.95, P + 0.2, P + 0.92, 'stone');
      f.column(t, P + 0.56, 0.95, 4.75, 0.27, 'stone', 12); f.box(t - 0.36, t + 0.36, 0.95, 1.1, P + 0.2, P + 0.9, 'stone');
      f.box(t - 0.36, t + 0.36, 4.95, 5.2, P + 0.2, P + 0.92, 'stone'); for (const k of [-0.32, 0.32]) f.put(new T.CylinderGeometry(0.17, 0.17, 0.66, 8).rotateX(Math.PI / 2).translate(t + k, 4.88, P + 0.57), 'stone');
    }
    f.box(c - 2.25, c + 2.25, 5.2, 5.72, P, P + 0.95, 'stone'); f.dentils(c - 2.25, c + 2.25, 5.72, 5.92, 0.34, 0.55, 1.05, 'stone', P); f.box(c - 2.45, c + 2.45, 5.92, 6.18, P, P + 1.28, 'stone');
    f.slab([[c - 2.1, 6.18], [c + 2.1, 6.18], [c + 1.75, 6.75], [c + 1.72, 7.15], [c - 1.72, 7.15], [c - 1.75, 6.75]], P, P + 0.42, 'stone');
    for (let k = 0; k < 3; k++) f.box(c - 2.5 + k * 0.1, c + 2.5 - k * 0.1, k * 0.165, (k + 1) * 0.165, P - 0.28, P + 1.9 - k * 0.32, 'concrete');
    // parapet: balusters between piers, a solid middle and the carved crest
    const o = 0.02, d = 0.42, base = NE + 0.28, top = NE + 1.62;
    f.box(0, L, NE, base, o, o + d + 0.08, 'stone'); f.quad([0, NE, o], [0, base, o], [L, base, o], [L, NE, o], 'stone');
    const rail = (t0: number, t1: number) => { f.prism(rect(t0, t1, top - 0.24, top), o, o + d + 0.06, 'stone'); const n = Math.round((t1 - t0) / 0.42); for (let i = 0; i < n; i++) { const t = t0 + (i + 0.5) * (t1 - t0) / n; f.prism([[t - 0.1, base], [t + 0.1, base], [t + 0.14, base + 0.36], [t + 0.07, top - 0.24], [t - 0.07, top - 0.24], [t - 0.14, base + 0.36]], o + 0.1, o + 0.32, 'stone'); } };
    const pier = (t0: number, t1: number, y = top) => f.prism(rect(t0, t1, base, y), o, o + d, 'stone');
    pier(0, 1.05, top + 0.04); pier(L - 1.05, L, top + 0.04); for (const s of [-1, 1]) { pier(c + s * 5.95 - 0.35, c + s * 5.95 + 0.35, top + 0.04); const p = f.at(c + s * 5.95, o + 0.21); ball(p[0], top + 0.04, p[1], 0.95, 'stone'); }
    rail(1.05, c - 6.3); rail(c - 5.6, C0); rail(C1, c + 5.6); rail(c + 6.3, L - 1.05); pier(C0, C1, top + 0.1);
    const crest: P2[] = [[-2.7, 0], [2.7, 0], [2.62, 0.42], [2.2, 0.62], [2.05, 1.05], [1.55, 1.6], [0.85, 1.98], [0, 2.12], [-0.85, 1.98], [-1.55, 1.6], [-2.05, 1.05], [-2.2, 0.62], [-2.62, 0.42]].map(([t, y]) => [c + t, y + base + 0.35]);
    f.prism(crest, o + 0.05, o + d + 0.1, 'stone');
    const cy = base + 0.9, hood: Hole = {t: c, w: 3.3, y0: cy - 0.2, y1: cy + 1.35, rise: 1.35, seg: 8};
    f.hood(hood, 'stone', 0.2, 0.18, 0, o + d + 0.1);
    f.put(new T.SphereGeometry(0.52, 10, 6).scale(1, 1.15, 0.35).translate(c, cy + 0.38, o + d + 0.14), 'stone'); for (const s of [-1, 1]) f.put(new T.SphereGeometry(0.36, 8, 5).scale(1.6, 0.75, 0.4).translate(c + s * 0.98, cy + 0.12, o + d + 0.12), 'stone');
    const p = f.at(c, o + 0.25); ball(p[0], base + 2.4, p[1], 0.8, 'stone');
  }
  {
    // the lane on the left: five arched windows over low ones, the last ones bricked up
    const f = F(N[3], N[0]), L = f.len, ts = [L - 2.75, L - 7.2, L - 10.6, L - 14.0, L - 17.6];
    const up = ts.map(t => arch(t, 2.1, 7.0, 11.1)), low = ts.map(t => seg(t, 2.1, 2.35, 4.5));
    f.wall(rect(0, L, 0, NE), [...up, ...low], 'brick'); up.forEach(h => leaded(f, h, 'red')); low.forEach((h, i) => { if (i % 2) { f.blind(h, 'brick', 0.14); f.hood(h, 'red', 0.26, 0.05); } else leaded(f, h, 'red'); });
    for (let k = 0; k < 22; k++) f.box(L - 1.0, L, 0.35 + k * 0.54, 0.35 + k * 0.54 + 0.44, 0, 0.07, 'brick');
    f.band(0, L, 0, 0.35, 0.09, 'concrete');
    const o = -0.4, d = 0.42, base = NE + 0.28, top = NE + 1.62; f.prism(rect(0, L - 0.05, NE, base), o, o + d, 'stone'); f.prism(rect(0, L - 0.5, top - 0.24, top), o, o + d + 0.02, 'stone');
    for (let i = 0; i < 6; i++) { const t = i === 5 ? L - 1.1 : 0.4 + i * (L - 1.9) / 5; f.prism(rect(t - 0.4, t + 0.4, base, top - 0.24), o + 0.02, o + d - 0.02, 'stone'); if (i < 5) { const u = 0.4 + (i + 1) * (L - 1.9) / 5; for (let k = 0; k < 6; k++) { const q = t + 0.4 + (k + 0.5) * (u - t - 0.8) / 6; f.prism(rect(q - 0.1, q + 0.1, base, top - 0.24), o + 0.1, o + 0.32, 'stone'); } } }
  }
  {
    const f = F(N[1], N[2]), L = f.len; f.face(rect(0, L, 0, NE), [], 0, 'brick');
    const r = F(N[2], N[3]), up = [2.6, 7.2, 11.8, 16.6].map(t => arch(r.len - t, 2.1, 7.0, 11.1)); r.wall(rect(0, r.len, 0, NE), up, 'brick'); up.forEach(h => leaded(r, h, 'red'));
    moulding(N, [[0, NE - 1.1], [0.21, NE - 1.1], [0.23, NE - 0.72], [0.3, NE - 0.55], [0.48, NE - 0.2], [0.55, NE - 0.18], [0.55, NE], [0, NE]], 'stone');
    const lo = offset(N, -0.05, true), hi: P2[] = [[-21.4, 12.4], [-7.5, 14.1], [-5.7, 0.1], [-19.5, -1.6]];
    flat(offset(N, 0.02, true), NE - 0.02, 'stone'); slopes(lo, NE - 0.02, hi, 16.9, 'slate'); flat(hi, 16.9, 'gold');
    // drum, dome and lantern
    const x = -13.4, z = 5.7, ring = (r0: number, r1: number, y0: number, y1: number, c: Col, n = 12) => b.add(new T.CylinderGeometry(r1, r0, y1 - y0, n, 1, false), c, x, (y0 + y1) / 2, z);
    ring(2.7, 2.6, 16.85, 19.1, 'copper', 16); ring(2.95, 2.95, 19.1, 19.35, 'stone', 16);
    b.add(new T.LatheGeometry([[2.75, 19.35], [2.72, 20.0], [2.45, 20.8], [1.9, 21.5], [1.15, 21.95], [0.75, 22.1]].map(p => new T.Vector2(...p as P2)), 16), 'copper', x, 0, z);
    ring(0.85, 0.85, 22.05, 22.2, 'stone', 8); ring(0.5, 0.5, 22.2, 22.95, 'dark', 8); ring(0.8, 0.55, 22.95, 23.1, 'stone', 8); ring(0.6, 0.1, 23.1, 23.55, 'copper', 8); ball(x, 23.5, z, 0.6, 'stone');
  }

  // --- Grote Sjoel -----------------------------------------------------------------------------------------------------------------------
  const GE = 12.9, G: P2[] = [[0.6, 17.8], [18.0, 19.95], [20.1, 2.7], [2.3, 0.5]], PO = 0.36;
  const f1 = F(G[0], G[1]), f2 = F(G[1], G[2]), L1 = f1.len, L2 = f2.len;
  const pil1 = [[3.95, 4.75], [12.1, 12.9], [L1 - 0.8, L1]], pil2 = [[0, 0.8], [3.9, 4.75], [12.75, 13.6], [L2 - 0.7, L2]];
  {
    const w = [1.95, 6.6, 9.95, 14.85], up = w.map(t => arch(t, 1.65, 5.3, 8.75)), low = [0, 1, 2, 3].filter(i => i !== 1).map(i => ({t: w[i], w: 1.5, y0: 1.85, y1: 3.45} as Hole)), door = arch(6.6, 1.15, 0.12, 3.3), panel = w.map(t => ({t, w: 1.75, y0: 9.95, y1: 11.3} as Hole));
    f1.wall(rect(0, L1, 0, GE), [...up, ...low, door, ...panel], 'ochre');
    [...up, ...low].forEach(h => leaded(f1, h, 'ochre', 3)); f1.blind(door, 'bronze', 0.26); f1.hood(door, 'red', 0.24, 0.05);
    panel.forEach(h => { f1.blind(h, 'ochre', 0.12); f1.box(h.t - 0.95, h.t + 0.95, h.y0 - 0.12, h.y0, 0, 0.07, 'concrete'); });
    const e = [2.15, 6.35, 8.7, 11.05, 15.2], hi = e.map(t => arch(t, 1.75, 5.7, 8.85)), sq = e.map(t => ({t, w: 1.7, y0: 9.85, y1: 11.45} as Hole)), lone: Hole[] = [];
    f2.wall(rect(0, L2, 0, GE), [...hi, ...sq, ...lone], 'ochre'); [...hi, ...sq].forEach(h => leaded(f2, h, 'ochre', 3));
    for (const [f, ps] of [[f1, pil1], [f2, pil2]] as const) for (const [a, c] of ps) f.box(a, c, 0, GE - 0.02, 0, PO, 'ochre');
    f1.band(0, L1 - 0.8, 0, 0.35, 0.07, 'concrete');
    const w3 = F(G[2], G[3]), w4 = F(G[3], G[0]); for (const f of [w3, w4]) f.face(rect(0, f.len, 0, GE), [], 0, 'ochre');
  }
  {
    // the cornice breaks forward over every pilaster
    const jog = (f: Front, ps: number[][], L: number): P2[] => ps.flatMap(([a, c]) => [...(a > 0.01 ? [f.at(a, 0), f.at(a, PO)] : []), ...(c < L - 0.01 ? [f.at(c, PO), f.at(c, 0)] : [])]);
    const corner: P2 = (() => { const p = f1.at(L1, PO), q = f2.at(0, PO); return [p[0] + q[0] - G[1][0], p[1] + q[1] - G[1][1]]; })();
    const ring: P2[] = [G[0], ...jog(f1, pil1, L1), corner, ...jog(f2, pil2, L2), f2.at(L2, PO), G[2], G[3]];
    f1.box(L1, L1 + PO, 0, GE - 0.02, 0, PO, 'ochre'); 
    moulding(ring, [[0, GE - 1.05], [0.07, GE - 1.05], [0.09, GE - 0.6], [0.28, GE - 0.45], [0.45, GE - 0.18], [0.5, GE - 0.16], [0.5, GE], [0, GE]], 'stone');
    const eave = offset(G, PO + 0.42, true), hi: P2[] = [[2.4, 16.2], [16.0, 17.8], [17.7, 4.7], [4.2, 3.1]];
    flat(eave, GE - 0.02, 'stone'); moulding(eave, [[0, GE - 0.16], [0.04, GE - 0.16], [0.04, GE + 0.03], [-0.02, GE + 0.04]], 'stone'); slopes(eave, GE + 0.02, hi, 16.8, 'slate', 1); flat(hi, 16.8, 'gold');
    hi.forEach(p => ball(p[0], 16.7, p[1], 1.15, 'stone')); hi.forEach((p, i) => { const q = hi[(i + 1) % 4], r = F(p, q); r.prism(rect(0, r.len, 16.68, 16.9), -0.12, 0.12, 'slate'); });
    // pediment over the three middle bays, its roof run back into the hip
    const t0 = 3.55, t1 = 13.95, m = (t0 + t1) / 2, y0 = GE - 0.02, y1 = 15.75, o = PO + 0.02;
    f2.face([[t0, y0], [t1, y0], [m, y1 - 0.25]], [outline({t: m, w: 1.7, y0: 13.5, y1: 14.2, rise: 0.6, seg: 8})], o, 'ochre');
    const eye: Hole = {t: m, w: 1.7, y0: 13.5, y1: 14.2, rise: 0.6, seg: 8}; f2.glaze(eye, {lights: 4, transoms: [], bar: 0.06, depth: 0.12}, o); f2.surround(eye, 'stone', 0.13, 0.05, o);
    for (const s of [-1, 1]) {
      const e = s < 0 ? t0 - 0.35 : t1 + 0.35, r: P2[] = [[m, y1 - 0.42], [e, y0 - 0.05], [e, y0 + 0.38], [m, y1 + 0.12]];
      f2.prism(s < 0 ? [...r].reverse() : r, o - 0.05, o + 0.5, 'stone');
      const at = (t: number, y: number, d: number): P3 => { const p = f2.at(t, d); return [p[0], y, p[1]]; };
      // the hip's street slope, cut out where the pediment's roof runs into it
      const end = s < 0 ? 0 : 1, lo = eave[1 + end], top = hi[1 + end], other = hi[2 - end], oe = PO + 0.42, ot = -2.2, yr = y1 + 0.1, ye = y0 + 0.36;
      const inHip = (t: number, y: number): P3 => at(t, y, oe - (y - GE - 0.02) / (16.78 - GE) * (oe - ot)), foot = at(e, GE + 0.02, oe), valley = inHip(e, ye), peak = inHip(m, yr);
      const L3: P3 = [lo[0], GE + 0.02, lo[1]], T3: P3 = [top[0], 16.8, top[1]];
      roof(b, [L3, foot, valley], 'slate'); roof(b, [L3, valley, T3], 'slate'); roof(b, [valley, peak, T3], 'slate'); if (s < 0) roof(b, [T3, peak, [other[0], 16.8, other[1]]], 'slate');
      roof(b, [at(m, yr, o - 0.04), valley, peak], 'slate');
    }
  }

  // --- glass connector with the entrance ----------------------------------------------------------------------------------------------------
  {
    const f = F([-4.5, 17.25], [0.6, 17.8]), L = f.len, o = -0.45, top = 12.0;
    curtain(f, 0, L, 5.1, top, o, 8, 10);
    f.box(0, L, 3.65, 5.1, o - 0.9, 0.42, 'white'); f.quad([0, 5.1, 0.42], [L, 5.1, 0.42], [L, 5.12, o], [0, 5.12, o], 'white');
    strokeLetters(f, 'Joods', L / 2 + 0.15, 4.68, 0.48, 0.52, 'blue', 2.3, 0.1); strokeLetters(f, 'Museum', L / 2 + 0.15, 4.02, 0.48, 0.52, 'blue', 2.8, 0.1);
    for (const t of [0.42, L - 0.42]) { f.column(t, 0.12, 0, 3.4, 0.17, 'white', 12); f.box(t - 0.25, t + 0.25, 3.4, 3.65, -0.13, 0.37, 'stone'); }
    curtain(f, 0, L, 0, 3.65, -1.3, 5, 2); f.box(L / 2 - 1.2, L / 2 + 1.2, 1.35, 1.55, -1.4, -1.25, 'white');
    f.quad([0, 0, -1.3], [0, 0, 0], [0, 3.65, 0], [0, 3.65, -1.3], 'brick'); f.quad([L, 0, 0], [L, 0, -1.3], [L, 3.65, -1.3], [L, 3.65, 0], 'ochre'); f.quad([0, 0.03, 0], [L, 0.03, 0], [L, 0.03, -1.3], [0, 0.03, -1.3], 'concrete');
    const a = f.at(0, o), c = f.at(L, o), d: P2 = [2.3, 0.5], e: P2 = [-2.55, 0]; { const w = F(e, d); w.face(rect(0, w.len, 0, 12.4), [], 0, 'brick'); }
    roof(b, [[a[0], top, a[1]], [c[0], top, c[1]], [d[0], 11.4, d[1]], [e[0], 11.4, e[1]]], 'glass');
    for (let i = 0; i <= 10; i++) { const k = i / 10, p = [a[0] + (e[0] - a[0]) * k, a[1] + (e[1] - a[1]) * k], q = [c[0] + (d[0] - c[0]) * k, c[1] + (d[1] - c[1]) * k], y = top - 0.6 * k + 0.06; roof(b, [[p[0], y, p[1]], [q[0], y, q[1]], [q[0], y, q[1] - 0.12], [p[0], y, p[1] - 0.12]], 'paintBlack'); }
  }

  // --- low front with the columned porch ----------------------------------------------------------------------------------------------------
  const AE = 5.5;
  {
    const A: P2[] = [[18.0, 19.95], [24.78, 20.68], [23.99, 15.31]], B: P2[] = [[22.95, 8.0], [22.1, 2.64], [20.1, 2.4]];
    const f = F(A[0], A[1]), g = F(A[1], A[2]), h = F(B[0], B[1]), k = F(B[1], B[2]), pf = F([24.5, 15.25], [23.45, 7.95]), LP = pf.len;
    const lows = [1.75, 4.6].map(t => ({t, w: 1.45, y0: 0.65, y1: 2.55} as Hole)), ups = [1.75, 4.6].map(t => ({t, w: 1.45, y0: 3.2, y1: 4.55} as Hole));
    f.wall(rect(0, f.len, 0, AE), [...lows, ...ups], 'red', 0, 0.2);
    for (const q of [...lows, ...ups]) { sash(f, q, 3, q.y0 < 2 ? 3 : 2); f.surround(q, 'stone', 0.13, 0.05); f.box(q.t - 0.95, q.t + 0.95, q.y1 + 0.13, q.y1 + 0.38, 0, 0.05, 'brick'); }
    f.column(0.25, 0.14, 0.1, 5.0, 0.08, 'concrete', 6); f.box(0.02, 0.5, 4.75, 5.15, 0, 0.32, 'concrete');
    for (const [w, t] of [[g, 3.35], [h, 2.3]] as const) { const q: Hole = {t, w: 0.9, y0: 3.45, y1: 4.35}, d: Hole = {t, w: 1.1, y0: 0.12, y1: 2.65}; w.wall(rect(0, w.len, 0, AE), [q, d], 'red', 0, 0.2); sash(w, q, 2, 2); w.surround(q, 'stone', 0.11, 0.05); doorIn(w, d); }
    k.face(rect(0, k.len, 0, AE), [], 0, 'red');
    for (const w of [f, g, h]) w.band(0, w.len, 0, 0.12, 0.05, 'concrete');
    const cornice: P2[] = [[0, AE - 0.55], [0.07, AE - 0.55], [0.09, AE - 0.32], [0.3, AE - 0.14], [0.34, AE - 0.12], [0.34, AE], [0, AE]];
    moulding(A, cornice, 'stone', false); moulding(B, cornice, 'stone', false);
    // porch
    const back = -0.95, cols = [0.36, 2.15, 5.1, LP - 0.36], mid = (cols[1] + cols[2]) / 2, gate = arch(mid, 1.9, 0.12, 4.1);
    const sides = [(cols[0] + cols[1]) / 2, (cols[2] + cols[3]) / 2], hs = sides.map(t => ({t, w: 0.75, y0: 3.45, y1: 4.25} as Hole)), ds = sides.map(t => ({t, w: 0.95, y0: 0.12, y1: 2.95} as Hole));
    pf.wall(rect(0, LP, 0, 5.0), [gate, ...hs, ...ds], 'stone', back, 0.24);
    pf.blind(gate, 'bronze', 0.24, back); pf.hood(gate, 'white', 0.18, 0.06, 0, back); pf.box(mid - 0.95, mid + 0.95, 3.02, 3.16, back - 0.24, back + 0.05, 'stone'); pf.box(mid - 0.03, mid + 0.03, 0.12, 3.02, back - 0.24, back - 0.18, 'dark');
    hs.forEach(q => sash(pf, q, 2, 2, back)); ds.forEach(q => { pf.blind(q, 'bronze', 0.2, back); });
    for (const t of cols) { pf.box(t - 0.34, t + 0.34, 0.0, 0.3, -0.62, 0.06, 'concrete'); if (t === cols[0] || t === cols[3]) pf.box(t - 0.25, t + 0.25, 0.3, 4.35, -0.53, -0.03, 'stone'); else pf.column(t, -0.28, 0.3, 4.35, 0.26, 'stone', 12); pf.box(t - 0.3, t + 0.3, 0.3, 0.42, -0.58, 0.02, 'stone'); pf.box(t - 0.33, t + 0.33, 4.35, 4.6, -0.61, 0.05, 'stone'); }
    pf.box(0, LP, 4.6, 5.18, back - 0.4, 0.02, 'stone'); pf.dentils(0, LP, 5.18, 5.3, 0.3, 0.55, 0.18, 'stone', 0); pf.box(-0.12, LP + 0.12, 5.3, 5.62, back - 0.4, 0.3, 'stone'); pf.quad([-0.12, 5.3, back - 0.4], [-0.12, 5.62, back - 0.4], [LP + 0.12, 5.62, back - 0.4], [LP + 0.12, 5.3, back - 0.4], 'stone');
    pf.quad([0, 5.18, back - 0.4], [0, 5.18, 0.02], [0, 5.3, 0.02], [0, 5.3, back - 0.4], 'stone'); pf.quad([LP, 5.18, 0.02], [LP, 5.18, back - 0.4], [LP, 5.3, back - 0.4], [LP, 5.3, 0.02], 'stone'); pf.patch(0, LP, 5.18, 5.3, 0.02, 'stone');
    const p0 = cols[1] - 0.6, p1 = cols[2] + 0.6; pf.prism([[p0, 5.62], [p1, 5.62], [mid, 6.55]], -0.45, 0.1, 'stone');
    for (const s of [-1, 1]) { const e = s < 0 ? p0 - 0.12 : p1 + 0.12, r: P2[] = [[mid, 6.5], [e, 5.6], [e, 5.8], [mid, 6.76]]; pf.prism(s < 0 ? [...r].reverse() : r, -0.5, 0.32, 'stone'); }
    // walls beside the recess
    const s0 = F(A[2], pf.at(0, back - 0.05)), s1 = F(pf.at(LP, back - 0.05), B[0]); for (const q of [s0, s1]) q.face(rect(0, q.len, 0, 5.0), [], 0, 'red');
    pf.quad([0, 0, -0.6], [0, 0, back], [0, 4.6, back], [0, 4.6, -0.6], 'stone'); pf.quad([LP, 0, back], [LP, 0, -0.6], [LP, 4.6, -0.6], [LP, 4.6, back], 'stone'); pf.quad([0, 0.05, 0.02], [LP, 0.05, 0.02], [LP, 0.05, back - 0.24], [0, 0.05, back - 0.24], 'concrete'); pf.patch(0, LP, 0, 0.05, 0.02, 'concrete');
    flat([A[0], A[1], A[2], pf.at(0, back), pf.at(LP, back), B[0], B[1], B[2]], AE - 0.02, 'gold');
  }

  // --- Obbene Sjoel ------------------------------------------------------------------------------------------------------------------------
  const OE = 13.6, O: P2[] = [[20.25, 0.75], [19.47, -6.98], [10.2, -8.2], [8.9, -0.6]];
  {
    const f = F(O[0], O[1]), s = F(O[1], O[2]), L = f.len, ts = [1.55, 3.95, 6.35];
    const gf = [1.0, 2.85, 4.7, 6.65].map((t, i) => arch(t, 1.15, i === 3 ? 0.12 : 1.05, 4.2)), hs = ts.flatMap(t => [{t, w: 1.3, y0: 6.35, y1: 8.8}, {t, w: 1.3, y0: 9.9, y1: 12.2}] as Hole[]);
    f.wall(rect(0, L, 0, OE), [...gf, ...hs], 'brick', 0, 0.2); hs.forEach(h => { sash(f, h, 2, 4); f.box(h.t - 0.8, h.t + 0.8, h.y1, h.y1 + 0.26, 0, 0.05, 'red'); });
    gf.forEach((h, i) => { if (i < 3) sash(f, h, 3, 4); else { f.blind({...h, y1: 3.4, rise: 0}, 'bronze', 0.2); f.glaze({...h, y0: 3.4}, {lights: 3, frame: 'white', bar: 0.07, depth: 0.2}); } f.hood(h, 'stone', 0.13, 0.05); });
    f.band(0, L, 5.2, 5.6, 0.12, 'stone'); f.band(0, L, 0, 0.4, 0.07, 'concrete'); f.column(L - 0.12, 0.12, 0.2, 12.9, 0.07, 'concrete', 6);
    s.face(rect(0, s.len, 0, OE), [], 0, 'pink');
    for (const [a, c] of [[O[2], O[3]], [O[3], O[0]]] as const) { const w = F(a, c); w.face(rect(0, w.len, 0, OE), [], 0, 'brick'); }
    moulding(O, [[0, OE - 0.75], [0.08, OE - 0.75], [0.1, OE - 0.45], [0.36, OE - 0.2], [0.4, OE - 0.18], [0.4, OE], [0, OE]], 'stone');
    const lo = offset(O, 0.36, true), e: P2 = [16.7, -3.5], w: P2 = [13.3, -4.0]; flat(lo, OE - 0.02, 'stone'); slopes(lo, OE + 0.02, [e, e, w, w], 19.0, 'slate');
    F(w, e).prism(rect(-0.1, 3.5, 18.85, 19.1), -0.14, 0.14, 'concrete'); ball(e[0], 18.95, e[1], 1.0, 'stone');
    // dormer in the street slope
    const m = L / 2, dz = -0.75, q: Hole = {t: m, w: 1.0, y0: 14.75, y1: 16.05}; f.wall(rect(m - 0.7, m + 0.7, 14.2, 16.3), [q], 'white', dz, 0.12); f.glaze(q, {lights: 2, transoms: [15.4], frame: 'white', depth: 0.12}, dz);
    f.quad([m - 0.7, 14.2, -3.2], [m - 0.7, 14.2, dz], [m - 0.7, 16.3, dz], [m - 0.7, 16.3, -3.2], 'white'); f.quad([m + 0.7, 14.2, dz], [m + 0.7, 14.2, -3.2], [m + 0.7, 16.3, -3.2], [m + 0.7, 16.3, dz], 'white'); f.prism(rect(m - 0.88, m + 0.88, 16.3, 16.45), -3.3, dz + 0.2, 'concrete');
  }
  {
    // recessed link between the two synagogues, and the visitors' entrance under its blue name board
    const f = F(G[2], O[0]), L = f.len; f.face(rect(0, L, 0, 12.3), [], -0.12, 'brick'); curtain(f, 0.35, L - 0.35, 5.7, 8.6, 0.05, 2, 4); flat([G[2], O[0], [12, 0], [12, 1.7]], 12.3, 'gold');
    const a: P2 = [21.95, 2.5], c: P2 = [21.7, -0.9], p = F(a, c), W = p.len, q = F(c, [20.09, -0.9]);
    for (const [w, n] of [[p, 4], [q, 2]] as const) { curtain(w, 0, w.len, 0, 2.6, 0, n, 1); w.box(0.07, w.len - 0.07, 2.1, 2.2, -0.1, 0.0, 'paintBlack'); w.box(-0.1, w.len + 0.1, 2.55, 3.25, -0.05, 0.14, 'blue'); }
    strokeLetters(p, 'Joods', 0.85, 2.9, 0.2, 0.36, 'white', 1.25, 0.12); strokeLetters(p, 'Museum', 2.45, 2.9, 0.2, 0.36, 'white', 1.6, 0.12);
    const y = 3.25; roof(b, [[a[0], y, a[1]], [c[0], y, c[1]], [20.1, 4.1, -0.9], [20.25, 4.1, 2.5]], 'glass'); for (let i = 0; i <= 4; i++) { const z = 2.42 - i * 0.82; roof(b, [[21.94 - i * 0.06, y + 0.09, z], [21.94 - i * 0.06, y + 0.09, z - 0.08], [20.12, 4.19, z - 0.08], [20.12, 4.19, z]], 'paintBlack'); }
    q.tris([[0, 3.25, 0], [q.len, 3.25, 0], [q.len, 4.1, 0]], 'glass');
  }

  // --- Dritt Sjoel and the court behind ------------------------------------------------------------------------------------------------------
  {
    const DE = 13.5, D: P2[] = [[-7.9, -3.8], [7.4, -1.9], [8.2, -8.2], [-7.2, -10.8]], s = F(D[2], D[3]), w = F(D[3], D[0]);
    const hs = [2.3, 5.9, 9.6, 13.2].flatMap(t => [{t, w: 1.3, y0: 7.0, y1: 9.2}, {t, w: 1.3, y0: 10.2, y1: 12.1}] as Hole[]);
    s.wall(rect(0, s.len, 0, DE), hs, 'brick', 0, 0.2); hs.forEach(h => sash(s, h, 2, 3)); const hw = [2.0, 5.0].map(t => ({t, w: 1.2, y0: 10.2, y1: 12.1} as Hole)); w.wall(rect(0, w.len, 0, DE), hw, 'brick', 0, 0.2); hw.forEach(h => sash(w, h, 2, 3));
    for (const [a, c] of [[D[0], D[1]], [D[1], D[2]]] as const) { const q = F(a, c); q.face(rect(0, q.len, 0, DE), [], 0, 'brick'); }
    moulding(D, [[0, DE - 0.5], [0.08, DE - 0.5], [0.3, DE - 0.15], [0.3, DE], [0, DE]], 'stone');
    const lo = offset(D, 0.26, true), a: P2 = [-4.3, -6.8], c: P2 = [4.2, -5.4]; flat(lo, DE - 0.02, 'stone'); slopes(lo, DE + 0.02, [a, c, c, a], 17.4, 'slate'); F(a, c).prism(rect(0, 8.6, 17.25, 17.5), -0.14, 0.14, 'slate');
    // flat links between the halls
    flat([[-2.55, 0], [2.3, 0.5], [9.6, 1.5], [9.2, -1.2], [7.4, -2.1], [-2.2, -3.0]], 12.4, 'gold');
    const yard: P2[] = [[-14.0, -4.75], [-13.61, -10.77], [-14.56, -11.16], [-15.43, -12.06], [-15.84, -13.46], [-15.4, -15.06], [-14.32, -16.05], [-13.54, -16.32], [-3.74, -17.71], [-3.4, -19.42], [2.0, -18.45], [2.8, -15.7], [2.8, -6.0], [-7.4, -4.6], [-13.9, -4.6]];
    flat(yard, 5.8, 'gold'); flat([[2.8, -15.7], [11.7, -13.5], [11.0, -8.3], [7.6, -6.0], [2.8, -6.0]], 5.79, 'gold');
    for (let i = 0; i < 10; i++) { const w0 = F(yard[i + 1], yard[i]), n = w0.len > 5 ? Math.floor(w0.len / 3) : 0, q = Array.from({length: n}, (_, k) => ({t: (k + 0.5) * w0.len / n, w: 1.4, y0: 1.0, y1: 3.4} as Hole)); w0.wall(rect(0, w0.len, 0, 5.8), q, 'greyBrick', 0, 0.2); q.forEach(h => sash(w0, h, 2, 2)); w0.box(0, w0.len, 5.6, 5.95, -0.2, 0.08, 'concrete'); }
  }

  // --- the 1987 wing in the Nieuwe Amstelstraat ------------------------------------------------------------------------------------------------
  {
    const f = F([19.47, -6.98], [17.49, -20.8]), L = f.len, TE = 8.9, dp = 2.3, H2 = 12.3, t2 = 2.4, t3 = 4.8, t4 = 9.5, t5 = 12.5;
    curtain(f, 0, t2, 0, TE - 0.55, -0.25, 3, 9); f.box(0, t2, TE - 0.55, TE, -0.25, 0.05, 'greyBrick'); f.quad([0, 0, -0.25], [0, 0, 0], [0, TE, 0], [0, TE, -0.25], 'greyBrick');
    f.box(t2, t3, 0, TE - 0.55, -0.4, 0, 'greyBrick'); f.quad([t3, 0, 0], [t3, 0, -dp], [t3, TE, -dp], [t3, TE, 0], 'greyBrick');
    curtain(f, t3, t4, 0, TE - 0.55, -dp, 6, 10);
    f.box(t2, t4, TE - 0.55, TE + 0.05, -dp, 0.12, 'white'); f.quad([t4, TE - 0.55, -dp], [t2, TE - 0.55, -dp], [t2, TE + 0.05, -dp], [t4, TE + 0.05, -dp], 'white');
    for (const [a, c] of [[t2, t3], [t4, t5]]) for (const y of [5.35, 5.75]) f.box(a, c, y, y + 0.12, 0, 0.05, 'concrete');
    // brick tower and stair window
    f.box(t4, t5, 0, H2, -dp - 0.05, 0, 'greyBrick'); f.prism(rect(t4 - 0.06, t5 + 0.02, H2, H2 + 0.15), -dp, 0.06, 'concrete'); curtain(f, t5, L, 0, 11.7, -0.3, 2, 12); f.box(t5, L, 11.7, 11.95, -0.3, 0.02, 'paintBlack');
    const e = f.at(L, 0), e2 = f.at(L, -0.3); { const w = F(e, e2); w.face(rect(0, w.len, 0, 11.9), [], 0, 'greyBrick'); }
    // lean-to glass over the entrance to the cafe
    f.box(t3 + 0.1, t4 - 0.05, 0, 0.7, -dp, 0.0, 'greyBrick'); f.patch(t3 + 0.1, t4 - 0.05, 0.7, 2.1, 0, 'glass'); for (let i = 0; i <= 6; i++) { const t = t3 + 0.12 + i * (t4 - t3 - 0.25) / 6; f.box(t, t + 0.07, 0.7, 2.1, 0, 0.07, 'paintBlack'); f.quad([t, 2.19, 0.05], [t + 0.07, 2.19, 0.05], [t + 0.07, 3.45, -dp + 0.05], [t, 3.45, -dp + 0.05], 'paintBlack'); }
    f.quad([t3 + 0.1, 2.1, 0.02], [t4 - 0.05, 2.1, 0.02], [t4 - 0.05, 3.4, -dp], [t3 + 0.1, 3.4, -dp], 'glass'); f.box(t3 + 0.1, t4 - 0.05, 2.02, 2.14, 0, 0.09, 'paintBlack');
    // terrace with its railing, glass studio set back
    const q = (t: number, o: number) => f.at(t, o), back: P2[] = [[11.0, -8.3], [11.6, -13.5]];
    flat([q(0, -0.25), q(t2, -0.25), q(t2, -dp), q(t4, -dp), q(t4, -5.8), back[1], back[0]], TE, 'gold');
    for (const y of [TE + 0.55, TE + 1.05]) f.prism(rect(0.2, t4, y, y + 0.05), -0.15, -0.1, 'paintBlack'); for (let i = 0; i <= 12; i++) { const t = 0.25 + i * (t4 - 0.35) / 12; f.prism(rect(t - 0.025, t + 0.025, TE, TE + 1.05), -0.15, -0.1, 'paintBlack'); }
    const S: P2[] = [q(4.2, -1.3), q(t4 - 0.02, -1.3), [12.4, -15.6], [11.4, -11.2]], se = F(S[0], S[1]), sn = F(S[3], S[0]);
    curtain(se, 0, se.len, TE + 0.05, 14.65, 0, 6, 5); curtain(sn, 0, sn.len, TE, 14.65, 0, 6, 5); for (const [a, c] of [[S[1], S[2]], [S[2], S[3]]] as const) { const w = F(a, c); w.face(rect(0, w.len, TE - 3, 14.65), [], 0, 'greyBrick'); }
    flat(S, 14.65, 'gold'); moulding(S, [[0, 14.6], [0.08, 14.6], [0.08, 14.85], [-0.12, 14.85], [-0.12, 14.65]], 'paintBlack');
    // the rest of the block
    const R: P2[] = [q(t4, -0.1), q(L, -0.2), [5.41, -19.01], [2.0, -18.45], [2.8, -15.7], [11.7, -13.5]]; flat(R, 11.9, 'gold');
    for (let i = 1; i < R.length - 1; i++) { const w = F(R[i], R[i + 1]); w.face(rect(0, w.len, 0, 11.9), [], 0, 'greyBrick'); } const last = F(R[5], R[0]); last.face(rect(0, last.len, TE, 11.9), [], 0, 'greyBrick');
    const w = F(back[1], back[0]); w.face(rect(0, w.len, 5.7, TE + 0.06), [], 0, 'greyBrick');
  }
}
