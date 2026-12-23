/**
 * Begijnhofkapel (HH. Johannes en Ursula, hidden Catholic church of 1671) with the houses that share its BAG outline (0363100012168060).
 *
 * Seen from the Nieuwezijds Voorburgwal the outline is a row of six fronts, north to south: a neo-renaissance house with a stepped gable
 * and arched shop, a low house with a dark wooden oriel, a dark brick gable house, the chapel's service wing with barred round-headed
 * windows, the chapel's own long, mostly plain brick wall, and a neo-renaissance house with a white oriel. The chapel front with its
 * portal looks onto the Begijnhof, which has no street panorama: its three-tier windows follow the monument description.
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0): b_20250109_1300_Track10_Sphere_00060 to _00069 and
 * recording_2025-06-30_05-16-46_00759, _00760, _00764, _00768. Outline and ridge height: BAG and 3DBAG.
 *
 * Native metres from the anchor, x east, z south.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, round, type Col, type Glazing, type Hole, type P2} from './masonry-front-kit';

const flat = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});
type P3 = [number, number, number];
const up = (p: P2, y: number): P3 => [p[0], y, p[1]];

// corners along the street, north to south, and round the back
const N: P2 = [0.36, -16.37], O: P2 = [-1.33, -11.45], G: P2 = [-2.85, -6.79], C: P2 = [-4.19, -2.95], B: P2 = [-6.1, 4.07], S: P2 = [-6.82, 18.16], Z: P2 = [-7.2, 23.76];
const NE: P2 = [14.29, -10.73], E1: P2 = [12.67, -6.1], E2: P2 = [11.11, -1.67], E3: P2 = [9.86, 1.92], P0: P2 = [8.25, 7], Q: P2 = [8.46, 14.23], SW: P2 = [2.01, 17.8], SE: P2 = [1.55, 24.55];

export function buildBegijnhofkapel(_w: number, _d: number, b: BuildingTools) {
  northHouse(b); orielHouse(b); gableHouse(b); chapel(b); southHouse(b);
}

const SASH: Glazing = {frame: 'white', depth: 0.16, lights: 2, bar: 0.1};
/** A Dutch sash with small panes in a broad white frame, a projecting sill under it and a brick arch over it. */
function sash(f: Front, h: Hole, lights: number, rows: number, o = 0) {
  f.glaze(h, {...SASH, lights, bar: 0.05, transoms: Array.from({length: rows - 1}, (_, i) => h.y0 + (h.y1 - h.y0) * (i + 1) / rows)}, o);
  f.surround(h, 'white', 0.13, 0.04, o); f.box(h.t - h.w / 2 - 0.2, h.t + h.w / 2 + 0.2, h.y0 - 0.14, h.y0, o, o + 0.12, 'concrete');
  const m = h.y0 + (h.y1 - h.y0) * Math.ceil(rows / 2) / rows; f.box(h.t - h.w / 2, h.t + h.w / 2, m - 0.05, m + 0.05, o - 0.12, o - 0.04, 'white');
}
/** Stone cross window of the neo-renaissance houses. */
function cross(f: Front, h: Hole, o = 0) {
  f.glaze(h, {frame: 'frame', depth: 0.2, lights: 2, bar: 0.13, transoms: [h.y0 + (h.y1 - h.y0) * 0.66]}, o); f.surround(h, 'stone', 0.14, 0.05, o); f.box(h.t - h.w / 2 - 0.22, h.t + h.w / 2 + 0.22, h.y0 - 0.16, h.y0, o, o + 0.14, 'stone');
}
/** Iron window bars standing off the wall. */
function bars(f: Front, h: Hole, n: number, o = 0.1) {
  const l = h.t - h.w / 2 - 0.08, r = h.t + h.w / 2 + 0.08, w = h.w / 2, sp = h.y1 - (h.rise ?? 0);
  for (let i = 0; i < n; i++) { const t = h.t - w + (i + 0.5) * h.w / n, d = Math.abs(t - h.t), y = h.rise ? sp + h.rise * Math.sqrt(Math.max(0, 1 - (d / w) ** 2)) : h.y1; f.box(t - 0.02, t + 0.02, h.y0 + 0.02, y, o - 0.02, o + 0.02, 'green'); }
  for (const y of h.rise ? [h.y0 + 0.25, sp] : [h.y0 + 0.3, (h.y0 + h.y1) / 2, h.y1 - 0.3]) f.box(l, r, y - 0.025, y + 0.025, 0.02, o + 0.03, 'green');
}
const anchor = (f: Front, t: number, y: number) => f.box(t - 0.035, t + 0.035, y - 0.42, y + 0.42, 0, 0.07, 'green');
/** Rainwater pipe with its head. */
const pipe = (f: Front, t: number, y: number) => { f.column(t, 0.12, 0, y - 0.3, 0.06, 'gold', 6); f.box(t - 0.16, t + 0.16, y - 0.35, y, 0, 0.26, 'gold'); };
const plain = (b: BuildingTools, p: P2, q: P2, y0: number, y1: number, c: Col, y2 = y1) => { const f = new Front(b, p, q); f.face([[0, y0], [f.len, y0], [f.len, y2], [0, y1]], [], 0, c); return f; };
/** Bands of light stone across a front between openings. */
function stripes(f: Front, ys: number[], gaps: [number, number][], h = 0.16, c: Col = 'stone') {
  for (const y of ys) { let t = 0; for (const [a, z] of [...gaps, [f.len, f.len]]) { if (a - t > 0.05) f.box(t, a, y, y + h, 0, 0.035, c); t = z; } }
}

function eastWindows(b: BuildingTools, p: P2, q: P2, top: number, rows: number[], c: Col) {
  const f = new Front(b, p, q), n = Math.max(1, Math.round(f.len / 2)), hs = rows.flatMap(y => Array.from({length: n}, (_, i) => flat(f.len * (i + 0.5) / n, 1.0, y, y + 1.9)));
  f.wall(rect(0, f.len, 0, top), hs, c, 0, 0.16); hs.forEach(h => sash(f, h, 2, 4)); f.run([[0, top - 0.35], [0.12, top - 0.35], [0.3, top - 0.12], [0.3, top], [0, top]], 0, f.len, 'concrete');
}
/** Saddle roof from the street gable (p north, q south) to the back (r south, s north). */
function saddle(b: BuildingTools, p: P2, q: P2, r: P2, s: P2, eave: number, ridge: number, c: Col, gableCol: Col) {
  const a: P2 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], z: P2 = [(r[0] + s[0]) / 2, (r[1] + s[1]) / 2];
  roof(b, [up(p, eave), up(a, ridge), up(z, ridge), up(s, eave)], c); roof(b, [up(q, eave), up(r, eave), up(z, ridge), up(a, ridge)], c);
  const f = new Front(b, r, s); f.face([[0, eave], [f.len, eave], [f.len / 2, ridge]], [], 0, gableCol);
}

/** Neo-renaissance house at the north end: arched shop on white piers, cross windows, corniced storeys and a scrolled, stepped gable. */
function northHouse(b: BuildingTools) {
  const f = new Front(b, N, O), L = f.len, E = 10.95, shop = round(3.0, 3.1, 0.25, 3.75), door = round(0.72, 0.8, 0.15, 3.0);
  const w1 = [flat(1.5, 1.35, 5.2, 7.3), flat(3.7, 1.35, 5.2, 7.3)], w2 = [flat(1.5, 1.35, 8.45, 10.1), flat(3.7, 1.35, 8.45, 10.1)], gw = flat(2.6, 1.3, 12.0, 13.4), m = 2.6;
  const g: P2[] = [[0, 0], [L, 0], [L, E], [4.75, E], [4.6, 11.7], [4.1, 12.3], [4.1, 13.0], [3.65, 13.0], [3.65, 14.0], [3.15, 14.0], [3.15, 14.8], [2.05, 14.8], [2.05, 14.0], [1.55, 14.0], [1.55, 13.0], [1.1, 13.0], [1.1, 12.3], [0.6, 11.7], [0.45, E], [0, E]];
  f.wall(g, [shop, door, ...w1, ...w2, gw], 'red', 0, 0.3);
  f.glaze(shop, {frame: 'bronze', depth: 0.3, lights: 3, transoms: [2.3], bar: 0.1}); f.hood(shop, 'stone', 0.2, 0.08, 0.02); f.voussoirs(shop, 'stone', 6, 0.24, 0.5, 0.04); f.keystone(shop, 'stone', 0.34, 0, 0.5, 0.16);
  f.glaze(door, {frame: 'bronze', depth: 0.3, lights: 1, transoms: [2.4], bar: 0.09}); f.face(rect(0.35, 1.09, 0.15, 1.2), [], -0.17, 'bronze'); f.hood(door, 'stone', 0.16, 0.08, 0.02);
  for (const [a, z] of [[1.14, 1.43], [4.57, L]]) { f.box(a, z, 0, 2.15, 0, 0.16, 'concrete'); f.box(a - 0.05, z + 0.04, 2.15, 2.35, 0, 0.22, 'concrete'); }
  // tile frieze, storey cornices, striped brick
  f.box(0, L, 4.25, 4.75, 0, 0.05, 'stone'); for (let i = 0; i < 12; i++) f.disc(0.25 + i * 0.42, 4.5, 0.09, 0.1, 'red', 4); f.run([[0, 4.75], [0.1, 4.75], [0.26, 4.95], [0.26, 5.04], [0, 5.04]], 0, L, 'stone');
  f.run([[0, 7.85], [0.1, 7.85], [0.22, 8.05], [0.22, 8.12], [0, 8.12]], 0, L, 'stone'); f.dentils(0, L, 10.4, 10.62, 0.4, 0.5, 0.16, 'stone'); f.run([[0, 10.62], [0.2, 10.62], [0.42, 10.88], [0.42, E], [0, E]], -0.05, L, 'stone');
  const gaps: [number, number][] = [[0.65, 2.35], [2.85, 4.55]]; stripes(f, [5.55, 6.15, 6.75], gaps); stripes(f, [8.75, 9.3, 9.85], gaps); stripes(f, [2.55, 3.1], [[0.0, 4.72]]);
  for (const h of [...w1, ...w2]) { cross(f, h); f.hood({...h, w: 1.5, y1: h.y1 + 0.3, rise: 0.22}, 'stone', 0.16, 0.06, 0.02); f.keystone({...h, y1: h.y1 + 0.28}, 'stone', 0.24, 0, 0.3, 0.12); }
  cross(f, gw); f.box(1.2, 4.0, 12.98 - 1.4, 11.72, 0, 0.06, 'stone'); f.box(1.55, 1.85, 12.0, 13.4, 0, 0.1, 'stone'); f.box(3.35, 3.65, 12.0, 13.4, 0, 0.1, 'stone');
  for (const [a, z, y] of [[1.02, 1.6, 13.0], [3.6, 4.18, 13.0], [1.47, 2.1, 14.0], [3.1, 3.73, 14.0], [1.95, 3.25, 14.8]]) f.box(a, z, y, y + 0.16, -0.44, 0.14, 'stone');
  f.slab([[m - 0.5, 14.96], [m + 0.5, 14.96], [m, 15.5]], -0.15, 0.1, 'stone');
  for (const s of [-1, 1]) { const t = m + s * 1.85; f.slab(Array.from({length: 10}, (_, i) => [t + 0.36 * Math.cos(i * Math.PI / 5), 11.75 + 0.36 * Math.sin(i * Math.PI / 5)] as P2), 0, 0.1, 'stone'); f.disc(t, 11.75, 0.16, 0.15, 'red', 8); f.box(m + s * 2.35 - 0.12, m + s * 2.35 + 0.12, E, 11.55, 0, 0.1, 'stone'); }
  f.rim(g.slice(3, -1), -0.42, 0, 'red'); { const back = new Front(b, f.at(4.75, -0.42), f.at(0.45, -0.42)); back.face(g.slice(3, -1).map(([t, y]) => [4.75 - t, y] as P2).reverse(), [], 0, 'red'); }
  plain(b, NE, N, 0, E, 'red'); eastWindows(b, E1, NE, E, [1.0, 4.2, 7.4], 'greyBrick'); plain(b, O, E1, 6.8, E, 'red'); f.box(0, L, E - 0.1, E, -0.46, 0, 'stone'); saddle(b, f.at(0, -0.45), f.at(L, -0.45), E1, NE, E, 13.9, 'slate', 'greyBrick');
}

/** Low house with a dark wooden oriel on brackets, four arched windows, a red door and a little stepped gable. */
function orielHouse(b: BuildingTools) {
  const f = new Front(b, O, G), L = f.len, E = 7.4, door = round(0.75, 0.82, 0.1, 2.05), low = [1.98, 2.62, 3.26, 3.9].map(t => round(t, 0.5, 1.35, 2.75)), a0 = 1.6, a1 = 4.15, gm = 2.85;
  f.wall([[0, 0], [L, 0], [L, E], [3.95, E], [3.95, 8.15], [3.6, 8.15], [3.6, 8.6], [3.3, 8.6], [3.3, 9.1], [2.4, 9.1], [2.4, 8.6], [2.1, 8.6], [2.1, 8.15], [1.75, 8.15], [1.75, E], [0, E]], [door, ...low, flat(gm, 0.6, 7.75, 8.45)], 'ochre', 0, 0.22);
  f.face(outline(door), [], -0.22, 'pink'); f.box(0.73, 0.77, 0.1, 2.0, -0.22, -0.18, 'green'); f.hood(door, 'stone', 0.12, 0.05, 0.02);
  low.forEach(h => { f.glaze(h, {frame: 'bronze', depth: 0.22, lights: 2, transoms: [1.8, 2.25], bar: 0.05}); f.surround(h, 'stone', 0.06, 0.04); }); f.box(1.6, 4.28, 1.2, 1.35, 0, 0.12, 'stone'); f.glaze(flat(gm, 0.6, 7.75, 8.45), {frame: 'bronze', depth: 0.22, lights: 2, bar: 0.06});
  f.box(0, a0 - 0.05, 3.75, 3.9, 0, 0.08, 'stone'); f.box(a1 + 0.05, L, 3.75, 3.9, 0, 0.08, 'stone'); f.box(0, 0.34, 0, 0.35, 0, 0.06, 'stone'); f.box(1.16, L, 0, 0.35, 0, 0.06, 'stone');
  // the oriel: carved foot, two rows of leaded lights, cornice
  const D = 0.8, o = new Front(b, f.at(a0, D), f.at(a1, D)), sides: [Front, number][] = [[o, 3], [new Front(b, f.at(a0, 0), f.at(a0, D)), 1], [new Front(b, f.at(a1, D), f.at(a1, 0)), 1]];
  for (const [s, n] of sides) {
    const W = s.len, p = W / n, hs = Array.from({length: n}, (_, i) => [flat((i + 0.5) * p, p - 0.18, 4.2, 5.75), flat((i + 0.5) * p, p - 0.18, 5.9, 6.65)]).flat();
    s.wall(rect(0, W, 3.35, 7.0), hs, 'bronze', 0, 0.1); hs.forEach((h, i) => s.glaze(h, {frame: 'bronze', depth: 0.1, lights: n > 1 ? 2 : 1, bar: 0.045, transoms: i % 2 ? [] : [4.72, 5.24]})); s.box(n > 1 ? -0.12 : 0, W + (n > 1 ? 0.12 : 0), 7.0, 7.16, 0, 0.14, 'bronze'); s.box(-0.02, W + 0.02, 4.02, 4.14, 0, 0.07, 'bronze'); if (n > 1) for (let i = 0; i < 3; i++) s.box((i + 0.5) * p - 0.26, (i + 0.5) * p + 0.26, 3.5, 3.9, 0, 0.05, 'bronze');
  }
  f.quad([a0, 3.35, 0], [a1, 3.35, 0], [a1, 3.35, D], [a0, 3.35, D], 'bronze'); f.quad([a0 - 0.1, 7.17, D + 0.13], [a1 + 0.1, 7.17, D + 0.13], [a1 + 0.1, 7.38, 0], [a0 - 0.1, 7.38, 0], 'slate');
  for (const t of [1.75, 2.48, 3.22, 3.98]) { f.slab([[t - 0.09, 2.85], [t + 0.09, 2.85], [t + 0.11, 3.35], [t - 0.11, 3.35]], 0, 0.26, 'stone'); f.box(t - 0.11, t + 0.11, 3.1, 3.35, 0, 0.5, 'stone'); }
  // portrait plaques, eaves on brackets, gable copings
  for (const t of [0.8, 4.62]) { const w = t < 1 ? 0.42 : 0.3; f.slab(rect(t - w, t + w, 4.7, 5.75), 0, 0.06, 'stone'); f.disc(t, 5.2, w * 0.72, 0.11, 'ochre', 10); f.slab([[t - w - 0.06, 5.75], [t + w + 0.06, 5.75], [t, 6.0]], 0, 0.1, 'stone'); }
  for (const [a, z] of [[0, 1.75], [3.95, L]]) { f.box(a, z, 7.2, E, 0, 0.36, 'concrete'); f.dentils(a, z, 6.98, 7.2, 0.45, 0.35, 0.28, 'bronze'); }
  for (const [a, z, y] of [[1.68, 2.15, 8.15], [3.55, 4.02, 8.15], [2.05, 2.45, 8.6], [3.25, 3.65, 8.6], [2.3, 3.4, 9.1]]) f.box(a, z, y, y + 0.13, -0.44, 0.1, 'stone'); f.box(gm - 0.3, gm + 0.3, 9.23, 9.5, -0.36, 0.06, 'stone');
  const gb = new Front(b, f.at(3.95, -0.42), f.at(1.75, -0.42)); gb.face([[0, E], [2.2, E], [2.2, 8.15], [1.85, 8.15], [1.85, 8.6], [1.55, 8.6], [1.55, 9.1], [0.65, 9.1], [0.65, 8.6], [0.35, 8.6], [0.35, 8.15], [0, 8.15]], [], 0, 'ochre'); for (const [t, s] of [[1.75, -1], [3.95, 1]]) f.quad(...((s < 0 ? [[t, E, -0.42], [t, E, 0], [t, 8.15, 0], [t, 8.15, -0.42]] : [[t, E, 0], [t, E, -0.42], [t, 8.15, -0.42], [t, 8.15, 0]]) as [P3, P3, P3, P3]), 'ochre');
  // the roof slopes back from the street, tiled red
  const i0: P2 = [O[0] + 5.6, O[1] + 2.0], i1: P2 = [G[0] + 5.6, G[1] + 2.0]; roof(b, [up(O, E), up(G, E), up(i1, 10.2), up(i0, 10.2)], 'copper'); roof(b, [up(i0, 10.2), up(i1, 10.2), up(E2, E), up(E1, E)], 'copper');
  eastWindows(b, E2, E1, E, [1.0, 4.2], 'greyBrick');
}

/** Dark brick house with a pointed gable, two small-paned sashes a floor and iron bars below. */
function gableHouse(b: BuildingTools) {
  const f = new Front(b, G, C), L = f.len, ts = [1.05, 2.95], E = 10.3, m = L / 2, low = ts.map(t => flat(t, 1.2, 0.95, 3.2)), mid = ts.map(t => flat(t, 1.2, 4.1, 6.3)), top = ts.map(t => flat(t, 1.2, 7.3, 8.95)), at = flat(m, 1.05, 10.1, 11.2);
  f.wall([[0, 0], [L, 0], [L, E], [m + 0.35, 12.75], [m + 0.35, 13.0], [m - 0.35, 13.0], [m - 0.35, 12.75], [0, E]], [...low, ...mid, ...top, at], 'greyBrick', 0, 0.16);
  low.forEach(h => { sash(f, h, 3, 4); bars(f, h, 6); }); mid.forEach(h => sash(f, h, 3, 4)); top.forEach(h => sash(f, h, 3, 3)); f.glaze(at, {frame: 'white', depth: 0.16, lights: 2, bar: 0.09}); f.surround(at, 'white', 0.12, 0.05); f.box(m - 0.7, m + 0.7, 9.94, 10.1, 0, 0.1, 'concrete');
  for (const y of [3.2, 6.3, 8.95]) for (const t of ts) f.box(t - 0.8, t + 0.8, y + 0.16, y + 0.42, 0, 0.05, 'red');
  f.box(m - 0.42, m + 0.42, 13.0, 13.14, -0.2, 0.08, 'stone'); for (const s of [-1, 1]) { const e = m + s * m, n = m + s * 0.35, r: P2[] = [[e, E], [n, 12.75], [n, 12.87], [e, E + 0.13]]; f.slab(s > 0 ? [...r].reverse().reverse() : [...r].reverse(), -0.2, 0.06, 'stone'); }
  for (const [t, y] of [[0.3, 9.6], [L - 0.3, 9.6], [m, 6.95]]) anchor(f, t, y);
  plain(b, E2, G, 6.8, E, 'concrete'); saddle(b, G, C, E3, E2, E, 12.85, 'slate', 'greyBrick'); eastWindows(b, E3, E2, E, [1.0, 4.2, 7.4], 'greyBrick');
}

function chapel(b: BuildingTools) {
  const EV = 10.6, FV = 13, RY = 15.75, R0: P2 = [2.7, -0.55], R1: P2 = [1.35, 11.6];
  const eaves = (f: Front, y = EV, t0 = 0, t1 = f.len) => { f.box(t0, t1, y - 0.5, y - 0.36, 0, 0.1, 'concrete'); f.run([[0, y - 0.36], [0.14, y - 0.36], [0.26, y - 0.24], [0.4, y - 0.2], [0.46, y - 0.16], [0.46, y], [0, y]], t0, t1, 'concrete'); };
  // service wing: oculus, two barred round-headed windows in rectangular recesses, two rows of sashes
  const f = new Front(b, C, B), L = f.len, d = -C[1], s = (z: number) => (z + d) * L / (B[1] - C[1]);
  const eye: Hole = {t: s(-2.12), w: 0.86, y0: 2.27, y1: 3.13, rise: 0.43, seg: 8}, arches = [round(s(0.12), 1.55, 1.95, 3.45), round(s(2.55), 1.55, 1.95, 3.45)];
  const ws = [-1.78, -0.13, 1.5, 3.12].map(s), mid = ws.map(t => flat(t, 1.12, 4.65, 6.8)), top = ws.map(t => flat(t, 1.12, 8.0, 9.4)), eyeRing = Array.from({length: 14}, (_, i) => [eye.t + 0.43 * Math.cos(i * Math.PI / 7), 2.7 + 0.43 * Math.sin(i * Math.PI / 7)] as P2);
  f.face(rect(0, L, 0, EV), [eyeRing, ...[...arches, ...mid, ...top].map(h => outline(h))], 0, 'greyBrick'); for (const r of [eyeRing, ...[...arches, ...mid, ...top].map(h => outline(h))]) f.rim(r, -0.2, 0, 'greyBrick', true);
  f.face(eyeRing, [], -0.2, 'glass'); { const big = eyeRing.map(([t, y]) => [eye.t + (t - eye.t) * 1.28, 2.7 + (y - 2.7) * 1.28] as P2); f.slab(big, 0, 0.05, 'red', [eyeRing]); for (const k of [-0.2, 0, 0.2]) f.box(eye.t + k - 0.018, eye.t + k + 0.018, 2.32, 3.08, -0.12, -0.08, 'green'); f.box(eye.t - 0.4, eye.t + 0.4, 2.68, 2.72, -0.12, -0.08, 'green'); }
  for (const h of arches) { f.glaze(h, {frame: 'white', depth: 0.2, lights: 4, transoms: [2.35, 2.72], bar: 0.05}); f.surround(h, 'concrete', 0.14, 0.05); f.box(h.t - 1.0, h.t + 1.0, h.y0 - 0.14, h.y0, 0, 0.16, 'concrete'); bars(f, h, 8, 0.14); f.dentils(h.t - 1.15, h.t + 1.15, 3.72, 3.98, 0.1, 0.72, 0.05, 'red'); }
  mid.forEach(h => { sash(f, h, 3, 4); f.dentils(h.t - 0.7, h.t + 0.7, 6.98, 7.22, 0.1, 0.72, 0.05, 'red'); }); top.forEach(h => sash(f, h, 3, 2)); eaves(f);
  for (const z of [-1, 1.4]) anchor(f, s(z), 4.05); for (const z of [-0.95, 0.68, 2.3]) anchor(f, s(z), 7.6); pipe(f, 0.12, EV - 0.4);
  // the chapel's own wall: plain brick, two arched windows with a smaller one over each, two bricked-up openings
  const w = new Front(b, B, S), t = (z: number) => (z - B[1]) * w.len / (S[1] - B[1]), big = [6.8, 15.7].map(z => ({...flat(t(z), 1.3, 4.75, 7.1), rise: 0.65} as Hole)), hi: Hole[] = [flat(t(6.8), 1.25, 8.0, 9.55), {...flat(t(15.7), 1.25, 8.0, 9.5), rise: 0.62}], blind = [flat(t(11.35), 1.5, 4.8, 7.1), flat(t(11.35), 1.5, 7.95, 9.3)];
  w.wall(rect(0, w.len, 0, EV), [...big, ...hi, ...blind], 'brick', 0, 0.2); blind.forEach(h => { w.blind(h, 'brick', 0.1); w.box(h.t - 0.8, h.t + 0.8, h.y0 - 0.08, h.y0, 0, 0.06, 'stone'); });
  for (const h of [...big, ...hi]) {
    const c = h.rise ? h.y1 - h.rise : h.y1, tall = h.y1 - h.y0 > 2;
    w.glaze(h, {frame: 'white', depth: 0.2, lights: 4, bar: 0.05, transoms: tall ? [h.y0 + 0.55, h.y0 + 1.12, c] : [h.y0 + 0.75]}); w.box(h.t - h.w / 2, h.t + h.w / 2, h.y0 + (tall ? 1.66 : 0.72), h.y0 + (tall ? 1.76 : 0.82), -0.16, -0.06, 'white');
    // square white casing round the arch
    const k = 0.18, l = h.t - h.w / 2 - k, r = h.t + h.w / 2 + k; w.slab([[l, h.y0], [r, h.y0], [r, h.y1 + k], [l, h.y1 + k]], 0, 0.05, 'concrete', [outline({...h, y0: h.y0 + 0.001})]); w.box(l - 0.06, r + 0.06, h.y0 - 0.16, h.y0, 0, 0.15, 'concrete'); w.box(l - 0.05, r + 0.05, h.y1 + k, h.y1 + k + 0.09, 0, 0.12, 'concrete');
    if (h.rise && tall) for (const u of [-0.25, 0, 0.25]) w.hood({t: h.t + u * h.w, w: h.w / 2 - 0.05, y0: c, y1: c + 0.32, rise: 0.3, seg: 6}, 'white', 0.05, 0.03, 0, -0.14);
  }
  for (const [z, y] of [[5.0, 7.6], [9.1, 7.6], [13.9, 7.6], [17.4, 7.6], [5.0, 4.1], [6.8, 3.9], [9.1, 4.1], [13.2, 4.1], [13.9, 4.1], [16.3, 3.9]]) anchor(w, t(z), y); eaves(w); w.box(0, w.len, 0, 0.3, 0, 0.05, 'greyBrick'); pipe(w, 0.05, EV - 0.4); pipe(w, w.len - 0.12, EV - 0.4);
  // Begijnhof front: two walls bent at the middle, three bays each, three tiers of windows, stone portal in the third bay
  for (const [p, q, right] of [[P0, E3, true], [Q, P0, false]] as [P2, P2, boolean][]) {
    const e = new Front(b, p, q), n = 3, x = (i: number) => e.len * (i + 0.5) / n, wd = e.len / n * 0.62, dr = right ? 0 : -1, hs = Array.from({length: n}, (_, i) => [...(i === dr ? [round(x(i), 1.3, 0.1, 3.3)] : [round(x(i), wd, 1.5, 5.6)]), round(x(i), wd, 6.5, 9.6), {...flat(x(i), wd, 10.4, 12.1), rise: 0.28} as Hole]);
    e.wall(rect(0, e.len, 0, FV), hs.flat(), 'brick', 0, 0.22);
    hs.forEach((g, i) => g.forEach((h, k) => { if (k === 0 && i === dr) { e.face(outline(h), [], -0.22, 'green'); e.box(h.t - 0.02, h.t + 0.02, 0.1, 2.65, -0.22, -0.18, 'bronze'); } else { const c = h.y1 - (h.rise ?? 0), r = Math.max(1, Math.round((c - h.y0) / 0.65)); e.glaze(h, {frame: 'white', depth: 0.22, lights: 4, bar: 0.05, transoms: Array.from({length: r}, (_, j) => h.y0 + (c - h.y0) * (j + 1) / r)}); } e.surround(h, 'concrete', 0.12, 0.05); if (h.y0 > 1) e.box(h.t - h.w / 2 - 0.2, h.t + h.w / 2 + 0.2, h.y0 - 0.14, h.y0, 0, 0.14, 'concrete'); }));
    eaves(e, FV); e.box(0, e.len, 0, 0.5, 0, 0.06, 'stone');
    if (right) { const c = x(0); for (const s2 of [-1, 1]) { e.box(c + s2 * 0.9 - 0.15, c + s2 * 0.9 + 0.15, 0, 3.5, 0, 0.4, 'stone'); e.box(c + s2 * 0.9 - 0.2, c + s2 * 0.9 + 0.2, 3.3, 3.5, 0, 0.46, 'concrete'); } e.box(c - 1.15, c + 1.15, 3.5, 3.95, 0, 0.5, 'stone'); e.box(c - 1.25, c + 1.25, 3.95, 4.1, 0, 0.62, 'concrete'); e.slab([[c - 0.95, 4.1], [c + 0.95, 4.1], [c, 4.75]], 0, 0.4, 'stone'); e.box(c - 0.03, c + 0.03, 4.72, 5.3, 0.15, 0.21, 'green'); e.box(c - 0.17, c + 0.17, 5.05, 5.11, 0.15, 0.21, 'green'); }
  }
  // the walls over the lower neighbours and the yard, then the roof
  const north = new Front(b, E3, C); north.face([[0, 6.8], [north.len, 6.8], [north.len, EV], [north.len * 0.505, RY], [0, FV]], [], 0, 'greyBrick');
  const yard = new Front(b, SW, Q), yh = [flat(2.2, 1.1, 6.6, 8.7), flat(5.0, 1.1, 6.6, 8.7), flat(5.0, 1.1, 3.0, 5.1)]; yard.wall([[0, 0], [yard.len, 0], [yard.len, FV], [0, EV]], yh, 'brick', 0, 0.16); yh.forEach(h => sash(yard, h, 2, 4)); plain(b, S, SW, 6, EV, 'brick');
  const o = (p: P2, x: number, z = 0): P2 => [p[0] + x, p[1] + z], y = EV + 0.01, C1 = o(C, -0.42, 0.1), B1 = o(B, -0.44), S1 = o(S, -0.44), Q1 = o(Q, 0.42), P1 = o(P0, 0.42), E = o(E3, 0.42, 0.1);
  for (const tri of [[up(C1, y), up(B1, y), up(R0, RY)], [up(B1, y), up(R1, RY), up(R0, RY)], [up(B1, y), up(S1, y), up(R1, RY)], [up(S1, y), up(SW, y), up(R1, RY)], [up(SW, y), up(Q1, FV + 0.01), up(R1, RY)], [up(Q1, FV + 0.01), up(P1, FV + 0.01), up(R1, RY)], [up(P1, FV + 0.01), up(R0, RY), up(R1, RY)], [up(P1, FV + 0.01), up(E, FV + 0.01), up(R0, RY)]]) roof(b, tri, 'slate');
  new Front(b, [R1[0] - 0.12, R1[1]], [R0[0] - 0.12, R0[1]]).box(0, Math.hypot(R1[0] - R0[0], R1[1] - R0[1]), RY - 0.05, RY + 0.1, -0.24, 0.01, 'stone');
  // white dormers standing on the street slope
  const dormer = (g: Front, tt: number, run: number) => { const dw = 0.62, y0 = EV + 0.68, y1 = EV + 2.05, back = -(y1 + 0.15 - EV) * run - 0.3, h = flat(tt, 0.86, y0 + 0.12, y1 - 0.1); g.wall(rect(tt - dw, tt + dw, y0 - 0.6, y1), [h], 'concrete', -0.3, 0.12); g.glaze(h, {frame: 'white', depth: 0.12, lights: 2, transoms: [(h.y0 + h.y1) / 2], bar: 0.06}, -0.3); g.quad([tt - dw, y0 - 0.6, back], [tt - dw, y0 - 0.6, -0.3], [tt - dw, y1, -0.3], [tt - dw, y1, back], 'slate'); g.quad([tt + dw, y0 - 0.6, -0.3], [tt + dw, y0 - 0.6, back], [tt + dw, y1, back], [tt + dw, y1, -0.3], 'slate'); g.box(tt - dw - 0.12, tt + dw + 0.12, y1, y1 + 0.16, back, -0.12, 'concrete'); };
  dormer(f, s(0.4), 1.5); for (const z of [6.4, 11.2, 15.2]) dormer(w, t(z), 1.5);
}

/** Neo-renaissance house with a white oriel and balcony, twin arched stone windows and an arched stone door. */
function southHouse(b: BuildingTools) {
  const f = new Front(b, S, Z), L = f.len, E = 11.6, twins = [1.3, 3.35], door = round(5.0, 0.8, 0.15, 2.3), small = [flat(1.15, 0.72, 5.5, 7.2), flat(1.15, 0.72, 8.9, 10.4)], fr = flat(3.6, 2.2, 8.75, 10.85), A = 2.2, Bz = 5.0, m = 3.6;
  const lights = twins.flatMap(c => [round(c - 0.33, 0.52, 1.85, 3.3), round(c + 0.33, 0.52, 1.85, 3.3)]);
  f.wall(rect(0, L, 0, E), [...lights, door, ...small, fr], 'red', 0, 0.22);
  lights.forEach(h => f.glaze(h, {frame: 'bronze', depth: 0.22, lights: 2, bar: 0.04, transoms: [2.2, 2.6, 3.0]}));
  for (const c of twins) { const big = round(c, 1.36, 1.85, 3.95); f.hood(big, 'stone', 0.2, 0.08); f.voussoirs(big, 'red', 5, 0.22, 0.45, 0.05); for (const x of [c - 0.68, c, c + 0.68]) f.box(x - 0.07, x + 0.07, 1.85, 3.0, 0, 0.08, 'stone'); f.disc(c, 3.5, 0.24, 0.05, 'stone', 10); f.disc(c, 3.5, 0.15, 0.1, 'green', 8); f.box(c - 0.95, c + 0.95, 1.68, 1.85, 0, 0.16, 'concrete'); }
  f.face(outline(door), [], -0.22, 'bronze'); f.surround(door, 'stone', 0.24, 0.14); f.box(4.42, 5.55, 2.62, 2.85, 0, 0.24, 'stone'); f.slab(outline(round(5.0, 0.95, 2.85, 3.6)), 0, 0.12, 'stone'); f.disc(5.0, 3.2, 0.26, 0.17, 'green', 8);
  small.forEach(h => cross(f, h)); f.box(0, 4.36, 0, 0.7, 0, 0.08, 'stone');
  const gaps: [number, number][] = [[0.55, 1.75], [A - 0.02, Bz + 0.02]]; stripes(f, [5.6, 6.5, 7.4], gaps); stripes(f, [9.1, 9.8, 10.5], [[0.55, 1.75], [2.25, 4.95]]); f.box(0, L, 4.4, 4.8, 0, 0.05, 'stone'); for (let i = 0; i < 13; i++) if (Math.abs(0.25 + i * 0.42 - m) > 0) f.disc(0.25 + i * 0.42, 4.6, 0.09, 0.1, 'red', 4); f.run([[0, 4.8], [0.1, 4.8], [0.2, 4.95], [0, 5.0]], 0, L, 'stone');
  // the white oriel, canted at its ends, with a balustrade below and an iron balcony on top
  const D = 0.85, c = [f.at(A, 0), f.at(A + 0.5, D), f.at(Bz - 0.5, D), f.at(Bz, 0)] as P2[];
  for (let i = 0; i < 3; i++) {
    const s = new Front(b, c[i], c[i + 1]), n = i === 1 ? 3 : 1, p = s.len / n, hs = Array.from({length: n}, (_, k) => [flat((k + 0.5) * p, p - 0.2, 5.75, 7.0), flat((k + 0.5) * p, p - 0.2, 7.15, 7.9)]).flat();
    s.wall(rect(0, s.len, 4.75, 8.25), hs, 'concrete', 0, 0.12); hs.forEach(h => s.glaze(h, {frame: 'white', depth: 0.12, lights: 1, bar: 0.05})); s.box(-0.05, s.len + 0.05, 8.25, 8.42, 0, 0.14, 'concrete'); s.box(-0.03, s.len + 0.03, 5.45, 5.6, 0, 0.1, 'concrete'); s.box(-0.03, s.len + 0.03, 4.75, 4.92, 0, 0.12, 'concrete');
    const q = Math.max(3, Math.round(s.len / 0.24)); for (let k = 0; k < q; k++) s.box((k + 0.5) * s.len / q - 0.045, (k + 0.5) * s.len / q + 0.045, 4.92, 5.45, 0, 0.07, 'stone');
    s.box(0, s.len, 9.3, 9.36, -0.04, 0.02, 'green'); s.box(0, s.len, 8.5, 8.55, -0.04, 0.02, 'green'); for (let k = 0; k <= q; k++) s.box(k * s.len / q - 0.018, k * s.len / q + 0.018, 8.42, 9.3, -0.03, 0.005, 'green');
  }
  const plate = (y: number, col: Col, up2: boolean) => { const v = c.map(p => up(p, y)), fan = [[v[0], v[1], v[2]], [v[0], v[2], v[3]]], g = new T.BufferGeometry(), pos = fan.flatMap(k => { const ny = (k[1][2] - k[0][2]) * (k[2][0] - k[0][0]) - (k[1][0] - k[0][0]) * (k[2][2] - k[0][2]); return (ny > 0) === up2 ? k : [k[0], k[2], k[1]]; }).flat(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); b.add(g, col); };
  plate(8.42, 'stone', true); plate(4.75, 'concrete', false);
  for (const x of [A + 0.45, Bz - 0.45]) { f.slab([[x - 0.13, 3.85], [x + 0.13, 3.85], [x + 0.17, 4.75], [x - 0.17, 4.75]], 0, 0.3, 'stone'); f.box(x - 0.16, x + 0.16, 4.35, 4.75, 0, 0.62, 'stone'); }
  f.glaze(fr, {frame: 'white', depth: 0.22, lights: 4, bar: 0.09, transoms: [10.2]}); f.surround(fr, 'stone', 0.15, 0.06);
  // cornice and scrolled gable
  f.dentils(0, L, 11.05, 11.28, 0.4, 0.5, 0.18, 'stone'); f.run([[0, 11.28], [0.22, 11.28], [0.42, 11.5], [0.42, E], [0, E]], 0, L, 'stone');
  const gw = flat(m, 1.0, 12.2, 13.3), g: P2[] = [[m - 1.7, E], [m + 1.7, E], [m + 1.6, 12.1], [m + 1.1, 12.6], [m + 1.1, 13.5], [m + 0.6, 13.5], [m + 0.6, 14.2], [m, 14.7], [m - 0.6, 14.2], [m - 0.6, 13.5], [m - 1.1, 13.5], [m - 1.1, 12.6], [m - 1.6, 12.1]];
  f.wall(g, [gw], 'red', 0, 0.2); f.rim(g, -0.42, 0, 'stone'); cross(f, gw); const back = new Front(b, f.at(m + 1.7, -0.42), f.at(m - 1.7, -0.42)); back.face(g.map(([x, y]) => [m + 1.7 - x, y] as P2).reverse(), [], 0, 'red');
  for (const [a, z, y] of [[m + 0.55, m + 1.18, 13.5], [m - 1.18, m - 0.55, 13.5]]) f.box(a, z, y, y + 0.14, -0.44, 0.1, 'stone'); for (const s of [-1, 1]) f.disc(m + s * 1.32, 12.05, 0.2, 0.06, 'stone', 8);
  // behind the front: plain sides, a rear with windows and a slate roof
  plain(b, Z, SE, 0, E, 'red'); const e = new Front(b, SE, SW), eh = [1.8, 4.8].flatMap(x => [2.0, 5.2, 8.4].map(y => flat(x, 1.0, y, y + 1.9))); e.wall(rect(0, e.len, 0, E), eh, 'greyBrick', 0, 0.16); eh.forEach(h => sash(e, h, 2, 4)); plain(b, SW, S, EV2, E, 'greyBrick');
  const r0: P2 = [-3.6, 20.7], r1: P2 = [-0.7, 20.9], x: P3[] = [up(S, E), up(Z, E), up(SE, E), up(SW, E)], a = up(r0, 13.8), z = up(r1, 13.8); roof(b, [x[0], x[1], a], 'slate'); roof(b, [x[1], x[2], z, a], 'slate'); roof(b, [x[2], x[3], z], 'slate'); roof(b, [x[3], x[0], a, z], 'slate');
}
const EV2 = 10.3;
