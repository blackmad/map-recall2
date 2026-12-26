import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deepFoot, turned} from './flat-block-kit';
import {deck, opening, outline, rect, solidBox, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './augustinuskerk-amstelveenseweg-footprints.json';

/**
 * Augustinuskerk (1935), Amstelveenseweg: a brick hall church under one steep tiled roof. The west gable opens in a deep porch of three pointed
 * bays between pink brick piers, with a round window at its back and a bishop in stone above. Five tall pointed windows on each long side, a
 * square clock tower on the south side and the presbytery with its hipped roof south of the choir. West, south and north sides, tower and
 * presbytery front are measured on panoramas of 2016 to 2025 laid flat, plan on the register, roofs and tower on the national height scan. The
 * east side and the inner side walls of the presbytery cannot be seen from the street; their windows are a guess.
 *
 * The spec calls the east gable of the nave a party wall: choir, sacristy and annex stand against it, and its point above their roofs is plain
 * brick on the panorama of 28 March 2022 (TMX7316010203-002482_pano_0001_000189).
 *
 * Axes: `u` eastwards along the nave, `v` northwards, y = 0 is the forecourt (0 m NAP); the garden round the presbytery lies 0.9 m lower.
 */
const C = {brick: 'brick', stone: 'concrete', white: 'white', glass: 'glass', tile: 'slate', pier: 'red', flat: 'pink', door: 'bronze', zinc: 'ochre', gold: 'gold', dark: 'dark'} as const;
const W = -26, A = -22.5, E = 11.2, S = -4.6, N = 19.8, M = 7.85, RID = 23.2, K = 0.79, FS = -1.5, FN = 17.7, T0 = 6.3, T1 = 11.9, TS = -9.4, TN = -3.9, X0 = E + 0.06;
const roofAt = (v: number) => RID - K * Math.abs(v - M);
const circle = (t: number, y: number, r: number, n = 28): P2[] => Array.from({length: n}, (_, k) => [t + r * Math.cos(2 * Math.PI * k / n), y + r * Math.sin(2 * Math.PI * k / n)]);

export function buildAugustinuskerkAmstelveenseweg(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall} = turned(deepFoot(tools), source.anchorRD, [118954.9, 481721.4], -1.3);
  const poly = (p: [number, number, number][], c: Col) => { const s = p.map(([u, v, y]) => { const g = at(u, v); return [g[0], y, g[1]]; }), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(s.slice(2).flatMap((q, i) => [s[0], s[i + 1], q]).flat(), 3)); g.computeVertexNormals(); b.add(g, c); };
  /** A sloping sheet over a ground outline of any shape, facing up. */
  const sheet = (r: P2[], y: (u: number, v: number) => number, c: Col = C.tile) => { for (const k of T.ShapeUtils.triangulateShape(r.map(p => new T.Vector2(...p)), [])) { const [p, q, s] = k.map(i => r[i]), up = (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]) > 0; poly((up ? [p, q, s] : [p, s, q]).map(([u, v]) => [u, v, y(u, v)]), c); } };
  /** The nave's sheet closed below and along its edges, but not along the ridge. */
  const thick = (r: P2[]) => { const y = (v: number, d = 0) => roofAt(v) - d, a = T.ShapeUtils.area(r.map(p => new T.Vector2(...p))) > 0 ? r : [...r].reverse(); sheet(a, (_u, v) => y(v)); for (const k of T.ShapeUtils.triangulateShape(a.map(p => new T.Vector2(...p)), [])) { const [p, q, s] = k.map(i => a[i]), up = (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]) > 0; poly((up ? [p, s, q] : [p, q, s]).map(([u, v]) => [u, v, y(v, 0.05)]), C.tile); } a.forEach((p, i) => { const q = a[(i + 1) % a.length]; if ((p[1] !== M || q[1] !== M) ) poly([[...p, y(p[1], 0.05)], [...q, y(q[1], 0.05)], [...q, y(q[1])], [...p, y(p[1])]], C.tile); }); };
  const flat = (r: P2[], y: number, c: Col = C.flat) => deck(b, r.map(p => at(...p)), y, c);
  /** The church's own arch: nearly straight sides that lean together to a point. */
  const ring = (h: Hole, g = 0): P2[] => { if (!h.rise) return outline(h, g); const w = h.w / 2 + g, y = h.y1 - h.rise, k = h.rise + g * 1.2; return [[h.t - w, h.y0 - g], [h.t + w, h.y0 - g], [h.t + w, y], [h.t + w * 0.8, y + k * 0.36], [h.t, y + k], [h.t - w * 0.8, y + k * 0.36], [h.t - w, y]]; };
  /** Glass, frame and uprights of such a window. */
  const lead = (f: Front, h: Hole, lights: number, bar: number, depth: number) => { const z = -depth, i = ring(h, -bar), y = h.y1 - h.rise!; f.face(ring(h), [], z, C.glass); f.face(ring(h), [i], z + 0.06, C.white); f.quad([i[0][0], i[0][1], z + 0.06], [i[1][0], i[1][1], z + 0.06], [i[1][0], i[1][1], z], [i[0][0], i[0][1], z], C.white); for (let k = 1; k < lights; k++) { const t = h.t - h.w / 2 + h.w * k / lights; f.face(rect(t - bar / 2, t + bar / 2, h.y0 + bar, y + 0.1), [], z + 0.065, C.white); } };
  /** A wall with openings and round holes. */
  const pierced = (f: Front, edge: P2[], holes: Hole[], rounds: P2[][] = [], depth = 0.22, o = 0) => { const all = [...holes.map(h => ring(h)), ...rounds]; f.face(edge, all, o, C.brick); for (const r of all) f.rim(r, o - depth, o, C.brick, true); };
  const sash = (f: Front, h: Hole, lights: number, transoms: number[] = []) => { f.glaze(h, {frame: C.white, glass: C.glass, depth: 0.16, lights, transoms, bar: 0.08, rail: true}); f.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.12, h.y0 + 0.04, -0.05, 0.08, C.stone); };
  const eaves = (f: Front, t0: number, t1: number, y: number, out: number) => { const n = Math.ceil((t1 - t0) / 13); for (let i = 0; i < n; i++) solidBox(f, t0 + (t1 - t0) * i / n, t0 + (t1 - t0) * (i + 1) / n, y - 0.2, y - 0.03, -0.08, out, C.stone); };
  const pointed = (t: number, w: number, y0: number, y1: number, rise: number): Hole => ({t, w, y0, y1, rise, pointed: true});

  // ==== Nave: one roof, lower down on the sides behind the front
  thick([[W - 0.4, FS - 0.5], [A - 0.4, FS - 0.5], [A - 0.4, S - 0.5], [T0, S - 0.5], [T0, TN], [X0, TN], [X0, M], [W - 0.4, M]]);
  thick([[W - 0.4, M], [X0, M], [X0, N + 0.5], [A - 0.4, N + 0.5], [A - 0.4, FN + 0.5], [W - 0.4, FN + 0.5]]);
  for (const south of [true, false]) {
    const edge = south ? S : N, end = south ? T0 : E, f = south ? wall([A, S], [T0, S]) : wall([E, N], [A, N]), L = f.len, t = (u: number) => south ? u - A : E - u, top = roofAt(edge);
    const wins = [-15.8, -11.2, -6.6, -2, 2.6].map(u => pointed(t(u), 2.05, 5.6, 12.15, 1.15)), thin = [-20.9, -19.8].map(u => pointed(t(u), 0.55, 5.6, 11.6, 0.45)), dots = [-16.85, -14.5, -12.2, -9.85, -7.5, -5.15, -2.8, -0.45, 1.9].map(u => circle(t(u), 4.35, 0.34, 10));
    pierced(f, rect(0, L, 0, top), [...wins, ...thin], dots);
    for (const h of [...wins, ...thin]) f.box(h.t - h.w / 2 - 0.12, h.t + h.w / 2 + 0.12, h.y0 - 0.14, h.y0 + 0.04, -0.05, 0.1, C.stone);
    for (const h of wins) {
      lead(f, h, 3, 0.13, 0.2); const s = h.y1 - h.rise!;
      // the net of slanting bars in the point
      for (const k of [-1, 1]) for (const [a, y0, z, y1] of [[k * 0.34, s + 0.05, -k * 0.36, s + 0.72], [k * 0.34, s + 0.05, k * 0.7, s + 0.42]]) { const x: P2[] = [[h.t + a, y0 - 0.06], [h.t + z, y1 - 0.06], [h.t + z, y1 + 0.08], [h.t + a, y0 + 0.08]]; f.face(a < z ? x : [...x].reverse(), [], -0.1, C.white); }
    }
    thin.forEach(h => lead(f, h, 1, 0.08, 0.2));
    dots.forEach((r, i) => { const x = t([-16.85, -14.5, -12.2, -9.85, -7.5, -5.15, -2.8, -0.45, 1.9][i]); f.face(r, [], -0.18, C.glass); f.face(rect(x - 0.05, x + 0.05, 4.03, 4.67), [], -0.12, C.white); f.face(rect(x - 0.32, x + 0.32, 4.3, 4.4), [], -0.11, C.white); });
    // thin stone band between the points, a ledge under the windows, rain pipes
    const all = [...thin, ...wins].sort((p, q) => p.t - q.t), cut = [0, ...all.flatMap(h => [h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05]), t(south ? end : 9.3)].sort((p, q) => p - q); for (let i = 0; i < cut.length; i += 2) if (cut[i + 1] - cut[i] > 0.2) f.box(cut[i], cut[i + 1], 10.98, 11.12, -0.01, 0.045, C.stone);
    f.box(0, L, 5.24, 5.36, -0.01, 0.06, C.stone); for (const u of [-18.1, -13.5, 0.4]) f.box(t(u) - 0.07, t(u) + 0.07, 0.1, top - 0.1, 0.07, 0.2, C.zinc);
    eaves(f, south ? -0.4 : 0, south ? L : L + 0.4, roofAt(edge + (south ? -0.5 : 0.5)), 0.5);
    // the narrower front part and the step beside it
    const v = south ? FS : FN, g = south ? wall([W, FS], [A, FS]) : wall([A, FN], [W, FN]); g.wall(rect(0, g.len, 0, roofAt(v)), [], C.brick); eaves(g, south ? -0.4 : 0, g.len + (south ? 0 : 0.4), roofAt(v + (south ? -0.5 : 0.5)), 0.5);
    const j = south ? wall([A, FS], [A, S]) : wall([A, N], [A, FN]), l = j.len; j.wall(south ? [[0, 0], [l, 0], [l, top], [0, roofAt(FS)]] : [[0, 0], [l, 0], [l, roofAt(FN)], [0, top]], [], C.brick);
    j.prism(south ? [[0, roofAt(FS) - 0.2], [l + 0.5, roofAt(S - 0.5) - 0.2], [l + 0.5, roofAt(S - 0.5) - 0.07], [0, roofAt(FS) - 0.07]] : [[-0.5, roofAt(N + 0.5) - 0.2], [l, roofAt(FN) - 0.2], [l, roofAt(FN) - 0.07], [-0.5, roofAt(N + 0.5) - 0.07]], -0.05, 0.4, C.stone);
  }
  { const f = wall([E, TN], [E, N]), t = (v: number) => v - TN; f.wall([[0, 0], [f.len, 0], [f.len, roofAt(N)], [t(M), RID], [0, roofAt(TN)]], [], C.brick); }

  // ==== West front with its porch
  {
    const f = wall([W, FN], [W, FS]), L = f.len, x = FN - M, bays = [-3, 0, 3].map(k => pointed(x + k, 2.15, 1, 13.2, 1.2)), D = 2.6, H = 4.08;
    pierced(f, [[0, 0], [L, 0], [L, roofAt(FS)], [x, RID], [0, roofAt(FN)]], bays, [], 0.7);
    for (const s of [-1, 1]) {
      const p: P2[] = [[x, RID - 0.42], [x + s * (x + 0.55), roofAt(FN + 0.5) - 0.36], [x + s * (x + 0.55), roofAt(FN + 0.5) - 0.07], [x, RID - 0.07]]; f.prism(s < 0 ? [...p].reverse() : p, -0.05, 0.4, C.stone);
      f.box(x + s * 1.5 - 0.47, x + s * 1.5 + 0.47, 2, 11.8, -0.6, 0.05, C.pier); f.box(x + s * 1.5 - 0.52, x + s * 1.5 + 0.52, 1, 2, -0.65, 0.09, C.stone); f.box(x + s * 1.5 - 0.52, x + s * 1.5 + 0.52, 11.8, 12.1, -0.65, 0.09, C.stone); f.box(x + s * 4.35 - 0.33, x + s * 4.35 + 0.33, 11.8, 12.1, -0.3, 0.06, C.stone);
      // white blocks beside the steps
      solidBox(f, x + s * 4.95 - 0.8, x + s * 4.95 + 0.8, 0, 2, -0.02, 0.5, C.stone);
    }
    // the porch: side walls, ceiling, floor, and the back wall with door and round window
    const q = (t: number, o: number, y: number): [number, number, number] => [W - o, FN - t, y], back = f.sub([x - H, -D], [x + H, -D]), R = 2.75, cy = 8, d = opening(H - 1.15, H + 1.15, 1.09, 3.7);
    pierced(back, rect(0, 2 * H, 1, 13.3), [d], [circle(H, cy, R, 32)], 0.2); back.face(circle(H, cy, R, 32), [], -0.18, C.glass); back.face(circle(H, cy, R, 32), [circle(H, cy, R - 0.2, 32)], -0.1, C.white);
    for (const s of [-1, 1]) for (const k of [-1.5, -0.5, 0.5, 1.5]) { const c = k * 1.25, l = Math.sqrt((R - 0.1) ** 2 - c * c), r = Math.SQRT1_2, p = (a: number, e: number): P2 => [H + (a - s * e) * r, cy + (s * a + e) * r]; back.face([p(-l, c - 0.08), p(l, c - 0.08), p(l, c + 0.08), p(-l, c + 0.08)], [], s < 0 ? -0.1 : -0.13, C.white); }
    back.blind(d, C.door, 0.14); for (const e of [-0.03, 0.55, -0.6]) back.box(H + e, H + e + 0.05, 1.05, 3.65, -0.15, -0.09, C.dark);
    f.sub([x - H, -0.7], [x - H, -D]).patch(0, D - 0.7, 1, 13.3, 0, C.brick); f.sub([x + H, -D], [x + H, -0.7]).patch(0, D - 0.7, 1, 13.3, 0, C.brick);
    poly([q(x - H, -0.7, 13.3), q(x + H, -0.7, 13.3), q(x + H, -D, 13.3), q(x - H, -D, 13.3)].reverse(), C.brick); poly([q(x - H, 0, 1.05), q(x + H, 0, 1.05), q(x + H, -D, 1.05), q(x - H, -D, 1.05)], C.stone); f.patch(x - H, x + H, 0.8, 1.05, 0.005, C.stone);
    { const i = wall([W + 0.7, M - H], [W + 0.7, M + H]); i.face(rect(0, 2 * H, 1, 13.3), [-3, 0, 3].map(k => ring(pointed(H + k, 2.15, 1.001, 13.2, 1.2))), 0, C.brick); }
    // iron gates, steps
    for (const k of [-3, 0, 3]) { for (let i = 0; i <= 8; i++) f.box(x + k - 1.02 + i * 0.255 - 0.02, x + k - 1.02 + i * 0.255 + 0.02, 1.09, 3.9, -0.64, -0.6, C.zinc); for (const y of [1.2, 2.5, 3.75]) f.box(x + k - 1.07, x + k + 1.07, y, y + 0.06, -0.67, -0.57, C.zinc); }
    for (let i = 0; i < 5; i++) solidBox(f, x - 4.1 - i * 0.02, x + 4.1 + i * 0.02, 0, 1 - i * 0.2, -0.02 + i * 0.001, 0.7 + i * 0.36, C.stone);
    // the bishop
    solidBox(f, x - 0.32, x + 0.32, 15.1, 15.95, -0.05, 0.5, C.stone); const g = (r0: number, r1: number, y0: number, y1: number, n = 8) => f.put(new T.CylinderGeometry(r1, r0, y1 - y0, n).translate(x, (y0 + y1) / 2, 0.26), C.stone); g(0.4, 0.34, 15.95, 17.4); g(0.44, 0.3, 17.4, 18.1); g(0.16, 0.15, 18.1, 18.45); g(0.17, 0.02, 18.45, 18.9); f.box(x + 0.42, x + 0.48, 16, 18.9, 0.3, 0.36, C.stone);
  }

  // ==== Choir, sacristy and low annexes east of the nave
  const X = 19.25;
  {
    const verge = (f: Front, t0: number, y0: number, t1: number, y1: number) => f.prism([[t0, y0 - 0.3], [t1, y1 - 0.3], [t1, y1 - 0.06], [t0, y0 - 0.06]], -0.05, 0.28, C.stone);
    const V0 = 2.7, V1 = 12.8, R = 18.55, y = (v: number) => R - K * Math.abs(v - M), n = wall([X, V1], [E, V1]), s = wall([E, V0], [X, V0]), e = wall([X, V0], [X, V1]);
    n.wall(rect(0, n.len, 0, y(V1)), [], C.brick); s.wall(rect(0, s.len, 0, y(V0)), [], C.brick); e.wall([[0, 0], [e.len, 0], [e.len, y(V1)], [M - V0, R], [0, y(V0)]], [], C.brick);
    verge(e, -0.4, y(V0 - 0.4), M - V0, R); verge(e, M - V0, R, e.len + 0.4, y(V1 + 0.4));
    eaves(n, -0.3, n.len, y(V1 + 0.4), 0.4); eaves(s, 0, s.len + 0.3, y(V0 - 0.4), 0.4); sheet([[E, V0 - 0.4], [X + 0.3, V0 - 0.4], [X + 0.3, M], [E, M]], (_u, v) => y(v)); sheet([[E, M], [X + 0.3, M], [X + 0.3, V1 + 0.4], [E, V1 + 0.4]], (_u, v) => y(v));
    // sacristy, its ridge running north and south
    const U = 15.2, Q = 13.35, z = (u: number) => Q - K * Math.abs(u - U), G = -4.2, o = wall([X, G], [X, V0]), g = wall([E, G], [X, G]); { const hs = [1.5, 3.5, 5.5].flatMap(t => [opening(t - 0.5, t + 0.5, 1.4, 3), opening(t - 0.5, t + 0.5, 4.8, 6.4)]); pierced(o, rect(0, o.len, 0, z(X)), hs); hs.forEach(k => sash(o, k, 2)); } eaves(o, -0.2, o.len, z(X + 0.4), 0.4); g.wall([[0, 0], [g.len, 0], [g.len, z(X)], [U - E, Q], [0, z(E)]], [], C.brick); verge(g, 0.7, z(E + 0.7), U - E, Q); verge(g, U - E, Q, g.len + 0.4, z(X + 0.4));
    sheet([[E, G - 0.2], [U, G - 0.2], [U, V0], [E, V0]], z); sheet([[U, G - 0.2], [X + 0.4, G - 0.2], [X + 0.4, V0], [U, V0]], z);
    const a = [[X - 1.35, V1], [X - 1.35, 18.5], [12.3, 18.5], [12.3, 20.6], [9.3, 20.6], [9.3, N]] as P2[], h = [6.8, 6.8, 3.8, 3.8, 3.8]; a.slice(0, -1).forEach((p, i) => { const f = wall(p, a[i + 1]), hs = i === 1 ? [1.2, 2.8, 4.4].flatMap(t => [opening(t - 0.5, t + 0.5, 1.1, 2.7), opening(t - 0.5, t + 0.5, 4.2, 5.8)]) : []; pierced(f, rect(0, f.len, 0, h[i]), hs); hs.forEach(o => sash(f, o, 2)); solidBox(f, 0, f.len, h[i] - 0.05, h[i] + 0.12, -0.2, 0.08, C.stone); });
    wall([12.3, 18.5], [E, 18.5]).patch(0, 12.3 - E, 3.8, 6.8, 0, C.brick); flat([[E, V1], [X - 1.35, V1], [X - 1.35, 18.5], [E, 18.5]], 6.8); flat([[9.3, N], [E, N], [E, 18.5], [12.3, 18.5], [12.3, 20.6], [9.3, 20.6]], 3.8);
  }

  // ==== Clock tower
  {
    const H = 36.9, c: P2[] = [[T0, TS], [T1, TS], [T1, TN], [T0, TN]];
    c.forEach((p, i) => {
      const f = wall(p, c[(i + 1) % 4]), L = f.len, m = L / 2, bell = [-0.74, 0.74].map(k => pointed(m + k, 1.1, 30.6, 34.4, 0.85)), slit = opening(m - 0.17, m + 0.17, 17.6, 18.8), low = i === 3 ? [-1.05, 0, 1.05].map(k => pointed(m + k, 0.42, 5.8, 8.1, 0.35)) : [], d = i === 3 ? [opening(m - 1.1, m + 1.1, 0.1, 2.75)] : [];
      pierced(f, rect(0, L, 0, H), [...bell, ...(i < 2 ? [slit] : []), ...low, ...d], [], 0.45);
      for (const h of bell) f.face(ring(h), [], -0.42, C.dark); for (const h of bell) for (let k = 1; k < 5; k++) f.quad([h.t - 0.55, 30.6 + k * 0.62, -0.38], [h.t + 0.55, 30.6 + k * 0.62, -0.38], [h.t + 0.55, 30.8 + k * 0.62, -0.2], [h.t - 0.55, 30.8 + k * 0.62, -0.2], C.zinc);
      f.box(m - 1.4, m + 1.4, 30.42, 30.64, -0.05, 0.1, C.stone);
      if (i < 2) { f.face(outline(slit), [], -0.3, C.glass); f.box(m - 0.42, m + 0.42, 18.8, 18.96, -0.02, 0.06, C.stone); }
      {
        // clock: twelve gilt marks and the hands on the bare brick, and a small cross in stone under it
        const y = 27.4; f.put(new T.CylinderGeometry(0.78, 0.78, 0.06, 24).rotateX(Math.PI / 2).translate(m, y, 0.03), C.dark); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, g = new T.BoxGeometry(0.13, k % 3 ? 0.24 : 0.36, 0.06); g.translate(0, 0.92, 0).rotateZ(-a).translate(m, y, 0.05); f.put(g, C.gold); }
        for (const [l, a] of [[0.72, 1.9], [0.5, -2.4]]) { const g = new T.BoxGeometry(0.07, l, 0.05); g.translate(0, l / 2, 0).rotateZ(a).translate(m, y, 0.11); f.put(g, C.gold); }
        f.box(m - 0.08, m + 0.08, 24.4, 25.3, -0.01, 0.06, C.stone); f.box(m - 0.27, m + 0.27, 24.85, 25.01, 0.02, 0.1, C.stone);
      }
      for (const h of low) lead(f, h, 1, 0.05, 0.3); if (low.length) f.box(m - 1.5, m + 1.5, 5.64, 5.84, -0.05, 0.08, C.stone);
      for (const h of d) { f.blind(h, C.door, 0.3); f.box(m - 0.03, m + 0.03, 0.15, 2.7, -0.31, -0.24, C.dark); f.box(m - 1.3, m + 1.3, 2.75, 2.95, -0.02, 0.07, C.stone); }
      solidBox(f, -0.14, L + 0.14, H - 0.22, H, -0.3, 0.14, C.stone);
      f.sub([L - 0.25, -0.25], [0.25, -0.25]).patch(0, L - 0.5, 36.2, H - 0.2, 0, C.brick);
    });
    flat(c, 36.25); const cu = (T0 + T1) / 2, cv = (TS + TN) / 2, r = 1.95, y = 36.26, s: P2[] = [[cu - r, cv - r], [cu + r, cv - r], [cu + r, cv + r], [cu - r, cv + r]]; s.forEach((p, i) => poly([[...p, y], [...s[(i + 1) % 4], y], [cu, cv, 41.5]], C.tile));
    const g = at(cu, cv); b.add(new T.CylinderGeometry(0.04, 0.06, 2, 6), C.dark, g[0], 42.3, g[1]); b.add(new T.BoxGeometry(0.85, 0.07, 0.07), C.dark, g[0], 42.75, g[1]);
  }

  // ==== Presbytery: two tiled ridges beside a glass strip, and the hipped front block
  {
    const V = -18.6, w = 6.7, e = 19.2, G = -4.2, ew = 7.33, ww = 6.57;
    sheet([[w - 0.4, TS], [w - 0.4, V], [7.75, V], [10, -21.65], [10, TS]], u => 9.2 - (10 - u) * 0.8); sheet([[10, TS], [10, -21.65], [12.4, V], [12.4, TS]], u => 9.2 - (u - 10) * 0.85);
    sheet([[14.1, G], [14.1, V], [16.7, -21.4], [16.7, G]], u => 9.1 - (16.7 - u) * 0.75); sheet([[16.7, G], [16.7, -21.4], [e + 0.4, V], [e + 0.4, G]], u => 9.1 - (u - 16.7) * 0.71);
    flat([[12.4, V], [14.1, V], [14.1, G], [T1, G], [T1, TS], [12.4, TS]], 7.15);
    { const a = 12.45, z = 14.05, y0 = 7.2, y1 = 7.75; poly([[a, V, y0], [a, -8, y0], [13.25, -8, y1], [13.25, V, y1]].reverse() as [number, number, number][], C.glass); poly([[13.25, V, y1], [13.25, -8, y1], [z, -8, y0], [z, V, y0]].reverse() as [number, number, number][], C.glass); poly([[a, -8, y0], [z, -8, y0], [13.25, -8, y1]].reverse() as [number, number, number][], C.stone); }
    const floors = (f: Front, ts: number[], skip: number[] = []) => { const up = ts.map(t => opening(t - 0.58, t + 0.58, 4.7, 6.2)), lo = ts.filter((_, i) => !skip.includes(i)).map(t => opening(t - 0.58, t + 0.58, 1.45, 3.35)); return {f, up, lo}; };
    const fit = ({f, up, lo}: ReturnType<typeof floors>, top: number, y1: number, extra: Hole[] = []) => { pierced(f, [[0, 0], [f.len, 0], [f.len, y1], [0, y1]], [...up, ...lo, ...extra], [], 0.18); up.forEach(h => sash(f, h, 2)); lo.forEach(h => sash(f, h, 2, [2.7])); if (top) f.box(0, f.len, 3.95, 4.03, -0.01, 0.045, C.stone); };
    const west = wall([w, TS], [w, V]); fit(floors(west, [1.6, 4.6, 7.6]), 0, ww); eaves(west, 0, west.len, ww - 0.32, 0.4);
    const east = wall([e, V], [e, G]); fit(floors(east, [1.8, 4.6, 7.4, 10.2, 12.8]), 0, ew); eaves(east, 0, east.len, ew - 0.28, 0.4);
    const L = 4.5, R = 21.9, F = -25.6, H = 7.02, s = wall([L, F], [R, F]), m = s.len / 2, door = opening(m - 0.55, m + 0.55, 0.12, 2.4), light = opening(m - 0.55, m + 0.55, 2.5, 3.3); fit(floors(s, [-6.3, -4.55, -2.8, 0, 2.85, 4.65, 6.4].map(t => m + t), [3]), 1, H, [door, light]);
    s.blind(door, C.door, 0.14); s.glaze(light, {frame: C.white, glass: C.glass, depth: 0.14, lights: 2, bar: 0.07, rail: true}); for (const k of [-1, 1]) s.box(m + k * 0.72 - 0.17, m + k * 0.72 + 0.17, 0.05, 3.4, -0.02, 0.09, C.white); solidBox(s, m - 1, m + 1, 3.4, 3.7, -0.05, 0.3, C.white); solidBox(s, m - 1.1, m + 1.1, -0.4, 0.1, -0.05, 1, C.stone);
    const o = wall([R, F], [R, V]); fit(floors(o, [1.9, 5.1]), 1, H); const l = wall([L, V], [L, F]); fit(floors(l, [5.1], [0]), 1, H);
    wall([R, V], [e, V]).patch(0, R - e, 0, H, 0, C.brick); wall([w, V], [L, V]).patch(0, w - L, 0, H, 0, C.brick);
    { const q = wall([3.3, V], [3.3, -21.8]), h = opening(1, 2.1, 0.1, 2.4); pierced(q, rect(0, q.len, 0, 3), [h]); q.blind(h, C.door, 0.14); wall([3.3, -21.8], [L, -21.8]).patch(0, L - 3.3, 0, 3, 0, C.brick); wall([L, V], [3.3, V]).patch(0, L - 3.3, 0, 3, 0, C.brick); solidBox(q, -0.1, q.len + 0.1, 2.95, 3.12, -0.1, 0.1, C.stone); flat([[3.3, -21.8], [L, -21.8], [L, V], [3.3, V]], 3); }
    flat([[L, F], [R, F], [R, V], [L, V]], H);
    const r: P2[] = [[L - 0.45, F - 0.45], [R + 0.45, F - 0.45], [R + 0.45, V + 0.2], [L - 0.45, V + 0.2]], y = 6.95, a: [number, number, number] = [8.2, -22.1, 9.9], z: [number, number, number] = [18.2, -22.1, 9.9], p = r.map(k => [...k, y] as [number, number, number]);
    poly([p[0], p[1], z, a], C.tile); poly([p[1], p[2], z], C.tile); poly([p[2], p[3], a, z], C.tile); poly([p[3], p[0], a], C.tile); eaves(s, -0.45, s.len + 0.45, y, 0.45); eaves(o, 0, o.len + 0.2, y, 0.45); eaves(l, -0.2, l.len, y, 0.45);
    for (const [u, v, h] of [[18.7, -5.1, 12.6], [17.3, -15.7, 10]]) { const c: P2[] = [[u - 0.35, v - 0.45], [u + 0.35, v - 0.45], [u + 0.35, v + 0.45], [u - 0.35, v + 0.45]]; c.forEach((k, i) => { const f = wall(k, c[(i + 1) % 4]); f.patch(0, f.len, 6.9, h, 0, C.brick); solidBox(f, -0.05, f.len + 0.05, h - 0.1, h + 0.05, -0.1, 0.05, C.stone); }); flat(c, h + 0.05, C.stone); }
  }
}
