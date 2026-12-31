import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deepFoot, turned} from './flat-block-kit';
import {deck, opening, outline, rect, round, solidBox, type Front, type Hole, type P2, type P3} from './masonry-front-kit';
import source from './heilige-familiekerk-footprints.json';

/**
 * The Heilige Familiekerk in Betondorp, Zaaiersweg, built in 1952: a plain brick chapel with a slim bell tower, a many-sided choir, and a deep arched
 * porch that carries a stone relief of the Holy Family between two scrolls; a two-storey house stands behind it, joined by a low link. Plan from the
 * register; ridges, eaves and tower top from the national height scan; fronts from panoramas of 2020 to 2025 laid flat. The courtyard sides and the back
 * of the house cannot be seen from a street and repeat the windows of the sides that can.
 *
 * Axes: u along the chapel from its south-western gable to the choir, v from the path towards the courtyard; y = 0 is the path (3.7 m below NAP).
 */
const C = {brick: 'brick', arch: 'greyBrick', stone: 'stone', coping: 'concrete', tiles: 'slate', flat: 'pink', door: 'bronze', side: 'copper', white: 'white', glass: 'glass', metal: 'ochre'} as const;
const ORIGIN: [number, number] = [124465.372, 483640.131], MID = 6.4, RIDGE = 11.05, EAVE = 7.35, SLOPE = 0.56;

export function buildHeiligeFamiliekerk(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall, sheet} = turned(deepFoot(tools), source.anchorRD, ORIGIN, -44.25);
  const roofY = (v: number) => RIDGE - Math.abs(v - MID) * SLOPE;
  const bent = (t: number, w: number, y0: number, y1: number, rise = 0.14): Hole => ({t, w, y0, y1, rise, seg: 6});
  /** A white steel window under a course of upright bricks, on a brick sill. */
  const window = (f: Front, h: Hole, transoms: number[] = [], lights = 1) => { f.glaze(h, {frame: C.white, glass: C.glass, depth: 0.14, lights, transoms, bar: 0.06, rail: true}); f.box(h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, h.y0 - 0.14, h.y0, -0.02, 0.06, C.arch); };
  const pipe = (f: Front, t: number, y1: number) => { f.box(t - 0.05, t + 0.05, 0.02, y1, -0.02, 0.1, C.metal); f.box(t - 0.11, t + 0.11, y1, y1 + 0.24, -0.02, 0.14, C.metal); };
  const plain = (p: P2, q: P2, y1: number, y0 = 0) => { const f = wall(p, q); f.wall(rect(0, f.len, y0, y1), [], C.brick); return f; };

  // ==== Chapel, long sides
  const U1 = 29.75, V1 = 12.9, mids = [10.8, 14.75, 18.7, 22.7, 26.55];
  for (const s of [0, 1]) {
    const f = s ? wall([20.45, V1], [0, V1]) : wall([0, 0], [U1, 0]), L = f.len, ts = s ? [3, 7, 11, 15] : mids, high = ts.map(t => bent(t, 0.98, t === 26.55 ? 3.95 : 3.2, 5.85)), door = s ? [] : [bent(22.7, 1.22, 0.12, 2.55, 0.12)], end = s ? [] : [bent(1.9, 1, 0.12, 2.35, 0.12), opening(1.75, 2.65, 4.4, 5.6)];
    f.wall(rect(0, L, 0, EAVE), [...high, ...door, ...end], C.brick, 0, 0.18); high.forEach(h => window(f, h, h.y0 > 3.5 ? [4.9] : [4.1, 5]));
    f.box(0, L, 6.25, 6.36, -0.02, 0.05, C.arch); solidBox(f, 0, L, EAVE - 0.14, EAVE + 0.02, -0.1, 0.4, C.metal);
    if (s) continue;
    f.blind(door[0], C.side, 0.14); f.box(21.9, 23.5, 2.68, 2.84, -0.02, 0.08, C.arch); f.blind(end[0], C.side, 0.14); window(f, end[1], [5]);
    for (const t of [8.6, 16.9, 25.05]) pipe(f, t, 6.85);
    for (const t of [12.75, 16.55, 20.7, 24.6]) { f.put(new T.ExtrudeGeometry(new T.Shape([new T.Vector2(0, 0), new T.Vector2(0.42, 0), new T.Vector2(0.03, 3), new T.Vector2(0, 3)]), {depth: 0.3, bevelEnabled: false}).rotateY(-Math.PI / 2).translate(t + 0.15, 0, 0), C.brick); }
  }
  sheet([[0.3, -0.33, EAVE - 0.03], [U1 - 1.3, -0.33, EAVE - 0.03], [U1 - 1.3, MID, RIDGE], [0.3, MID, RIDGE]], C.tiles, 0.14); sheet([[U1 - 1.3, 2.25, roofY(2.25)], [U1 + 0.1, 2.25, roofY(2.25)], [U1 + 0.1, MID, RIDGE], [U1 - 1.3, MID, RIDGE]], C.tiles, 0.14);
  sheet([[U1 + 0.1, V1 + 0.3, roofY(V1 + 0.3)], [0.3, V1 + 0.3, roofY(V1 + 0.3)], [0.3, MID, RIDGE], [U1 + 0.1, MID, RIDGE]], C.tiles, 0.14); plain([U1, 10.4], [U1, V1], roofY(V1)); plain([U1, V1], [20.4, V1], roofY(V1) - 0.05);

  // ==== South-western gable: square shoulders, a raised middle, three round windows
  {
    const f = wall([0, V1], [0, 0]), L = f.len, t = (v: number) => L - v, ring: P2[] = [[0, 0], [L, 0], [L, 8.75], [L - 2.2, 8.75], [t(5.35), 10.65], [t(5.35), 11.5], [t(7.45), 11.5], [t(7.45), 10.65], [2.2, 8.75], [0, 8.75]];
    const eyes = [[6.4, 7.2], [7.22, 5.75], [5.58, 5.75]].map(([v, y]): Hole => ({t: t(v), w: 1.24, y0: y - 0.62, y1: y + 0.62, rise: 0.62})), ts = [7.95, 6.4, 4.85].map(t), low = ts.map(x => bent(x, 0.72, 1.4, 3.2));
    const circle = (h: Hole, r: number): P2[] => Array.from({length: 20}, (_, i): P2 => [h.t + r * Math.cos(i * Math.PI / 10), (h.y0 + h.y1) / 2 + r * Math.sin(i * Math.PI / 10)]);
    f.face(ring, [...eyes.map(h => circle(h, 0.62)), ...low.map(h => outline(h))], 0, C.brick); low.forEach(h => f.rim(outline(h), -0.18, 0, C.brick, true));
    eyes.forEach(h => { f.rim(circle(h, 0.62), -0.22, 0, C.arch, true); f.face(circle(h, 0.62), [circle(h, 0.5)], -0.16, C.white); f.face(circle(h, 0.62), [], -0.21, C.glass); });
    low.forEach(h => window(f, h, [2.5]));
    const top = ring.slice(2); f.rim([...top, [0, 8], [L, 8]], -0.36, 0, C.brick, false, (p, q) => p[1] < 8.1 || q[1] < 8.1); f.face([...top, [0, 7], [L, 7]].reverse() as P2[], [], -0.36, C.brick);
    for (let i = 0; i + 1 < top.length; i++) { const [p, q] = [top[i], top[i + 1]]; if (Math.abs(p[0] - q[0]) < 0.01) continue; f.prism([[q[0], q[1]], [p[0], p[1]], [p[0], p[1] + 0.09], [q[0], q[1] + 0.09]], -0.42, 0.07, C.coping); }
    for (const [p, q] of [[[-0.02, V1], [0.36, V1]], [[0, 0], [0.36, 0]]] as [P2, P2][]) { const g = p[1] ? wall(q, p) : wall(p, q); g.box(0, g.len, EAVE, 8.74, -0.3, 0.004, C.brick); }
  }

  // ==== Bell tower and its shoulder against the wall
  {
    const u0 = 28.4, u1 = 29.79, v0 = -0.05, v1 = 2.3, H = 15.3, sides: [P2, P2, boolean][] = [[[u0, v0], [u1, v0], false], [[u1, v0], [u1, v1], true], [[u1, v1], [u0, v1], false], [[u0, v1], [u0, v0], true]];
    for (const [p, q, open] of sides) { const f = wall(p, q), h = round(f.len / 2 , 0.95, 12, 13.85); f.wall(rect(0, f.len, open && p[0] === u0 ? 7.2 : 0, H), open ? [h] : [], C.brick, 0, (u1 - u0) / 2); if (open) f.hood(h, C.arch, 0.22, 0.04); f.box(-0.18, f.len + 0.18, H - 0.02, H + 0.14, -0.3, 0.18, C.coping); }
    deck(b, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(p => at(p[0], p[1])), H + 0.09, C.flat);
    const m: P2 = [(u0 + u1) / 2, (v0 + v1) / 2], [x, z] = at(...m); b.add(new T.CylinderGeometry(0.14, 0.33, 0.5, 12), C.metal, x, 13.05, z); b.add(new T.CylinderGeometry(0.03, 0.03, 0.62, 6), C.metal, x, 13.56, z);
    b.add(new T.CylinderGeometry(0.025, 0.04, 1.25, 6), C.metal, x, H + 0.72, z); const f = wall([m[0] - 0.4, m[1]], [m[0] + 0.4, m[1]]); f.box(0.12, 0.68, H + 0.78, H + 0.83, -0.02, 0.03, C.metal); f.box(0.3, 0.72, H + 1.2, H + 1.42, -0.015, 0.015, C.metal);
    const g = wall([27.45, -0.05], [28.42, -0.05]), curl: P2[] = Array.from({length: 6}, (_, i): P2 => [0.05 + 0.5 * Math.sin(i * Math.PI / 10), 8.55 - 0.5 * Math.cos(i * Math.PI / 10)]); g.slab([[0, 0], [g.len, 0], [g.len, 8.6], ...curl.reverse(), [0, 8]], -0.6, 0, C.brick);
  }

  // ==== Choir: five sides under a hipped end
  {
    const P: P2[] = [[U1, 2.3], [32.9, 2.3], [35.3, 4.65], [35.3, 8.05], [32.9, 10.4], [U1, 10.4]], top = roofY(2.3) - 0.12, apex: P3 = [32, MID, RIDGE];
    P.slice(0, 5).forEach((p, i) => {
      const f = wall(p, P[i + 1]), m = i === 0 ? 1.35 : f.len / 2, h = i === 2 ? [] : [bent(m, 0.86, i === 4 ? 5 : 4, i === 4 ? 6.6 : 5.6)]; f.wall(rect(0, f.len, 0, top), h, C.brick, 0, 0.18); h.forEach(x => window(f, x, [(x.y0 + x.y1) / 2 + 0.05])); f.box(0, f.len, top - 1.05, top - 0.94, -0.02, 0.05, C.arch);
      if (i === 0) pipe(f, 0.16, top - 0.4); if (i === 3) pipe(f, f.len - 0.12, top - 0.4); solidBox(f, 0, f.len, top - 0.12, top + 0.04, -0.12, 0.2, C.metal);
    });
    const c: P2 = [31.6, MID], e = P.map(([u, v], i): P3 => i === 0 || i === 5 ? [U1, v + (i ? 0.25 : -0.25), roofY(2.05)] : [u + (u - c[0]) * 0.07, v + (v - c[1]) * 0.062, roofY(2.05)]), back: P3 = [U1, MID, RIDGE];
    sheet([e[0], e[1], apex, back], C.tiles, 0.14); for (let i = 1; i < 4; i++) sheet([e[i], e[i + 1], apex], C.tiles, 0.14); sheet([e[4], e[5], back, apex], C.tiles, 0.14);
    for (const [y0, y1, r] of [[0, 8.3, 0.62], [8.2, 12.5, 0.4]]) { const q: P2[] = [[29.2 - r, 12.5 - r], [29.2 + r, 12.5 - r], [29.2 + r, 12.5 + r], [29.2 - r, 12.5 + r]]; q.forEach((p, i) => plain(p, q[(i + 1) % 4], y1, y0)); deck(b, q.map(p => at(...p)), y1 - 0.02, C.coping); }
    const [x, z] = at(29.2, 12.5); b.add(new T.CylinderGeometry(0.2, 0.2, 0.3, 8), C.metal, x, 12.6, z); b.add(new T.BoxGeometry(1, 0.06, 1), C.metal, x, 12.78, z);
  }

  // ==== Porch: arch, stepped top with the relief, two scrolls, tiled roof behind
  {
    const u0 = 3.5, u1 = 8.2, v = -4.5, f = wall([u0, v], [u1, v]), t = 2.4, H = 4.05, arch: Hole = {t, w: 2.15, y0: 0.05, y1: 2.78, rise: 0.36, seg: 12}, D = 1.35;
    f.wall(rect(0, f.len, 0, H), [arch], C.brick, 0, D); f.hood(arch, C.arch, 0.24, 0.05); f.face(outline(arch, 0.02), [], -D, C.brick); const leaf: Hole = {t, w: 1.24, y0: 0.12, y1: 2.3, rise: 0.16, seg: 8}; f.slab(outline(leaf), -D - 0.02, -D + 0.07, C.door);
    f.box(t - 0.012, t + 0.012, 0.14, 2.28, -D + 0.05, -D + 0.085, C.metal); for (const s of [-1, 1]) for (const [y0, y1] of [[0.35, 1], [1.2, 1.85]]) f.box(t + s * 0.31 - 0.18, t + s * 0.31 + 0.18, y0, y1, -D + 0.05, -D + 0.1, C.door);
    solidBox(f, -0.16, f.len + 0.16, H, H + 0.15, -1.05, 0.16, C.coping);
    const pier = (t0: number, t1: number, y1: number, o0: number, o1: number) => { solidBox(f, t0, t1, H + 0.13, y1, o0, o1, C.brick); solidBox(f, t0 - 0.12, t1 + 0.12, y1 - 0.01, y1 + 0.13, o0 - 0.1, o1 + 0.12, C.coping); };
    pier(t - 1.45, t + 1.45, 5.95, -0.8, -0.3); pier(t - 1.22, t + 1.22, 7, -0.95, -0.08);
    f.box(t - 0.83, t + 0.83, 4.5, 6.5, -0.1, 0, C.stone); const blob = (x: number, y: number, r: number, h: number, lean = 0, o = 0.03) => f.put(new T.SphereGeometry(1, 10, 8).scale(r, h, 0.15).rotateZ(lean).translate(t + x, y, o), C.stone);
    blob(-0.38, 5.2, 0.27, 0.56, -0.12); blob(-0.24, 5.95, 0.14, 0.17); blob(-0.12, 5.35, 0.2, 0.3, 0.5, 0.07); blob(0.02, 5.6, 0.12, 0.26, 0, 0.08); blob(0.04, 5.92, 0.1, 0.12, 0, 0.08); blob(0.4, 5.35, 0.24, 0.68, 0.06); blob(0.36, 6.15, 0.14, 0.17); blob(0.2, 5.5, 0.09, 0.42, -0.5, 0.09); for (const x of [-0.36, 0, 0.36]) blob(x, 4.62, 0.1, 0.08);
    for (const s of [-1, 1]) { f.put(new T.CylinderGeometry(0.36, 0.36, 0.62, 16).rotateX(Math.PI / 2).translate(t + s * 1.78, H + 0.5, -0.5), C.stone); solidBox(f, t + s * 1.78 - 0.33, t + s * 1.78 + 0.33, H + 0.13, H + 0.34, -0.8, -0.2, C.stone); }
    f.box(0.12, 0.86, 1.35, 2.1, -0.02, 0.1, C.door); f.box(0.2, 0.78, 1.43, 2.02, 0.08, 0.15, C.stone);
    for (const s of [0, 1]) { const g = s ? wall([u1, v], [u1, 0]) : wall([u0, 0], [u0, v]), h = s ? opening(2.6, 3.1, 1.6, 2.2) : opening(1.3, 1.8, 1.6, 2.2); g.wall(rect(0, g.len, 0, 2.95), [h], C.brick, 0, 0.14); g.glaze(h, {frame: C.white, glass: C.glass, depth: 0.11, lights: 1, bar: 0.06, rail: true}); const n = s ? 0 : g.len - 1.02; solidBox(g, n, n + 1.02, 2.9, H, -0.5, 0, C.brick); solidBox(g, s ? 1 : 0, s ? g.len : g.len - 1, 2.84, 2.96, -0.1, 0.35, C.metal); }
    const e = 2.95, r = 5.5, m = 5.85; sheet([[u0 - 0.28, 0, e], [u0 - 0.28, v + 0.95, e], [m, v + 0.95, r], [m, 0, r]].reverse() as P3[], C.tiles, 0.12); sheet([[u1 + 0.28, v + 0.95, e], [u1 + 0.28, 0, e], [m, 0, r], [m, v + 0.95, r]], C.tiles, 0.12);
    const back = wall([u1, v + 0.98], [u0, v + 0.98]); back.face([[0, 2.8], [back.len, 2.8], [back.len, H], [0, H]], [], 0, C.brick);
    // Low garden wall with a white gate
    for (const [p, q] of [[[-0.02, v], [1.3, v]], [[3, v], [3.5, v]]] as [P2, P2][]) { const g = wall(p, q); solidBox(g, 0, g.len, 0, 1.12, -0.24, 0, C.brick); solidBox(g, -0.02, g.len + 0.02, 1.1, 1.2, -0.28, 0.04, C.arch); } const w = wall([0, -0.01], [0, v]); solidBox(w, 0, w.len, 0, 1.12, -0.24, 0, C.brick); solidBox(w, 0, w.len, 1.1, 1.2, -0.28, 0.04, C.arch);
    const g = wall([1.3, v], [3, v]); for (let k = 0; k <= 10; k++) g.box(0.03 + k * 0.162, 0.055 + k * 0.162, 0.08, 1.05 + Math.abs(k - 5) * 0.03, -0.14, -0.11, C.white); for (const y of [0.12, 0.98]) g.box(0, 1.7, y, y + 0.05, -0.15, -0.1, C.white); for (const x of [0.02, 0.84, 1.62]) g.box(x, x + 0.06, 0, 1.3, -0.16, -0.09, C.white);
  }

  // ==== Low link with three small windows, and the house
  {
    const f = wall([32.7, 10.2], [32.7, 17.6]), hs = [2, 3.1, 4.2].map(t => bent(t, 0.85, 1.65, 2.95, 0.1)), d = bent(6.55, 0.95, 0.15, 2.75, 0.1); f.wall(rect(0, f.len, 0, 3.9), [...hs, d], C.brick, 0, 0.18); hs.forEach(h => window(f, h, [2.3], 2)); f.blind(d, C.side, 0.14); f.box(-0.02, f.len, 3.84, 3.98, -0.3, 0.06, C.coping);
    const w = wall([20.4, 17.9], [20.4, V1]), n = wall([26, 17.9], [20.4, 17.9]); for (const g of [w, n]) { const h = [0.3, 0.7].map(k => bent(g.len * k, 0.9, 1.2, 2.7)); g.wall(rect(0, g.len, 0, 3.9), h, C.brick, 0, 0.18); h.forEach(x => window(g, x, [2])); } deck(b, [[20.4, V1 - 0.2], [29.8, V1 - 0.2], [29.8, 10.2], [32.7, 10.2], [32.7, 17.9], [20.4, 17.9]].map(p => at(p[0], p[1])), 3.88, C.flat);
    const A = 26, B = 42.5, S = 17.55, M = 22, N1 = 27.9, N2 = 26, X = 39.15, TOP = 9.3, se = 6.15, y = (v: number) => TOP - (v < M ? (M - v) * (TOP - se) / (M - S) : (v - M) * 0.65);
    const both = (g: Front, ts: number[], skip: number[] = []) => { const lo = ts.filter(t => !skip.includes(t)).map(t => opening(t - 0.52, t + 0.52, 0.62, 2.55)), hi = ts.map(t => opening(t - 0.52, t + 0.52, skip.includes(t) ? 4.25 : 3.6, skip.includes(t) ? 5.3 : 4.95)); return {lo, hi, all: [...lo, ...hi], draw: () => { lo.forEach(h => window(g, h, [1.95], 2)); hi.forEach(h => window(g, h, [], 2)); }}; };
    const sg = wall([A, S], [B, S]), sw = both(sg, [5.4, 8.9, 10.9, 13.1], [5.4]); sg.wall(rect(0, sg.len, 0, se), sw.all, C.brick, 0, 0.18); sw.draw(); solidBox(sg, 0, sg.len, se - 0.14, se + 0.02, -0.1, 0.37, C.metal); pipe(sg, sg.len - 0.5, 5.65);
    const eg = wall([B, S], [B, N2]), arch: Hole = {t: 4.35, w: 2.15, y0: 0.05, y1: 2.6, rise: 0.25, seg: 10}, ew = both(eg, [1.65, 6.35]), attic = opening(4, 4.9, 6.6, 7.5); eg.wall([[0, 0], [eg.len, 0], [eg.len, y(N2)], [M - S, TOP], [0, se]], [arch, ...ew.all, attic], C.brick, 0, 0.18); ew.draw(); window(eg, attic, [], 2);
    eg.rim(outline(arch), -1.1, -0.18, C.brick, true); eg.face(outline(arch), [], -1.1, C.brick); eg.hood(arch, C.arch, 0.22, 0.05); eg.slab(rect(3.6, 4.6, 0.1, 2.2), -1.12, -1.03, C.side);
    const ng = [wall([B, N2], [X, N2]), wall([X, N1], [A, N1])]; ng.forEach((g, i) => { const v = i ? N1 : N2, h = both(g, i ? [2, 5, 8, 11] : [1.7]); const up = h.all.filter(x => x.y1 < y(v) - 0.25); g.wall(rect(0, g.len, 0, y(v)), up, C.brick, 0, 0.18); up.forEach(x => window(g, x, x.y0 < 1 ? [1.95] : [], 2)); solidBox(g, 0, g.len, y(v) - 0.14, y(v) + 0.02, -0.1, 0.37, C.metal); });
    const st = wall([X, N2], [X, N1]); st.wall([[0, 0], [st.len, 0], [st.len, y(N1)], [0, y(N2)]], [], C.brick);
    const wg = wall([A, N1], [A, S]), gw = both(wg, [2.6, 7.4]); const wh = gw.all.filter(h => h.y0 > 3 || h.t < 6); wg.wall([[0, 0], [wg.len, 0], [wg.len, se], [N1 - M, TOP], [0, y(N1)]], wh, C.brick, 0, 0.18); wh.forEach(h => window(wg, h, h.y0 < 1 ? [1.95] : [], 2));
    const lift = 0.06, q = (u: number, v: number): P3 => [u, v, y(v) + lift]; sheet([q(A - 0.15, S - 0.3), q(B + 0.15, S - 0.3), q(B + 0.15, M), q(A - 0.15, M)], C.tiles, 0.14); sheet([q(X, N1 + 0.3), q(A - 0.15, N1 + 0.3), q(A - 0.15, M), q(X, M)], C.tiles, 0.14); sheet([q(B + 0.15, N2 + 0.3), q(X, N2 + 0.3), q(X, M), q(B + 0.15, M)], C.tiles, 0.14);
    for (const u of [28.2, 41.3]) { const g = wall([u, 21.75], [u + 0.7, 21.75]); solidBox(g, 0, 0.7, 8.6, 10.1, -0.5, 0, C.brick); solidBox(g, -0.05, 0.75, 10.08, 10.18, -0.55, 0.05, C.coping); }
    const dg = wall([33.2, 18.6], [35.4, 18.6]), dh = opening(0.12, 2.08, 7.2, 7.98); dg.wall(rect(0, 2.2, 6.75, 8.15), [dh], C.coping, 0, 0.1); window(dg, dh, [], 3); solidBox(dg, 0.001, 2.199, 6.75, 8.15, -2.2, -0.3, C.coping); solidBox(dg, -0.08, 2.28, 8.13, 8.25, -2.4, 0.12, C.flat);
  }
}
