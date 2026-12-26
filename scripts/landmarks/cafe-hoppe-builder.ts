import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {wordOutlines} from './letter-outlines';
import {opening, rect, solidBox, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './cafe-hoppe-footprints.json';

/**
 * Café Hoppe, Spui 18-20 (1670, 1748): two narrow houses in black paint. The left one has a bell gable with a white rim over a cream shop front
 * and a glass terrace; the right one, on the corner of the alley, a high cream cornice over a brown wooden café front, with a pale plastered side.
 * Green and red letters on both. Fronts measured on panoramas of January and June 2025 laid flat, roofs and terrace on the national height scan.
 * The Christmas bow of the January panoramas is left out; the big awning of the right house is drawn rolled up, as in June.
 *
 * Axes: `u` along the Spui from left to right as seen from the square, `v` into the block; y = 0 is the pavement, 1.5 m above Amsterdam level.
 */
const C = {black: 'greyBrick', side: 'concrete', cream: 'pink', frame: 'white', glass: 'glass', wood: 'ochre', red: 'red', awning: 'bronze', neon: 'green', tile: 'copper', dark: 'dark'} as const;
const M = 5.55, E = 9.79, EAVE = 8.7, MID = M / 2;
/** Half the bell gable from its foot up: distance from the middle, height. */
const HALF: P2[] = [[MID, 10.2], [2.34, 10.36], [1.95, 10.7], [1.5, 11.25], [1.2, 11.85], [1.03, 12.45], [0.98, 13.05], [1.1, 13.05], [1.1, 13.25], [0.72, 13.3], [0.6, 13.56], [0.34, 13.84], [0, 13.94]];

export function buildCafeHoppe(_w: number, _d: number, tools: BuildingTools) {
  const {b, wall, cut, pane, sheet, flat, plain} = hallKit(tools, source.anchorRD, [121047.91, 486880.02], -118.66, C.black);
  const sash = (f: Front, h: Hole, low = 0.5) => { pane(f, h, {frame: C.frame, glass: C.glass, lights: 1, transoms: [h.y0 + (h.y1 - h.y0) * low], bar: 0.07, depth: 0.1}); f.box(h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, h.y0 - 0.12, h.y0 + 0.005, -0.05, 0.09, C.frame); };
  /** Letters `out` m before the wall, centred on `t`, with their feet at `y`. */
  const word = (f: Front, text: string, t: number, y: number, h: number, max: number, out: number, c: Col) => {
    const v: number[] = [], w = wordOutlines(text, h, max), p = ([x, z]: readonly [number, number], o: number) => { const a = f.at(t + x, o); v.push(a[0], y + z, a[1]); };
    for (const part of w.parts) { for (const tri of part.tris) for (const q of tri) p(q, out); for (const ring of part.rings) ring.forEach((q, i) => { const n = ring[(i + 1) % ring.length]; p(q, out); p(q, out - 0.07); p(n, out - 0.07); p(q, out); p(n, out - 0.07); p(n, out); }); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); b.add(g, c);
  };
  const band = (f: Front, t0: number, t1: number, y0: number, y1: number, out: number, c: Col = C.cream) => solidBox(f, t0, t1, y0, y1, -0.05, out, c);

  // ==== Left house: the bell gable
  {
    const f = wall([0, 0], [M, 0]), hi = [opening(0.5, 1.6, 7.75, 9.62), opening(2.17, 3.27, 7.75, 9.62), opening(3.84, 4.94, 7.75, 9.62)], lo = [opening(0.48, 1.62, 5.28, 7.12), opening(2.15, 3.29, 5.28, 7.12), opening(3.82, 4.96, 5.28, 7.12)], loft = opening(2.2, 3.3, 10.72, 11.82), lights = [0.55, 1.72, 2.89].map(t => opening(t, t + 1.02, 3.36, 3.72));
    const rim: P2[] = [...HALF.map(([w, y]): P2 => [MID + w, y]), ...HALF.slice(0, -1).reverse().map(([w, y]): P2 => [MID - w, y])];
    cut(f, [[0, 4.3], [M, 4.3], ...rim], [...hi, ...lo, loft], C.black, 0.2); hi.forEach(h => sash(f, h, 0.55)); lo.forEach(h => sash(f, h, 0.62)); pane(f, loft, {frame: C.frame, glass: C.glass, lights: 2, bar: 0.07, depth: 0.1});
    cut(f, rect(0, M, 0, 4.3), lights, C.cream, 0.15); lights.forEach(h => pane(f, h, {frame: C.cream, glass: C.glass, lights: 1, bar: 0.05, depth: 0.1}));
    band(f, 0, M, 4.02, 4.18, 0.12); band(f, 0, M, 4.18, 4.36, 0.26); band(f, 0, M, 3.8, 3.86, 0.05);
    // white rim, the carved feet and the head of the gable; the gable is 35 cm thick
    for (let i = 0; i < rim.length - 1; i++) { const [p, q] = [rim[i], rim[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n: P2 = [(q[1] - p[1]) / l * 0.11, -(q[0] - p[0]) / l * 0.11]; f.prism([[p[0] - n[0] * 0.3, p[1] - n[1] * 0.3], [p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]], [q[0] - n[0] * 0.3, q[1] - n[1] * 0.3]], -0.36, 0.09, C.cream); }
    const back = wall([M, 0.35], [0, 0.35]); back.face([[0, EAVE - 0.6], [M, EAVE - 0.6], ...rim.map(([t, y]): P2 => [M - t, y]).reverse().slice().sort((p, q) => q[0] - p[0])], [], 0, C.black);
    for (const t of [0.2, M - 0.22]) { f.box(t - 0.2, t + 0.2, 10.2, 10.5, -0.36, 0.12, C.cream); f.box(t - 0.13, t + 0.13, 10.5, 10.78, -0.3, 0.08, C.cream); f.box(t - 0.07, t + 0.07, 10.78, 10.98, -0.22, 0.04, C.cream); }
    f.box(MID - 0.16, MID + 0.16, 13.9, 14.14, -0.3, 0.12, C.cream); f.box(MID - 0.09, MID + 0.09, 12.62, 12.86, -0.1, 0.85, C.cream);
    word(f, 'Café', 1.13, 9.95, 0.42, 1.0, 0.14, C.neon); word(f, 'HOPPE', 3.45, 9.95, 0.46, 3.3, 0.14, C.neon); word(f, 'AMSTEL BIER', 2.68, 4.78, 0.28, 2.1, 0.13, C.red);
    // slate of the ridge: a red-brown saddle that follows the skew of the house
    const ridge = (v: number) => 2.78 + v * 0.16, y = (u: number, v: number) => Math.min(EAVE + (u - v * 0.017) * 4.3 / (2.78 + v * 0.143), EAVE + (M + v * 0.157 - u) * 4.3 / (M - 2.78 - v * 0.003));
    sheet([[0, 0.3], [ridge(0.3), 0.3], [ridge(9.9), 9.9], [0.17, 9.95]], y, C.tile); sheet([[ridge(0.3), 0.3], [M + 0.04, 0.3], [7.05, 9.57], [ridge(9.9), 9.9]], y, C.tile);
    plain([0.17, 9.95], [0, 0], 0, EAVE); const r = plain([7.05, 9.57], [0.17, 9.95], 0, EAVE); r.face([[0, EAVE], [r.len, EAVE], [r.len - 4.2, 12.95]], [], 0, C.black);
  }

  // ==== Right house: the high cornice on the corner of the alley
  {
    const f = wall([M, 0], [E, 0]), T0 = [0.28, 1.55, 2.86], hi = T0.map(t => opening(t, t + 0.94, 7.7, 9.12)), lo = T0.map(t => opening(t, t + 0.94, 4.98, 6.68)); cut(f, rect(0, f.len, 4.3, 9.75), [...hi, ...lo], C.black, 0.2); [...hi, ...lo].forEach(h => sash(f, h, h.y0 > 7 ? 0.48 : 0.62));
    cut(f, rect(0, f.len, 9.75, 11.0), [], C.cream); for (let k = 0; k < 9; k++) f.box(0.25 + k * 0.46, 0.27 + k * 0.46, 9.85, 10.4, 0, 0.012, C.dark); band(f, 0, f.len, 10.42, 10.56, 0.12); band(f, 0, f.len + 0.2, 10.56, 10.78, 0.2); band(f, 0, f.len + 0.35, 10.78, 11.0, 0.38); band(f, 0, f.len + 0.5, 11.0, 11.2, 0.56);
    word(f, 'AMSTEL BIER', 2.12, 7.08, 0.28, 2.1, 0.13, C.red); word(f, 'HOPPE', 2.3, 4.4, 0.34, 1.45, 0.16, C.neon);
    // the wooden cafe front: windows with leaded lights over them, the double door in the middle
    const win = [opening(0.3, 1.28, 0.95, 2.55), opening(3.0, 3.95, 0.95, 2.55)], top = [opening(0.3, 1.28, 2.72, 3.6), opening(1.5, 2.78, 2.72, 3.6), opening(3.0, 3.95, 2.72, 3.6)], door = opening(1.5, 2.78, 0.06, 2.55);
    cut(f, rect(0, f.len, 0, 4.3), [...win, ...top, door], C.wood, 0.18); win.forEach(h => pane(f, h, {frame: C.wood, glass: C.glass, lights: 1, depth: 0.12})); top.forEach(h => pane(f, h, {frame: C.wood, glass: C.glass, lights: 4, transoms: [3.0, 3.3], bar: 0.03, depth: 0.12}));
    f.blind(door, C.dark, 0.18); for (const t of [1.53, 2.16]) { f.box(t, t + 0.59, 0.08, 2.5, -0.17, -0.1, C.wood); f.box(t + 0.1, t + 0.49, 1.05, 2.35, -0.1, -0.05, C.glass); f.box(t + 0.1, t + 0.49, 0.25, 0.85, -0.1, -0.06, C.wood); }
    for (const t of [0.12, 1.39, 2.89, 4.1]) f.box(t - 0.09, t + 0.09, 0.02, 3.72, 0, 0.07, C.wood); band(f, 0, f.len, 3.72, 3.84, 0.14, C.wood); band(f, 0, f.len, 4.16, 4.3, 0.16, C.black);
    f.prism([[0.05, 3.86], [f.len - 0.05, 3.86], [f.len - 0.05, 4.14], [0.05, 4.14]], 0, 0.34, C.awning); word(f, 'Café Hoppe', 2.12, 3.92, 0.17, 1.4, 0.38, C.cream);
    // the plastered side along the alley
    const s = wall([E, 0], [12.62, 8.95]), a = [1.15, 3.7, 6.3].map(t => opening(t, t + 0.95, 4.98, 6.75)), g = [2.0, 5.2].map(t => opening(t, t + 1.0, 1.3, 2.9)), d = opening(7.4, 8.4, 0.06, 2.4); cut(s, rect(0, s.len, 0, EAVE), [...a, ...g, d], C.side, 0.18); [...a, ...g].forEach(h => sash(s, h, 0.6)); s.blind(d, C.dark, 0.18); s.box(d.t - 0.44, d.t + 0.44, 0.08, 2.34, -0.17, -0.1, C.wood);
    s.face([[0, EAVE], [0.5, EAVE], [0.5, 11.0], [0, 11.0]], [], 0, C.side); band(s, -0.3, 0.6, 11.0, 11.2, 0.5); band(s, -0.2, 0.55, 10.78, 11.0, 0.35); band(s, -0.1, 0.5, 10.56, 10.78, 0.2); band(s, 0.6, s.len, EAVE - 0.16, EAVE + 0.02, 0.12);
    const back = wall([9.95, 0.5], [M + 0.08, 0.5]); back.face(rect(0, back.len, EAVE - 0.8, 11.0), [], 0, C.black); flat([[M, 0], [E, 0], [9.95, 0.5], [M + 0.08, 0.5]], 11.06, 0.05, C.cream, C.cream, [0, 1, 2, 3]);
    const l = (v: number) => M + v * 0.157, ri = (v: number) => E + v * 0.316, mid = (v: number) => (l(v) + ri(v)) / 2, y = (u: number, v: number) => EAVE + Math.min(u - l(v), ri(v) - u) * 2.45 / (mid(v) - l(v));
    sheet([[l(0.45), 0.45], [mid(0.45), 0.45], [mid(9.3), 9.3], [7.05, 9.57]], y, C.tile); sheet([[mid(0.45), 0.45], [ri(0.45) + 0.1, 0.45], [12.72, 8.95], [mid(9.3), 9.3]], y, C.tile);
    const r = plain([12.62, 8.95], [7.05, 9.57], 0, EAVE); r.face([[0, EAVE], [r.len, EAVE], [r.len / 2, 11.12]], [], 0, C.side);
  }

  // ==== The glass terrace before the left house, with its awning
  {
    const D = -3.2, f = wall([0.1, D], [5.4, D]), W = [0.1, 1.14, 2.18, 3.22].map(t => opening(t, t + 0.94, 0.8, 2.28)), door = opening(4.3, 5.2, 0.06, 2.28);
    cut(f, rect(0, f.len, 0, 2.6), [...W, door], C.cream, 0.1); W.forEach(h => pane(f, h, {frame: C.cream, glass: C.glass, lights: 1, bar: 0.05, depth: 0.08})); f.blind(door, C.glass, 0.1); f.box(4.3, 5.2, 0.08, 0.8, -0.09, -0.03, C.cream); for (const t of [4.3, 5.1]) f.box(t, t + 0.1, 0.8, 2.28, -0.09, -0.03, C.cream);
    for (const [p, q] of [[[5.4, D], [5.4, 0]], [[0.1, 0], [0.1, D]]] as [P2, P2][]) { const s = wall(p, q), h = [0.12, 1.14, 2.16].map(t => opening(t, t + 0.92, 0.8, 2.28)); cut(s, rect(0, s.len, 0, 2.6), h, C.cream, 0.1); h.forEach(o => pane(s, o, {frame: C.cream, glass: C.glass, lights: 1, bar: 0.05, depth: 0.08})); }
    flat([[0.1, D], [5.4, D], [5.4, 0], [0.1, 0]], 2.68, 0.1, C.cream, C.cream, [2]);
    sheet([[0, D - 0.75], [5.5, D - 0.75], [5.5, D - 0.08], [0, D - 0.08]], (_u, v) => 2.62 + (v - D) * 0.55, C.awning, [0, 1, 2, 3], 0.05); const vl = wall([0, D - 0.75], [5.5, D - 0.75]); vl.box(0, 5.5, 1.98, 2.2, -0.04, 0.02, C.awning); word(vl, 'Café Hoppe', 3.6, 2.02, 0.15, 1.2, 0.06, C.cream);
  }
}
