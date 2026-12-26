import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deepFoot, turned} from './flat-block-kit';
import {deck, opening, rect, solidBox, type Front, type P2, type P3} from './masonry-front-kit';
import source from './el-hijra-mosque-footprints.json';

/**
 * El Hijra mosque, built in 1956 as the church De Olijftak: a six-sided brick hall whose roof line climbs to its middle, with tall windows behind
 * concrete fins at the four corners and a green copper bell frame on the ridge. Beside it stands the many-sided hall rebuilt since 2021, a ring of
 * concrete columns with wooden slats over a band of glass, and a low wing with a square brick turret. Measured on panoramas of June 2025 laid flat,
 * plan on the register, the brick hall on the national height scan; the round hall is younger than that scan and comes from the photographs.
 * The south-eastern faces of the brick hall, behind trees today, come from bare-tree photographs of February 2020: a brick parapet, cream frames.
 *
 * Axes: east and north from the middle of the register outline; y = 0 is the pavement (0.6 m below NAP).
 */
const C = {brick: 'brick', wing: 'greyBrick', stone: 'stone', white: 'white', glass: 'glass', dark: 'dark', roof: 'slate', wood: 'pink', copper: 'copper', back: 'concrete', gold: 'ochre'} as const;
const LOW = 10.9, HIGH = 12.95;

export function buildElHijraMosque(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall, sheet} = turned(deepFoot(tools), source.anchorRD, source.anchorRD as [number, number], 0);
  const between = (p: P2, q: P2, k: number): P2 => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];

  // ==== Brick hall: six sides, the roof line climbing from both ends to the bend in the long sides
  const S: P2 = [-18.95, -7.06], M: P2 = [-8.18, -2.08], E: P2 = [-1.5, 8.15], N: P2 = [-7.3, 14.65], K: P2 = [-18.24, 9.59], W: P2 = [-24.87, -0.5];
  /** A long side; the corner with the fins lies at its start or its end. */
  const long = (p: P2, q: P2, atEnd: boolean, sill = 0.12) => {
    const f = wall(p, q), L = f.len, t = (x: number) => atEnd ? x : L - x, y = (x: number) => HIGH + (LOW - HIGH) * x / L, box = (x0: number, x1: number): [number, number] => atEnd ? [x0, x1] : [L - x1, L - x0];
    const [g0, g1] = box(0.35, 11.6), [w0, w1] = box(7.7, 11.45), low = opening(g0, g1, sill, 3.15), tall: P2[] = [[w0, 3.9], [w1, 3.9], [w1, y(t(w1)) - 0.9], [w0, y(t(w0)) - 0.9]];
    const top = atEnd ? [[L, LOW], [0, HIGH]] : [[L, HIGH], [0, LOW]]; f.face([[0, 0], [L, 0], ...top as P2[]], [[[g0, sill], [g1, sill], [g1, 3.15], [g0, 3.15]], tall], 0, C.brick);
    f.rim(rect(g0, g1, sill, 3.15), -0.35, 0, C.stone, true); f.rim(tall, -0.45, 0, C.stone, true); f.glaze(low, {frame: sill > 1 ? C.white : C.dark, glass: C.glass, depth: 0.35, lights: 9, transoms: sill > 1 ? [1.2] : [0.95, 2.05], bar: 0.08, rail: true}); f.face(tall, [], -0.45, C.glass);
    for (const x of [3.2, 6, 8.85]) f.box(t(x) - 0.2, t(x) + 0.2, sill, 3.15, -0.34, -0.03, C.stone); f.box(g0 - 0.1, g1 + 0.1, 3.15, 3.42, -0.02, 0.07, C.stone);
    for (let k = 0; k < 8; k++) { const x = w0 + (k + 0.5) * (w1 - w0) / 8; f.box(x - 0.1, x + 0.1, 3.9, y(t(x)) - 0.93, -0.44, 0.02, C.stone); }
    f.prism([[w0 - 0.16, 3.74], [w1 + 0.16, 3.74], [w1 + 0.16, 3.9], [w0 - 0.16, 3.9]], -0.02, 0.08, C.stone); for (const x of [w0 - 0.08, w1 + 0.08]) f.box(x - 0.08, x + 0.08, 3.9, y(t(x)) - 0.9, -0.02, 0.08, C.stone);
    const e: P2[] = atEnd ? [[-0.02, HIGH], [L + 0.02, LOW]] : [[-0.02, LOW], [L + 0.02, HIGH]]; f.prism([[e[0][0], e[0][1] - 0.14], [e[1][0], e[1][1] - 0.14], [e[1][0], e[1][1] + 0.08], [e[0][0], e[0][1] + 0.08]], -0.2, 0.06, C.copper);
  };
  long(S, M, false, 1.12); long(M, E, true, 1.12); long(N, K, false); long(K, W, true);
  const ne = wall(E, N), door = opening(3.4, 5.25, 0.08, 2.5), win = opening(1.55, 2.6, 1.35, 2.5); ne.wall(rect(0, ne.len, 0, LOW), [door, win], C.brick, 0, 0.16);
  ne.glaze(door, {frame: C.dark, glass: C.glass, depth: 0.14, lights: 2, transoms: [1.25], bar: 0.16, rail: true}); ne.glaze(win, {frame: C.dark, glass: C.glass, depth: 0.14, lights: 1, bar: 0.09, rail: true}); ne.box(1.49, 2.66, 1.24, 1.41, -0.05, 0.07, C.stone); ne.box(3.98, 4.68, 3.05, 3.6, 0, 0.1, C.white); ne.box(2.9, 3.2, 1.7, 2.1, 0, 0.12, C.dark);
  const sw = wall(W, S); sw.wall(rect(0, sw.len, 0, LOW), [], C.brick); for (const f of [ne, sw]) f.prism(rect(-0.02, f.len + 0.02, LOW - 0.14, LOW + 0.08), -0.2, 0.06, C.copper);
  sheet([[...S, LOW - 0.02], [...M, HIGH - 0.02], [...K, HIGH - 0.02], [...W, LOW - 0.02]], C.roof); sheet([[...M, HIGH - 0.02], [...E, LOW - 0.02], [...N, LOW - 0.02], [...K, HIGH - 0.02]], C.roof);

  // ==== Entrance: a brick porch under a concrete slab that tips up towards the square
  {
    const t0 = 2.75, t1 = 6, out = 3.05, p = (t: number, o: number): P2 => { const u = between(W, S, t / sw.len), n: P2 = [(S[1] - W[1]) / sw.len, -(S[0] - W[0]) / sw.len]; return [u[0] + n[0] * o, u[1] + n[1] * o]; };
    const f = wall(p(t0, out), p(t1, out)), hole = opening(0.36, 2.89, 0.16, 3.2); f.wall(rect(0, f.len, 0, 3.35), [hole], C.brick, 0, 0.3); f.blind(opening(0.36, 2.89, 0.16, 2.6), C.white, 0.24); f.face(rect(0.36, 2.89, 2.6, 3.2), [], -0.26, C.glass); f.box(0.36, 2.89, 2.56, 2.68, -0.24, -0.16, C.dark); f.box(1.61, 1.64, 0.2, 2.56, -0.24, -0.2, C.dark);
    for (let k = 0; k < 5; k++) for (const s of [-1, 1]) f.put(new T.BoxGeometry(0.06, 0.56, 0.05).rotateZ(s * 0.46).translate(0.62 + k * 0.5 + s * 0.12, 2.94, -0.21), C.dark);
    for (const g of [wall(p(t0, 0), p(t0, out)), wall(p(t1, out), p(t1, 0))]) g.wall(rect(0, g.len, 0, 3.35), [], C.brick);
    deck(b, [p(t0, 0), p(t0, out), p(t1, out), p(t1, 0)].map(q => at(...q)), 3.34, C.roof); solidBox(f, -1, f.len + 1, 0, 0.14, 0.02, 1.7, C.stone);
    const m = (t0 + t1) / 2, k: [number, number, number][] = [[-1.7, out - 1.6, 3.3], [1.7, out - 1.6, 3.3], [2.7, out + 1.7, 4.45], [-2.7, out + 1.7, 4.45]], hi = k.map(([x, o, y]) => [...p(m + x, o), y + 0.16] as P3);
    sheet([hi[0], hi[3], hi[2], hi[1]], C.stone, 0.16);
  }

  // ==== Bell frame on the ridge
  {
    const c = between(K, M, 0.5), d = Math.hypot(M[0] - K[0], M[1] - K[1]), g = (k: number): P2 => [c[0] + (M[0] - K[0]) / d * k, c[1] + (M[1] - K[1]) / d * k], f = wall(g(-1.75), g(1.75)), y0 = 12.5, y1 = 18.85;
    const at3 = (t: number, y: number, o: number): P3 => [t, y, o], leg = (a0: number, a1: number, z0: number, z1: number) => {
      const w0 = 0.95, w1 = 0.45, q = [at3(a0, y0, w0), at3(a1, y0, w0), at3(z1, y1 - 0.4, w1), at3(z0, y1 - 0.4, w1)], r = [at3(a0, y0, -w0), at3(a1, y0, -w0), at3(z1, y1 - 0.4, -w1), at3(z0, y1 - 0.4, -w1)];
      f.quad(q[0], q[1], q[2], q[3], C.copper); f.quad(r[1], r[0], r[3], r[2], C.copper); f.quad(r[0], q[0], q[3], r[3], C.copper); f.quad(q[1], r[1], r[2], q[2], C.copper); };
    leg(0, 0.5, 0.2, 0.62); leg(3, 3.5, 2.88, 3.3); solidBox(f, 0.2, 3.3, y1 - 0.4, y1, -0.45, 0.45, C.copper);
  }

  // ==== Link and round hall
  const link: P2[] = [[-7.64, -1.25], [-5.8, -2.46], [0.13, 6.65], [-1.69, 7.86]]; for (const [p, q] of [[link[0], link[1]], [link[2], link[3]]]) { const f = wall(p, q); f.wall(rect(0, f.len, 0, 3.1), [], C.back); f.box(0, f.len, 2.9, 3.14, -0.1, 0.06, C.stone); } deck(b, link.map(p => at(...p)), 3.05, C.roof);
  const H: P2[] = [[-6.3, -3.2], [-6.15, -9.81], [-2, -14.8], [3.7, -16.37], [10, -13.85], [15.23, -9.62], [17.05, -2.6], [16.9, 3.7], [12.7, 8.4], [6.82, 9.93], [0.66, 7.46]], Z = 6.7;
  const post = (p: P2, r: number) => { const [x, z] = at(...p); b.add(new T.CylinderGeometry(r, r, Z - 0.3, 10), C.stone, x, (Z - 0.3) / 2, z); };
  H.forEach((p, i) => {
    const q = H[(i + 1) % H.length], f: Front = wall(p, q), n = Math.round(f.len / 3.15), w = f.len / n, IN = -0.42; post(p, 0.21);
    const panes = Array.from({length: n}, (_, k) => opening(k * w + 0.2, (k + 1) * w - 0.2, 0.15, 3.12)), eyes = Array.from({length: n}, (_, k) => opening((k + 0.5) * w - 0.55, (k + 0.5) * w + 0.55, 5, 6.05));
    f.wall(rect(0, f.len, 0, Z), [...panes, ...eyes], C.back, IN, 0.1); for (const h of panes) f.glaze(h, {frame: C.dark, glass: C.glass, depth: 0.1, lights: 4, transoms: [0.95, 2.35], bar: 0.09, rail: true}, IN); for (const h of eyes) f.glaze(h, {frame: C.dark, glass: C.glass, depth: 0.08, lights: 1, bar: 0.08, rail: true}, IN);
    for (let k = 1; k < n; k++) post(between(p, q, k / n), 0.21);
    solidBox(f, 0, f.len, 3.18, 3.42, -0.45, 0.1, C.stone); solidBox(f, 0, f.len, Z - 0.36, Z - 0.02, -0.45, 0.1, C.stone);
    for (let k = 0; k < n; k++) { const m = 7, s = (w - 0.5) / m; for (let j = 0; j < m; j++) { const x = k * w + 0.25 + (j + 0.5) * s; f.box(x - 0.055, x + 0.055, 3.42, Z - 0.36, -0.3, 0.02, C.wood); } }
  });
  {
    const c: P2 = [5.3, -3.3], grow = (r: number) => H.map((p): P2 => [c[0] + (p[0] - c[0]) * r, c[1] + (p[1] - c[1]) * r]), o = grow(1.03), m = grow(0.24), y1 = 8.15;
    o.forEach((p, i) => { const j = (i + 1) % o.length; sheet([[...p, Z + 0.02], [...o[j], Z + 0.02], [...m[j], y1], [...m[i], y1]], C.roof, 0.1); wall(m[i], m[j]).wall(rect(0, Math.hypot(m[j][0] - m[i][0], m[j][1] - m[i][1]), y1 - 0.1, y1 + 0.32), [], C.dark); });
    const l = grow(0.27); l.forEach((p, i) => sheet([[...p, y1 + 0.34], [...l[(i + 1) % l.length], y1 + 0.34], [...c, y1 + 0.95]], C.roof, 0.06));
    const [x, z] = at(...c); b.add(new T.CylinderGeometry(0.03, 0.05, 1, 6), C.gold, x, y1 + 1.4, z); b.add(new T.SphereGeometry(0.14, 8, 6), C.gold, x, y1 + 1.35, z); b.add(new T.TorusGeometry(0.22, 0.04, 5, 12, 5.2).rotateZ(Math.PI / 2 + 0.55), C.gold, x, y1 + 2.05, z);
  }

  // ==== Low wing and turret, still being finished in 2025
  {
    const A: P2 = [17.55, -2.6], B: P2 = [19.74, 6.18], D: P2 = [14.6, 7.55], h = 3.25, east = wall(A, B), north = wall(B, D), eye = opening(5.2, 6.3, 1.5, 2.45); east.wall(rect(0, east.len, 0, h), [eye], C.wing, 0, 0.14); east.glaze(eye, {frame: C.dark, glass: C.glass, depth: 0.12, lights: 3, bar: 0.07, rail: true}); north.wall(rect(0, north.len, 0, h), [], C.wing);
    const G: P2 = [17.3, -2.55], J: P2 = [14.9, 6.05]; for (const [p, q] of [[G, A], [D, J]] as [P2, P2][]) { const f = wall(p, q); f.wall(rect(0, f.len, 0, h), [], C.wing); } for (const f of [east, north]) solidBox(f, 0, f.len, h - 0.02, h + 0.14, -0.25, 0.07, C.stone); deck(b, [G, A, B, D, J].map(p => at(...p)), h - 0.08, C.roof);
    const q = 15 * Math.PI / 180, e: P2 = [Math.cos(q), -Math.sin(q)], n: P2 = [Math.sin(q), Math.cos(q)], c: P2 = [19.35, 6.25], R = 0.95, k = ([[-R, -R], [R, -R], [R, R], [-R, R]] as P2[]).map(([x, y]): P2 => [c[0] + e[0] * x + n[0] * y, c[1] + e[1] * x + n[1] * y]);
    k.forEach((p, i) => { const f = wall(p, k[(i + 1) % 4]), s = opening(R - 0.12, R + 0.12, 5.4, 6.1); f.wall(rect(0, 2 * R, 0, 7), [s], C.wing, 0, 0.2); f.blind(s, C.dark, 0.18); }); deck(b, k.map(p => at(...p)), 7, C.roof);
  }
}
