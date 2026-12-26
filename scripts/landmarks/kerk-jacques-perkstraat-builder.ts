import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {hallKit} from './plain-hall-kit';
import {opening, rect, solidBox, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './kerk-jacques-perkstraat-footprints.json';

/**
 * Jacques Perkstraat 1, Geuzenveld (1972): the church Gunung Batu, a square hall of pale yellow brick under a tent roof with a cross, a flat link
 * with the entrance, and two small pavilions with tent roofs of their own. West side and north side are measured on panoramas of March 2021 laid flat, the
 * south side on one of April 2022, the roofs on the national height scan. The east side stands in the trees and is on no photo: its narrow
 * windows repeat the west side.
 *
 * Axes: `u` east by south, `v` north by east; y = 0 is the pavement, 0.6 m below Amsterdam level.
 */
const C = {brick: 'brick', foot: 'greyBrick', board: 'concrete', white: 'white', glass: 'glass', frost: 'blue', dark: 'dark', tile: 'slate', flat: 'pink', door: 'bronze', metal: 'ochre'} as const;

export function buildGunungBatu(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall, cut, pane, tent, flat, plain} = hallKit(tools, source.anchorRD, source.anchorRD as P2, 9.7, C.brick);
  /** Dark brick foot of a wall, a little in front of it, broken off at doors. */
  const foot = (f: Front, spans: P2[] = [[0, f.len]], top = 0.74) => spans.forEach(([a, z]) => f.box(a, z, 0, top, -0.03, 0.045, C.foot));
  /** Narrow window from the foot to the eaves: black glass, frosted panes, a white panel between. */
  const slit = (f: Front, h: Hole) => {
    pane(f, {...h, y0: 2.78}, {frame: C.dark, glass: C.glass, lights: 1, bar: 0.03}); pane(f, {...h, y0: 1.5, y1: 2.78}, {frame: C.white, glass: C.frost, lights: 1, bar: 0.03}); f.box(h.t - h.w / 2 + 0.01, h.t + h.w / 2 - 0.01, 1.14, 1.5, -0.16, -0.05, C.white); pane(f, {...h, y0: 0.8, y1: 1.14}, {frame: C.white, glass: C.frost, lights: 1, bar: 0.03});
  };
  const slits = (ts: number[]) => ts.map(t => opening(t - 0.17, t + 0.17, 0.8, 3.78));

  // ==== Church hall
  const N = 13.8, S = 3.3, W = -4.4, E = 6.5, EAVE = 4.36, WALL = 4.29;
  {
    const f = wall([W, N], [W, S]), hs = slits([2.25, 3.3, 4.35, 5.42, 6.5, 7.55, 8.6]), d = opening(9.35, 10.4, 0.42, 2.6); cut(f, rect(0, f.len, 0, WALL), [...hs, d]); hs.forEach(h => slit(f, h)); f.blind(d, C.door, 0.12); f.box(9.5, 9.54, 1.4, 1.6, -0.13, -0.04, C.white); foot(f, [[0, 9.35], [10.4, f.len]]); solidBox(f, 9.2, 10.5, 0, 0.4, -0.12, 1, C.metal);
    const g = wall([E, N], [W, N]), ws = slits([8.9, 9.6, 10.3]), grid = opening(2.75, 3.75, 1.9, 3.45); cut(g, rect(0, g.len, 0, WALL), [...ws, grid]); ws.forEach(h => slit(g, h)); pane(g, grid, {frame: C.white, glass: C.glass, lights: 5, transoms: [2.3, 2.7, 3.1], bar: 0.05}); foot(g); g.box(8.2, 8.29, 0, 4.2, 0.05, 0.14, C.metal);
    const e = wall([E, S], [E, N]), hh = slits([1.9, 2.95, 4, 5.08, 6.15, 7.2, 8.25]); cut(e, rect(0, e.len, 0, WALL), hh); hh.forEach(h => slit(e, h)); foot(e); plain([W, S], [E, S], 2.9, WALL);
    const o = 0.14, r: P2[] = [[W - o, S - o], [E + o, S - o], [E + o, N + o], [W - o, N + o]], c: P2 = [(W + E) / 2, (S + N) / 2]; flat([[W, S], [E, S], [E, N], [W, N]], EAVE, 0.45, C.board, C.flat, [], o); tent(r.map(([u, v]) => [u - Math.sign(u - c[0]) * 0.2, v - Math.sign(v - c[1]) * 0.2]), EAVE - 0.02, [...c, 9.6], C.tile);
    const g0 = at(...c); b.add(new T.BoxGeometry(0.13, 2, 0.13), C.dark, g0[0], 10.4, g0[1]); const q = wall([c[0], c[1] + 1], [c[0], c[1] - 1]); q.box(0.62, 1.38, 10.72, 10.86, -0.06, 0.06, C.dark);
  }

  // ==== Flat link with the entrance between glass panels
  {
    const f = wall([-2.3, -4.3], [3.8, -4.3]), left = opening(0.35, 3.1, 0.5, 2.62), door = opening(3.35, 4.85, 0.06, 2.62), right = opening(4.95, 5.85, 0.5, 2.62); cut(f, rect(0, f.len, 0, 3.1), [left, door, right]); pane(f, left, {frame: C.white, glass: C.glass, lights: 5, transoms: [1.15, 1.3], bar: 0.11}); pane(f, right, {frame: C.white, glass: C.glass, lights: 2, transoms: [1.15, 1.3], bar: 0.11}); f.blind(door, C.door, 0.12); f.box(4.08, 4.12, 0.1, 2.6, -0.13, -0.06, C.dark); f.box(4.2, 4.24, 1.2, 1.4, -0.13, -0.03, C.white); foot(f, [[0, 3.35], [4.85, f.len]], 0.4);
    const w = plain([W, S], [W, 1.1], 0, 3.1, C.foot); w.box(0.3, 0.38, 0, 2.7, 0.03, 0.1, C.metal); const e = wall([E, 0], [E, S]), h = opening(0.8, 2.6, 0.9, 2.62); cut(e, rect(0, e.len, 0, 3.1), [h]); pane(e, h, {frame: C.white, glass: C.glass, lights: 3, bar: 0.09}); foot(e);
    flat([[-4.4, 1.1], [-2.2, 1.1], [-2.2, -4.3], [3.8, -4.3], [3.8, -0.1], [6.5, -0.1], [6.5, 3.3], [-4.4, 3.3]], 3.17, 0.37, C.board, C.flat, [0, 1, 3, 4, 6]);
  }

  // ==== The two pavilions
  {
    const w0 = -6.6, w1 = -2.2, s = -3.3, n = 1.1, y = 3.81, top = 3.88, tall = (t: number) => opening(t - 0.27, t + 0.27, 0.85, 3.3);
    const lit = (f: Front, h: Hole) => { pane(f, {...h, y0: 1.75}, {frame: C.white, glass: C.glass, lights: 1, bar: 0.07}); f.box(h.t - h.w / 2 + 0.01, h.t + h.w / 2 - 0.01, h.y0, 1.75, -0.16, -0.05, C.white); };
    const f = wall([w0, n], [w0, s]), a = tall(3.35); cut(f, rect(0, f.len, 0, y), [a]); lit(f, a); foot(f); const g = wall([-4.4, n], [w0, n]), h = opening(0.3, 1.75, 0.85, 3.3); cut(g, rect(0, g.len, 0, y), [h]); pane(g, {...h, y0: 1.75}, {frame: C.white, glass: C.glass, lights: 2, bar: 0.07}); g.box(0.31, 1.74, 0.85, 1.75, -0.16, -0.05, C.white); foot(g); plain([w0, s], [w1, s], 0, y); plain([w1, s], [w1, n], 2.7, y); plain([w1, n], [-4.4, n], 2.7, y);
    const roof = (p: P2, q: P2, apex: number) => { const r: P2[] = [p, [q[0], p[1]], q, [p[0], q[1]]]; flat(r, top, 0.43, C.board, C.flat); tent(r, top - 0.02, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, apex], C.tile); };
    roof([w0, s], [w1, n], 5.25);
    const e0 = 3.8, e1 = 9.3, z = -6, m = -0.1, k = wall([e0, -4.3], [e0, z]), kh = tall(0.6); cut(k, rect(0, k.len, 0, y), [kh]); lit(k, kh); foot(k); const l = wall([e0, z], [e1, z]), lh = tall(4.75); cut(l, rect(0, l.len, 0, y), [lh]); lit(l, lh); foot(l); const j = wall([e1, z], [e1, m]), jh = [tall(1), tall(4.9)]; cut(j, rect(0, j.len, 0, y), jh); jh.forEach(q => lit(j, q)); foot(j); const i = wall([e1, m], [6.5, m]); i.wall(rect(0, i.len, 0, y), [], C.brick); foot(i); plain([6.5, m], [e0, m], 2.7, y); plain([e0, m], [e0, -4.3], 2.7, y); roof([e0, z], [e1, m], 5.75);
  }

  // ==== Yard wall and shed of dark brick, chimney, and the bell under its sloping beam
  {
    const r: P2[] = [[-4.4, -9.9], [-2.3, -9.9], [-2.3, -4.3], [-2.3, -3.3], [-4.4, -3.3]]; plain(r[0], r[1], 0, 2.25, C.foot); plain(r[1], r[2], 0, 2.25, C.foot); plain(r[2], r[3], 0, 2.25, C.foot); plain(r[4], r[0], 0, 2.25, C.foot); flat(r, 2.32, 0.1, C.metal, C.flat, [2, 3], 0.05);
    const c = wall([-3, -3.9], [-2.25, -3.9]); c.prism(rect(0, 0.75, 2.2, 4.75), -0.5, 0.35, C.foot); c.box(-0.05, 0.8, 4.35, 4.45, -0.55, 0.4, C.metal);
    const f = wall([-0.4, -4.1], [1.6, -4.1]); f.prism([[0.8, 3.1], [0.95, 3.1], [0.62, 4.3], [0.47, 4.3]], -0.1, 0.05, C.dark); f.prism([[0.1, 4.05], [1.4, 4.4], [1.4, 4.55], [0.1, 4.2]], -0.12, 0.07, C.dark); f.put(new T.CylinderGeometry(0.1, 0.24, 0.38, 12).translate(0.98, 4.02, 0), C.metal);
  }
}
