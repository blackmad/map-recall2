import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {opening, rect, solidBox, type Front, type P2} from './masonry-front-kit';
import {hallKit, type P3} from './plain-hall-kit';
import source from './de-bron-geuzenveld-footprints.json';

/**
 * De Bron, Willem Kloosstraat 1 (1967): a brick hall of seven sides under a low tent roof, two tall ribbed windows on its north corners, and an L of
 * low wings behind. Measured on panoramas of 2020 to 2025 laid flat; roofs on the national height scan. The banner on the south wall is left out.
 *
 * Axes: `v` runs 15.4 degrees east of north; y = 0 is the pavement, 0.6 m below Amsterdam level.
 */
const C = {brick: 'brick', edge: 'concrete', paint: 'stone', white: 'white', dark: 'dark', glass: 'glass', wood: 'bronze', tent: 'slate', low: 'pink', pipe: 'ochre', board: 'blue', lath: 'gold'} as const;
const TOP = 8.65, LOW = 3.5;

export function buildDeBronGeuzenveld(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall, tri, cut, pane, tent, flat, plain} = hallKit(tools, source.anchorRD, [116559.364, 487663.921], 15.4, C.brick);
  const pipe = (f: Front, t: number, y: number) => { f.box(t - 0.06, t + 0.06, 0, y - 0.25, 0.04, 0.16, C.pipe); f.box(t - 0.17, t + 0.17, y - 0.3, y, 0.02, 0.24, C.pipe); };
  const rail = (f: Front, a: number, z: number, y = 0.66) => { f.box(a, z, y, y + 0.06, 0.08, 0.14, C.pipe); for (let t = a + 0.3; t < z; t += 1.7) f.box(t, t + 0.06, y - 0.03, y + 0.09, -0.01, 0.1, C.pipe); };

  // ==== Church hall
  {
    const NW: P2 = [-3.1, 11.9], W: P2 = [-4.7, 4], SW: P2 = [-3.1, -3.9], S: P2 = [9.8, -3.9], SE: P2 = [13.8, -2.7], NE: P2 = [13.7, 10.8], N: P2 = [9.6, 12.1], Y = TOP - 0.08;
    const n = wall(N, NW), door = opening(1.6, 3.15, 0.06, 2.12); cut(n, rect(0, n.len, 0, Y), [door]); n.blind(door, C.white, 0.1); n.box(2.36, 2.39, 0.08, 2.1, -0.11, -0.05, C.dark); solidBox(n, 1.3, 4.6, 0, 0.05, -0.05, 1.1, C.edge); n.box(0.5, 1.55, 2.5, 2.66, -0.01, 0.05, C.board); rail(n, 5, 12.1); pipe(n, 12.4, TOP - 0.4);
    const tall = (f: Front, t0: number) => {
      const z = t0 + 3.1, w = opening(t0, z, 3.1, 7.9); cut(f, rect(0, f.len, 0, Y), [w], C.brick, 0.34); pane(f, w, {frame: C.edge, glass: C.glass, lights: 1, transoms: [3.9, 4.75, 5.6, 6.45, 7.25], depth: 0.28, bar: 0.05, rail: false}); for (let k = 0; k <= 5; k++) { const t = t0 + 0.07 + k * 0.592; f.box(t - 0.07, t + 0.07, 3.1, 7.9, -0.26, 0.03, C.edge); } solidBox(f, t0 - 0.06, z + 0.06, 2.7, 3.05, -0.1, 0.07, C.edge);
    };
    const ne = wall(NE, N); tall(ne, 0.55); const nw = wall(NW, W); tall(nw, 0.72); rail(nw, 0.4, 4); nw.box(2.95, 3.8, 0.95, 1.2, -0.01, 0.03, C.edge);
    // bell on a bracket over the entrance
    nw.box(5.1, 5.75, 6.55, 6.62, 0.02, 0.09, C.dark); nw.box(5.52, 5.58, 6.0, 6.6, 0.12, 0.18, C.dark); nw.box(5.5, 5.6, 6.52, 6.62, -0.02, 0.4, C.dark); nw.put(new T.CylinderGeometry(0.07, 0.2, 0.3, 12).translate(5.55, 6.25, 0.32), C.pipe);
    plain(W, SW, 2.6, Y); plain(SW, S, 0, Y); const trellis = (f: Front, t: number) => { for (const a of [t, t + 1.25]) f.box(a, a + 0.07, 0.1, 2.05, 0.04, 0.1, C.lath); for (const y of [0.1, 1.98]) f.box(t, t + 1.32, y, y + 0.07, 0.04, 0.1, C.lath); for (let k = 1; k < 5; k++) f.box(t + 0.07, t + 1.25, 0.1 + k * 0.38, 0.12 + k * 0.38, 0.05, 0.07, C.lath); };
    const se = plain(S, SE, 0, Y); trellis(se, 1); trellis(se, 2.65); const e = plain(SE, NE, 0, Y); trellis(e, 3.4); trellis(e, 7.8); pipe(e, 0.3, TOP - 0.4); pipe(e, e.len - 0.3, TOP - 0.4);
    const r = [SW, S, SE, NE, N, NW, W]; flat(r, TOP, 0.45, C.edge, C.tent, [], 0.1); const c: P2 = [5.7, 3.9]; tent(r.map(([u, v]) => [u + (c[0] - u) * 0.02, v + (c[1] - v) * 0.02]), TOP - 0.03, [...c, 10.95], C.tent);
    const g = at(...c); b.add(new T.CylinderGeometry(0.035, 0.05, 1.8, 6), C.dark, g[0], 11.7, g[1]); const q = wall([c[0] - 1, c[1]], [c[0] + 1, c[1]]); q.prism([[0.75, 12.15], [1.2, 12.1], [1.35, 12.3], [1.05, 12.32], [0.8, 12.45]], -0.02, 0.02, C.dark);
  }

  // ==== Low wings under one hipped roof
  {
    const A: P2 = [-17, 6.5], B: P2 = [-17, -12.6], D: P2 = [9.9, -12.4], E: P2 = [9.9, -5.7], Y = LOW - 0.03;
    const n = wall([-10.3, 6.5], A); n.wall(rect(0, n.len, 0, Y), [], C.brick); rail(n, 0.8, 6.1); pipe(n, 0.2, LOW - 0.1); pipe(n, 6.4, LOW - 0.1); plain([-10.3, 4.8], [-10.3, 6.5], 0, Y);
    const g = wall([-4.55, 4.8], [-10.3, 4.8]), hs = [[0.1, 1.9], [1.98, 3.78], [3.86, 5.65]].map(([q, z]) => opening(q, z, 0.18, 2.95)); cut(g, rect(0, g.len, 0, Y), hs, C.wood, 0.12); hs.forEach((h, k) => pane(g, h, {frame: C.wood, glass: C.glass, lights: k === 1 ? 2 : 1, transoms: [0.62, 2.45], bar: 0.09, depth: 0.09})); g.box(2.84, 2.88, 1.05, 1.45, -0.08, 0.05, C.white); solidBox(g, -0.1, g.len, 0, 0.12, -0.25, 1.65, C.edge);
    const w = plain(A, B, 0, Y); rail(w, 0.5, 18.4); pipe(w, 0.3, LOW - 0.1); pipe(w, w.len - 0.3, LOW - 0.1); for (const t of [1.2, 5.2, 10, 15]) w.box(t, t + 0.3, 2.62, 2.74, -0.01, 0.12, C.pipe);
    const s = wall(B, D), small = [7.6, 8.85, 10.05, 12.45, 13.65, 14.85].map(t => opening(t, t + 0.55, 1.25, 1.95)), old = [0.5, 2.95].map(t => opening(t, t + 1.05, 0.5, 1.6)), wide = [17.75, 20.05, 22.35, 24.65].map(t => opening(t, t + 1.9, 1.2, 2.85)); cut(s, rect(0, s.len, 0, Y), [...small, ...old, ...wide], C.paint); small.forEach(h => pane(s, h, {frame: C.white, glass: C.glass, lights: 1})); old.forEach(h => s.blind(h, C.wood, 0.06)); wide.forEach(h => { pane(s, h, {frame: C.white, glass: C.glass, lights: 3, transoms: [2.5], bar: 0.09}); s.box(h.t - 1, h.t + 1, 1.08, 1.2, -0.04, 0.07, C.paint); });
    const e = plain(D, E, 0, Y); pipe(e, 0.3, LOW - 0.1); pipe(e, 6.2, LOW - 0.1); const p = wall([8.7, -5.7], [8.7, -3.95]), ph = opening(0.12, 1.63, 0.05, 2.9); cut(p, rect(0, p.len, 0, Y), [ph], C.brick, 0.1); pane(p, ph, {frame: C.white, glass: C.glass, lights: 2, transoms: [2.3], bar: 0.1, depth: 0.07}); plain(E, [8.7, -5.7], 0, Y);
    const F: P2 = [-3.6, -3.2], G: P2 = [-3.6, 6.5], H: P2 = [9.9, -3.7]; for (const [a, z] of [[A, B], [B, D], [D, H]] as [P2, P2][]) { const f = wall(a, z); solidBox(f, -0.11, f.len + 0.11, LOW - 0.45, LOW, -0.25, 0.12, C.edge); } const f = wall([-4.6, 6.5], A); solidBox(f, 0.12, f.len + 0.11, LOW - 0.45, LOW, -0.25, 0.12, C.paint);
    const up = (p: P2, y = LOW - 0.03): P3 => [p[0], p[1], y], R1: P3 = [-13.2, 2.6, 4.13], R2: P3 = [-13.2, -8.9, 4.13], R3: P3 = [6.3, -8.9, 4.13], face = (k: P3[], c: string) => { for (let i = 1; i < k.length - 1; i++) tri([k[0], k[i], k[i + 1]], c as never); };
    face([up(A), up(B), R2, R1], C.low); face([up(B), up(D), R3, R2], C.tent); face([up(D), up(H), R3], C.tent); face([up(H), up(F), R2, R3], C.tent); face([up(F), up(G), R1, R2], C.low); face([up(G), up(A), R1], C.low); face([up(A), up(G), up(F), up(B)], C.low); face([up(B), up(F), up(H), up(D)], C.low);
    const c = wall([-10.1, -9.3], [-9.1, -9.3]); c.prism(rect(0, 1, 3.4, 5.9), -0.6, 0, C.brick); c.box(-0.04, 1.04, 5.9, 5.97, -0.64, 0.04, C.edge); const l = wall([-9.3, -2.9], [-7.6, -2.9]); l.prism(rect(0, 1.7, 3.5, 4.35), -3.5, 0, C.white); l.prism([[0.1, 4.35], [1.6, 4.35], [0.85, 4.75]], -3.4, -0.1, C.glass);
  }
}
