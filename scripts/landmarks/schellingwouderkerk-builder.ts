import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deepFoot, turned} from './flat-block-kit';
import {deck, opening, rect, solidBox, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './schellingwouderkerk-footprints.json';

/**
 * Church of Schellingwoude (1866): a small white-plastered village church with a tiled roof, a square tower that rises out of its gable, louvres
 * and gold clocks, and a grey spirelet with ball, cross and weathercock. Front, south side and the choir wall with its wooden steps are measured on
 * panoramas of January 2019 laid flat on them, plan on the register, heights on the national height scan. The north side repeats the south one;
 * the east wall of the choir is on no photo.
 *
 * Axes: `u` to the left as seen from the front (north), `v` out of the front; y = 0 is the pavement before the porch.
 */
const C = {wall: 'stone', foot: 'greyBrick', tile: 'slate', white: 'white', trim: 'pink', glass: 'glass', dark: 'dark', door: 'bronze', lead: 'concrete', gold: 'ochre', brick: 'brick'} as const;
const HALF = 4.22, EAVE = 6.6, RIDGE = 10.5, BACK = -14.3, SLOPE = (RIDGE - 6.35) / 4.5;

export function buildSchellingwouderkerk(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall, sheet} = turned(deepFoot(tools), source.anchorRD, [126275.55, 488492.41], 257.6);
  const arched = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1, rise: w / 2});
  /** An iron window with a cross in every pane. */
  const iron = (f: Front, h: Hole) => {
    const n = 3, top = h.y1 - h.w / 2, d = (top - h.y0) / n, l = Math.hypot(h.w, d); f.glaze(h, {frame: C.dark, glass: C.glass, depth: 0.16, lights: 1, transoms: [1, 2, 3].map(k => h.y0 + k * d), bar: 0.045, rail: true});
    for (let k = 0; k < n; k++) for (const s of [-1, 1]) f.put(new T.BoxGeometry(l - 0.08, 0.03, 0.03).rotateZ(s * Math.atan2(d, h.w)).translate(h.t, h.y0 + (k + 0.5) * d, -0.12), C.dark);
    f.box(h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05, h.y0 - 0.07, h.y0 + 0.03, -0.06, 0.06, C.trim);
  };
  const anchor = (f: Front, t: number, y: number) => f.box(t - 0.05, t + 0.05, y - 0.17, y + 0.17, -0.01, 0.05, C.dark);

  // ==== Front gable
  const f = wall([HALF, 0], [-HALF, 0]), c = HALF, side = [-1, 1].map(s => arched(c + s * 2.86, 0.98, 3.5, 5.45)), gy = (t: number) => RIDGE + 0.12 - SLOPE * Math.abs(t - c);
  [[0, c - 1.48], [c + 1.48, f.len]].forEach(([p, q], i) => {
    const ring: P2[] = [[p, 0], [q, 0], [q, gy(q)], [p, gy(p)]]; f.wall(ring, [side[i]], C.wall, 0, 0.2); f.rim(ring, -0.25, 0, C.wall, false, (a, z) => a[1] === 0 && z[1] === 0); f.tris([ring[0], ring[2], ring[1], ring[0], ring[3], ring[2]].map(k => [k[0], k[1], -0.25]), C.wall);
  });
  side.forEach(h => iron(f, h));
  for (const s of [-1, 1]) {
    const a: P2 = [c + s * (HALF + 0.3), gy(0) - 0.3 * SLOPE - 0.02], z: P2 = [c + s * 1.4, gy(c + 1.4)], up: P2[] = [a, z, [z[0], z[1] + 0.2], [a[0], a[1] + 0.2]]; f.prism(s < 0 ? up : up.reverse(), -0.3, 0.12, C.trim);
    const [p, q] = s < 0 ? [0, c - 1.5] : [c + 1.5, f.len]; f.box(p, q, 0, 1.4, 0, 0.05, C.foot); f.box(p, q, 3.3, 3.42, 0, 0.05, C.trim); anchor(f, c + s * 3.95, 5.7);
  }

  // ==== Tower: rises out of the gable, a hand's breadth in front of it
  const W = 1.5, DEEP = -3, TOP = 13.2, faces = [wall([W, 0.12], [-W, 0.12]), wall([-W, 0.12], [-W, DEEP]), wall([-W, DEEP], [W, DEEP]), wall([W, DEEP], [W, 0.12])];
  faces.forEach((w, i) => {
    const m = w.len / 2, middle = arched(m, 0.98, 5.1, 7.1), pair = [-1, 1].map(s => arched(m + s * 0.63, 0.76, 9.45 + (i === 0 ? 0 : 0.7), 11.05 + (i === 0 ? 0 : 0.3))), holes = i === 0 ? [middle, ...pair] : i === 2 ? [] : pair;
    w.wall(rect(0, w.len, i === 0 ? 0 : 6.2, TOP), holes, C.wall, 0, 0.16); if (i === 0) { iron(w, middle); w.box(0, w.len, 5, 5.1, 0, 0.05, C.trim); w.box(0, w.len, 0, 1.4, 0, 0.05, C.foot); }
    for (const h of i === 2 ? [] : pair) { w.blind(h, C.dark, 0.15); const n = i === 0 ? 5 : 4, d = (h.y1 - 0.38 - h.y0) / n; for (let k = 0; k <= n; k++) w.box(h.t - h.w / 2, h.t + h.w / 2, h.y0 + k * d - 0.03, h.y0 + k * d + 0.06, -0.14, 0.03, C.trim); }
    w.put(new T.CylinderGeometry(0.55, 0.55, 0.08, 20).rotateX(Math.PI / 2).translate(m, 12.4, 0.025), C.dark);
    for (let k = 0; k < 12; k++) { const q = k * Math.PI / 6; w.put(new T.BoxGeometry(0.055, 0.16, 0.05).rotateZ(-q).translate(m + 0.43 * Math.sin(q), 12.4 + 0.43 * Math.cos(q), 0.075), C.gold); }
    for (const [q, l] of [[-0.2, 0.26], [2, 0.38]]) w.put(new T.BoxGeometry(0.05, l, 0.04).translate(0, l / 2 - 0.05, 0).rotateZ(-q).translate(m, 12.4, 0.09), C.gold);
    for (const y of [12.4, 10.35]) for (const s of [-1, 1]) w.box(m + s * 1.27 - 0.07, m + s * 1.27 + 0.07, y - 0.07, y + 0.07, -0.01, 0.06, C.dark); if (i === 0) for (const s of [-1, 0, 1]) anchor(w, m + s * 1.27, 8.65);
    w.box(-0.02, w.len + 0.02, 13, 13.08, -0.02, 0.06, C.trim);
  });
  deck(b, ([[W, 0.12], [W, DEEP], [-W, DEEP], [-W, 0.12]] as P2[]).map(p => at(...p)), TOP, C.lead);
  // the cornice widens in three steps
  const plate = (g: number, y0: number, y1: number, k: typeof C.trim | typeof C.lead) => { const w = wall([W + g, 0.12 + g], [-W - g, 0.12 + g]); solidBox(w, 0, w.len, y0, y1, DEEP - 0.12 - 2 * g, 0, k); };
  plate(0.12, 13.12, 13.45, C.trim); plate(0.28, 13.42, 13.75, C.trim); plate(0.47, 13.72, 14.15, C.trim); plate(0.5, 14.13, 14.22, C.lead);
  const [x, z] = at(0, (0.12 + DEEP) / 2), cone = (r0: number, r1: number, y0: number, y1: number, k: 'concrete' | 'ochre' | 'dark', n = 8) => b.add(new T.CylinderGeometry(r1, r0, y1 - y0, n), k, x, (y0 + y1) / 2, z);
  cone(1.3, 0.5, 14.2, 14.5, C.lead); cone(0.5, 0.09, 14.45, 17.1, C.lead); b.add(new T.SphereGeometry(0.17, 10, 7), C.gold, x, 17.2, z); cone(0.03, 0.03, 17.3, 18.6, C.dark, 5);
  { const w = wall([1, -1.44], [-1, -1.44]); w.box(0.58, 1.42, 17.85, 17.91, -0.03, 0.03, C.dark); w.prism([[0.7, 18.62], [1.05, 18.5], [1.22, 18.75], [1.18, 19.05], [1.08, 19.08], [1.02, 18.85], [0.8, 18.95]], -0.03, 0.03, C.gold); }
  for (const u of [-1.75, 1.75]) for (const v of [0.35, -3.2]) { const p = at(u, v); b.add(new T.ConeGeometry(0.07, 0.55, 6), C.lead, p[0], 14.47, p[1]); }

  // ==== Porch
  const P = 1.32, V = 2.4, PE = 3.35, PR = 4.95, front = wall([P, V], [-P, V]), pr: P2[] = [[0, 0], [2 * P, 0], [2 * P, PE], [P, PR], [0, PE]], door = opening(P - 0.92, P + 0.92, 0.42, 3.15);
  front.wall(pr, [door], C.wall, 0, 0.2); front.rim(pr, -0.2, 0, C.wall, false, (p, q) => p[1] === 0 && q[1] === 0); front.blind(door, C.door, 0.18); for (const k of [-0.46, 0, 0.46]) front.box(P + k - 0.012, P + k + 0.012, 0.45, 3.1, -0.19, -0.15, C.dark);
  front.box(P - 0.95, P + 0.95, 3.13, 3.25, -0.1, 0.05, C.trim); front.prism([[P - 0.78, 3.3], [P + 0.78, 3.3], [P, 4.25]], -0.05, 0.03, C.trim); front.slab([[P - 0.6, 3.36], [P + 0.6, 3.36], [P, 4.1]], 0, 0.075, C.glass); for (const s of [-1, 1]) front.put(new T.BoxGeometry(0.62, 0.05, 0.05).rotateZ(s * 0.87).translate(P + s * 0.2, 3.58, 0.08), C.trim);
  for (const s of [-1, 1]) {
    const w = s < 0 ? wall([-P, V], [-P, 0]) : wall([P, 0], [P, V]); w.wall(rect(0, w.len, 0, PE), [], C.wall); w.box(0, w.len, 0, 1.4, 0, 0.05, C.foot); front.box(s < 0 ? 0 : P + 0.95, s < 0 ? P - 0.95 : 2 * P, 0, 1.4, 0, 0.05, C.foot);
    sheet([[s * (P + 0.22), V + 0.16, PE - 0.22], [s * (P + 0.22), 0, PE - 0.22], [0, 0, PR + 0.08], [0, V + 0.16, PR + 0.08]], C.trim, 0.16);
  }
  for (const [o, y] of [[0.62, 0.14], [0.32, 0.28], [0.02, 0.42]]) solidBox(front, P - 1.05, P + 1.05, 0, y, o ? 0 : -0.02, o + 0.3, C.brick);

  // ==== Nave and choir
  const sides: [P2, P2, number[]][] = [[[-HALF, 0], [-HALF, BACK], [2.56, 7.04, 11.5]], [[HALF, BACK], [HALF, 0], [2.8, 7.26, 11.74]]];
  sides.forEach(([p, q, ts]) => {
    const w = wall(p, q), h = ts.map(t => arched(t, 0.92, 3.35, 5.15)); w.wall(rect(0, w.len, 0, EAVE), h, C.wall, 0, 0.2); h.forEach(k => iron(w, k));
    for (const t of [4.8, 9.3, ...(p[0] < 0 ? [13.95] : [0.35])]) { w.box(t - 0.28, t + 0.28, 0.12, 1.4, 0, 0.09, C.trim); for (const y of [2.1, 3.8, 5.75]) w.box(t - 0.07, t + 0.07, y - 0.07, y + 0.07, -0.01, 0.05, C.dark); }
    w.box(0, w.len, 0, 0.14, 0, 0.04, C.dark); solidBox(w, 0, w.len, 6.2, 6.4, -0.05, 0.22, C.trim); w.box(0.62, 0.72, 0, 6.2, 0.03, 0.13, C.trim);
  });
  const hip: P2[] = [[-HALF, BACK], [-2.3, -17.6], [2.35, -17.6], [HALF, BACK]], out: P2[] = [[-4.52, BACK], [-2.46, -17.92], [2.51, -17.92], [4.52, BACK]];
  hip.slice(0, -1).forEach((p, i) => {
    const w = wall(p, hip[i + 1]), m = w.len / 2, win = i === 1 ? [] : [arched(m - 0.1, 0.86, 3.4, 5.1)], exit = i === 0 ? [opening(m - 0.45, m + 0.25, 1, 2.75)] : [], low = i === 1 ? [-1.2, 1.2].map(k => opening(m + k - 0.4, m + k + 0.4, 2.2, 3.6)) : [];
    w.wall(rect(0, w.len, 0, EAVE), [...win, ...exit, ...low], C.wall, 0, 0.2); win.forEach(h => iron(w, h)); exit.forEach(h => w.blind(h, C.door, 0.1)); low.forEach(h => w.glaze(h, {frame: C.white, glass: C.glass, depth: 0.12, lights: 2, transoms: [3.1], bar: 0.05, rail: true}));
    w.box(0, w.len, 0, 0.14, 0, 0.04, C.dark); solidBox(w, 0, w.len, 6.2, 6.4, -0.05, 0.22, C.trim); sheet([[...out[i], 6.35], [...out[i + 1], 6.35], [0, BACK + 0.1, RIDGE]], C.tile, 0.12);
    if (i === 0) { solidBox(w, m - 0.55, m + 0.35, 0.86, 0.95, -0.02, 0.6, C.trim); for (let k = 0; k < 4; k++) solidBox(w, m + 0.35 + k * 0.24, m + 0.6 + k * 0.24, 0.74 - k * 0.2, 0.8 - k * 0.2, 0.02, 0.58, C.trim); for (const o of [0.05, 0.55]) w.prism([[m + 0.3, 0.85], [m + 0.42, 0.95], [m + 1.42, 0.1], [m + 1.3, 0]].reverse() as P2[], o - 0.03, o + 0.03, C.trim); w.box(m + 0.36, m + 0.41, 0.9, 1.75, 0.53, 0.58, C.trim); w.prism([[m + 0.36, 1.68], [m + 0.36, 1.75], [m + 1.38, 0.92], [m + 1.38, 0.85]], 0.53, 0.58, C.trim); w.box(m + 1.33, m + 1.38, 0, 0.9, 0.53, 0.58, C.trim); }
  });
  for (const s of [-1, 1]) sheet([[s * 4.52, -0.25, 6.35], [s * 4.52, BACK, 6.35], [0, BACK + 0.1, RIDGE], [0, -0.25, RIDGE]], C.tile, 0.12);
  { const w = wall([1.8, -16.6], [1.2, -16.6]); solidBox(w, 0, w.len, 7.2, 9, -0.5, 0, C.brick); solidBox(w, -0.06, w.len + 0.06, 8.98, 9.08, -0.56, 0.06, C.lead); }
}
