import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {opening, rect, solidBox, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './witte-kerk-holysloot-footprints.json';

/**
 * The white church of Holysloot: a small plastered hall on a grey foot with pointed windows, a square white tower with a slate spire half inside its
 * west end, and a low vestry with the entrance porch against the east gable. North and east sides are measured on panoramas of 2019 and
 * 2021 laid flat, plan on the register, roofs and tower on the national height scan. The south side faces the churchyard and no street; it
 * repeats the three windows of the north side. The tower has the same sound hole on the two sides that show, so all four have it.
 *
 * Axes: `u` eastwards along the church, `v` northwards; y = 0 is the grass north of it, 0.35 m below Amsterdam level.
 */
const C = {plaster: 'concrete', foot: 'greyBrick', white: 'pink', glass: 'glass', lead: 'frame', tile: 'slate', slate: 'copper', stone: 'stone', door: 'bronze', dark: 'dark', gold: 'ochre'} as const;
const W = -7.6, E = 4.25, S = 4.4, RIDGE = 9.1, K = 0.7, EAVE = RIDGE - K * S;
const pointed = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1, rise: w * 0.95, pointed: true, seg: 7});

export function buildWitteKerkHolysloot(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall, cut, pane, sheet, tent, plain} = hallKit(tools, source.anchorRD, [130334.734, 491753.801], 6.96, C.plaster);
  const foot = (f: Front, a = 0, z = f.len, y = 1.1) => f.box(a, z, 0, y, -0.02, 0.05, C.foot);

  // ==== Hall
  for (const s of [-1, 1]) {
    const f = s < 0 ? wall([W, -S], [E, -S]) : wall([E, S], [W, S]), t = (u: number) => (s < 0 ? u - W : E - u), wins = [1.65, -1.65, -4.95].map(u => pointed(t(u), 1, 2.95, 5.45));
    cut(f, rect(0, f.len, 0, EAVE), wins, C.plaster, 0.2); foot(f);
    for (const h of wins) { pane(f, h, {frame: C.lead, glass: C.glass, lights: 4, transoms: [3.4, 3.85, 4.3, 4.75], bar: 0.035, depth: 0.12}); f.box(h.t - 0.68, h.t + 0.68, 2.8, 2.94, -0.02, 0.1, C.foot); }
    solidBox(f, 0, f.len, EAVE - 0.16, EAVE - 0.02, -0.1, 0.2, C.dark); f.box(f.len - 0.16, f.len - 0.06, 0.1, EAVE - 0.15, 0.02, 0.12, C.dark); f.box(0.06, 0.16, 0.1, EAVE - 0.15, 0.02, 0.12, C.dark);
    sheet([[W - 0.05, 0], [E + 0.05, 0], [E + 0.05, s * (S + 0.28)], [W - 0.05, s * (S + 0.28)]], (_u, v) => RIDGE - K * Math.abs(v), C.tile);
  }
  for (const e of [W, E]) {
    const f = e === W ? wall([W, S], [W, -S]) : wall([E, -S], [E, S]), L = f.len, m = L / 2; f.wall([[0, 0], [L, 0], [L, EAVE - 0.05], [m, RIDGE - 0.05], [0, EAVE - 0.05]], [], C.plaster); foot(f);
    for (const s of [0, 1]) { const p: P2[] = [[-0.25, EAVE - 0.3], [m, RIDGE - 0.12], [m, RIDGE + 0.05], [-0.25, EAVE - 0.13]]; f.prism(s ? p.map(([x, y]): P2 => [L - x, y]).reverse() : p, -0.05, 0.09, C.white); }
  }
  { const f = wall([E - 0.62, -0.28], [E - 0.06, -0.28]); solidBox(f, 0, 0.56, RIDGE - 0.35, RIDGE + 0.55, -0.56, 0, C.plaster); solidBox(f, -0.05, 0.61, RIDGE + 0.55, RIDGE + 0.65, -0.61, 0.05, C.stone); }

  // ==== Tower
  {
    const u0 = -7.98, u1 = -5.4, v0 = -1.4, v1 = 1.18, top = 12.9, r: P2[] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], c: P2 = [(u0 + u1) / 2, (v0 + v1) / 2];
    r.forEach((p, i) => {
      const f = wall(p, r[(i + 1) % 4]), L = f.len, h = pointed(L / 2, 1.05, 9.35, 11.05); cut(f, rect(0, L, i === 3 ? 0 : 6.6, top), [h], C.plaster, 0.18); f.blind(h, C.dark, 0.18); if (i === 3) foot(f);
      for (let k = 0; k < 4; k++) f.box(h.t - 0.5, h.t + 0.5, 9.42 + k * 0.32, 9.52 + k * 0.32, -0.17, -0.03, C.lead); f.box(h.t - 0.62, h.t + 0.62, 9.22, 9.34, -0.02, 0.08, C.foot);
      f.box(-0.05, L + 0.05, 11.42, 11.52, -0.02, 0.06, C.white); solidBox(f, -0.16, L + 0.16, top - 0.14, top + 0.06, -0.2, 0.16, C.white); f.box(L / 2 - 0.05, L / 2 + 0.05, 11.75, 12.3, -0.01, 0.05, C.dark);
    });
    for (const [p, q] of [[[W + 0.02, v0], [u0, v0]], [[u0, v1], [W + 0.02, v1]]] as [P2, P2][]) foot(plain(...(p[0] > q[0] ? [q, p] : [p, q]) as [P2, P2], 0, 6.62));
    const ring = (k: number): P2[] => [[c[0] - k, c[1] - k], [c[0] + k, c[1] - k], [c[0] + k, c[1] + k], [c[0] - k, c[1] + k]], e = 1.5, m = 0.8, y = (k: number) => top + 0.06 + (e - k) * 1.05, a = ring(e), z = ring(m);
    a.forEach((_, i) => { const n = (i + 1) % 4; sheet([a[i], a[n], z[n], z[i]], (u, v) => y(Math.max(Math.abs(u - c[0]), Math.abs(v - c[1]))), C.slate); }); tent(z, y(m) - 0.01, [...c, 16.5], C.slate);
    const [x, w] = at(...c); b.add(new T.CylinderGeometry(0.03, 0.04, 1.7, 6), C.dark, x, 17.2, w); b.add(new T.SphereGeometry(0.12, 8, 6), C.gold, x, 16.85, w); const v = wall([c[0] - 0.4, c[1]], [c[0] + 0.4, c[1]]); v.prism([[0.08, 17.75], [0.4, 17.65], [0.72, 17.8], [0.72, 17.95], [0.4, 17.85], [0.08, 18]], -0.03, 0.03, C.gold);
  }

  // ==== Vestry and porch: one roof plane north runs on over the porch
  {
    const U = 8, P = 7.3, N = 2.2, Q = 3.8, R = 5.25, k = 0.55, y = (_u: number, v: number) => R - k * Math.abs(v), sv = -2.3;
    foot(plain([E, sv], [U, sv], 0, y(0, sv)), 0, U - E, 0.55);
    const g = wall([U, sv], [U, N]), sm = opening(1.55, 1.95, 1.85, 2.2); cut(g, [[0, 0], [g.len, 0], [g.len, y(0, N)], [-sv, R], [0, y(0, sv)]], [sm], C.plaster, 0.14); g.blind(sm, C.dark, 0.14); foot(g, 0, g.len, 0.55);
    for (const e of [0, 1]) { const x0 = e ? g.len + 0.2 : -0.2, h = e ? N + 0.2 : 2.5, p: P2[] = [[x0, R - k * h - 0.14], [-sv, R - 0.14], [-sv, R + 0.04], [x0, R - k * h + 0.04]]; g.prism(e ? [...p].reverse() : p, -0.04, 0.1, C.white); }
    foot(plain([U, N], [P, N], 0, y(0, N)), 0, U - P, 0.55); const o = wall([P, N], [P, Q]); o.wall([[0, 0], [o.len, 0], [o.len, y(0, Q)], [0, y(0, N)]], [], C.plaster); foot(o, 0, o.len, 0.55);
    const n = wall([P, Q], [E, Q]), d = opening(1.85, 2.65, 0.6, 2.7); cut(n, rect(0, n.len, 0, y(0, Q)), [d], C.plaster, 0.18); n.blind(d, C.door, 0.18); n.box(d.t - 0.28, d.t + 0.28, 1.6, 2.5, -0.18, -0.13, C.dark); foot(n, 0, d.t - 0.42, 0.55); foot(n, d.t + 0.42, n.len, 0.55); solidBox(n, d.t - 0.6, d.t + 0.6, 0, 0.57, -0.17, 0.35, C.stone);
    n.box(1.2, 1.5, 1.5, 1.95, 0, 0.07, C.dark); n.box(2.95, 3, 1.4, 1.75, 0, 0.09, C.dark); n.box(1.28, 1.4, 2.35, 2.6, 0, 0.16, C.dark);
    sheet([[E, 0], [U + 0.12, 0], [U + 0.12, sv - 0.2], [E, sv - 0.2]], y, C.tile); sheet([[E, 0], [E, Q + 0.2], [P + 0.12, Q + 0.2], [P + 0.12, N + 0.2], [U + 0.12, N + 0.2], [U + 0.12, 0]], y, C.tile);
  }
}
