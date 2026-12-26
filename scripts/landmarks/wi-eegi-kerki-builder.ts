import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {opening, rect, solidBox, strokeLetters, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './wi-eegi-kerki-footprints.json';

/**
 * Wi Eegi Kerki, the Moravian church of Amsterdam Zuidoost, 2013: long blocks of pale grey brick without ornament. The parapet of the church hall climbs
 * towards the east and ends in a high strip with an open bell chamber in its corner; low wings stand before it on the south and north, and a
 * two-storey block with the entrance lies to the west. Walls are measured on panoramas of 2018 to 2022 laid flat, roofs on the national height
 * scan. The west end, on the square, is a glass front.
 *
 * Axes: `u` eastwards along the hall, `v` northwards; y = 0 is the grass round it, 2.35 m below Amsterdam level.
 */
const C = {brick: 'greyBrick', frame: 'frame', glass: 'glass', slats: 'bronze', coping: 'dark', panel: 'green', roof: 'ochre', bell: 'copper', sign: 'stone'} as const;
const A = 7.4, LOW = 3.95, FRONT = 4.25, X0 = 3, X1 = 19.4, HIGH0 = 9.95, TOP = 13.2, BACK = 12.8, E = 23.5, S = -6.5, N = 8.8;
/** Parapet of the hall, climbing eastwards from the two-storey block. */
const climb = (u: number) => A + (HIGH0 - A) * Math.max(0, u - X0) / (X1 - X0);

export function buildWiEegiKerki(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall, cut, pane, sheet, flat, plain} = hallKit(tools, source.anchorRD, [126714.607, 480779.937], -28.9, C.brick);
  const window = (f: Front, h: Hole, lights: number, transoms: number[] = []) => pane(f, h, {frame: C.frame, glass: C.glass, lights, transoms, bar: 0.09, depth: 0.16});
  /** Dark metal edge on a sloping or level parapet. */
  const edge = (f: Front, pts: P2[]) => { for (let i = 0; i < pts.length - 1; i++) { const [p, q] = [pts[i], pts[i + 1]]; f.prism([[p[0], p[1] - 0.02], [q[0], q[1] - 0.02], [q[0], q[1] + 0.07], [p[0], p[1] + 0.07]], -0.3, 0.04, C.coping); } };

  // ==== Two-storey block
  {
    const r: P2[] = [[-23.5, -3.8], [-8.5, -3.8], [-8.5, S], [-1.4, S], [X0, S], [X0, N], [5.3, N], [5.3, 12.8], [-8.5, 12.8], [-8.5, 10.1], [-23.5, 10.1]];
    const s = plain([-23.5, -3.8], [-8.5, -3.8], 0, A); strokeLetters(s, 'WI EEGI KERKI', 6.2, 5.55, 0.05, 0.55, C.sign, 5.6, 0.07, 0.04); edge(s, [[0, A], [s.len, A]]); edge(plain([-8.5, -3.8], [-8.5, S], 0, A), [[0, A], [2.7, A]]);
    // the glass entrance with a brick band and a small window above it
    const e = wall([-8.5, S], [-1.4, S]), g = opening(0.35, 6.75, 0.06, 4.15), up = opening(0.45, 2.35, 5.15, 6.15); cut(e, rect(0, e.len, 0, A), [g, up], C.brick, 0.3); pane(e, g, {frame: C.frame, glass: C.glass, lights: 6, transoms: [2.35], bar: 0.1, depth: 0.24}); window(e, up, 2); edge(e, [[0, A], [e.len, A]]);
    solidBox(e, -0.05, 6.95, 4.22, 4.44, -0.02, 1.7, C.frame); for (const t of [2.35, 4.6]) e.box(t - 0.05, t + 0.05, 0.1, 4.22, 0.02, 0.12, C.slats);
    const n = wall([5.3, 12.8], [-8.5, 12.8]), t = (u: number) => 5.3 - u, ws = [opening(t(-1.2), t(-4.5), 4.3, 5.75), opening(t(-4.68), t(-8), 4.3, 5.75), opening(t(-1.2), t(-4.5), 0.9, 2.4)]; cut(n, rect(0, n.len, 0, A), ws, C.brick, 0.2); ws.forEach(h => { window(n, h, 1); n.box(h.t + h.w / 2 - 0.98, h.t + h.w / 2 - 0.86, h.y0 + 0.05, h.y1 - 0.05, -0.15, -0.06, C.frame); }); edge(n, [[0, A], [n.len, A]]);
    edge(plain([5.3, N], [5.3, 12.8], LOW - 0.3, A), [[0, A], [4, A]]); edge(plain([-8.5, 12.8], [-8.5, 10.1], 0, A), [[0, A], [2.7, A]]);
    const w = wall([-8.5, 10.1], [-23.5, 10.1]), h = opening(0.35, 1.9, 4.6, 5.75); cut(w, rect(0, w.len, 0, A), [h], C.brick, 0.2); window(w, h, 2); edge(w, [[0, A], [w.len, A]]);
    // the west end on the square: brick at the corner, then a two-storey glass front with green panels and two pairs of doors
    const v = wall([-23.5, 10.1], [-23.5, -3.8]), y = (h: number) => 0.06 + (h - 0.75) * 1.03, big = opening(2.95, 13.62, 0.06, y(7.12)); cut(v, rect(0, v.len, 0, A), [big], C.brick, 0.25); v.blind(big, C.frame, 0.25); edge(v, [[0, A], [v.len, A]]);
    const fill = (a: number, z: number, lo: number, hi: number, c: string) => v.box(a, z, y(lo), y(hi), -0.26, -0.2, c);
    // left, right, foot of the upper glass (0: glass all the way down), foot of the green panel below (0: doors)
    for (const [a, z, up, low] of [[3.06, 3.93, 0, 0], [4.07, 5.43, 5.13, 0], [5.6, 6.13, 6.38, 3], [6.3, 6.52, 6.66, 0.8], [6.7, 7.65, 6.52, 2.7], [7.82, 8.58, 5.38, 3.2], [8.75, 9.58, 4.88, 0], [9.72, 11.03, 5.13, 0], [11.2, 11.7, 6.1, 2.45], [11.87, 13.17, 5.13, 2.9], [13.32, 13.53, 0, 1.85]]) {
      fill(a, z, 3.95, 4.3, C.panel); fill(a, z, up ? up + 0.05 : 4.47, 7.02, C.glass); if (up) fill(a, z, 4.47, up - 0.05, C.panel);
      if (low) { fill(a, z, low + 0.05, 3.76, C.panel); if (low > 1) fill(a, z, 0.82, low - 0.05, C.glass); }
    }
    for (const [a, z] of [[3.22, 4.07], [4.47, 5.33], [8.88, 9.73], [10.1, 10.95]]) fill(a, z, 1.12, 3.68, C.glass);
    flat(r, A - 0.28, 0.05, C.roof, C.roof, r.map((_, i) => i));
  }

  // ==== Hall with the climbing parapet and the high strip at its east end
  {
    const L = (u: number) => u + 1.4, s = wall([-1.4, S], [E, S]), bell: P2[] = [[L(20.75), 10.65], [L(22.95), 10.65], [L(22.95), 12.65], [L(21.05), 12.75]], prof: P2[] = [[L(X0), A], [L(X1), HIGH0], [L(20.1), TOP], [L(E), BACK]];
    s.face([[0, FRONT - 0.4], [s.len, FRONT - 0.4], ...[...prof].reverse(), [0, A]], [bell], 0, C.brick); s.rim(bell, -0.32, 0, C.slats, true); s.face(bell, [], -1.15, C.coping); s.rim(bell, -1.15, -0.32, C.coping, true); edge(s, [[0, A], ...prof]);
    // the bell in its chamber
    { const c = s.at(L(21.95), -0.62); b.add(new T.CylinderGeometry(0.16, 0.42, 0.62, 12), C.bell, c[0], 11.5, c[1]); b.add(new T.CylinderGeometry(0.42, 0.47, 0.1, 12), C.bell, c[0], 11.15, c[1]); s.box(L(21.1), L(22.9), 11.92, 12.06, -0.7, -0.54, C.frame); s.box(L(21.9), L(22), 11.75, 11.95, -0.66, -0.58, C.frame); }
    const e = wall([E, S], [E, N]), hole = opening(0.55, 1.55, 10.7, 12.4), slat = opening(13.55, 14.65, 10.7, 12.4); cut(e, rect(0, e.len, 0, BACK), [hole, slat], C.brick, 0.25); e.blind(hole, C.coping, 0.25); e.blind(slat, C.coping, 0.25); for (let k = 0; k < 5; k++) e.box(13.62 + k * 0.215, 13.72 + k * 0.215, 10.72, 12.38, -0.2, 0.02, C.slats); edge(e, [[0, BACK], [e.len, BACK]]);
    const n = wall([E, N], [X0, N]), q = (u: number) => E - u, top: P2[] = [[0, BACK], [q(20.1), TOP], [q(X1), HIGH0], [q(X0), A]], board: P2[] = [[0.12, 10.3], [3.75, 10.3], [3.3, 12.95], [0.12, 12.62]];
    n.face([[0, LOW - 0.4], [n.len, LOW - 0.4], ...[...top].reverse()], [board], 0, C.brick); n.rim(board, -0.12, 0, C.slats, true); n.face(board, [], -0.12, C.coping); for (let k = 0; k < 17; k++) { const t = 0.2 + k * 0.205, z = t > 3.3 ? 12.95 - (t - 3.3) * 5.9 : 12.6 + t * 0.1; if (z > 10.6) n.box(t, t + 0.1, 10.32, z - 0.05, -0.11, 0.03, C.slats); } edge(n, top);
    plain([E, N], [21.1, N], 0, LOW);
    // roofs: the hall's own slope, the glazed west face of the high strip and its top
    sheet([[X0, S + 0.28], [X1 + 0.1, S + 0.28], [X1 + 0.1, N - 0.28], [X0, N - 0.28]], u => climb(u) - 0.3, C.roof); sheet([[20.1, S + 0.08], [E - 0.08, S + 0.08], [E - 0.08, N - 0.08], [20.1, N - 0.08]], u => TOP - (u - 20.1) * (TOP - BACK) / (E - 20.1) - 0.04, C.roof);
    const g = wall([X1, N - 0.06], [X1, S + 0.06]), y0 = climb(X1) - 0.45, tilt = 0.7; g.quad([0, y0, 0], [g.len, y0, 0], [g.len, TOP - 0.05, -tilt], [0, TOP - 0.05, -tilt], C.brick);
    const lean = (t0: number, t1: number, h0: number, h1: number, c: 'glass' | 'frame', out: number) => { const o = (y: number) => -(y - y0) / (TOP - 0.05 - y0) * tilt + out; g.quad([t0, h0, o(h0)], [t1, h0, o(h0)], [t1, h1, o(h1)], [t0, h1, o(h1)], c); };
    lean(1.9, g.len - 2.2, 10.2, 12.6, C.frame, 0.05); for (let k = 0; k < 6; k++) { const w = (g.len - 4.4) / 6; lean(2.05 + k * w, 1.95 + (k + 1) * w, 10.3, 12.5, C.glass, 0.1); }
  }

  // ==== South wing: a long blind wall that turns away from the hall, glass towards the east
  {
    const r: P2[] = [[-1.4, S], [-1.4, -8.4], [E, -12.8], [E, S]], s = plain([-1.4, -8.4], [E, -12.8], 0, FRONT); edge(s, [[0, FRONT], [s.len, FRONT]]); edge(plain([-1.4, S], [-1.4, -8.4], 0, FRONT), [[0, FRONT], [1.9, FRONT]]);
    const e = wall([E, -12.8], [E, S]), g = opening(0.55, 6.05, 0.08, 3.1); cut(e, rect(0, e.len, 0, FRONT), [g], C.brick, 0.25); pane(e, g, {frame: C.frame, glass: C.glass, lights: 7, transoms: [2.45], bar: 0.1, depth: 0.2}); edge(e, [[0, FRONT], [e.len, FRONT]]);
    flat(r, FRONT - 0.28, 0.05, C.roof, C.roof, [0, 1, 2, 3]);
  }
  // ==== North wing
  {
    const e = wall([21.1, N], [21.1, 12.8]), a = opening(0.35, 3.45, 0.95, 2.3); cut(e, rect(0, e.len, 0, LOW), [a], C.brick, 0.2); window(e, a, 2); edge(e, [[0, LOW], [e.len, LOW]]);
    const n = wall([21.1, 12.8], [5.3, 12.8]), h = opening(4.6, 7.6, 0.95, 2.3); cut(n, rect(0, n.len, 0, LOW), [h], C.brick, 0.2); window(n, h, 2); edge(n, [[0, LOW], [n.len, LOW]]);
    flat([[5.3, N], [21.1, N], [21.1, 12.8], [5.3, 12.8]], LOW - 0.28, 0.05, C.roof, C.roof, [0, 1, 2, 3]);
  }
}
