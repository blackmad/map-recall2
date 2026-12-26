import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {opening, outline, rect, round, solidBox, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './sint-pancratiuskerk-sloten-footprints.json';

/**
 * Sint-Pancratiuskerk in Sloten, 1901: a brown brick basilica of five bays with raking buttress walls over the aisles, a square west tower with a
 * stair turret and a slate spire under an open lantern, and a lower choir. South-west front, tower and south side are measured on
 * panoramas of 2021 and 2022 laid flat, plan on the register, heights on the national height scan; the choir's end is read from a panorama of
 * 2017 across the garden; its sides and the sacristy show no opening and stay plain. The north side faces a lane without panoramas: the air photo shows the same bays, so it repeats the south side.
 *
 * Axes: `u` runs from the tower to the choir, `v` to the left of that; y = 0 is the forecourt, 0.6 m below Amsterdam level.
 */
const C = {brick: 'brick', dark: 'dark', stone: 'stone', glass: 'glass', lead: 'frame', slate: 'slate', trim: 'copper', wood: 'pink', door: 'bronze', gold: 'ochre', low: 'greyBrick'} as const;
const M = 0.45, HALF = 4.75, AISLE = 7.45, RIDGE = 17.2, K = 1.42, EAVE = 10.4, W = -10.6, E = 17.1, BAYS = [-10.6, -5.05, 0.45, 5.95, 11.45, 17.1];
const AT = 6.3, AW = 7.5;
const pointed = (t: number, w: number, y0: number, y1: number, rise = w * 0.85, seg = 8): Hole => ({t, w, y0, y1, rise, pointed: true, seg});
const ring = (t: number, y: number, r: number, n = 20): P2[] => Array.from({length: n}, (_, i) => [t + r * Math.cos(2 * Math.PI * i / n), y + r * Math.sin(2 * Math.PI * i / n)]);

export function buildSintPancratiuskerkSloten(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall, cut, pane, sheet, plain, tri} = hallKit(tools, source.anchorRD, [114979.17, 483920.064], -43.95, C.brick);
  /** Cone-like roof or shaft with `n` flat sides round (u, v). */
  const cone = (u: number, v: number, r0: number, r1: number, y0: number, y1: number, c: 'slate' | 'copper' | 'pink' | 'ochre' | 'dark' | 'stone', n = 8) => { const p = at(u, v), g = new T.CylinderGeometry(r1, r0, y1 - y0, n).toNonIndexed(); g.computeVertexNormals(); b.add(g, c, p[0], (y0 + y1) / 2, p[1], (90 - 43.95) * -Math.PI / 180 + Math.PI / n); };
  const foot = (f: Front, a = 0, z = f.len) => f.box(a, z, 0, 0.7, -0.02, 0.06, C.brick);
  /** Raking wall with a slate cap that carries the roof's thrust over the aisle; `p` at the clerestory, `q` at the aisle's edge. */
  const rake = (u: number, s: number, thick: number) => { const f = s < 0 ? wall([u - thick / 2, M - HALF], [u - thick / 2, M - AW]) : wall([u + thick / 2, M + HALF], [u + thick / 2, M + AW]), L = f.len, line: P2[] = [[0, 9.7], [L, AT + 0.35]]; f.prism([[-0.02, AT - 0.2], [L, AT - 0.2], line[1], line[0]], -thick, 0, C.brick); f.prism([[0, 9.7], [L + 0.12, AT + 0.28], [L + 0.12, AT + 0.42], [0, 9.86]], -thick - 0.06, 0.06, C.trim); };

  // ==== Tower
  const u0 = -17.6, v0 = -3, v1 = 4, TOP = 19, c: P2 = [-14.1, 0.5];
  {
    const r: P2[] = [[u0, v0], [W, v0], [W, v1], [u0, v1]];
    r.forEach((p, i) => {
      const f = wall(p, r[(i + 1) % 4]), L = f.len, m = L / 2, bell = [-0.85, 0.85].map(x => pointed(m + x, 1.05, 13.55, 16.6, 0.62)), eyes = [-2.15, 0, 2.15].map(x => ring(m + x, 17.65, 0.36, 14));
      if (i === 3) {
        const arch = pointed(m, 3.3, 0.02, 5.15, 2.6, 12), in1 = pointed(m, 2.85, 0.02, 4.8, 2.35, 12), in2 = pointed(m, 2.45, 0.02, 4.45, 2.1, 12), d: Hole = {t: m, w: 1.95, y0: 0.08, y1: 2.85, rise: 0.5};
        f.wall(rect(0, L, 0, TOP), [arch, ...bell], C.brick, 0, 0.18); f.wall(outline(arch), [in1], C.brick, -0.18, 0.16); f.wall(outline(in1), [in2], C.brick, -0.34, 0.16); f.wall(outline(in2), [d], C.brick, -0.5, 0.18); f.blind(d, C.door, 0.18, -0.5); f.surround(d, C.stone, 0.1, 0.04, -0.5); f.box(m - 0.02, m + 0.02, 0.1, 2.75, -0.68, -0.64, C.dark);
        f.slab(ring(m, 3.72, 0.42, 16), -0.52, -0.46, C.stone); f.slab(ring(m, 3.72, 0.33, 16), -0.47, -0.4, C.glass);
        for (const x of [-2.05, 2.05]) f.box(m + x - 0.13, m + x + 0.13, 3.3, 3.85, 0, 0.28, C.dark);
        // clock
        for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; f.put(new T.BoxGeometry(0.09, 0.2, 0.05).rotateZ(-a).translate(m + 0.66 * Math.sin(a), 12.2 + 0.66 * Math.cos(a), 0.08), C.gold); } f.slab(ring(m, 12.2, 0.84, 20), -0.01, 0.05, C.dark); for (const [a, l] of [[0.6, 0.55], [-1.2, 0.4]]) f.put(new T.BoxGeometry(0.06, l, 0.04).translate(0, l / 2 - 0.06, 0).rotateZ(-a).translate(m, 12.2, 0.1), C.gold);
      } else f.wall(rect(0, L, i === 1 ? 9 : 0, TOP), bell, C.brick, 0, 0.18);
      for (const h of bell) { f.blind(h, C.dark, 0.18); for (let k = 0; k < 4; k++) f.box(h.t - 0.5, h.t + 0.5, 13.95 + k * 0.62, 14.06 + k * 0.62, -0.17, -0.04, C.trim); f.box(h.t - 0.62, h.t + 0.62, 13.4, 13.54, -0.02, 0.08, C.stone); }
      for (const e of eyes) f.slab(e, -0.02, 0.045, C.low); if (i !== 1) foot(f, i === 3 ? 0 : 0, i === 3 ? m - 1.7 : L); if (i === 3) foot(f, m + 1.7, L);
      f.box(-0.05, L + 0.05, 18.35, 18.55, -0.02, 0.07, C.brick); solidBox(f, -0.2, L + 0.2, TOP - 0.12, TOP + 0.08, -0.25, 0.2, C.trim);
    });
    // spire: a flared skirt on the square, an eight-sided slate cone, the open lantern and its onion
    const e = 3.75, i8 = 2.45, y1 = 20.2, sq: P2[] = [[-e, -e], [e, -e], [e, e], [-e, e]], oc = Array.from({length: 8}, (_, k): P2 => { const a = -Math.PI * 5 / 8 + k * Math.PI / 4, q = i8 / Math.cos(Math.PI / 8); return [q * Math.cos(a), q * Math.sin(a)]; }), P = ([u, v]: P2, y: number): [number, number, number] => [c[0] + u, c[1] + v, y];
    
    sq.forEach((s, k) => { const a = oc[2 * k], z = oc[(2 * k + 1) % 8], n = sq[(k + 1) % 4], before = oc[(2 * k + 7) % 8], y0 = TOP + 0.06; tri([P(s, y0), P(n, y0), P(z, y1)], C.slate); tri([P(s, y0), P(z, y1), P(a, y1)], C.slate); tri([P(s, y0), P(a, y1), P(before, y1)], C.slate); });
    cone(...c, i8 / Math.cos(Math.PI / 8), 0.62, y1 - 0.02, 28.5, C.slate); cone(...c, 0.72, 0.72, 28.45, 28.62, C.wood); for (let k = 0; k < 8; k++) { const a = (k + 0.5) * Math.PI / 4; cone(c[0] + 0.52 * Math.cos(a), c[1] + 0.52 * Math.sin(a), 0.07, 0.07, 28.6, 30.4, C.wood, 6); } cone(...c, 0.24, 0.24, 28.6, 30.4, C.dark, 6);
    cone(...c, 0.68, 0.95, 30.35, 31.1, C.trim); cone(...c, 0.95, 0.62, 31.1, 31.75, C.slate); cone(...c, 0.62, 0.12, 31.75, 32.8, C.slate); cone(...c, 0.035, 0.03, 32.7, 36, C.dark, 6); cone(...c, 0.13, 0.13, 33, 33.25, C.gold, 8);
    const x = wall([c[0], c[1] + 0.6], [c[0], c[1] - 0.6]); x.box(0.12, 1.08, 34.55, 34.63, -0.035, 0.035, C.dark); x.prism([[0.3, 35.95], [0.6, 35.8], [0.9, 35.95], [1, 36.35], [0.75, 36.15], [0.5, 36.2], [0.38, 36.45], [0.2, 36.2]], -0.035, 0.035, C.gold);
    // the saint on the corner, on a console and under a stone canopy
    const p: P2 = [u0 - 0.12, v0 - 0.12]; for (const [r0, r1, a, z] of [[0.08, 0.42, 4.85, 5.35], [0.42, 0.42, 5.35, 5.5], [0.3, 0.26, 5.5, 6.2], [0.26, 0.31, 6.2, 6.65], [0.31, 0.1, 6.65, 6.8], [0.13, 0.15, 6.8, 7.1], [0.4, 0.44, 7.25, 7.45], [0.4, 0.3, 7.45, 7.75], [0.3, 0.06, 7.75, 7.95]] as number[][]) cone(...p, r0, r1, a, z, C.stone);
  }

  // ==== Stair turret and the side porch behind it
  {
    const t: P2 = [-14.05, -3.75], r = 1.3, q = (k: number): P2 => { const a = (k - 0.5) * Math.PI / 4, R = r / Math.cos(Math.PI / 8); return [t[0] + R * Math.cos(a), t[1] + R * Math.sin(a)]; };
    for (let k = 4; k <= 8; k++) { const f = wall(q(k), q(k + 1)), m = f.len / 2, wins = [round(m, 0.3, 10.25, 11.3), ...(k === 6 ? [opening(m - 0.07, m + 0.07, 5.6, 6.5)] : k % 2 ? [opening(m - 0.07, m + 0.07, 2.9, 3.8), opening(m - 0.07, m + 0.07, 8.2, 9.1)] : [])]; cut(f, rect(0, f.len, 0, 12.05), wins, C.brick, 0.14); wins.forEach((h, i) => { f.blind(h, i ? C.dark : C.glass, 0.14); if (!i) f.box(h.t - 0.2, h.t + 0.2, h.y0 - 0.1, h.y0 - 0.01, -0.02, 0.06, C.stone); }); foot(f); f.box(-0.02, f.len + 0.02, 11.8, 12.05, -0.02, 0.08, C.brick); }
    cone(...t, 1.66, 0.1, 12.03, 15.2, C.slate); cone(...t, 0.03, 0.03, 15.1, 16.6, C.dark, 6); cone(...t, 0.09, 0.09, 15.4, 15.6, C.gold, 6); const x = wall([t[0] - 0.25, t[1]], [t[0] + 0.25, t[1]]); x.box(0, 0.5, 16.15, 16.21, -0.03, 0.03, C.dark);
    const S0 = -5, y = (_u: number, v: number) => 3.05 + (v - S0) * 0.95, f = wall([-12.85, S0], [W, S0]), d = round(f.len / 2, 1.2, 0.12, 2.5); cut(f, rect(0, f.len, 0, 3.05), [d], C.brick, 0.2); f.blind(d, C.lead, 0.2); f.surround(d, C.stone, 0.12, 0.05); f.box(d.t - 0.02, d.t + 0.02, 0.15, 2.4, -0.2, -0.15, C.dark); foot(f, 0, d.t - 0.75); foot(f, d.t + 0.75, f.len);
    const w = wall([-12.85, v0], [-12.85, S0]); w.wall([[0, 0], [2, 0], [2, 3.05], [0, 4.95]], [], C.brick); sheet([[-13, S0 - 0.2], [W, S0 - 0.2], [W, v0], [-13, v0]], y, C.slate); solidBox(f, -0.12, f.len, 2.72, 2.86, -0.1, 0.24, C.wood);
  }

  // ==== West wall of nave and aisles, sloping from the tower, and the low chapel on the north
  for (const s of [-1, 1]) {
    const near = s < 0 ? v0 : v1, far = M + s * AW, p: P2 = [W, far], f = s < 0 ? wall([W, near], p) : wall(p, [W, near]), L = f.len, y0 = AT + 0.45, y1 = RIDGE - K * Math.abs(near - M) + 0.25, line: P2[] = s < 0 ? [[0, y1], [L, y0]] : [[0, y0], [L, y1]];
    f.wall([[0, 0], [L, 0], line[1], line[0]], [], C.brick); foot(f); const back = s < 0 ? wall([W + 0.5, far], [W + 0.5, near]) : wall([W + 0.5, near], [W + 0.5, far]); back.wall(s < 0 ? [[0, AT - 0.3], [L, AT - 0.3], [L, y1], [0, y0]] : [[0, AT - 0.3], [L, AT - 0.3], [L, y0], [0, y1]], [], C.brick);
    f.prism([line[0], line[1], [line[1][0], line[1][1] + 0.14], [line[0][0], line[0][1] + 0.14]], -0.56, 0.08, C.trim); const e = s < 0 ? wall(p, [W + 0.5, far]) : wall([W + 0.5, far], p); e.wall(rect(0, 0.5, 0, y0), [], C.brick);
    if (s < 0) f.box(2.4, 2.75, 1.45, 1.85, 0, 0.09, C.door);
  }
  {
    const a = -13.85, n = 7.9, H = 3.55, w = wall([a, n], [a, v1]), nw = wall([W, n], [a, n]), h = [round(w.len / 2, 0.7, 1.3, 2.7)], g = [round(nw.len / 2, 0.7, 1.3, 2.7)]; cut(w, rect(0, w.len, 0, H), h, C.brick, 0.18); cut(nw, rect(0, nw.len, 0, H), g, C.brick, 0.18); h.forEach(x => pane(w, x, {frame: C.lead, glass: C.glass, lights: 2, transoms: [1.75, 2.2], bar: 0.035, depth: 0.1})); g.forEach(x => pane(nw, x, {frame: C.lead, glass: C.glass, lights: 2, transoms: [1.75, 2.2], bar: 0.035, depth: 0.1})); foot(w); foot(nw);
    const m = -12.2, o = 0.2, R = 5.3; sheet([[a - o, n + o], [a - o, v1], [m, v1], [m, n - 1.65]], u => H + (u - a + o) * (R - H) / (m - a + o), C.slate); sheet([[W, v1], [W, n + o], [m, n - 1.65], [m, v1]], u => H + (W - u) * (R - H) / (W - m), C.slate); sheet([[W, n + o], [a - o, n + o], [m, n - 1.65]], (_u, v) => H + (n + o - v) * (R - H) / (1.65 + o), C.slate);
  }

  // ==== Five bays: aisle, clerestory and roof on both sides
  for (const s of [-1, 1]) {
    const va = M + s * AISLE, vc = M + s * HALF, span = (p: number, v: number, q: number) => (s < 0 ? wall([p, v], [q, v]) : wall([q, v], [p, v]));
    const f = span(W, va, E), t = (u: number) => (s < 0 ? u - W : E - u), mids = BAYS.slice(0, 5).map((u, i) => (u + BAYS[i + 1]) / 2), roses = mids.map(u => ring(t(u), 4.85, 0.78, 18));
    f.face(rect(0, f.len, 0, AT), roses, 0, C.brick); foot(f);
    roses.forEach((r, i) => { const x = t(mids[i]); f.rim(r, -0.22, 0, C.brick, true); f.face(r, [], -0.18, C.glass); f.slab(ring(x, 4.85, 0.77, 18), -0.17, -0.09, C.lead, [ring(x, 4.85, 0.66, 18)]); f.slab(ring(x, 4.85, 0.3, 12), -0.17, -0.1, C.lead, [ring(x, 4.85, 0.23, 12)]); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; for (const z of [a, a + Math.PI]) f.put(new T.BoxGeometry(0.4, 0.05, 0.05).translate(0.48, 0, 0).rotateZ(z).translate(x, 4.85, -0.14), C.lead); } f.slab(ring(x, 4.85, 1, 18), -0.02, 0.05, C.low, [ring(x, 4.85, 0.79, 18)]); });
    for (const u of BAYS) { const a = Math.max(0.02, t(u) - 0.27), z = Math.min(f.len - 0.02, t(u) + 0.27); f.box(a, z, 0, AT + 0.3, -0.02, 0.42, C.brick); }
    const g = span(W, vc, E), wins = mids.flatMap(u => [-0.93, 0, 0.93].map(x => round(t(u) + x, 0.6, 7.65, 9.3))); cut(g, rect(0, g.len, AT, EAVE), wins, C.brick, 0.18); wins.forEach(h => pane(g, h, {frame: C.lead, glass: C.glass, lights: 2, transoms: [8.05, 8.45, 8.85], bar: 0.035, depth: 0.1}));
    sheet([[W + 0.3, vc], [W + 0.3, va + s * 0.28], [E - 0.2, va + s * 0.28], [E - 0.2, vc]], (_u, v) => AT + 0.06 + (AISLE + 0.28 - Math.abs(v - M)) * 0.3, C.slate); solidBox(f, 0, f.len, AT - 0.12, AT + 0.05, -0.1, 0.32, C.trim); solidBox(g, 0, g.len, EAVE - 0.16, EAVE + 0.02, -0.1, 0.3, C.trim);
    for (const u of BAYS.slice(1, 5)) rake(u, s, 0.45);
    sheet([[W + 0.3, M], [W + 0.3, M + s * (HALF + 0.3)], [E - 0.3, M + s * (HALF + 0.3)], [E - 0.3, M]], (_u, v) => RIDGE - K * Math.abs(v - M), C.slate);
    // three small dormers with pointed hoods
    for (const u of [-6.6, 1.4, 9.4]) { const d = 2.35, y0 = RIDGE - K * d + 0.02, w = s < 0 ? wall([u - 0.32, M - d], [u + 0.32, M - d]) : wall([u + 0.32, M + d], [u - 0.32, M + d]), h = opening(0.1, 0.54, y0 + 0.12, y0 + 0.68); w.wall(rect(0, 0.64, y0 - 0.1, y0 + 0.78), [h], C.wood, 0, 0.06); w.blind(h, C.glass, 0.06); w.tris([[0, y0 - 0.1, 0], [0, y0 + 0.78, 0], [0, y0 + 0.78, -0.62]], C.slate); w.tris([[0.64, y0 - 0.1, 0], [0.64, y0 + 0.78, -0.62], [0.64, y0 + 0.78, 0]], C.slate); const a = [[-0.12, 0.1], [0.76, 0.1], [0.76, -0.75], [-0.12, -0.75]].map(([x, o]) => w.at(x, o)), top = w.at(0.32, -0.3), g2 = new T.BufferGeometry(), v: number[] = []; a.forEach((p, i) => { const q = a[(i + 1) % 4]; v.push(p[0], y0 + 0.76, p[1], q[0], y0 + 0.76, q[1], top[0], y0 + 1.5, top[1]); }); v.push(a[0][0], y0 + 0.76, a[0][1], a[2][0], y0 + 0.76, a[2][1], a[1][0], y0 + 0.76, a[1][1], a[0][0], y0 + 0.76, a[0][1], a[3][0], y0 + 0.76, a[3][1], a[2][0], y0 + 0.76, a[2][1]); g2.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g2.computeVertexNormals(); b.add(g2, C.slate); }
  }
  // the confessional with its own little gable, on the first bay of the south side
  {
    const p = -9.35, q = -6.35, s0 = -8.3, sa = M - AISLE, m = (p + q) / 2, H = 2.45, R = 4.35, f = wall([p, s0], [q, s0]), L = f.len, w = [0.8, L - 0.8].map(x => opening(x - 0.08, x + 0.08, 1.35, 2.25)); cut(f, [[0, 0], [L, 0], [L, H], [L / 2, R], [0, H]], w, C.brick, 0.14); w.forEach(h => f.blind(h, C.dark, 0.14)); foot(f); foot(plain([q, s0], [q, sa], 0, H)); foot(plain([p, sa], [p, s0], 0, H));
    for (const s of [-1, 1]) sheet([[m, s0 - 0.12], [m, sa], [m + s * (L / 2 + 0.15), sa], [m + s * (L / 2 + 0.15), s0 - 0.12]], u => R + 0.06 - Math.abs(u - m) * (R - H) / (L / 2), C.slate);
  }

  // ==== East gable with the bell cote, the choir and the sacristy
  {
    const f = wall([E, M - AISLE], [E, M + AISLE]), L = f.len, m = L / 2, g: P2[] = [[0, 0], [L, 0], [L, AT + 0.4], [m + HALF, AT + 2.1], [m + HALF, EAVE + 0.35], [m, RIDGE + 0.35], [m - HALF, EAVE + 0.35], [m - HALF, AT + 2.1], [0, AT + 0.4]]; f.wall(g, [], C.brick); foot(f);
    const back = wall([E - 0.4, M + AISLE], [E - 0.4, M - AISLE]); back.wall([[0, AT - 0.2], [L, AT - 0.2], [L, AT + 0.4], [m + HALF, AT + 2.1], [m + HALF, EAVE + 0.35], [m, RIDGE + 0.35], [m - HALF, EAVE + 0.35], [m - HALF, AT + 2.1], [0, AT + 0.4]], [], C.brick);
    for (const s of [0, 1]) for (const [p, q] of [[[0, AT + 0.4], [m - HALF, AT + 2.1]], [[m - HALF, AT + 2.1], [m - HALF, EAVE + 0.35]], [[m - HALF, EAVE + 0.35], [m, RIDGE + 0.35]]] as [P2, P2][]) { if (p[0] === q[0]) { const x = s ? L - p[0] : p[0]; f.quad([x, p[1], s ? 0 : -0.4], [x, p[1], s ? -0.4 : 0], [x, q[1], s ? -0.4 : 0], [x, q[1], s ? 0 : -0.4], C.brick); continue; } const r: P2[] = [p, q, [q[0], q[1] + 0.13], [p[0], p[1] + 0.13]]; f.prism(s ? r.map(([x, y]): P2 => [L - x, y]).reverse() : r, -0.46, 0.06, C.trim); }
    for (const s of [0, 1]) { const e = s ? wall([E, M + AISLE], [E - 0.4, M + AISLE]) : wall([E - 0.4, M - AISLE], [E, M - AISLE]); e.wall(rect(0, 0.4, AT - 0.2, AT + 0.4), [], C.brick); }
    const o = round(m, 0.72, 17.75, 18.95), c0: P2[] = [[m - 0.85, 16.2], [m + 0.85, 16.2], [m + 0.85, 18.75], [m + 0.3, 19.45], [m - 0.3, 19.45], [m - 0.85, 18.75]]; f.slab(c0, -0.42, 0.02, C.brick, [outline(o)]); back.face(c0.map(([x, y]): P2 => [L - x, y]).reverse(), [outline({...o, t: L - o.t})], 0.02, C.brick); f.rim(outline(o), -0.42, 0.02, C.brick, true); solidBox(f, m - 0.36, m + 0.36, 19.42, 19.55, -0.48, 0.08, C.stone); { const p = f.at(m, -0.2); b.add(new T.CylinderGeometry(0.12, 0.27, 0.4, 10), C.gold, p[0], 18.45, p[1]); f.box(m - 0.36, m + 0.36, 18.66, 18.72, -0.23, -0.17, C.dark); }
    // choir
    const X = 22, H = 8.7, R = 15, h = 4.45;
    for (const s of [-1, 1]) { const w = s < 0 ? wall([E, M - h], [X, M - h]) : wall([X, M + h], [E, M + h]); w.wall(rect(0, w.len, 0, H), [], C.brick); if (s > 0) foot(w); solidBox(w, 0, w.len, H - 0.14, H + 0.04, -0.1, 0.28, C.trim); sheet([[E, M], [X - 0.3, M], [X - 0.3, M + s * (h + 0.28)], [E, M + s * (h + 0.28)]], (_u, v) => R - K * Math.abs(v - M), C.slate); }
    const e = wall([X, M - h], [X, M + h]), l = e.len, k = l / 2, ls = [-1.35, 0, 1.35].map(x => round(k + x, 0.75, 3.6, 8.2)), sq = opening(k - 0.32, k + 0.32, 12, 12.65), end: P2[] = [[0, H], [l, H], [k, R + 0.3]]; cut(e, [[0, 0], [l, 0], [l, H + 0.3], [k, R + 0.3], [0, H + 0.3]], [...ls, sq], C.brick, 0.2); ls.forEach(q => pane(e, q, {frame: C.lead, glass: C.glass, lights: 2, transoms: [4.4, 5.2, 6, 6.8, 7.4], bar: 0.035, depth: 0.12})); pane(e, sq, {frame: C.wood, glass: C.glass, lights: 2, transoms: [12.32], bar: 0.05, depth: 0.1}); foot(e);
    wall([X - 0.35, M + h], [X - 0.35, M - h]).wall([[0, H - 0.2], [l, H - 0.2], [l, H + 0.3], [k, R + 0.3], [0, H + 0.3]], [], C.brick); for (const s of [0, 1]) { const r: P2[] = [[-0.05, end[0][1] + 0.26], [k, R + 0.3], [k, R + 0.43], [-0.05, H + 0.39]]; e.prism(s ? r.map(([x, y]): P2 => [l - x, y]).reverse() : r, -0.41, 0.06, C.stone); const n = s ? wall([X, M + h], [X - 0.35, M + h]) : wall([X - 0.35, M - h], [X, M - h]); n.wall(rect(0, 0.35, H - 0.2, H + 0.3), [], C.brick); }
    e.box(k - 0.06, k + 0.06, R + 0.35, R + 1.3, -0.24, -0.12, C.stone); e.box(k - 0.32, k + 0.32, R + 0.9, R + 1.02, -0.24, -0.12, C.stone);
    // sacristy
    const v2 = -7, z = 2.95, v3 = M - h, y = (_u: number, v: number) => z + (v - v2) * 0.75, a = wall([E, v2], [X, v2]), n = wall([X, v2], [X, v3]); a.wall(rect(0, a.len, 0, z), [], C.brick); foot(a); n.wall([[0, 0], [n.len, 0], [n.len, y(0, v3)], [0, z]], [], C.brick); foot(n); sheet([[E, v2 - 0.2], [X + 0.15, v2 - 0.2], [X + 0.15, v3], [E, v3]], y, C.slate);
  }
}
