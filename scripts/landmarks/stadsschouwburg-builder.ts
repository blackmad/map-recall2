/**
 * Stadsschouwburg (Internationaal Theater Amsterdam), Leidseplein 26 (Jan Springer with J.B. and A.L.C. Springer, 1892-1894; Rabozaal
 * 2009). BAG 0363100012168738 and 0363100012173457.
 *
 * The Leidseplein front between two lantern towers, stair turrets on both corners, side towers, the Marnixstraat side with its iron-roofed
 * porch, the foyer pavilion on the north-east, the service wings with their iron balconies, the former fire station at the back, and the
 * dark ribbed Rabozaal with its glass foyer hanging over the Lijnbaansgracht. Plan: BAG; heights: 3DBAG LoD2.2 (ground +1.27 m NAP).
 * Fronts read from Gemeente Amsterdam panoramas (CC BY 4.0): recording_2025-07-14_05-25-22_01993 (Leidseplein), _01937 (Marnixstraat),
 * _01932 (south-west wing), _01806 (north-east wing), _01851 (turret), _01866 (fire station), TMX7316010203-001674_pano_0000_002365
 * (pavilion), b_20241203_0939_Track07_Sphere_00016 and TMX7316010203-002860_pano_0002_000004/_000028 (Rabozaal).
 *
 * Plan axes: s along the front from the south-west tower's corner, d into the building; both in metres.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, round, type Col, type Hole, type P2} from './masonry-front-kit';

type SD = [number, number];

export function buildStadsschouwburg(b: BuildingTools) {
  const P = ([s, d]: SD): P2 => [17.9 + 0.7993 * s - 0.6009 * d, 51.35 - 0.6009 * s - 0.7993 * d];
  const P3 = (s: number, y: number, d: number): [number, number, number] => { const [x, z] = P([s, d]); return [x, y, z]; };
  /** A wall seen from outside, from its left end to its right end. */
  const F = (a: SD, e: SD) => new Front(b, P(a), P(e));
  /** Upright box in plan axes. */
  const block = (s0: number, s1: number, d0: number, d1: number, y0: number, y1: number, c: Col, lid: Col | null = c, sides = 'fblr') => {
    const L = Math.abs(s1 - s0), D = Math.abs(d1 - d0), r = (n: number) => rect(0, n, y0, y1);
    if (sides.includes('f')) F([s0, d0], [s1, d0]).face(r(L), [], 0, c); if (sides.includes('b')) F([s1, d1], [s0, d1]).face(r(L), [], 0, c);
    if (sides.includes('l')) F([s0, d1], [s0, d0]).face(r(D), [], 0, c); if (sides.includes('r')) F([s1, d0], [s1, d1]).face(r(D), [], 0, c);
    if (lid) roof(b, [P3(s0, y1, d0), P3(s1, y1, d0), P3(s1, y1, d1), P3(s0, y1, d1)], lid);
  };
  /** Truncated pyramid between two plan rectangles [s0, s1, d0, d1]. */
  const frustum = (l: number[], y0: number, u: number[], y1: number, c: Col, lid: Col | null = c) => {
    const A = [[l[0], l[2]], [l[1], l[2]], [l[1], l[3]], [l[0], l[3]]], B = [[u[0], u[2]], [u[1], u[2]], [u[1], u[3]], [u[0], u[3]]];
    A.forEach((p, i) => { const q = A[(i + 1) % 4], v = B[(i + 1) % 4], w = B[i]; roof(b, [P3(p[0], y0, p[1]), P3(q[0], y0, q[1]), P3(v[0], y1, v[1]), P3(w[0], y1, w[1])], c); });
    if (lid && u[1] - u[0] > 0.05) roof(b, B.map(p => P3(p[0], y1, p[1])), lid);
  };
  /** Alternating stone blocks up a corner. */
  const quoin = (s: number, d: number, y0: number, y1: number, r = 0.46) => { const n = Math.round((y1 - y0) / 0.86); for (let i = 0; i < n; i++) { const y = y0 + 0.2 + i * (y1 - y0) / n; block(s - r, s + r, d - r, d + r, y, y + 0.4, 'stone', 'stone'); } };
  const quoins = (f: Front, t: number, w: number, y0: number, y1: number) => { const n = Math.round((y1 - y0) / 0.86); for (let i = 0; i < n; i++) { const y = y0 + 0.2 + i * (y1 - y0) / n; f.box(t - w / 2, t + w / 2, y, y + 0.4, 0, 0.07, 'stone'); } };
  /** Stone plinth, left open at every door that reaches the pavement. */
  const plinth = (f: Front, t0: number, t1: number, y1: number, doors: Hole[], o = 0) => {
    let t = t0; const gaps = doors.filter(h => h.y0 < 0.6 && h.t > t0 && h.t < t1).map(h => [h.t - h.w / 2 - 0.29, h.t + h.w / 2 + 0.29]).sort((p, q) => p[0] - q[0]);
    for (const [p, q] of [...gaps, [t1, t1]]) { if (p - t > 0.05) f.box(t, p, 0, y1, o, o + 0.12, 'concrete'); t = q; }
  };
  /** The mouldings every 1894 front shares. */
  const belts = (f: Front, t0 = 0, t1 = f.len, o: {top?: boolean; doors?: Hole[]} = {}) => {
    plinth(f, t0, t1, 1.6, o.doors ?? []); f.run([[0, 5.65], [0.12, 5.65], [0.24, 5.85], [0.24, 5.98], [0, 6.02]], t0, t1, 'concrete');
    f.run([[0, 8.8], [0.1, 8.8], [0.22, 8.98], [0.22, 9.1], [0, 9.14]], t0, t1, 'stone');
    if (o.top !== false) { f.band(t0, t1, 14.75, 15.5, 0.07, 'stone'); f.dentils(t0, t1, 15.5, 15.75, 0.5, 0.5, 0.3, 'stone'); f.run([[0, 15.75], [0.35, 15.75], [0.6, 16.0], [0.6, 16.18], [0, 16.22]], t0, t1, 'stone'); }
  };
  const sash = (f: Front, h: Hole, lights = 2, transom = 0.66) => f.glaze(h, {lights, transoms: h.y1 - h.y0 > 1.2 ? [h.y0 + (h.y1 - h.y0) * transom] : [], frame: 'frame', bar: 0.09});
  /** Big round-arched window: cream frame, brick arch striped with stone, stone sill. */
  const great = (f: Front, h: Hole, hoodR = 0.55) => {
    f.glaze(h, {lights: 3, transoms: [h.y1 - h.w / 2 - 0.55, h.y1 - h.w / 2 + 0.1], frame: 'frame', bar: 0.11});
    f.hood(h, 'red', 0.3, 0.05, 0.02); f.voussoirs(h, 'stone', 6, hoodR, hoodR + 0.42, 0.14); f.hood(h, 'brick', 0.42, 0.07, hoodR); f.keystone(h, 'stone', 0.5, hoodR - 0.15, hoodR + 0.65, 0.34);
  };
  const balusters = (f: Front, t0: number, t1: number, y: number, o = 0.1, h = 0.75) => { f.box(t0, t1, y, y + 0.12, 0, o + 0.24, 'stone'); f.box(t0, t1, y + h - 0.12, y + h, o, o + 0.24, 'stone'); const n = Math.max(2, Math.round((t1 - t0) / 0.3)); for (let i = 0; i < n; i++) { const t = t0 + (i + 0.5) * (t1 - t0) / n; f.box(t - 0.06, t + 0.06, y + 0.12, y + h - 0.12, o + 0.06, o + 0.18, 'stone'); } };
  const door = (f: Front, h: Hole) => { f.glaze({...h, y0: h.y1 - 0.75}, {lights: 3, frame: 'frame', bar: 0.08}); f.face(rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1 - 0.75), [], -0.22, 'green'); f.box(h.t - 0.03, h.t + 0.03, h.y0, h.y1 - 0.75, -0.22, -0.17, 'bronze'); f.surround(h, 'white', 0.28, 0.09); };
  const urn = (s: number, d: number, y: number, k = 1) => { block(s - 0.24 * k, s + 0.24 * k, d - 0.24 * k, d + 0.24 * k, y, y + 0.5 * k, 'stone'); frustum([s - 0.14 * k, s + 0.14 * k, d - 0.14 * k, d + 0.14 * k], y + 0.5 * k, [s - 0.26 * k, s + 0.26 * k, d - 0.26 * k, d + 0.26 * k], y + 0.85 * k, 'stone'); frustum([s - 0.26 * k, s + 0.26 * k, d - 0.26 * k, d + 0.26 * k], y + 0.85 * k, [s, s, d, d], y + 1.45 * k, 'stone', null); };

  // --- front towers -------------------------------------------------------------------------------------------------------------------------
  const TOP = 20.5;
  for (const [s0, s1] of [[0, 6.2], [20, 26.2]] as const) {
    const D = 4.9, c = (s1 - s0) / 2, f = F([s0, 0], [s1, 0]);
    const show: Hole = {t: c, w: 2.9, y0: 1.7, y1: 3.75}, small = [-0.62, 0.62].map(k => ({t: c + k, w: 0.8, y0: 6.6, y1: 8.0})), niche = round(c, 1.25, 9.9, 12.6), high = round(c, 1.25, 17.3, 19.35);
    f.wall(rect(0, s1 - s0, 0, TOP), [show, ...small, niche, high], 'brick');
    f.glaze(show, {lights: 3, frame: 'dark'}); f.surround(show, 'stone', 0.22, 0.08); f.box(c - 1.0, c + 1.0, 4.2, 5.2, 0, 0.16, 'stone');
    small.forEach(h => sash(f, h, 1)); f.box(c - 1.35, c + 1.35, 6.35, 6.6, 0, 0.18, 'stone'); f.box(c - 1.2, c + 1.2, 8.0, 8.3, 0, 0.12, 'stone'); f.box(c - 0.2, c + 0.2, 6.6, 8.0, 0, 0.1, 'stone');
    // statue niche under a pediment
    f.blind(niche, 'stone', 0.24); f.surround(niche, 'ochre', 0.55, 0.08); f.box(c - 0.62, c + 0.62, 9.14, 9.9, 0, 0.55, 'stone'); f.column(c, 0.02, 9.9, 11.4, 0.24, 'stone', 7); f.box(c - 0.13, c + 0.13, 11.4, 11.75, -0.12, 0.15, 'stone');
    f.box(c - 1.3, c + 1.3, 12.95, 13.2, 0, 0.3, 'stone'); f.slab([[c - 1.4, 13.2], [c + 1.4, 13.2], [c, 14.0]], 0, 0.36, 'stone'); f.box(c - 0.35, c + 0.35, 14.05, 14.7, 0, 0.22, 'concrete');
    belts(f);
    sash(f, high, 2, 0.5); f.surround(high, 'ochre', 0.42, 0.08); f.keystone(high, 'stone', 0.4, 0.1, 0.75, 0.24); balusters(f, c - 1.05, c + 1.05, 16.3, 0.12, 0.85);
    const sides = [F([s1, 0], [s1, D]), F([s0, D], [s0, 0])];
    for (const g of sides) {
      const m = D / 2, w1 = {t: m, w: 1.5, y0: 6.6, y1: 8.0}, dr: Hole = {t: m, w: 1.9, y0: 0.25, y1: 4.6}, hi = round(m, 1.2, 17.3, 19.35), outer = (g === sides[0]) === (s0 > 0);
      g.wall(rect(0, D, 0, TOP), outer ? [w1, dr, hi] : [hi], 'brick');
      sash(g, hi, 2, 0.5); g.surround(hi, 'ochre', 0.36, 0.08); g.keystone(hi, 'stone', 0.36, 0.1, 0.7, 0.22);
      if (outer) { sash(g, w1); g.surround(w1, 'stone', 0.2, 0.08); g.slab([[m - 1.25, 8.3], [m + 1.25, 8.3], [m, 8.78]], 0, 0.25, 'stone'); door(g, dr); g.box(m - 1.2, m + 1.2, 12.6, 12.95, 0, 0.1, 'stone'); g.box(m - 0.14, m + 0.14, 11.6, 13.6, 0, 0.12, 'stone'); belts(g, 0, D, {doors: [dr]}); } else { g.band(0, D, 14.75, 15.5, 0.07, 'stone'); g.run([[0, 15.75], [0.35, 15.75], [0.6, 16.0], [0.6, 16.18], [0, 16.22]], 0, D, 'stone'); }
    }
    F([s1, D], [s0, D]).face(rect(0, s1 - s0, 0, TOP), [], 0, 'brick');
    for (const g of [f, ...sides, F([s1, D], [s0, D])]) { g.band(0, g.len, 17.05, 17.25, 0.07, 'stone'); g.band(0, g.len, 18.7, 18.9, 0.07, 'stone'); g.dentils(0, g.len, 19.75, 20.05, 0.62, 0.42, 0.28, 'stone'); g.run([[0, 20.05], [0.3, 20.05], [0.62, 20.32], [0.62, 20.5], [0, 20.55]], -0.55, g.len + 0.55, 'stone'); }
    for (const [s, d] of [[s0, 0], [s1, 0], [s0, D], [s1, D]]) { quoin(s, d, d ? 9.2 : 1.6, 14.7); quoin(s, d, 16.3, 19.7, 0.4); urn(s + (s === s0 ? 0.3 : -0.3), d + (d ? -0.3 : 0.3), 20.5, 1.1); }
    // steep slate roof, open lantern, small dome and spike
    const cs = (s0 + s1) / 2, cd = D / 2; frustum([s0 - 0.25, s1 + 0.25, -0.25, D + 0.25], 20.5, [cs - 1.25, cs + 1.25, cd - 1.25, cd + 1.25], 24.4, 'slate', null);
    f.box(c - 0.8, c + 0.8, 20.5, 21.6, -0.2, 0.25, 'stone'); f.slab([[c - 0.6, 21.6], [c + 0.6, 21.6], [c + 0.25, 22.7], [c - 0.25, 22.7]], -0.2, 0.2, 'stone');
    block(cs - 1.25, cs + 1.25, cd - 1.25, cd + 1.25, 24.4, 24.8, 'stone');
    for (const i of [-0.8, 0.8]) for (const j of [-0.8, 0.8]) block(cs + i - 0.2, cs + i + 0.2, cd + j - 0.2, cd + j + 0.2, 24.8, 26.5, 'stone');
    for (const g of [F([cs - 1, cd - 1], [cs + 1, cd - 1]), F([cs + 1, cd - 1], [cs + 1, cd + 1]), F([cs + 1, cd + 1], [cs - 1, cd + 1]), F([cs - 1, cd + 1], [cs - 1, cd - 1])]) g.face([[0, 26.5], [0.4, 25.9], ...Array.from({length: 7}, (_, k) => { const a = Math.PI * k / 6; return [1 - 0.6 * Math.cos(a), 25.75 + 0.6 * Math.sin(a)] as P2; }), [1.6, 25.9], [2, 26.5]].reverse() as P2[], [], 0, 'stone');
    roof(b, [P3(cs - 1.4, 26.5, cd - 1.4), P3(cs + 1.4, 26.5, cd - 1.4), P3(cs + 1.4, 26.5, cd + 1.4), P3(cs - 1.4, 26.5, cd + 1.4)], 'slate'); block(cs - 1.4, cs + 1.4, cd - 1.4, cd + 1.4, 26.5, 26.7, 'slate', null); frustum([cs - 1.4, cs + 1.4, cd - 1.4, cd + 1.4], 26.7, [cs - 0.6, cs + 0.6, cd - 0.6, cd + 0.6], 27.2, 'slate', null);
    { const [x, z] = P([cs, cd]); b.add(new T.SphereGeometry(0.62, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.25, 1).translate(x, 27.2, z), 'slate'); b.add(new T.ConeGeometry(0.13, 1.7, 6).translate(x, 28.75, z), 'stone'); }
  }

  // --- the loggia between them ----------------------------------------------------------------------------------------------------------------
  {
    const s0 = 6.2, f = F([s0, 0.4], [20, 0.4]), L = f.len, cs = [1.95, 6.9, 11.85], back = F([s0, 1.55], [20, 1.55]);
    const arches = cs.map(t => round(t, 2.8, 9.2, 14.1)), mezz = cs.map(t => ({t, w: 1.6, y0: 6.6, y1: 8.1})), entry = cs.map((t, i) => ({t, w: i === 1 ? 2.2 : 2.0, y0: 0.15, y1: 4.6}));
    f.wall(rect(0, L, 0, 16.2), [...arches, ...mezz, ...entry], 'brick', 0, 0.35);
    const wins = cs.map(t => round(t, 2.15, 9.9, 13.55)); back.wall(rect(0, L, 9.1, 14.9), wins, 'brick'); wins.forEach(h => { back.glaze(h, {lights: 3, transoms: [11.9, 12.5], frame: 'frame', bar: 0.1}); back.surround(h, 'red', 0.16, 0.05); });
    f.quad([0, 9.2, -0.35], [L, 9.2, -0.35], [L, 9.2, -1.15], [0, 9.2, -1.15], 'concrete');
    for (const [i, h] of arches.entries()) {
      // vault of the arch back to the window wall, a voussoired stone arch, balustrade, paired columns
      f.rim(outline(h), -1.15, -0.35, 'brick', true, (p, q) => p[1] < 9.21 && q[1] < 9.21); f.hood(h, 'stone', 0.3, 0.16, 0.0); f.voussoirs(h, 'stone', 6, 0.3, 0.68, 0.1); f.hood(h, 'red', 0.36, 0.05, 0.3); f.keystone(h, 'stone', 0.55, -0.1, 0.95, 0.36);
      balusters(f, h.t - 1.4, h.t + 1.4, 9.14, 0.02, 0.95);
      for (const k of [-1, 1]) { f.column(h.t + k * 1.62, 0.2, 9.5, 12.25, 0.17, 'stone', 8); f.box(h.t + k * 1.62 - 0.24, h.t + k * 1.62 + 0.24, 9.14, 9.5, 0, 0.42, 'stone'); f.box(h.t + k * 1.72 - 0.42, h.t + k * 1.72 + 0.42, 12.25, 12.65, 0, 0.44, 'stone'); }
      // white candelabra in the balcony
      f.box(h.t - 0.05, h.t + 0.05, 10.05, 11.6, 0.1, 0.2, 'white'); f.box(h.t - 0.32, h.t + 0.32, 11.45, 11.55, 0.08, 0.2, 'white'); for (const k of [-0.3, 0, 0.3]) f.box(h.t + k - 0.08, h.t + k + 0.08, 11.6 + (k ? 0 : 0.2), 11.85 + (k ? 0 : 0.2), 0.07, 0.23, 'white');
      sash(f, mezz[i], 2, 0.7); f.surround(mezz[i], 'stone', 0.18, 0.08); f.box(h.t - 1.3, h.t + 1.3, 8.3, 8.5, 0, 0.2, 'stone');
      f.glaze(entry[i], {lights: i === 1 ? 2 : 3, transoms: [3.6], frame: i === 1 ? 'dark' : 'frame'});
    }
    for (const t of [4.42, 9.38]) { f.box(t - 0.4, t + 0.4, 9.2, 14.7, 0, 0.14, 'ochre'); f.box(t - 0.3, t + 0.3, 14.2, 15.4, 0, 0.36, 'stone'); f.box(t - 0.55, t + 0.55, 2.1, 4.1, 0, 0.12, 'canopyGlass'); }
    f.band(0, L, 5.75, 6.0, 0.15, 'stone'); f.run([[0, 8.8], [0.1, 8.8], [0.25, 8.98], [0.25, 9.1], [0, 9.14]], 0, L, 'stone'); f.band(0, L, 14.8, 15.45, 0.09, 'stone'); f.dentils(0, L, 15.45, 15.72, 0.5, 0.5, 0.3, 'stone'); f.run([[0, 15.72], [0.35, 15.72], [0.62, 16.0], [0.62, 16.18], [0, 16.22]], 0, L, 'stone');
    // balustrade with vases, and the crest with its sculpture group
    for (const [a, c] of [[0.1, 4.0], [4.6, 5.3], [8.5, 9.2], [9.8, L - 0.1]]) balusters(f, a, c, 16.22, 0.05, 1.2);
    for (const t of [1.95, 4.3, 9.5, 11.85]) { f.box(t - 0.3, t + 0.3, 16.22, 17.5, 0, 0.36, 'stone'); urn(s0 + t, 0.22, 17.5, 0.7); }
    f.box(5.4, 8.4, 16.22, 17.75, -0.5, 0.42, 'stone'); f.face(rect(5.75, 8.05, 16.45, 17.5), [], 0.48, 'white'); f.box(5.2, 8.6, 17.75, 18.0, -0.55, 0.55, 'stone');
    for (const [t, r, h, y] of [[6.35, 0.36, 1.0, 18.0], [6.9, 0.42, 1.65, 18.0], [7.45, 0.36, 1.05, 18.0]]) { f.put(new T.CylinderGeometry(r * 0.55, r * 1.25, h, 7).translate(t, y + h / 2, 0), 'white'); f.put(new T.IcosahedronGeometry(r * 0.62, 0).translate(t, y + h + r * 0.35, 0.03), 'white'); }
    for (const k of [-1, 1]) f.quad([6.9, 19.3, 0.12], [6.9, 19.05, 0.12], [6.9 + k * 0.95, 18.95, 0.12], [6.9 + k * 0.95, 19.15, 0.12], 'white');
    // iron-and-glass canopy on cast columns, with the terrace railing on top
    const C0 = -1.1, C1 = L + 1.1, D = 4.6; f.box(C0, C1, 5.3, 6.2, D - 0.15, D, 'gold'); f.box(C0, C0 + 0.15, 5.3, 6.2, 0.4, D, 'gold'); f.box(C1 - 0.15, C1, 5.3, 6.2, 0.4, D, 'gold');
    f.box(C0 + 0.15, C1 - 0.15, 6.05, 6.2, 0.01, D - 0.15, 'concrete'); f.box(C0, C1, 6.95, 7.05, D - 0.12, D - 0.04, 'stone'); f.dentils(C0, C1, 6.2, 6.95, 0.42, 0.16, 0.06, 'stone', D - 0.11);
    for (const t of [C0 + 0.05, C1 - 0.13]) f.box(t, t + 0.08, 6.95, 7.05, 0.4, D, 'stone');
    f.dentils(C0, C1, 4.95, 5.3, 0.5, 0.55, 0.05, 'stone', D - 0.12); f.box(C0, C1, 4.86, 4.96, D - 0.14, D - 0.04, 'stone');
    for (const t of [C0 + 0.2, 2.5, 4.6, 8.95, 11.3, C1 - 0.2]) { f.box(t - 0.13, t + 0.13, 1.9, 5.3, D - 0.4, D - 0.14, 'stone'); f.box(t - 0.2, t + 0.2, 0, 1.9, D - 0.47, D - 0.07, 'green'); for (const k of [-1, 1]) f.tris(k < 0 ? [[t - 0.75, 4.9, D - 0.2], [t - 0.13, 4.2, D - 0.2], [t - 0.13, 4.9, D - 0.2]] : [[t + 0.13, 4.9, D - 0.2], [t + 0.13, 4.2, D - 0.2], [t + 0.75, 4.9, D - 0.2]], 'stone'); }
    // the round dormers in the slate slope behind the balustrade
    for (const t of [4.0, 9.8]) { const g = F([s0, 5.75], [20, 5.75]); g.put(new T.CylinderGeometry(0.72, 0.72, 0.9, 14).rotateX(Math.PI / 2).translate(t, 18.6, 0), 'stone'); g.disc(t, 18.6, 0.5, 0.5, 'dark', 12); }
  }

  // --- stair turrets on both corners -----------------------------------------------------------------------------------------------------------
  const turret = (pts: SD[], diag: number) => {
    pts.slice(0, -1).forEach((a, i) => {
      const f = F(a, pts[i + 1]), L = f.len;
      if (L < 0.6) { f.face(rect(0, L, 0, 16.2), [], 0, 'brick'); return; }
      if (i === diag) {
        const c = L / 2, dr: Hole = {t: c, w: 2.0, y0: 0.25, y1: 4.7}, w: Hole = {t: c, w: 1.9, y0: 6.5, y1: 8.0};
        f.wall(rect(0, L, 0, 16.2), [dr, w], 'brick'); door(f, dr); f.box(c - 1.6, c + 1.6, 4.95, 5.6, 0, 0.18, 'stone'); sash(f, w); f.surround(w, 'stone', 0.18, 0.09); f.box(c - 0.12, c + 0.12, 6.5, 8.0, 0, 0.09, 'stone');
        belts(f, 0, L, {top: false, doors: [dr]}); quoins(f, 0.35, 0.7, 1.6, 15.5); quoins(f, L - 0.35, 0.7, 1.6, 15.5); f.run([[0, 15.6], [0.3, 15.6], [0.5, 15.95], [0.5, 16.15], [0, 16.2]], 0, L, 'stone');
        // corbelled oriel and its little domed belvedere
        const O: P2[] = [[c - 1.45, 0], [c - 0.85, 0.95], [c + 0.85, 0.95], [c + 1.45, 0]], B: P2[] = [[c - 0.55, 0], [c - 0.3, 0.3], [c + 0.3, 0.3], [c + 0.55, 0]];
        for (let k = 0; k < 3; k++) {
          const [p, q, u, v] = [O[k], O[k + 1], B[k], B[k + 1]]; f.quad([u[0], 8.2, u[1]], [v[0], 8.2, v[1]], [q[0], 9.6, q[1]], [p[0], 9.6, p[1]], 'stone');
          const g = new Front(b, f.at(p[0], p[1]), f.at(q[0], q[1])), m = g.len / 2, h: Hole = {t: m, w: k === 1 ? 1.2 : 0.62, y0: 10.5, y1: 12.9}, up = round(m, k === 1 ? 0.95 : 0.5, 14.8, 16.1);
          g.wall(rect(0, g.len, 9.6, 17.0), [h, up], 'stone', 0, 0.16); g.glaze(h, {lights: k === 1 ? 2 : 1, transoms: [12.1], frame: 'frame', depth: 0.16}); g.glaze(up, {lights: 1, frame: 'frame', depth: 0.16}); g.band(0, g.len, 9.6, 9.85, 0.12, 'stone'); g.band(0, g.len, 13.3, 13.6, 0.16, 'concrete'); g.dentils(0.1, g.len - 0.1, 14.0, 14.55, 0.3, 0.55, 0.06, 'white'); g.run([[0, 16.6], [0.2, 16.6], [0.4, 16.9], [0.4, 17.05], [0, 17.1]], -0.2, g.len + 0.2, 'stone');
        }
        const [x, z] = f.at(c, -0.05); b.add(new T.CylinderGeometry(0.75, 1.75, 1.0, 8, 1, true).rotateY(Math.PI / 8).translate(x, 17.55, z), 'slate'); b.add(new T.SphereGeometry(0.78, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).translate(x, 18.05, z), 'slate'); b.add(new T.ConeGeometry(0.1, 1.5, 6).translate(x, 19.5, z), 'stone');
      } else {
        const c = L / 2, slit: Hole[] = L > 2 ? [{t: c, w: 0.5, y0: 1.9, y1: 4.6}, {t: c, w: 0.6, y0: 6.6, y1: 7.7}, {t: c, w: 0.6, y0: 11.4, y1: 12.5}] : [];
        f.wall(rect(0, L, 0, 16.2), slit, 'brick'); slit.forEach(h => { sash(f, h, 1); f.surround(h, 'stone', 0.14, 0.07); }); belts(f, 0, L, {top: false}); f.run([[0, 15.6], [0.3, 15.6], [0.5, 15.95], [0.5, 16.15], [0, 16.2]], 0, L, 'stone');
        if (L > 2) { quoins(f, i < diag ? L - 0.3 : 0.3, 0.6, 1.6, 15.5); f.band(0, L, 12.65, 12.85, 0.07, 'stone'); }
      }
    });
  };
  turret([[-6.5, 11.2], [-6.5, 8.7], [-2.9, 4.8], [0, 4.8]], 1);
  turret([[26.2, 4.9], [28.9, 4.8], [32.6, 8.9], [32.6, 11.5]], 1);
  // slate cones that tie the turrets to the main roof
  roof(b, [P3(2.5, 20, 11.2), P3(0, 16.2, 4.8), P3(-2.9, 16.2, 4.8), P3(-6.5, 16.2, 8.7), P3(-6.5, 16.2, 11.2)], 'slate'); roof(b, [P3(23.5, 20, 11.5), P3(32.6, 16.2, 11.5), P3(32.6, 16.2, 8.9), P3(28.9, 16.2, 4.8), P3(26.2, 16.2, 4.8)], 'slate');

  // the attic floor every slate roof stands on
  roof(b, ([[-10, 16.7], [-10, 11.2], [-6.5, 11.2], [-6.5, 8.7], [-2.9, 4.8], [0, 4.8], [6.2, 4.9], [6.2, 0.4], [20, 0.4], [20, 4.9], [26.2, 4.9], [28.9, 4.8], [32.6, 8.9], [32.6, 11.5], [36.1, 11.5], [36.1, 16.5], [35, 16.5], [35, 36.45], [-9.6, 36.45], [-9.6, 16.7]] as SD[]).map(([s, d]) => P3(s, 16.2, d)), 'concrete');

  // --- side towers ---------------------------------------------------------------------------------------------------------------------------------
  const sideTower = (f: Front) => {
    const c = f.len / 2, lo: Hole = {t: c, w: 1.9, y0: 0.25, y1: 4.5}, mid: Hole = {t: c, w: 1.6, y0: 6.5, y1: 8.0}, up = round(c, 1.35, 10.4, 13.6);
    f.wall(rect(0, f.len, 0, 16.2), [lo, mid, up], 'brick'); door(f, lo); f.box(c - 1.45, c + 1.45, 4.85, 5.4, 0, 0.2, 'stone'); sash(f, mid); f.surround(mid, 'stone', 0.2, 0.09);
    sash(f, up, 2, 0.45); f.surround(up, 'ochre', 0.5, 0.09); f.keystone(up, 'stone', 0.42, 0.15, 0.95, 0.26); balusters(f, c - 1.1, c + 1.1, 9.5, 0.2, 0.9); for (const k of [-0.8, 0.8]) f.box(c + k - 0.15, c + k + 0.15, 8.95, 9.5, 0, 0.34, 'stone'); belts(f, 0, f.len, {doors: [lo]});
    // tall stone dormer over the cornice
    const h = round(c, 1.0, 17.7, 19.2); f.wall(rect(c - 1.25, c + 1.25, 16.2, 20.2), [h], 'stone', -0.05, 0.15); f.glaze(h, {lights: 2, frame: 'frame', depth: 0.15}, -0.05); f.rim(rect(c - 1.25, c + 1.25, 16.2, 20.2), -2.2, -0.05, 'stone'); balusters(f, c - 1.2, c + 1.2, 16.25, 0.05, 0.85); f.keystone(h, 'stone', 0.36, 0.05, 0.7, 0.15, -0.05); f.box(c - 1.6, c + 1.6, 20.2, 20.55, -2.3, 0.3, 'stone'); f.slab([[c - 0.7, 20.55], [c + 0.7, 20.55], [c + 0.3, 21.3], [c - 0.3, 21.3]], -0.6, 0.1, 'stone');
  };
  sideTower(F([-10, 16.7], [-10, 11.2])); sideTower(F([36.1, 11.5], [36.1, 16.5]));
  for (const [f, L] of [[F([-10, 11.2], [-6.5, 11.2]), 3.5], [F([32.6, 11.5], [36.1, 11.5]), 3.5]] as const) { f.face(rect(0, L, 0, 16.2), [], 0, 'brick'); belts(f); f.band(0, L, 12.7, 12.95, 0.07, 'stone'); f.box(L / 2 - 0.6, L / 2 + 0.6, 2.0, 3.9, 0, 0.1, 'dark'); }
  for (const s of [-10, 36.1]) { const e = s < 0 ? 1 : -1; for (const d of [11.3, 16.6]) quoin(s + e * 0.02, d, 1.6, 14.7); { const x = [s, s + e * 5.2].sort((p, q) => p - q), v = [s + e * 2.2, s + e * 3].sort((p, q) => p - q); frustum([x[0], x[1], 11.4, 16.6], 16.2, [v[0], v[1], 13.6, 14.4], 20.6, 'slate'); } urn(s + e * 0.2, 11.5, 16.2, 1.1); urn(s + e * 0.2, 16.4, 16.2, 1.1); }

  // --- Marnixstraat side -------------------------------------------------------------------------------------------------------------------------
  {
    const f = F([-9.6, 36.6], [-9.6, 16.7]), L = f.len, cs = [7.0, 12.25, 17.4], stair = round(2.1, 1.3, 9.6, 13.6);
    const big = cs.map(t => round(t, 2.4, 10.2, 14.1)), drs = cs.map(t => ({t, w: 1.9, y0: 0.25, y1: 4.7})), sl: Hole = {t: 2.1, w: 1.1, y0: 6.2, y1: 8.5}, sd: Hole = {t: 1.9, w: 1.2, y0: 0.25, y1: 4.2}, mz: Hole = {t: 12.25, w: 1.8, y0: 6.3, y1: 8.2};
    f.wall(rect(0, L, 0, 16.2), [...big, ...drs, stair, sl, sd, mz], 'brick'); big.forEach(h => great(f, h)); drs.forEach(h => { door(f, h); f.box(h.t - 1.45, h.t + 1.45, 5.0, 5.55, 0, 0.24, 'stone'); }); door(f, sd); sash(f, sl); f.surround(sl, 'stone', 0.14, 0.07); sash(f, stair, 2, 0.6); f.voussoirs(stair, 'stone', 5, 0.05, 0.45, 0.1); f.keystone(stair, 'stone', 0.36, 0.4, 0.9, 0.24); sash(f, mz); f.surround(mz, 'stone', 0.2, 0.1);
    belts(f, 0, L, {doors: [...drs, sd]}); cs.forEach((t, i) => { if (i === 1) balusters(f, t - 1.45, t + 1.45, 9.14, 0.12, 0.95); else { f.box(t - 1.45, t + 1.45, 9.14, 10.1, 0, 0.16, 'stone'); f.box(t - 0.9, t + 0.9, 7.0, 7.5, 0, 0.1, 'stone'); } });
    for (const t of [4.6, 9.65, 14.85]) { f.box(t - 0.42, t + 0.42, 9.2, 14.7, 0, 0.14, 'ochre'); f.box(t - 0.25, t + 0.25, 14.0, 15.4, 0, 0.3, 'stone'); f.box(t - 0.4, t + 0.4, 12.7, 13.0, 0, 0.18, 'stone'); }
    quoins(f, 3.75, 0.7, 1.6, 14.7); quoins(f, 0.35, 0.7, 1.6, 14.7);
    // porch: two striped piers, an iron roof and its railing
    for (const t of [8.95, 15.55]) { f.box(t - 0.42, t + 0.42, 0, 7.0, 1.75, 2.6, 'brick'); f.box(t - 0.42, t + 0.42, 0, 7.0, 0, 0.3, 'brick'); for (let y = 1.5; y < 5.4; y += 0.85) f.box(t - 0.48, t + 0.48, y, y + 0.4, 1.69, 2.66, 'stone'); f.box(t - 0.52, t + 0.52, 0, 1.4, 1.65, 2.7, 'concrete'); f.box(t - 0.62, t + 0.62, 5.6, 6.0, 1.55, 2.8, 'stone'); f.box(t - 0.66, t + 0.66, 7.0, 7.3, 1.5, 2.85, 'stone'); urn(-9.6 - 2.17, 36.6 - t, 7.3, 0.9); }
    f.box(8.9, 15.6, 5.75, 6.15, 0, 2.35, 'stone'); f.box(9.4, 15.1, 5.05, 5.75, 2.2, 2.3, 'stone'); f.dentils(9.4, 15.1, 4.75, 5.05, 0.36, 0.5, 0.06, 'stone', 2.22); f.dentils(9.4, 15.1, 6.15, 7.1, 0.3, 0.2, 0.06, 'stone', 2.22); f.box(9.4, 15.1, 7.1, 7.2, 2.18, 2.32, 'stone');
    // parapet, vases, cream dormers in the slate
    f.box(0, L, 16.2, 16.95, -0.3, 0, 'brick'); f.band(0, L, 16.75, 16.98, 0.08, 'stone'); for (const t of [4.6, 9.65, 14.85]) { f.box(t - 0.32, t + 0.32, 16.2, 17.2, 0, 0.14, 'stone'); urn(-9.5, 36.6 - t, 17.2, 0.8); }
  }
  /** Cream wooden dormer: front at depth o behind wall f. */
  const dormer = (f: Front, t: number, y: number, o: number, w = 1.5, h = 1.9, depth = 2.2) => { const q: Hole = {t, w: w - 0.5, y0: y + 0.3, y1: y + h - 0.25}; f.wall(rect(t - w / 2, t + w / 2, y, y + h), [q], 'stone', o, 0.12); f.glaze(q, {lights: 2, frame: 'frame', depth: 0.12}, o); f.rim(rect(t - w / 2, t + w / 2, y, y + h), o - depth, o, 'stone'); f.box(t - w / 2 - 0.18, t + w / 2 + 0.18, y + h, y + h + 0.22, o - depth, o + 0.2, 'stone'); };
  { const f = F([-9.6, 36.6], [-9.6, 16.7]); for (const t of [7.0, 12.25, 17.4]) dormer(f, t, 17.2, -0.55); }

  // --- north-east side and foyer pavilion -------------------------------------------------------------------------------------------------------
  {
    const f = F([35, 16.5], [35, 35.4]); f.face(rect(0, f.len, 0, 16.2), [], 0, 'brick'); f.band(0, f.len, 14.75, 15.5, 0.07, 'stone'); f.run([[0, 15.75], [0.35, 15.75], [0.6, 16.0], [0.6, 16.18], [0, 16.22]], 0, f.len, 'stone'); for (const t of [3, 8, 13]) dormer(f, t, 17.0, -0.55);
    const E = 12.6, wall = (g: Front, cs: number[], dr: number) => {
      const up = cs.map(t => round(t, 2.0, 6.8, 10.2)), lo = cs.flatMap((t, i): Hole[] => (i === dr ? [{t, w: 1.5, y0: 0.25, y1: 3.9}] : [-0.75, 0.75].map(k => ({t: t + k, w: 0.8, y0: 2.0, y1: 3.8}))));
      g.wall(rect(0, g.len, 0, E), [...up, ...lo], 'brick'); up.forEach(h => { great(g, h, 0.4); g.box(h.t - 1.2, h.t + 1.2, 6.0, 6.75, 0, 0.14, 'stone'); }); lo.forEach(h => { if (h.y0 < 1) door(g, h); else { sash(g, h, 1); g.surround(h, 'stone', 0.13, 0.07); } });
      plinth(g, 0, g.len, 1.5, lo); g.run([[0, 5.2], [0.12, 5.2], [0.26, 5.42], [0.26, 5.55], [0, 5.6]], 0, g.len, 'stone'); g.band(0, g.len, 8.95, 9.15, 0.07, 'stone'); g.band(0, g.len, 11.2, 11.6, 0.07, 'stone'); g.dentils(0, g.len, 11.6, 11.85, 0.55, 0.5, 0.28, 'stone'); g.run([[0, 11.85], [0.35, 11.85], [0.6, 12.15], [0.6, 12.35], [0, 12.6]], 0, g.len, 'stone');
      const n = Math.max(2, cs.length + 1); for (let i = 0; i < n; i++) { const t = 0.5 + i * (g.len - 1) / (n - 1); g.box(t - 0.3, t + 0.3, 7.0, 11.2, 0, 0.12, 'ochre'); g.box(t - 0.3, t + 0.3, 12.5, 13.6, -0.3, 0.1, 'stone'); quoins(g, t, 0.8, 1.5, 5.2); }
      for (let i = 0; i + 1 < n; i++) { const a = 0.8 + i * (g.len - 1) / (n - 1), c = 0.2 + (i + 1) * (g.len - 1) / (n - 1); g.box(a, c, 13.3, 13.45, -0.2, 0.0, 'stone'); g.dentils(a, c, 12.6, 13.3, 0.34, 0.35, 0.1, 'stone', -0.15); }
    };
    wall(F([36, 16.6], [44.1, 16.6]), [4.05], -1); wall(F([44.1, 16.6], [44.1, 32.5]), [2.9, 7.95, 13.0], 1); wall(F([44.1, 32.5], [35, 32.5]), [4.6], -1);
    roof(b, [P3(35, E, 16.6), P3(44.1, E, 16.6), P3(44.1, E, 32.5), P3(35, E, 32.5)], 'concrete');
    F([35, 32.5], [35, 35.4]).band(0, 2.9, 0, 1.6, 0.12, 'concrete');
  }

  // --- service wings -------------------------------------------------------------------------------------------------------------------------------
  const wing = (f: Front, cols: number[], iron: number[], b0: number, b1: number, gate: number | null) => {
    const L = f.len, E = 13.2, w = 1.4, hs: Hole[] = [], cellar: Hole[] = [], drs: Hole[] = [];
    for (const t of cols) { hs.push({t, w, y0: 9.4, y1: 11.0, rise: 0.18}, {t, w, y0: 6.3, y1: 8.6}, {t, w, y0: 2.8, y1: 5.0}); cellar.push({t, w: 2.0, y0: 0.3, y1: 1.45, rise: 0.95}); }
    for (const t of iron) { drs.push({t, w: 1.15, y0: 9.85, y1: 11.6, rise: 0.18}, {t, w: 1.15, y0: 5.75, y1: 8.1}); if (t !== gate) hs.push({t, w: 1.2, y0: 2.4, y1: 4.8}); }
    if (gate !== null) hs.push({t: gate, w: 3.2, y0: 0.1, y1: 4.8});
    f.wall(rect(0, L, 0, E), [...hs, ...cellar, ...drs], 'brick');
    for (const h of hs) { if (h.w > 3) { f.face(outline(h), [], -0.22, 'green'); for (let k = 1; k < 6; k++) f.box(h.t - 1.6 + k * 0.533 - 0.03, h.t - 1.6 + k * 0.533 + 0.03, h.y0, h.y1, -0.22, -0.16, 'bronze'); } else f.glaze(h, {lights: 2, transoms: [h.y0 + (h.y1 - h.y0) * 0.68], frame: 'dark', bar: 0.09}); f.box(h.t - h.w / 2 - 0.12, h.t + h.w / 2 + 0.12, h.y1 + 0.02, h.y1 + 0.24, 0, 0.08, 'stone'); if (h.w < 3) { f.box(h.t - h.w / 2 - 0.12, h.t + h.w / 2 + 0.12, h.y0 - 0.16, h.y0, 0, 0.12, 'stone'); for (const k of [-1, 1]) { const x = h.t + k * (h.w / 2 + 0.13); f.box(x - 0.13, x + 0.13, h.y0 + (h.y1 - h.y0) * 0.45, h.y0 + (h.y1 - h.y0) * 0.65, 0, 0.07, 'stone'); } } }
    cellar.forEach(h => { f.glaze(h, {lights: 3, frame: 'dark'}); f.hood(h, 'concrete', 0.3, 0.16); }); drs.forEach(h => { f.glaze(h, {lights: 2, transoms: [h.y0 + 0.7], frame: 'dark'}); f.box(h.t - 0.7, h.t + 0.7, h.y1 + 0.02, h.y1 + 0.25, 0, 0.08, 'stone'); });
    const holes = cellar.map(h => [h.t - h.w / 2 - 0.35, h.t + h.w / 2 + 0.35]).concat(gate !== null ? [[gate - 1.7, gate + 1.7]] : []).sort((a, c) => a[0] - c[0]); let t = 0; for (const [a, c] of [...holes, [L, L]]) { if (a - t > 0.1) f.box(t, a, 0, 1.75, 0, 0.12, 'concrete'); t = c; }
    f.band(0, L, 5.35, 5.6, 0.14, 'stone'); f.band(0, L, 12.1, 12.35, 0.08, 'white'); f.run([[0, 12.45], [0.2, 12.45], [0.5, 12.85], [0.5, E], [0, E + 0.02]], 0, L, 'white');
    for (const y of [5.6, 9.7]) { const o = 1.15; f.box(b0, b1, y, y + 0.12, 0.13, o, 'dark'); f.box(b0, b1, y + 0.98, y + 1.04, o - 0.06, o, 'dark'); f.box(b0, b1, y + 0.5, y + 0.54, o - 0.06, o - 0.01, 'dark'); for (const x of [b0, b1 - 0.05]) f.box(x, x + 0.05, y + 0.98, y + 1.04, 0.05, o, 'dark'); const n = Math.round((b1 - b0) / 1.3); for (let i = 0; i <= n; i++) { const x = b0 + 0.03 + i * (b1 - b0 - 0.06) / n; f.box(x - 0.025, x + 0.025, y + 0.12, y + 1, o - 0.05, o, 'dark'); if (i % 2 === 0) f.tris([[x, y - 0.75, 0.02], [x, y, 0.02], [x, y, o - 0.1]], 'dark'); } }
    for (const x of [0.35, (b0 > 5 ? b0 - 0.3 : b1 + 0.4), L - 0.35]) quoins(f, x, 0.7, 1.75, 12);
  };
  const wl = F([-9.75, 60.4], [-9.75, 36.6]), wr = F([35.1, 35.4], [35.1, 60.5]);
  wing(wl, [13.4, 16.5, 19.6, 22.4], [2.5, 5.6, 8.7], 0.3, 10.7, 2.5); wing(wr, [2.3, 5.5, 8.6, 11.7], [16.1, 19.2, 22.3], 14.4, wr.len - 0.2, null);
  for (const t of [2.5, 5.6, 8.7]) dormer(wl, t, 14.1, -0.5); for (const t of [16.1, 19.2]) dormer(wr, t, 14.1, -0.5);
  // mansards of the wings up to the stage house
  for (const [s0, s1] of [[-10.1, 0.2], [35.5, 26.6]]) { const m = s0 + Math.sign(s1 - s0) * 2.4, q = (a: number, y: number, c: number, z: number) => roof(b, [P3(a, y, 36.45), P3(a, y, 60.4), P3(c, z, 60.4), P3(c, z, 36.45)], 'slate'); q(s0, 13.18, m, 16.2); q(m, 16.2, s1, 16.8); }
  { const e = F([0.2, 60.4], [-9.75, 60.4]); e.face([[0, 0], [e.len, 0], [e.len, 13.2], [e.len - 2.3, 16.2], [0, 16.8]], [], 0, 'brick'); e.band(0, e.len, 5.35, 5.6, 0.14, 'stone'); for (const t of [3, 8]) e.box(t - 0.7, t + 0.7, 7, 9, 0, 0.1, 'dark'); }

  // --- main roof: slate slopes, the auditorium above them, then the stage house -----------------------------------------------------------------
  frustum([-9.3, 34.7, 11.4, 36.45], 16.2, [-6.6, 32, 14, 33.4], 19.9, 'slate', 'concrete'); frustum([0.2, 26, 4.95, 16], 16.2, [1.6, 24.6, 6.6, 16], 19.9, 'slate', 'concrete');
  for (const [p, q] of [[35, 32.6], [-7.2, -9.6]]) F([p, 36.45], [q, 36.45]).face(rect(0, 2.4, 13.1, 16.2), [], 0, 'brick');
  frustum([1.5, 25.5, 8.4, 33], 19.9, [5.4, 21.6, 12.6, 33], 26.4, 'slate', 'concrete');
  for (const s of [9, 13.5, 18]) block(s - 0.7, s + 0.7, 18, 19.4, 26.4, 27.3, 'concrete');
  const ST0 = 0.2, ST1 = 26.6, SE = 26.6; block(ST0, ST1, 33, 57, 16.8, SE, 'red', null, 'flr'); for (const f of [F([ST0, 57], [ST0, 33]), F([ST1, 33], [ST1, 57]), F([ST0, 33], [ST1, 33])]) { const n = 7; for (let i = 0; i <= n; i++) { const t = 0.5 + i * (f.len - 1) / n; f.box(t - 0.35, t + 0.35, 16.5, 25.4, 0, 0.16, 'ochre'); } f.band(0, f.len, 22.6, 22.9, 0.1, 'stone'); f.dentils(0, f.len, 25.1, 25.5, 0.8, 0.5, 0.3, 'stone'); f.run([[0, 25.5], [0.35, 25.5], [0.6, 25.9], [0.6, SE], [0, SE]], 0, f.len, 'stone'); }
  for (const s of [ST0 + 0.3, ST1 - 0.3]) for (const d of [33.4, 56.6]) urn(s, d, SE, 1.2);
  roof(b, [P3(ST0 - 0.2, SE, 32.8), P3(ST0 - 0.2, SE, 57), P3(13.4, 31, 57), P3(13.4, 31, 36)], 'slate'); roof(b, [P3(ST1 + 0.2, SE, 32.8), P3(ST1 + 0.2, SE, 57), P3(13.4, 31, 57), P3(13.4, 31, 36)], 'slate'); roof(b, [P3(ST0 - 0.2, SE, 32.8), P3(ST1 + 0.2, SE, 32.8), P3(13.4, 31, 36)], 'slate');

  // --- Rabozaal: ribbed dark metal tower, glass foyer and cantilever ----------------------------------------------------------------------------
  const ribs = (f: Front, y0: number, y1: number, pitch = 1.15) => f.dentils(0, f.len, y0, y1, pitch, 0.16, 0.12, 'copper');
  const R0 = 0.2, R1 = 34.9, H = 35.6;
  for (const [f, y0] of [[F([R0, 57], [R1, 57]), 16], [F([R1, 57], [R1, 81.4]), 13], [F([R1, 81.4], [9.7, 81.4]), 0], [F([9.7, 81.4], [9.7, 65.1]), 0], [F([9.7, 65.1], [R0, 65.1]), 0], [F([R0, 65.1], [R0, 57]), 0]] as [Front, number][]) {
    f.face(rect(0, f.len, y0, H), [], 0, 'copper'); ribs(f, y0, H);
  }
  roof(b, [P3(R0, H, 57), P3(R1, H, 57), P3(R1, H, 81.4), P3(9.7, H, 81.4), P3(9.7, H, 65.1), P3(R0, H, 65.1)], 'slate');
  // front stage over the Melkweg's corner (3DBAG: 31 m, lower than the tower), with six pairs of windows under its edge
  {
    const S = 31.3, K = 20.4, f = F([31.1, 95.4], [6.8, 95.4]), row: Hole[] = Array.from({length: 12}, (_, i) => ({t: 5.05 + Math.floor(i / 2) * 2.75 + (i % 2) * 1.2, w: 0.8, y0: 26.6, y1: 29.1}));
    f.wall([[0, K], [9.8, K], [9.8, 0], [f.len, 0], [f.len, S], [0, S]], row, 'copper', 0, 0.2); row.forEach(h => f.glaze(h, {lights: 1, depth: 0.2}));
    ribs(f, K, 26.2); ribs(f, 29.5, S); { const g = F([21.3, 95.4], [6.8, 95.4]); ribs(g, 0, K - 0.2); }
    for (const [g, y0] of [[F([31.1, 81.4], [31.1, 95.4]), K], [F([6.8, 95.4], [6.8, 81.4]), 0]] as [Front, number][]) { g.face(rect(0, g.len, y0, S), [], 0, 'copper'); if (y0) ribs(g, y0, S); }
    F([21.3, 81.4], [21.3, 95.4]).face(rect(0, 14, 0, K), [], 0, 'copper');  F([6.8, 81.4], [9.7, 81.4]).face(rect(0, 2.9, 0, S), [], 0, 'copper');
    roof(b, [P3(6.8, S, 81.4), P3(31.1, S, 81.4), P3(31.1, S, 95.4), P3(6.8, S, 95.4)], 'slate');
    roof(b, [P3(21.3, K, 81.4), P3(21.3, K, 95.4), P3(31.1, K, 95.4), P3(31.1, K, 81.4)], 'slate'); roof(b, [P3(6.8, 0, 81.4), P3(6.8, 0, 95.4), P3(21.3, 0, 95.4), P3(21.3, 0, 81.4)], 'slate');
    // the lower stage beside it, its top floor glazed towards the Melkweg roofs
    block(2.7, 6.8, 82.3, 94.2, 0, 28.3, 'copper', 'slate'); const w = F([6.8, 94.2], [2.7, 94.2]); w.slab(rect(0.4, 3.7, 24.6, 27.1), 0, 0.06, 'dark'); w.face(rect(0.5, 3.6, 24.7, 27.0), [], 0.1, 'glass');
  }
  // left service tower beside the slot
  block(-2.4, 8.4, 65.1, 82.3, 0, 29, 'greyBrick', 'slate'); { const g = F([-2.4, 82.3], [-2.4, 65.1]); g.dentils(0, g.len, 20, 28.6, 1.3, 0.12, 0.08, 'dark'); const h = F([8.4, 82.3], [-2.4, 82.3]); for (let y = 2.4; y < 27; y += 3.4) for (const t of [2, 5.4, 8.8]) h.box(t - 0.55, t + 0.55, y, y + 1.6, 0, 0.08, 'dark'); }
  // street base: tall black-framed glazing set back under a white-edged foyer
  const curtain = (f: Front, y0: number, y1: number, pitch: number, bars: number[]) => { f.face(rect(0, f.len, y0, y1), [], 0, 'glass'); const n = Math.round(f.len / pitch); for (let i = 0; i <= n; i++) { const t = Math.min(f.len - 0.06, Math.max(0.06, i * f.len / n)); f.box(t - 0.06, t + 0.06, y0, y1, 0.0, 0.14, 'dark'); } for (const y of [y0 + 0.08, ...bars, y1 - 0.08]) f.box(0, f.len, y - 0.07, y + 0.07, 0, 0.1, 'dark'); };
  curtain(F([33.2, 60.6], [33.2, 92]), 0, 8.4, 1.6, [2.6, 5.4]); curtain(F([33.2, 92], [21.5, 92]), 0, 8.4, 1.6, [2.6, 5.4]); curtain(F([21.5, 92], [21.5, 81.4]), 0, 8.4, 1.6, [2.6, 5.4]);
  block(21.2, 35.3, 60.6, 96, 8.4, 9.3, 'white', 'concrete'); roof(b, [P3(21.2, 8.4, 60.6), P3(35.3, 8.4, 60.6), P3(35.3, 8.4, 96), P3(21.2, 8.4, 96)], 'white');
  curtain(F([34.9, 60.6], [34.9, 95]), 9.3, 12.2, 2.2, []); curtain(F([34.9, 95], [21.6, 95]), 9.3, 12.2, 2.2, []); curtain(F([21.6, 95], [21.6, 81.4]), 9.3, 12.2, 2.2, []);
  // the hanging box: its floor climbs towards the canal end
  const K = 20.4, side = F([35.1, 81.4], [35.1, 104.2]), nw = F([35.1, 104.2], [21.3, 104.2]), sw = F([21.3, 104.2], [21.3, 81.4]);
  side.face([[0, 12.2], [13.6, 12.2], [22.8, 14.4], [22.8, K], [0, K]], [], 0, 'copper'); side.dentils(0, 13.5, 12.3, K, 1.15, 0.16, 0.12, 'copper'); side.dentils(13.6, 22.8, 14.4, K, 1.15, 0.16, 0.12, 'copper'); sw.face([[0, 14.4], [9.2, 12.2], [22.8, 12.2], [22.8, K], [0, K]], [], 0, 'copper');
  nw.wall(rect(0, nw.len, 14.4, K), [{t: nw.len / 2, w: nw.len - 0.9, y0: 16.3, y1: 19.6}], 'copper', 0, 0.3); { const g: Hole = {t: nw.len / 2, w: nw.len - 0.9, y0: 16.3, y1: 19.6}; nw.glaze(g, {lights: 10, transoms: [17.3], depth: 0.3}); }
  roof(b, [P3(35.1, 12.2, 81.4), P3(35.1, 12.2, 95), P3(21.3, 12.2, 95), P3(21.3, 12.2, 81.4)], 'copper'); roof(b, [P3(35.1, 12.2, 95), P3(35.1, 14.4, 104.2), P3(21.3, 14.4, 104.2), P3(21.3, 12.2, 95)], 'copper'); roof(b, [P3(35.1, K, 81.4), P3(35.1, K, 104.2), P3(21.3, K, 104.2), P3(21.3, K, 81.4)], 'slate');

  // --- former fire station, Marnixstraat ----------------------------------------------------------------------------------------------------------
  {
    const f = F([-13.3, 85], [-11.5, 67.1]), g0 = 6.2, g1 = 12.9, gc = (g0 + g1) / 2, L = f.len, tri = (t: number, y0: number, y1: number, w: number, rise = 0): Hole => ({t, w, y0, y1, rise});
    const left = [1.4, 4.6].flatMap(t => [tri(t, 6, 8.3, 1.4), tri(t, 14.6, 16.6, 1.4)]), low = [tri(1.4, 0.2, 4.0, 1.5, 0.4), tri(4.6, 1.9, 4.0, 1.5, 0.4)], lone = tri(1.4, 10, 12.2, 1.4);
    f.wall(rect(0, g0, 0, 18.4), [...left, ...low, lone], 'greyBrick'); [...left, ...low, lone].forEach(h => { f.glaze(h, {lights: 2, transoms: [h.y0 + (h.y1 - h.y0) * 0.7], frame: 'dark'}); f.box(h.t - 0.9, h.t + 0.9, h.y1 + 0.02, h.y1 + 0.3, 0, 0.1, 'stone'); });
    const mid = [tri(gc, 0.2, 4.0, 3.0, 0.5), tri(gc, 5.8, 8.3, 3.0), tri(gc, 9.8, 12.9, 3.0, 0.3), tri(gc, 14.5, 17.4, 3.0, 0.4), tri(gc, 20.4, 21.4, 1.1)];
    const gable: P2[] = [[g0, 0], [g1, 0], [g1, 19.4], [gc + 1.3, 22.7], [gc + 1.2, 23.5], [gc + 0.5, 23.7], [gc + 0.5, 24.8], [gc - 0.5, 24.8], [gc - 0.5, 23.7], [gc - 1.2, 23.5], [gc - 1.3, 22.7], [g0, 19.4]]; f.wall(gable, mid, 'greyBrick', 0.12); f.rim(gable, 0, 0.12, 'greyBrick');
    mid.forEach((h, i) => { f.glaze(h, {lights: 3, transoms: [h.y0 + (h.y1 - h.y0) * 0.7], frame: i ? 'dark' : 'frame', bar: i ? 0.12 : 0.1}, 0.12); f.surround(h, i ? 'stone' : 'concrete', 0.3, 0.08, 0.12); }); f.box(gc - 1.7, gc + 1.7, 4.95, 5.45, 0.12, 0.2, 'ochre'); f.hood(tri(gc, 14.5, 18.6, 5.4, 0.9), 'stone', 0.35, 0.09, 0, 0.12); for (const t of [g0 + 0.35, g1 - 0.35]) f.box(t - 0.3, t + 0.3, 14, 19.3, 0.12, 0.24, 'stone');
    const right = [14.3, 16.8], rw = right.flatMap(t => [tri(t, 3.7, 5.2, 1.4, 0.3), tri(t, 7.0, 9.6, 1.4), tri(t, 11.8, 14.7, 1.4), tri(t, 16.6, 18.9, 1.4)]);
    f.wall(rect(g1, L, 0, 21), rw, 'brick'); rw.forEach(h => { f.glaze(h, {lights: 2, transoms: [h.y0 + (h.y1 - h.y0) * 0.68], frame: 'dark'}); f.box(h.t - 0.95, h.t + 0.95, h.y1 + 0.02, h.y1 + 0.34, 0, 0.12, 'stone'); f.box(h.t - 0.9, h.t + 0.9, h.y0 - 0.3, h.y0, 0, 0.16, 'stone'); }); for (const y of [2.8, 6, 8.4, 10.9, 13.4, 15.7, 18]) f.band(g1, L, y, y + 0.22, 0.07, 'stone');
    plinth(f, 0, g0, 1.6, low); plinth(f, g0, g1, 1.6, mid, 0.12); f.band(g1, L, 0, 2.6, 0.12, 'concrete'); f.band(0, g1, 5.5, 5.72, 0.22, 'concrete'); f.band(0, g1, 9.1, 9.35, 0.22, 'concrete'); f.dentils(0, g0, 17.7, 18.1, 0.55, 0.5, 0.3, 'stone'); f.run([[0, 18.1], [0.35, 18.1], [0.5, 18.4], [0, 18.42]], 0, g0, 'white'); f.dentils(g1, L, 19.9, 20.35, 0.42, 0.5, 0.35, 'white'); f.run([[0, 20.35], [0.4, 20.35], [0.7, 20.8], [0.7, 21], [0, 21.02]], g1, L, 'white');
    // black wooden oriel on stone corbels
f.box(2.7, 5.9, 9.6, 9.95, 0, 1.25, 'bronze'); f.box(2.7, 5.9, 13.6, 14.0, 0, 1.3, 'bronze'); { const hs = [3.3, 4.3, 5.3].map((t): Hole => ({t, w: 0.8, y0: 10.2, y1: 13.35})); f.wall(rect(2.8, 5.8, 9.95, 13.6), hs, 'bronze', 1.1, 0.12); f.rim(rect(2.8, 5.8, 9.95, 13.6), 0, 1.1, 'bronze'); hs.forEach(h => f.glaze(h, {lights: 1, transoms: [10.95, 12.6], frame: 'dark', depth: 0.12}, 1.1)); }
    for (const t of [3.0, 4.3, 5.6]) f.tris([[t, 8.4, 0.02], [t, 9.6, 0.02], [t, 9.6, 1.1], [t + 0.25, 8.4, 0.02], [t + 0.25, 9.6, 1.1], [t + 0.25, 9.6, 0.02], [t, 8.4, 0.02], [t, 9.6, 1.1], [t + 0.25, 9.6, 1.1], [t, 8.4, 0.02], [t + 0.25, 9.6, 1.1], [t + 0.25, 8.4, 0.02]], 'stone');
    // the rounded corner and the return beside the theatre
    const pts: SD[] = [[-11.5, 67.1], [-9.2, 64.9], [-2.4, 65.05]]; for (let i = 0; i < 2; i++) { const g = F(pts[i], pts[i + 1]), n = i ? [1.9, 4.9] : [1.6], hs = n.flatMap(t => [3.7, 7.0, 11.8, 16.6].map(y => ({t, w: 1.3, y0: y, y1: y + 2.3}))); g.wall(rect(0, g.len, 0, 21), hs, 'brick'); hs.forEach(h => { g.glaze(h, {lights: 2, transoms: [h.y0 + 1.6], frame: 'dark'}); g.box(h.t - 0.85, h.t + 0.85, h.y1 + 0.02, h.y1 + 0.3, 0, 0.1, 'stone'); }); g.band(0, g.len, 0, 2.6, 0.12, 'concrete'); for (const y of [6, 10.9, 15.7]) g.band(0, g.len, y, y + 0.22, 0.07, 'stone'); g.run([[0, 20.35], [0.4, 20.35], [0.7, 20.8], [0.7, 21], [0, 21.02]], 0, g.len, 'white'); }
    const back = F([-2.4, 84.8], [-13.3, 85]); back.face([[0, 0], [back.len, 0], [back.len, 18.4], [back.len - 4.3, 21.2], [0, 21.6]], [], 0, 'greyBrick'); for (const y of [3, 6.6, 10.2, 13.8]) for (const t of [2.2, 5.4, 8.6]) back.box(t - 0.6, t + 0.6, y, y + 1.8, 0, 0.08, 'dark');
    const deep = (s: number, d: number) => [s, d] as SD, A = deep(-13.5, 85), B = deep(-12.85, 78.7), C = deep(-11.98, 72), D = deep(-11.45, 67.15);
    roof(b, [P3(A[0], 18.4, A[1]), P3(B[0], 18.4, B[1]), P3(-9, 21.2, 78.7), P3(-9, 21.2, 85)], 'slate'); roof(b, [P3(-9, 21.2, 85), P3(-9, 21.2, 65), P3(-2.4, 21.6, 65), P3(-2.4, 21.6, 85)], 'slate'); roof(b, [P3(-13.3, 18.4, 85), P3(-12.2, 18.4, 73), P3(-2.4, 18.4, 73), P3(-2.4, 18.4, 84.8)], 'slate');
    F([-2.4, 82.3], [-2.4, 84.8]).face(rect(0, 2.5, 0, 21.6), [], 0, 'greyBrick'); const mt = (B[1] + C[1]) / 2; roof(b, [P3(-5, 19.3, B[1]), P3(-5, 23.4, mt), P3(-5, 19.3, C[1])], 'slate'); roof(b, [P3(B[0], 19.3, B[1]), P3(C[0], 19.3, C[1]), P3(-5, 19.3, C[1]), P3(-5, 19.3, B[1])], 'slate'); roof(b, [P3(B[0], 19.3, B[1]), P3(-12.5, 23.4, mt), P3(-5, 23.4, mt), P3(-5, 19.3, B[1])], 'slate'); roof(b, [P3(C[0], 19.3, C[1]), P3(-12.5, 23.4, mt), P3(-5, 23.4, mt), P3(-5, 19.3, C[1])], 'slate');
    roof(b, [P3(C[0], 21, C[1]), P3(D[0], 21, D[1]), P3(-9.15, 21, 65), P3(-2.4, 21, 65.1), P3(-2.4, 21.12, 72)], 'slate');
  }
}
