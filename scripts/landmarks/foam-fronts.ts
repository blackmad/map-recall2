/**
 * Foam, Keizersgracht 609-613: the stone Museum Fodor front (C. Outshoorn, 1861) and the two brick neck-gable houses beside it.
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0): recording_2025-06-16_06-42-40_01075 to _01080 from the quay and
 * 20241203_0939_Track10-1_Sphere_00044 to _00046 from across the canal (25.6 px a metre over the 7.42 m front, pavement at 728 px).
 * Local frame of canal-museum-builders.ts: x right along the canal, z out of the front, front wall at z = 14.4.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, round, type Col, type Hole, type P2} from './masonry-front-kit';

export const FRONT_Z = 14.4;
/** How far the shell behind steps back, so that the deep door reveals stay clear of it. */
export const SHELL_BACK = 0.65;
export const FODOR_TOP = 16.3, HOUSE_TOP = 15.9;

/** Stone courses standing proud between the openings, 3 cm apart: the joints of the rustication. */
function courses(f: Front, y0: number, y1: number, pitch: number, holes: readonly Hole[], pad: number, out: number, c: Col) {
  const n = Math.round((y1 - y0) / pitch), h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const a = y0 + i * h, b = a + h - 0.035;
    let t = 0;
    const cut = holes.filter(q => q.y1 + pad > a && q.y0 - 0.02 < b).map(q => {
      const w = q.w / 2 + pad, spring = q.y1 - (q.rise ?? 0), dy = (a + b) / 2 - spring;
      const half = q.rise && dy > 0 ? Math.sqrt(Math.max(0, w * w - dy * dy)) : w;
      return [q.t - half, q.t + half] as P2;
    }).sort((p, q) => p[0] - q[0]);
    for (const [p, q] of [...cut, [f.len, f.len] as P2]) { if (p - t > 0.08) f.box(t, p, a, b, 0, out, c); t = Math.max(t, q); }
  }
}

function fodor(b: BuildingTools) {
  const f = new Front(b, [-11.11, FRONT_Z], [-3.69, FRONT_Z]), L = f.len, C = L / 2, AX = [1.35, L - 1.35];
  const door = round(C, 1.95, 0.8, 5.2);
  const low = AX.map((t): Hole => ({t, w: 1.12, y0: 1.5, y1: 4.05}));
  const mid = [...AX.map((t): Hole => ({t, w: 1.12, y0: 7.35, y1: 9.95})), {t: C, w: 1.35, y0: 7.35, y1: 9.95}];
  const top = [...AX, C].map((t): Hole => ({t, w: 1.02, y0: 12.85, y1: 14.75}));
  const ring = rect(0, L, 0, FODOR_TOP);
  const rings = [door, ...low, ...mid, ...top].map(h => outline(h));
  f.face(ring, rings, 0, 'stone'); f.rim(ring, -SHELL_BACK, 0, 'stone', false, (p, q) => p[1] === 0 && q[1] === 0);
  rings.forEach((r, i) => f.rim(r, i ? -0.26 : -0.5, 0, 'stone', true));

  // ground floor: plinth, rusticated blocks, side windows under splayed lintels, the ANNO and 1861 panels
  for (const [a, z] of [[0, C - 1.75], [C + 1.75, L]] as const) { f.box(a, z, 0, 1.28, 0, 0.12, 'concrete'); f.run([[0, 1.28], [0.18, 1.28], [0.18, 1.36], [0, 1.46]], a, z, 'stone'); }
  const panels = AX.map((t): Hole => ({t, w: 1.35, y0: 4.78, y1: 5.55}));
  courses(f, 1.5, 6.0, 0.375, [...low, door, ...panels], 0.36, 0.06, 'stone');
  for (const h of low) { f.glaze(h, {frame: 'dark', lights: 1, transoms: [3.2], depth: 0.26, bar: 0.08}); f.splayed(h, 'stone', 0.5, 0.09, 0, 0.36); f.box(h.t - 0.66, h.t + 0.66, 1.4, 1.5, 0, 0.12, 'stone'); }
  panels.forEach((h, i) => {
    f.surround(h, 'stone', 0.1, 0.09); f.face(outline(h), [], 0.045, 'concrete');
    const p = f.at(h.t, 0.05); b.sign(i ? '1861' : 'ANNO', p[0], 5.03, p[1], 0.04, 'gold');
  });

  // the round-headed entrance: carved surround with its gilded name, glass doors behind a dark beam, granite steps between two blocks
  f.surround(door, 'stone', 0.42, 0.12); f.hood(door, 'stone', 0.1, 0.18, 0.42);
  f.voussoirs({...door, y1: door.y1}, 'gold', 11, 0.13, 0.27, 0.14);
  f.keystone(door, 'stone', 0.42, 0.05, 0.85, 0.3);
  const dz = -0.5;
  f.face(outline(door), [], dz, 'glass');
  f.face(outline(door), [outline(round(C, 1.75, 0.8, 5.1))], dz + 0.08, 'dark');
  f.box(C - 0.97, C + 0.97, 3.02, 3.4, dz, dz + 0.3, 'dark');
  for (const t of [C - 0.84, C - 0.05, C + 0.05, C + 0.84]) f.box(t - 0.045, t + 0.045, 0.8, 3.02, dz, dz + 0.12, 'dark');
  for (const s of [-1, 1]) f.box(C + s * 0.45 - 0.4, C + s * 0.45 + 0.4, 0.8, 0.92, dz, dz + 0.12, 'dark');
  { const p = f.at(C + 0.45, dz + 0.03); b.sign('foam', p[0], 1.62, p[1], 0.03, 'white'); }
  { const p = f.at(C + 0.55, 0.14); f.box(C + 0.1, C + 1.0, 3.42, 3.47, dz + 0.3, 0.14, 'dark'); b.sign('foam', p[0], 3.5, p[1], 0.052, 'red'); }
  f.box(C - 1.0, C + 1.0, 0, 0.75, -0.5, 0.35, 'concrete');
  for (let i = 0; i < 4; i++) f.box(C - 1.0, C + 1.0, 0, 0.6 - i * 0.15, 0.35 + i * 0.3, 0.35 + (i + 1) * 0.3, 'concrete');
  for (const s of [-1, 1]) {
    f.box(C + s * 1.375 - 0.36, C + s * 1.375 + 0.36, 0, 0.95, 0, 0.95, 'concrete');
    f.column(C + s * 1.12, 1.45, 0, 1.0, 0.06, 'bronze'); f.put(new T.IcosahedronGeometry(0.1, 0).translate(C + s * 1.12, 1.06, 1.45), 'bronze');
    f.slab(s < 0 ? rect(C - 1.15, C - 1.09, 0.93, 0.99) : rect(C + 1.09, C + 1.15, 0.93, 0.99), 0.9, 1.45, 'bronze');
  }

  // cornice over the ground floor and the first floor: a columned middle window under a round pediment
  f.run([[0, 6.02], [0.12, 6.02], [0.12, 6.16], [0.36, 6.32], [0.36, 6.44], [0, 6.56]], 0, L, 'stone'); f.dentils(0.1, L - 0.1, 5.96, 6.08, 0.3, 0.5, 0.16, 'stone');
  f.band(0, L, 6.95, 7.1, 0.1, 'stone');
  courses(f, 7.1, 11.95, 0.32, mid, 0.34, 0.025, 'stone');
  for (const h of mid) {
    f.glaze(h, {frame: 'dark', lights: 2, transoms: [9.0], depth: 0.26, bar: 0.07}); f.surround(h, 'stone', 0.2, 0.1);
    f.box(h.t - h.w / 2 - 0.28, h.t + h.w / 2 + 0.28, 7.2, 7.35, 0, 0.18, 'stone');
    f.run([[0, 10.15], [0.14, 10.15], [0.26, 10.3], [0.26, 10.38], [0, 10.44]], h.t - h.w / 2 - 0.36, h.t + h.w / 2 + 0.36, 'stone');
  }
  for (const s of [-1, 1]) { const t = C + s * 0.98; f.box(t - 0.17, t + 0.17, 7.1, 7.5, 0, 0.34, 'stone'); f.column(t, 0.18, 7.5, 9.85, 0.12, 'stone', 10); f.box(t - 0.17, t + 0.17, 9.85, 10.15, 0, 0.34, 'stone'); }
  const crown: Hole = {t: C, w: 1.9, y0: 10.44, y1: 11.2, rise: 0.76};
  f.slab(outline(crown), 0, 0.1, 'stone'); f.hood(crown, 'stone', 0.13, 0.26);
  for (const t of AX) { const crest: Hole = {t, w: 0.9, y0: 10.44, y1: 10.84, rise: 0.4}; f.slab(outline(crest), 0, 0.12, 'stone'); }

  // second floor, the main cornice, the balustrade and its middle ornament
  f.run([[0, 12.05], [0.1, 12.05], [0.1, 12.2], [0.24, 12.34], [0.24, 12.44], [0, 12.54]], 0, L, 'stone');
  courses(f, 12.6, 15.3, 0.32, top, 0.24, 0.025, 'stone');
  for (const h of top) { f.glaze(h, {frame: 'dark', lights: 2, transoms: [14.05], depth: 0.26, bar: 0.07}); f.surround(h, 'stone', 0.15, 0.08); f.box(h.t - 0.7, h.t + 0.7, 14.92, 15.04, 0, 0.16, 'stone'); }
  f.band(0, L, 15.35, 15.5, 0.08, 'stone'); f.dentils(0, L, 15.72, 15.92, 0.34, 0.5, 0.26, 'stone');
  f.run([[0, 15.92], [0.3, 15.92], [0.5, 16.14], [0.5, 16.3], [0, 16.4]], -0.12, L + 0.1, 'stone');
  for (const t of [0.15, 1.95, L - 1.95, L - 0.15]) f.box(t - 0.15, t + 0.15, 16.3, 17.3, -0.12, 0.2, 'stone');
  for (const [a, z] of [[0.3, 1.8], [2.1, L - 2.1], [L - 1.8, L - 0.3]] as const) f.dentils(a, z, 16.45, 17.1, 0.24, 0.5, 0.12, 'stone', -0.02);
  f.box(0, L, 17.1, 17.26, -0.08, 0.16, 'stone'); f.box(0, L, 16.3, 16.45, -0.08, 0.16, 'stone');
  f.box(C - 0.45, C + 0.45, 16.3, 17.75, -0.2, 0.24, 'stone'); f.slab(outline({t: C, w: 0.9, y0: 17.75, y1: 18.1, rise: 0.35}), -0.2, 0.24, 'stone');
}

/** One of the two brick houses; `door` is the axis of its front door, `dir` the way the stoop runs down (1 to the right). */
function house(b: BuildingTools, x0: number, x1: number, axes: readonly number[], door: 0 | 2, dir: 1 | -1) {
  const f = new Front(b, [x0, FRONT_Z], [x1, FRONT_Z]), L = f.len, G = 3.38, N = 1.55, D = axes[door], others = axes.filter((_, i) => i !== door);
  // the stoop runs down past the nearer basement window: only its far upper part shows
  const base = others.map((t, i): Hole => i === (door ? 1 : 0) ? {t: t + dir * 0.32, w: 1.0, y0: 1.0, y1: 1.75} : {t, w: 1.62, y0: 0.42, y1: 1.75});
  const bel = others.map((t): Hole => ({t, w: 1.62, y0: 2.45, y1: 5.9, rise: 0.12}));
  const up = axes.flatMap((t): Hole[] => [{t, w: 1.6, y0: 7.15, y1: 9.8, rise: 0.12}, {t, w: 1.6, y0: 10.75, y1: 12.85, rise: 0.12}, {t, w: 1.6, y0: 13.6, y1: 15.2}]);
  const attic: Hole = {t: G, w: 1.55, y0: 16.15, y1: 17.5}, porch: Hole = {t: D, w: 1.12, y0: 2.05, y1: 5.72};

  f.wall(rect(0, L, 0, 2.05), base, 'concrete', 0.05, 0.3); f.rim(rect(0, L, 0, 2.05), -SHELL_BACK, 0.05, 'concrete', false, (p, q) => p[1] === 0 && q[1] === 0);
  const neck: P2[] = [[0, 2.05], [L, 2.05], [L, HOUSE_TOP], [G + N, HOUSE_TOP], [G + N, 19.35], [G - N, 19.35], [G - N, HOUSE_TOP], [0, HOUSE_TOP]];
  f.wall(neck, [...bel, ...up, attic, porch], 'brick', 0, 0.26);
  // the neck stands free above the eaves: full thickness there, the wall's own edge below
  f.rim(neck, -SHELL_BACK, 0, 'brick', false, p => p[1] < 2.1);
  f.face([...rect(G - N, G + N, HOUSE_TOP, 19.35)].reverse().map(p => p), [], -SHELL_BACK, 'brick');
  for (const h of base) { f.glaze(h, {frame: 'dark', lights: 2, transoms: [], depth: 0.25, bar: 0.07}, 0); f.surround(h, 'stone', 0.06, 0.08, 0.05); }
  f.run([[0.05, 1.98], [0.13, 1.98], [0.13, 2.12], [0, 2.18]], 0, L, 'concrete');
  // the first-floor windows show below their blinds only
  const seen = bel.map((h): Hole => ({t: h.t, w: h.w, y0: h.y0, y1: 3.72}));
  for (const h of [...seen, ...up, attic]) {
    const rows = h.y1 - h.y0 > 2.4 ? [h.y0 + (h.y1 - h.y0) * 0.4, h.y0 + (h.y1 - h.y0) * 0.72] : [h.y0 + (h.y1 - h.y0) * 0.55];
    f.surround({...h, w: h.w - 0.14, y1: h.y1 - 0.07}, 'white', 0.07, 0.16, -0.24);
    f.glaze(h, {frame: 'dark', lights: 2, transoms: rows, depth: 0.26, bar: 0.12});
    f.box(h.t - h.w / 2 - 0.04, h.t + h.w / 2 + 0.04, h.y0 - 0.1, h.y0, 0, 0.09, 'white');
  }
  // canvas blinds on the first floor, let down two thirds with their flap out
  for (const h of bel) {
    f.box(h.t - 0.8, h.t + 0.8, 3.72, 5.78, -0.3, 0.02, 'pink');
    f.run([[0, 3.7], [0.62, 3.28], [0.62, 3.33], [0, 3.78]], h.t - 0.83, h.t + 0.83, 'pink');
  }

  // the front door between white pilasters under an entablature, a barred light over it
  const z = -0.26;
  f.face(outline(porch), [], z, 'glass'); f.box(D - 0.56, D + 0.56, 2.05, 4.55, z, z + 0.08, 'dark');
  for (const s of [-1, 1]) for (const [a, c] of [[2.3, 2.95], [3.1, 4.4]] as const) f.box(D + s * 0.25 - 0.19, D + s * 0.25 + 0.19, a, c, z + 0.08, z + 0.13, 'bronze');
  f.box(D - 0.56, D + 0.56, 4.55, 4.72, z, z + 0.16, 'white');
  if (door === 2) for (const s of [-1, 1]) f.slab(s < 0 ? [[D - 0.5, 4.74], [D - 0.44, 4.74], [D + 0.5, 5.7], [D + 0.44, 5.7]] : [[D + 0.44, 4.74], [D + 0.5, 4.74], [D - 0.44, 5.7], [D - 0.5, 5.7]], z, z + 0.05, 'dark');
  else for (const y of [5.05, 5.4]) f.box(D - 0.54, D + 0.54, y, y + 0.05, z, z + 0.05, 'dark');
  for (const s of [-1, 1]) { f.box(D + s * 0.75 - 0.17, D + s * 0.75 + 0.17, 2.05, 5.8, 0, 0.16, 'white'); f.box(D + s * 0.75 - 0.2, D + s * 0.75 + 0.2, 2.05, 2.4, 0, 0.2, 'concrete'); }
  f.run([[0, 5.8], [0.18, 5.8], [0.18, 6.02], [0.4, 6.18], [0.4, 6.28], [0, 6.36]], D - 1.0, D + 1.0, 'white');

  // stoop: landing over the basement door, nine steps along the front, an iron rail
  const W = 1.25, e0 = Math.max(0.02, D - 1.0), e1 = Math.min(L - 0.02, D + 1.0), from = dir > 0 ? e1 : e0;
  f.box(e0, e1, 0, 1.88, 0.05, W, 'concrete'); f.box(e0 - 0.02, e1 + 0.02, 1.88, 2.02, 0.05, W + 0.08, 'stone');
  f.box(D - 0.5, D + 0.5, 0, 1.72, W, W + 0.05, 'white'); f.box(D - 0.4, D + 0.4, 0.05, 1.62, W + 0.05, W + 0.09, 'dark');
  for (let i = 0; i < 9; i++) { const t0 = from + dir * i * 0.27, t1 = t0 + dir * 0.27, y = 1.8 - i * 0.2; f.box(Math.min(t0, t1), Math.max(t0, t1), 0, y, 0.05, W - 0.05, 'concrete'); }
  const end = from + dir * 2.45, rail = (y: number, h: number) => {
    f.box(e0, e1, 2.02 + y, 2.02 + y + h, W - 0.03, W + 0.03, 'bronze');
    const p: P2[] = [[from, 2.02 + y], [end, 0.05 + y], [end, 0.05 + y + h], [from, 2.02 + y + h]]; f.slab(dir > 0 ? p : p.reverse(), W - 0.03, W + 0.03, 'bronze');
  };
  rail(0.92, 0.07); rail(0.48, 0.04);
  for (const [t, y] of [[dir > 0 ? e0 + 0.05 : e1 - 0.05, 2.02], [from, 2.02], [end, 0]] as const) { f.box(t - 0.05, t + 0.05, y, y + 1.05, W - 0.05, W + 0.05, 'bronze'); f.put(new T.IcosahedronGeometry(0.08, 0).translate(t, y + 1.1, W), 'bronze'); }

  // eaves strip, neck gable with its curved white head and the hoist
  for (const [a, c] of [[0, G - N], [G + N, L]] as const) f.run([[0, HOUSE_TOP - 0.14], [0.12, HOUSE_TOP - 0.14], [0.16, HOUSE_TOP + 0.04], [0, HOUSE_TOP + 0.04]], a, c, 'white');
  const head: Hole = {t: G, w: 2.2, y0: 19.35, y1: 20.05, rise: 0.6};
  f.slab(outline(head), -SHELL_BACK, 0.02, 'brick'); f.hood({...head, w: 2.24}, 'white', 0.16, 0.24, 0, 0);
  for (const s of [-1, 1]) f.run([[0, 19.3], [0.14, 19.3], [0.26, 19.45], [0.26, 19.55], [0, 19.6]], s < 0 ? G - N - 0.16 : G + 1.05, s < 0 ? G - 1.05 : G + N + 0.16, 'white');
  f.slab([[G - 0.2, 18.2], [G + 0.2, 18.2], [G + 0.3, 18.45], [G + 0.16, 18.8], [G - 0.16, 18.8], [G - 0.3, 18.45]], 0, 0.12, 'white');
  f.box(G - 0.07, G + 0.07, 18.85, 19.03, 0, 0.7, 'bronze');
}

/** A slate roof over a house, hipped behind the neck gable; it stops either side of the light well. */
function hipped(b: BuildingTools, x0: number, x1: number, z0: number, z1: number) {
  const y = HOUSE_TOP + 0.06, top = 19.1, c = (x0 + x1) / 2, run = Math.min(3.2, (z0 - z1) / 2 - 0.4);
  const P = {a: [x0, y, z0], b: [x1, y, z0], c: [x1, y, z1], d: [x0, y, z1], e: [c, top, z0 - run], f: [c, top, z1 + run]} as const;
  const q = (...v: (readonly [number, number, number])[]) => roof(b, v.map(p => [...p] as [number, number, number]), 'slate');
  q(P.a, P.b, P.e); q(P.b, P.c, P.f, P.e); q(P.c, P.d, P.f); q(P.d, P.a, P.e, P.f);
}

export function buildFoamFronts(b: BuildingTools) {
  fodor(b);
  house(b, -3.69, 3.74, [1.0, 3.33, 5.68], 0, 1);
  house(b, 3.74, 11.15, [0.98, 3.3, 5.6], 2, -1);
  for (const [a, c] of [[-3.6, 3.6], [3.84, 11.0]] as const) { hipped(b, a, c, 13.7, 1.2); hipped(b, a, c, -2.6, -14.2); }
  // the red foam banner standing out between the museum and number 611
  const f = new Front(b, [-3.69, FRONT_Z], [3.74, FRONT_Z]);
  f.box(-0.08, -0.03, 3.1, 6.0, 0.3, 0.86, 'red'); f.box(-0.08, -0.02, 6.0, 6.06, 0, 0.9, 'bronze');
}
