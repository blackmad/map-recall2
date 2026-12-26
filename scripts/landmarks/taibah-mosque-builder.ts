import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {turned} from './flat-block-kit';
import {opening, rect, solidBox, strokeLetters, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './taibah-mosque-footprints.json';

/**
 * Taibah mosque, Kraaiennest (1984, enlarged since): white brick walls with pointed windows in lilac-grey panels, two tall minarets at the
 * front, two lower ones halfway, ribbed brown domes and a green name over the entrance. All four sides are measured on panoramas of September 2025
 * laid flat on them, plan on the register, heights on the photographs and the national height scan. Under the metro viaduct the older part
 * keeps its bare concrete walls and its round stair.
 *
 * Axes: `u` to the left as seen from the entrance front, `v` out of that front (the building behind it negative); y = 0 is the pavement.
 */
const C = {brick: 'brick', panel: 'pink', white: 'white', glass: 'glass', green: 'green', dome: 'copper', bare: 'concrete', trim: 'stone', dark: 'dark', metal: 'greyBrick', door: 'bronze'} as const;
const A: P2 = [15.3, 0], B: P2 = [-15.4, 0], S: P2 = [-15.4, -43.8], D: P2 = [7.1, -43.8], M: P2 = [11, -31.1], E: P2 = [15.6, -16.3], K: P2 = [15.3, -10.5], TOP = 9.35;

export function buildTaibahMosque(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall, sheet} = turned(tools, source.anchorRD, [127203.7, 480958.7], 313.7);
  const arch = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1, rise: w * 0.62, pointed: true});
  const lathe = (u: number, v: number, prof: P2[], c: Col, n = 8, turn = Math.PI / 8 - 313.7 * Math.PI / 180) => { const p = at(u, v), g = new T.LatheGeometry(prof.map(([r, y]) => new T.Vector2(r, y)), n); b.add(n < 12 ? flat(g) : g, c, p[0], 0, p[1], turn); };
  const flat = (g: T.BufferGeometry) => { const q = g.toNonIndexed(); q.computeVertexNormals(); return q; };
  /** Ball, stem and crescent. */
  const crescent = (u: number, v: number, y: number, r: number) => { const p = at(u, v); lathe(u, v, [[0.02, y + 3.4 * r], [0.06, y + 3.2 * r], [0.05, y + 2.6 * r], [r * 0.4, y + 2.1 * r], [r * 0.15, y + 1.7 * r], [r * 0.55, y + r], [r * 0.2, y + 0.4 * r], [r * 0.3, y]].reverse() as P2[], C.metal, 8); b.add(new T.TorusGeometry(r, r * 0.14, 5, 14, 5.1).rotateZ(Math.PI / 2 + 0.6), C.metal, p[0], y + 4.4 * r, p[1], 0.8); };

  // ==== Walls: every window stands in a lilac panel sunk in the brick
  type Kind = 'tall' | 'two' | 'short' | 'low' | 'half';
  /** One column of windows: what stands on the upper floors and what on the ground. */
  const column = (t: number, kinds: Kind[], w = 1.65) => kinds.map((k): {panel: Hole; holes: Hole[]} => {
    const h = w / 2 + 0.4, p = (y0: number, y1: number) => opening(t - h, t + h, y0, y1);
    if (k === 'low') return {panel: p(0.02, 2.55), holes: [arch(t, w, 0.12, 2.2)]};
    if (k === 'half') return {panel: p(0.02, 2.55), holes: [arch(t, w, 0.82, 2.2)]};
    if (k === 'short') return {panel: p(5.62, 8.32), holes: [arch(t, w, 5.78, 7.98)]};
    if (k === 'tall') return {panel: p(3.32, 8.32), holes: [arch(t, w, 3.45, 7.98)]};
    return {panel: p(3.32, 8.32), holes: [arch(t, w, 5.75, 7.98), opening(t - w / 2, t + w / 2, 3.45, 5.1)]};
  });
  const side = (a: P2, z: P2, cols: {panel: Hole; holes: Hole[]}[], more: {panel: Hole; holes: Hole[]}[] = [], extra: Hole[] = []) => {
    const f = wall(a, z), all = [...cols, ...more]; f.wall(rect(0, f.len, 0, TOP), [...all.map(k => k.panel), ...extra], C.brick, 0, 0.09);
    for (const {panel: p, holes} of all) { f.wall(rect(p.t - p.w / 2, p.t + p.w / 2, p.y0, p.y1), holes, C.panel, -0.08, 0.12); if (p.y0 > 0.1) f.box(p.t - p.w / 2 - 0.05, p.t + p.w / 2 + 0.05, p.y0 - 0.08, p.y0 + 0.03, -0.1, 0.06, C.trim); }
    for (const {holes} of cols) for (const h of holes) f.glaze(h, {frame: C.white, glass: C.glass, depth: 0.12, lights: 2, transoms: !h.pointed || h.y1 - h.y0 < 1.5 ? [] : h.y1 - h.y0 > 4 ? [5.2, h.y1 - h.rise! - 0.1] : [h.y1 - h.rise! - 0.1], bar: 0.08, rail: true}, -0.08);
    solidBox(f, 0, f.len, TOP - 0.16, TOP + 0.09, -0.3, 0.07, C.trim); return f;
  };
  const doorway = (f: Front, h: Hole, lights: number, ys: number[]) => {
    f.glaze(h, {frame: C.white, glass: C.glass, depth: 0.14, lights, transoms: ys, bar: 0.1, rail: true}, -0.08);
    const n = 4, a = h.t - h.w / 2 + 0.12, d = (h.w - 0.24) / n; for (let k = 0; k < n; k++) for (const [x0, x1, y0, y1] of [[0.03, 0.11, 0.16, 2.25], [d - 0.11, d - 0.03, 0.16, 2.25], [0.03, d - 0.03, 0.16, 0.42], [0.03, d - 0.03, 2.12, 2.25]]) f.box(a + k * d + x0, a + k * d + x1, y0, y1, -0.2, -0.12, C.green);
  };
  const T0 = 15.3, front = side(A, B, [11.15, 7.9, 4.7, -5.5, -8.75, -12].flatMap(u => column(T0 - u, ['tall', 'low'])), [{panel: opening(T0 - 2.75, T0 + 3.45, 0.02, 9.12), holes: [arch(T0 + 0.35, 5.15, 0.12, 8.45)]}]), c = T0 + 0.35;
  solidBox(front, c - 3.95, c + 3.95, TOP - 0.02, 10.65, -0.9, 0, C.brick); solidBox(front, c - 4.02, c + 4.02, 10.6, 10.72, -0.96, 0.07, C.trim); doorway(front, arch(c, 5.15, 0.12, 8.45), 4, [2.45, 3.45, 5.75]);
  strokeLetters(front, 'TAIBAH', c, 10.06, 0.06, 0.78, C.green, 4.9, 0.12, 0.08);
  const south = side(B, S, [4.24, 7.46, 10.7, 13.92, 17.1, 20.4, 23.6, 26.8, 34.2, 37.4, 40.6].flatMap((t, i) => column(t, i === 3 || i === 4 ? ['short'] : ['two', 'low'])), [{panel: opening(12.65, 18.4, 0.02, 4.7), holes: [arch(15.52, 4.4, 0.12, 4.15)]}]); doorway(south, arch(15.52, 4.4, 0.12, 4.15), 4, [2.45]);
  const east = side(S, D, [3.2, 6.4, 9.6, 12.8, 16, 19.25].flatMap((t, i) => column(t, i === 3 || i === 4 ? ['short'] : i === 2 || i === 5 ? ['two', 'half'] : ['two', 'low'])), [{panel: opening(11.75, 17.45, 0.02, 4.9), holes: [arch(14.6, 4.4, 0.12, 4.45)]}]); doorway(east, arch(14.6, 4.4, 0.12, 4.45), 4, [2.45]);
  const slant = side(D, M, [3.6, 6.75].flatMap(t => column(t, ['two', 'low'])), [], [arch(9.5, 1.1, 0.1, 2.65)]); slant.blind(arch(9.5, 1.1, 0.1, 2.65), C.white, 0.08);
  const north = side(K, A, [[1.15, 0.95], [3.75, 1.65], [6.95, 1.65]].flatMap(([t, w]) => column(t, t < 2 ? ['two'] : ['two', 'low'], w)));

  // ==== The older part under the viaduct: bare concrete, stair windows, a round stair
  const old = wall(M, E), strips = [4.6, 14.2].map(t => opening(t - 0.5, t + 0.5, 0.5, 8.6)), sq = [8.7, 10.4].flatMap(t => [1.45, 4.35, 7.2].map(y => opening(t - 0.56, t + 0.56, y, y + 1.4)));
  old.wall(rect(0, old.len, 0, TOP), [...strips, ...sq], C.bare, 0, 0.16); strips.forEach(h => old.glaze(h, {frame: C.white, glass: C.glass, depth: 0.14, lights: 1, transoms: [1.4, 2.8, 4.4, 5.7, 7.2], bar: 0.07, rail: true})); sq.forEach(h => old.glaze(h, {frame: C.white, glass: C.glass, depth: 0.14, lights: 1, bar: 0.07, rail: true}));
  solidBox(old, 0, old.len, TOP - 0.1, 9.7, -0.3, 0.05, C.bare); lathe(17.45, -13.9, [[2.75, 0], [2.75, 10.55], [2.55, 10.62], [0, 10.62]], C.bare, 24);
  wall(E, K).wall(rect(0, Math.hypot(E[0] - K[0], E[1] - K[1]), 0, TOP), [], C.bare);
  sheet([A, B, S, D, M, E, K].map(([u, v]) => [u, v, TOP]), C.dark);

  // ==== Minarets: a shaft with slits, then platforms with a green edge, one narrower than the other
  const eave = (u: number, v: number, r0: number, r: number, y0: number, y1: number) => {
    lathe(u, v, [[0, y0], [r0, y0], [r, y1 - 0.25], [0, y1 - 0.25]], C.trim); lathe(u, v, [[0, y1 - 0.25], [r, y1 - 0.25], [r + 0.07, y1 - 0.22], [r + 0.07, y1], [0, y1]], C.green);
    for (let k = 0; k < 8; k++) { const q = k * Math.PI / 4, m = (y0 + y1) / 2 + 0.05, e = (r0 + r) / 2 * 0.93, w = wall([u + e * Math.cos(q) + 0.5 * Math.sin(q), v + e * Math.sin(q) - 0.5 * Math.cos(q)], [u + e * Math.cos(q) - 0.5 * Math.sin(q), v + e * Math.sin(q) + 0.5 * Math.cos(q)]); w.box(0.39, 0.61, m - 0.22, m + 0.22, -0.05, 0.1, C.green); }
    const n = 8, ring = Array.from({length: n}, (_, k): P2 => { const q = (k + 0.5) * Math.PI / 4; return [u + r * Math.cos(q), v + r * Math.sin(q)]; });
    ring.forEach((p, k) => { const w = wall(p, ring[(k + 1) % n]); w.box(0, w.len, y1 + 0.98, y1 + 1.03, -0.03, 0.02, C.metal); const m = Math.round(w.len / 0.3); for (let i = 0; i < m; i++) w.box(i * w.len / m - 0.012, i * w.len / m + 0.012, y1, y1 + 1, -0.02, 0.01, C.metal); });
  };
  /** Slits in the flat sides of a shaft whose sides lie `r` from its middle. */
  const slits = (u: number, v: number, r: number, ys: P2[], w: number, dirs: number[]) => { for (const k of dirs) { const q = k * Math.PI / 4, f = wall([u + r * Math.cos(q) + 0.5 * Math.sin(q), v + r * Math.sin(q) - 0.5 * Math.cos(q)], [u + r * Math.cos(q) - 0.5 * Math.sin(q), v + r * Math.sin(q) + 0.5 * Math.cos(q)]); for (const [y0, y1] of ys) { f.box(0.5 - w / 2 - 0.05, 0.5 + w / 2 + 0.05, y0 - 0.05, y1 + 0.05, -0.05, 0.05, C.trim); f.box(0.5 - w / 2, 0.5 + w / 2, y0, y1, -0.05, 0.1, C.metal); } } };
  const top = (u: number, v: number, r: number, y: number, h: number) => { lathe(u, v, [[r, y], [r, y + h * 0.55], [r * 1.28, y + h]], C.trim); slits(u, v, r * 0.924, [[y + 0.35, y + h * 0.55]], 0.2, [0, 1, 2, 3, 4, 5, 6, 7]); lathe(u, v, [[r * 1.28, y + h], [r * 1.05, y + h + 0.05], [r * 1.05, y + h + r * 1.25], [r * 0.75, y + h + r * 1.75], [0, y + h + r * 2]], C.dome); crescent(u, v, y + h + r * 2 - 0.05, 0.36); };
  const cos = Math.cos(Math.PI / 8), foot: P2[] = [[1.75, 3.15], [4.7, 6.1], [7.65, 9.05]], shaft = (u: number, v: number, r: number, y0: number, y1: number) => lathe(u, v, [[r, y0], [r, y1]], C.brick);
  /** The foot of a shaft: eight flat sides, with real openings for the three windows above each other on the sides in `dirs`. */
  const footShaft = (u: number, v: number, r: number, y1: number, dirs: number[]) => { for (let k = 0; k < 8; k++) {
    const q = (k + 0.5) * Math.PI / 4, z = (k - 0.5) * Math.PI / 4, f = wall([u + r * Math.cos(z), v + r * Math.sin(z)], [u + r * Math.cos(q), v + r * Math.sin(q)]), wins = dirs.includes(k) ? foot.map(([y0, top]) => opening(f.len / 2 - 0.23, f.len / 2 + 0.23, y0 - 0.05, top + 0.05)) : [];
    f.wall(rect(0, f.len, 0, y1), wins, C.brick, 0, 0.14); wins.forEach(h => f.glaze(h, {frame: C.white, glass: C.glass, depth: 0.1, lights: 1, bar: 0.035}));
  } };
  for (const [u, v] of [[15.2, -0.1], [-15.36, -0.22]] as P2[]) {
    footShaft(u, v, 1.72, 11, u > 0 ? [0, 1, 2, 3, 7] : [1, 2, 3, 4, 5]); eave(u, v, 1.72, 2.4, 11, 12.55);
    shaft(u, v, 1.27, 12.5, 17.7); slits(u, v, 1.27 * cos, [[16.6, 17.35]], 0.22, [0, 1, 2, 3, 4, 5, 6, 7]); eave(u, v, 1.27, 1.85, 17.7, 19.05);
    shaft(u, v, 1.06, 19, 22.1); slits(u, v, 1.06 * cos, [[21.5, 21.85]], 0.22, [0, 1, 2, 3, 4, 5, 6, 7]); eave(u, v, 1.06, 1.5, 22.1, 23.4); top(u, v, 0.8, 23.4, 2.3);
  }
  for (const [u, v, d] of [[-15.6, -30.65, [3, 4, 5]], [11.15, -30.9, [7, 0, 1]]] as [number, number, number[]][]) {
    footShaft(u, v, 1.55, 11, d); eave(u, v, 1.55, 2.15, 11, 12.55); shaft(u, v, 1.1, 12.5, 15.5); slits(u, v, 1.1 * cos, [[14.85, 15.3]], 0.22, [0, 1, 2, 3, 4, 5, 6, 7]); eave(u, v, 1.1, 1.5, 15.5, 16.75); top(u, v, 0.8, 16.75, 2.1);
  }
  footShaft(-14.75, -43.35, 1.5, 9.5, [4, 5, 6]); lathe(-14.75, -43.35, [[1.56, 9.2], [1.56, 9.55], [0, 9.55]], C.trim);

  // ==== Ribbed domes
  const dome = (u: number, v: number, r: number, y: number, h: number, n: number, drum = 0) => {
    if (drum) lathe(u, v, [[r * 1.02, 9], [r * 1.02, y]], C.trim, 16); lathe(u, v, [[r, y], ...Array.from({length: 9}, (_, k): P2 => { const q = (k + 1) * Math.PI / 20; return [r * (k < 8 ? Math.cos(q * 0.98) : 0.12), y + h * Math.sin(q)]; }), [0, y + h * 1.03]], C.dome, n);
    for (let k = 0; k < n; k++) { const q = k * 2 * Math.PI / n, pts = Array.from({length: 7}, (_, i) => { const e = i * Math.PI / 13.5, p = at(u + (r + 0.03) * Math.cos(e) * Math.cos(q), v + (r + 0.03) * Math.cos(e) * Math.sin(q)); return new T.Vector3(p[0], y + (h + 0.03) * Math.sin(e), p[1]); }); b.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 6, 0.035, 3, false), C.dome); }
    crescent(u, v, y + h * 1.02, Math.max(0.36, r * 0.09));
  };
  dome(0.2, -20.8, 6.5, 9.2, 7.6, 24); dome(-0.35, -3.6, 2.1, 10.9, 2.6, 16, 1); dome(-1.5, -38, 1.95, 9.2, 1.6, 16);
}
