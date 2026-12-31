import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {rect, round, solidBox, type Front, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './dorpskerk-durgerdam-footprints.json';

/**
 * Village church of Durgerdam: a brick hall with white arched windows between flat piers, a white plastered west front with two buttresses and
 * raised shoulders, and a white wooden bell tower with a slate spire on the point of the gable. West and south sides are measured on
 * panoramas of 2021 laid flat, the north side on one of 2019, plan on the register, roof and tower on the national height scan. The east gable
 * is seen only at an angle over the churchyard: its brick, coping and shoulders are drawn, no opening shows.
 *
 * Axes: `u` eastwards along the church, `v` northwards; y = 0 is the churchyard, 0.2 m above Amsterdam level.
 */
const C = {brick: 'brick', plaster: 'concrete', white: 'white', wood: 'pink', glass: 'glass', tile: 'slate', slate: 'copper', stone: 'stone', foot: 'greyBrick', door: 'bronze', dark: 'dark', gold: 'ochre'} as const;
const W = -9.1, E = 9.55, S = 5.6, RIDGE = 12.75, K = 1.3, EAVE = RIDGE - K * S;
/** Height of the roof over a line across the church. */
const roofY = (v: number) => RIDGE - K * Math.abs(v);

export function buildDorpskerkDurgerdam(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall, cut, pane, sheet, tent} = hallKit(tools, source.anchorRD, [127832.814, 487907.359], -17.42, C.brick);
  const anchor = (f: Front, t: number, y: number) => f.box(t - 0.035, t + 0.035, y - 0.32, y + 0.32, -0.01, 0.06, C.dark);

  // ==== Long sides: four arched windows between flat brick piers; the first metre belongs to the white front
  for (const s of [-1, 1]) {
    const f = s < 0 ? wall([W + 1, -S], [E, -S]) : wall([E, S], [W + 1, S]), t = (u: number) => (s < 0 ? u - W - 1 : E - u), wins = [-5.75, -1.75, 2.3, 6.3].map(u => round(t(u), 1.5, 2.3, 5.15));
    cut(f, rect(0, f.len, 0, EAVE), wins, C.brick, 0.16);
    for (const h of wins) { pane(f, h, {frame: C.white, glass: C.glass, lights: 4, transoms: [2.95, 3.5, 4.05, 4.5], bar: 0.045, depth: 0.1}); f.box(h.t - 0.68, h.t + 0.68, 2.34, 2.47, -0.1, 0.02, C.white); f.box(h.t - 0.85, h.t + 0.85, 2.18, 2.28, -0.02, 0.07, C.stone); }
    for (const u of [-7.7, -3.75, 0.25, 4.3, 8.3]) f.box(t(u) - 0.42, t(u) + 0.42, 0, EAVE - 0.25, -0.02, 0.11, C.brick);
    f.box(0, f.len, 0, 0.5, -0.02, 0.05, C.brick); for (const u of [-7.7, -3.75, 0.25, 4.3]) anchor(f, t(u) + s * 0.75, 3.2);
    solidBox(f, 0, f.len, EAVE - 0.22, EAVE + 0.02, -0.1, 0.34, C.wood);
    f.box(t(0.75) - 0.05, t(0.75) + 0.05, 0.1, EAVE - 0.2, 0.02, 0.12, C.dark);
    // the white return of the front
    const r = s < 0 ? wall([W, -S - 0.15], [W + 1, -S - 0.15]) : wall([W + 1, S + 0.15], [W, S + 0.15]); r.wall(rect(0, r.len, 0, EAVE + 1.1), [], C.plaster); r.box(0, r.len, 0, 0.45, -0.01, 0.05, C.foot); anchor(r, 0.3, 5); anchor(r, 0.7, 5);
    sheet([[W + 0.98, 0], [E - 0.3, 0], [E - 0.3, s * (S + 0.32)], [W + 0.98, s * (S + 0.32)]], (_u, v) => roofY(v), C.tile);
  }

  // ==== West front: white, with raised shoulders, two buttresses and a flat top that carries the bell tower
  {
    const f = wall([W, S + 0.15], [W, -S - 0.15]), L = f.len, m = L / 2, d = round(m, 1.6, 0.05, 3), sh = EAVE + 1.1, top = 11.75, g: P2[] = [[0, 0], [L, 0], [L, sh], [L - 0.75, sh], [m + 1.35, top], [m - 1.35, top], [0.75, sh], [0, sh]];
    cut(f, g, [d], C.plaster, 0.3); f.blind(d, C.door, 0.3); for (const x of [-0.4, 0, 0.4]) f.box(m + x - 0.02, m + x + 0.02, 0.1, 2.3, -0.31, -0.26, C.dark); f.box(m - 0.78, m + 0.78, 2.3, 2.4, -0.31, -0.24, C.dark); f.surround(d, C.wood, 0.12, 0.05);
    // the thickness of the gable and its coping
    const back = wall([W + 1, -S - 0.15], [W + 1, S + 0.15]); back.face([[0, EAVE - 0.4], [L, EAVE - 0.4], [L, sh], [L - 0.75, sh], [m + 1.35, top], [m - 1.35, top], [0.75, sh], [0, sh]], [], 0, C.plaster);
    const line = g.slice(2); for (let i = 0; i < line.length - 1; i++) { const [p, q] = [line[i], line[i + 1]]; f.quad([p[0], p[1], 0], [p[0], p[1], -1], [q[0], q[1], -1], [q[0], q[1], 0], C.plaster); }
    for (const s of [0, 1]) { const a = s ? L - 0.8 : -0.06, z = s ? L + 0.06 : 0.8; solidBox(f, a, z, sh, sh + 0.12, -1.06, 0.08, C.wood); const p: P2[] = [[0.75, sh], [m - 1.35, top], [m - 1.35, top + 0.14], [0.75, sh + 0.14]]; f.prism(s ? p.map(([x, y]): P2 => [L - x, y]).reverse() : p, -0.4, 0.08, C.wood); }
    solidBox(f, m - 1.5, m + 1.5, top, top + 0.12, -1.06, 0.1, C.wood);
    for (const x of [-3.2, 2.75]) { f.box(m + x - 0.32, m + x + 0.32, 0, 7.55, -0.02, 0.5, C.plaster); f.prism([[m + x - 0.4, 7.55], [m + x + 0.4, 7.55], [m + x + 0.4, 7.72], [m + x - 0.4, 7.72]], -0.02, 0.58, C.stone); f.box(m + x - 0.36, m + x + 0.36, 0, 0.45, 0, 0.55, C.foot); }
    for (const [a, z] of [[0, m - 3.56], [m - 2.84, m - 0.95], [m + 0.95, m + 2.39], [m + 3.11, L]]) f.box(a, z, 0, 0.45, -0.01, 0.05, C.foot);
    f.box(m - 0.36, m + 0.36, 3.62, 4.28, -0.01, 0.06, C.stone); f.box(m - 0.14, m + 0.14, 3.24, 3.52, 0, 0.2, C.dark); f.box(m + 1.6, m + 2.02, 1, 1.38, 0, 0.08, C.dark);
    for (const [x, y] of [[-1.9, 5.6], [1.95, 5.6], [-4.6, 5.6], [4.7, 5.6], [-1, 9.2], [0.9, 9.2], [-2.9, 8.9], [2.9, 8.9]]) anchor(f, m + x, y);
  }

  // ==== East gable: brick, with a pale coping, shoulders and a block on its point
  {
    const f = wall([E, -S], [E, S]), L = f.len, m = L / 2, sh = EAVE + 0.75, up = 0.35; f.wall([[0, 0], [L, 0], [L, sh], [L - 0.7, sh], [m, RIDGE + up], [0.7, sh], [0, sh]], [], C.brick);
    const back = wall([E - 0.45, S], [E - 0.45, -S]); back.face([[0, EAVE - 0.4], [L, EAVE - 0.4], [L, sh], [L - 0.7, sh], [m, RIDGE + up], [0.7, sh], [0, sh]], [], 0, C.brick);
    for (const s of [0, 1]) { const p: P2[] = [[0.7, sh - 0.05], [m, RIDGE + up - 0.05], [m, RIDGE + up + 0.12], [0.7, sh + 0.12]]; f.prism(s ? p.map(([x, y]): P2 => [L - x, y]).reverse() : p, -0.52, 0.07, C.stone); solidBox(f, s ? L - 0.75 : -0.07, s ? L + 0.07 : 0.75, sh - 0.05, sh + 0.12, -0.52, 0.07, C.stone); const e = s ? wall([E, S], [E - 0.45, S]) : wall([E - 0.45, -S], [E, -S]); e.wall(rect(0, 0.45, EAVE - 0.4, sh), [], C.brick); }
    solidBox(f, m - 0.42, m + 0.42, RIDGE - 0.2, RIDGE + 0.85, -0.5, 0.06, C.brick); solidBox(f, m - 0.5, m + 0.5, RIDGE + 0.85, RIDGE + 0.97, -0.58, 0.14, C.stone);
  }

  // ==== Bell tower of white boards, an arched sound hole on each side
  {
    const c = W + 1.45, h = 1.15, lo = 10.9, hi = 14.55, r: P2[] = [[c - h, -h], [c + h, -h], [c + h, h], [c - h, h]];
    r.forEach((p, i) => {
      const f = wall(p, r[(i + 1) % 4]), L = f.len, low = i === 1 ? 13 : 12.55, d = round(L / 2, 0.78, low, 14.05); cut(f, rect(0, L, lo, hi), [d], C.wood, 0.14); f.blind(d, C.dark, 0.14); for (let k = 0; k < 4; k++) if (12.7 + k * 0.3 > low) f.box(d.t - 0.37, d.t + 0.37, 12.72 + k * 0.3, 12.78 + k * 0.3, -0.13, -0.04, C.stone);
      for (let y = 12.15; y < hi - 0.2; y += 0.3) for (const [a, z] of y > d.y0 - 0.1 ? [[0.1, d.t - 0.5], [d.t + 0.5, L - 0.1]] : [[0.1, L - 0.1]]) f.box(a, z, y, y + 0.03, -0.01, 0.035, C.plaster);
      f.box(-0.05, 0.12, 11.85, hi, -0.02, 0.05, C.wood); f.box(L - 0.12, L + 0.05, 11.85, hi, -0.02, 0.05, C.wood); solidBox(f, -0.24, L + 0.24, hi - 0.02, hi + 0.14, -0.2, 0.24, C.wood);
    });
    const e = h + 0.3, w = 0.86, q = (k: number): P2[] => [[c - k, -k], [c + k, -k], [c + k, k], [c - k, k]], lower = q(e), y = (k: number) => hi + 0.14 + (e - k) * 1.5;
    lower.forEach((_, i) => { const n = (i + 1) % 4, m = q(w), side = [lower[i], lower[n], m[n], m[i]] as P2[]; sheet(side, (u, v) => y(Math.max(Math.abs(u - c), Math.abs(v))), C.slate); });
    tent(q(w), y(w) - 0.01, [c, 0, 18], C.slate); const [x, z] = at(c, 0); b.add(new T.CylinderGeometry(0.03, 0.04, 1.5, 6), C.dark, x, 18.6, z); b.add(new T.SphereGeometry(0.13, 8, 6), C.gold, x, 18.35, z);
    const v = wall([c - 0.4, 0], [c + 0.4, 0]); v.prism([[0.1, 19], [0.35, 18.95], [0.6, 19.05], [0.72, 19.3], [0.5, 19.2], [0.3, 19.2], [0.12, 19.3]], -0.03, 0.03, C.gold);
  }
}
