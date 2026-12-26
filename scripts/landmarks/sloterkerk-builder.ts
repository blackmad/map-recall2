import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deepFoot, turned} from './flat-block-kit';
import {deck, opening, outline, rect, round, solidBox, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './sloterkerk-footprints.json';

/**
 * Sloterkerk (1861), the village church of Sloten: a brown brick hall under one tiled roof with five tall arched windows a side, stone pinnacles
 * on the front corners, and a slim tower that carries a white wooden lantern with gables and clocks under a slate spire. West front and north
 * side are measured on panoramas of 2021 to 2025 laid flat, plan on the register, roofs, lantern and spire on the national height scan. The
 * south side repeats the north one (the photos show the same five windows); the low walls of the apse stand behind hedges and are plain.
 *
 * Axes: `u` eastwards along the church, `v` northwards, y = 0 is the pavement before the tower (0.3 m below NAP).
 */
const C = {brick: 'brick', ring: 'greyBrick', stone: 'stone', wood: 'concrete', white: 'white', glass: 'glass', dark: 'dark', tile: 'slate', spire: 'copper', zinc: 'pink', door: 'bronze', gold: 'ochre'} as const;
const W = -11.7, E = 11.5, N = 5.95, S = -6.4, M = (N + S) / 2, EAVE = 9.5, RID = 14.3, K = (RID - EAVE) / (N - M), CAP = 10.75;

export function buildSloterkerk(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall, sheet} = turned(deepFoot(tools), source.anchorRD, [114835, 483970.5], -15.7);
  const iron = (f: Front, h: Hole, lights: number, o = 0) => {
    f.glaze(h, {frame: C.dark, glass: C.glass, depth: 0.2, lights, transoms: Array.from({length: Math.floor((h.y1 - (h.rise ?? 0) - h.y0) / 0.56)}, (_, k) => h.y0 + (k + 1) * 0.56), bar: 0.05, rail: true}, o);
    f.hood(h, C.ring, 0.26, 0.045, 0, o); f.box(h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, h.y0 - 0.16, h.y0 + 0.05, o - 0.08, o + 0.09, C.stone);
  };
  /** The brick frieze of small hanging points under a gutter. */
  const teeth = (f: Front, a: number, z: number, y: number, h: number, o = 0) => { const n = Math.round((z - a) / 0.46), s = (z - a) / n, low = Array.from({length: n}, (_, k): P2[] => [[a + k * s, y - h * 0.45], [a + (k + 0.5) * s, y - h]]).flat(); f.slab([...low, [z, y - h * 0.45], [z, y], [a, y]], o, o + 0.06, C.brick); };
  /** A round window with a cross of bars, in its own ring of brick. */
  const circle = (t: number, y: number, r: number, n = 16) => Array.from({length: n}, (_, k): P2 => [t + r * Math.cos(k * 2 * Math.PI / n), y + r * Math.sin(k * 2 * Math.PI / n)]);
  const eyeAt = (f: Front, t: number, y: number, r: number, o = 0) => {
    f.rim(circle(t, y, r), o - 0.18, o, C.brick, true); f.face(circle(t, y, r), [], o - 0.18, C.glass); f.face(circle(t, y, r), [circle(t, y, r - 0.07)], o - 0.12, C.dark);
    for (const k of [0, 1]) f.face(k ? rect(t - 0.03, t + 0.03, y - r + 0.05, y + r - 0.05) : rect(t - r + 0.05, t + r - 0.05, y - 0.03, y + 0.03), [], o - 0.115 + k * 0.005, C.dark); f.slab(circle(t, y, r + 0.24), o, o + 0.05, C.ring, [circle(t, y, r)]);
  };
  const line = (d: number) => RID - K * d;

  // ==== Hall: two long sides of five windows
  for (const north of [true, false]) {
    const f = north ? wall([E, N], [W, N]) : wall([W, S], [E, S]), L = f.len, t = (u: number) => north ? E - u : u - W, hs = [7.1, 3.2, -0.6, -4.45, -8.4].map(u => round(t(u), 1.55, 4.05, 8.3));
    f.wall(rect(0, L, 0, EAVE), hs, C.brick, 0, 0.24); hs.forEach(h => iron(f, h, 4)); f.box(0.95, L - 0.95, 0, 0.45, 0, 0.06, C.brick);
    teeth(f, 1, L - 1, EAVE - 0.22, 0.42); solidBox(f, 0.95, L - 0.95, EAVE - 0.22, EAVE - 0.02, -0.05, 0.28, C.wood);
    for (const p of [1.15, L - 1.15]) f.box(p - 0.05, p + 0.05, 0.3, EAVE - 0.24, 0.02, 0.12, C.dark);
    const v = north ? N + 0.2 : S - 0.2; sheet([[W + 0.05, v, line(N - M + 0.2)], [E - 0.05, v, line(N - M + 0.2)], [E - 0.05, M, RID], [W + 0.05, M, RID]], C.tile, 0.1);
  }

  // ==== Gables, corner piers and pinnacles
  const coping = (f: Front, a: P2, z: P2) => { const [p, q] = a[0] < z[0] ? [a, z] : [z, a]; f.prism([[p[0], p[1] - 0.02], [q[0], q[1] - 0.02], [q[0], q[1] + 0.2], [p[0], p[1] + 0.2]], -0.4, 0.09, C.stone); };
  const pier = (f: Front, left: boolean, pinnacle: boolean) => {
    const a = left ? -0.1 : f.len - 0.85, z = left ? 0.85 : f.len + 0.1, m = (a + z) / 2;
    solidBox(f, a, z, 0, CAP, -0.85, 0.1, C.brick); solidBox(f, a - 0.08, z + 0.08, 3.85, 4.02, -0.93, 0.18, C.stone); solidBox(f, a - 0.09, z + 0.09, CAP, CAP + 0.14, -0.94, 0.19, C.stone); solidBox(f, a - 0.17, z + 0.17, CAP + 0.14, CAP + 0.26, -1.02, 0.27, C.stone);
    if (!pinnacle) return;
    const c = f.at(m, -0.375), box = (w: number, h: number, y: number) => b.add(new T.BoxGeometry(w, h, w).rotateY(Math.atan2(-(f.e[1] - f.a[1]), f.e[0] - f.a[0])), C.stone, c[0], y + h / 2, c[1]);
    box(0.52, 1.25, CAP + 0.26); box(0.7, 0.1, CAP + 1.51); f.prism([[m - 0.35, CAP + 1.6], [m + 0.35, CAP + 1.6], [m, CAP + 2.1]], -0.725, -0.025, C.stone);
    b.add(new T.ConeGeometry(0.33, 1.15, 4, 1).rotateY(Math.PI / 4 + Math.atan2(-(f.e[1] - f.a[1]), f.e[0] - f.a[0])), C.stone, c[0], CAP + 2.2, c[1]); box(0.1, 0.42, CAP + 2.7); f.box(m - 0.17, m + 0.17, CAP + 2.86, CAP + 2.96, -0.425, -0.325, C.stone);
  };
  {
    // west front, in two halves beside the tower
    const T0 = 1.5, T1 = -2.2, n = wall([W, N], [W, T0]), s = wall([W, T1], [W, S]);
    n.wall([[0, 0], [n.len, 0], [n.len, line(T0 - M)], [0, EAVE]], [round(N - 3.1, 1.5, 4.05, 8)], C.brick, 0, 0.24); iron(n, round(N - 3.1, 1.5, 4.05, 8), 4); coping(n, [0.6, line(N - 0.6 - M)], [n.len, line(T0 - M)]);
    s.wall([[0, 0], [s.len, 0], [s.len, EAVE], [0, line(M - T1)]], [round(T1 + 3.55, 1.5, 4.05, 8)], C.brick, 0, 0.24); iron(s, round(T1 + 3.55, 1.5, 4.05, 8), 4); coping(s, [0, line(M - T1)], [s.len - 0.6, line(M - S - 0.6)]);
    n.box(0.95, n.len, 0, 0.45, 0, 0.06, C.brick); s.box(0, s.len - 0.95, 0, 0.45, 0, 0.06, C.brick); pier(n, true, true); pier(s, false, true);
    const e = wall([E, S], [E, N]), m = e.len / 2;
    e.face([[0, 0], [e.len, 0], [e.len, EAVE], [m, RID], [0, EAVE]], [circle(m, 10.2, 0.8)], 0, C.brick); eyeAt(e, m, 10.2, 0.8);
    coping(e, [0.6, line(m - 0.6)], [m, RID]); coping(e, [m, RID], [e.len - 0.6, line(m - 0.6)]); solidBox(e, m - 0.32, m + 0.32, RID - 0.1, RID + 0.85, -0.5, 0.1, C.brick); solidBox(e, m - 0.4, m + 0.4, RID + 0.85, RID + 1, -0.58, 0.18, C.stone); pier(e, true, false); pier(e, false, false);
  }

  // ==== Tower
  const U0 = -15.5, V1 = 1.5, V0 = -2.2, TOP = 15.15, sides = [wall([U0, V1], [U0, V0]), wall([U0, V0], [W, V0]), wall([W, V0], [W, V1]), wall([W, V1], [U0, V1])];
  sides.forEach((f, i) => {
    const L = f.len, m = L / 2, front = i === 0, back = i === 2, from = back ? line(0) - 1.6 : 6.2;
    if (!back) {
      const door: Hole = round(m, 2.05, 0.17, 4.8); f.wall(rect(0, L, 0, 6.2), front ? [door] : [], C.brick, 0, 0.3);
      if (front) {
        f.face(rect(m - 1.03, m + 1.03, 0.17, 2.98), [], -0.3, C.door); f.face(outline({...door, y0: 2.98}), [], -0.3, C.glass); f.face(rect(m - 1.03, m + 1.03, 3.06, 3.72), [], -0.25, C.door);
        for (const y of [2.98, 3.72]) f.box(m - 1.03, m + 1.03, y, y + 0.09, -0.31, -0.2, C.white); f.box(m - 0.025, m + 0.025, 0.18, 2.98, -0.31, -0.26, C.dark); f.box(m - 0.03, m + 0.03, 3.81, 4.74, -0.29, -0.25, C.dark);
        for (const s of [-1, 1]) { for (const [y0, y1] of [[0.35, 0.95], [1.15, 1.95], [2.15, 2.8]]) f.box(m + s * 0.52 - 0.32, m + s * 0.52 + 0.32, y0, y1, -0.31, -0.255, C.door); f.box(m + s * 0.5 - 0.36, m + s * 0.5 + 0.36, 3.2, 3.6, -0.26, -0.2, C.stone); }
        f.surround(door, C.white, 0.06, 0.03); f.hood(door, C.wood, 0.24, 0.12, 0.44); for (const s of [-1, 1]) { f.box(m + s * 1.585 - 0.12, m + s * 1.585 + 0.12, 3.2, 3.78, -0.01, 0.12, C.wood); f.box(m + s * 1.585 - 0.16, m + s * 1.585 + 0.16, 3.05, 3.2, -0.01, 0.16, C.wood); }
        solidBox(f, m - 1.2, m + 1.2, 0, 0.12, -0.35, 0.3, C.stone); for (const [a, z] of [[0, m - 1.2], [m + 1.2, L]]) f.box(a, z, 0, 0.45, 0, 0.06, C.brick);
      } else f.box(0, L, 0, 0.45, 0, 0.06, C.brick);
      [[6.12, 6.3, 0.1], [6.3, 6.5, 0.2], [6.5, 6.72, 0.34]].forEach(([y0, y1, o]) => solidBox(f, front ? -o : 0, front ? L + o : L, y0, y1, -0.12, o, C.wood));
    }
    // upper stage: a sunk panel between corner strips
    const tall = round(m, 1.4, 6.95, 10.8);
    f.face(rect(0, L, from, TOP), back ? [] : front ? [outline(tall), circle(m, 12.95, 0.45)] : [circle(m, 12.95, 0.45)], -0.1, C.brick); if (!back) eyeAt(f, m, 12.95, 0.45, -0.1); if (front) { f.rim(outline(tall), -0.3, -0.1, C.brick, true); iron(f, tall, 4, -0.1); }
    for (const [a, z] of [[0, 0.6], [L - 0.6, L]]) f.box(a, z, from, TOP, -0.1, 0, C.brick); f.box(0.6, L - 0.6, 14.5, TOP, -0.1, 0, C.brick); teeth(f, 0.62, L - 0.62, 14.52, 0.34, -0.08);
    solidBox(f, -0.12, L + 0.12, TOP - 0.12, TOP + 0.08, -0.4, 0.12, C.stone); solidBox(f, -0.26, L + 0.26, TOP + 0.08, TOP + 0.26, -0.5, 0.26, C.wood);
  });

  // ==== Lantern and spire
  const c: P2 = [(U0 + W) / 2, (V0 + V1) / 2], oct = (r: number): P2[] => Array.from({length: 8}, (_, k) => { const a = (k + 0.5) * Math.PI / 4, q = r / Math.cos(Math.PI / 8); return [c[0] + q * Math.sin(a), c[1] + q * Math.cos(a)]; }), Y = TOP + 0.26, L0 = 16.05, L1 = 18.75;
  {
    const h = 1.98, sq: P2[] = [[c[0] - h, c[1] - h], [c[0] + h, c[1] - h], [c[0] + h, c[1] + h], [c[0] - h, c[1] + h]], up = sq.map(([u, v]): P2 => [c[0] + (u - c[0]) * 0.72, c[1] + (v - c[1]) * 0.72]);
    sq.forEach((p, i) => { const j = (i + 1) % 4; sheet([[...p, Y - 0.02], [...sq[j], Y - 0.02], [...up[j], L0], [...up[i], L0]], C.zinc); }); deck(b, up.map(p => at(...p)), L0, C.zinc);
    const o = oct(1.32), g = oct(1.4);
    o.forEach((p, k) => {
      const q = o[(k + 1) % 8], f = wall(q, p), m = f.len / 2, hole = round(m, 0.62, L0 + 0.3, L1 - 0.15); f.wall(rect(0, f.len, L0 - 0.02, L1), [hole], C.wood, 0, 0.16); f.blind(hole, C.dark, 0.16);
      for (let i = 0; i < 5; i++) f.box(m - 0.3, m + 0.3, L0 + 0.5 + i * 0.36, L0 + 0.57 + i * 0.36, -0.16, -0.03, C.stone);
      const r = wall(g[(k + 1) % 8], g[k]), n = r.len / 2; solidBox(r, 0, r.len, L0 - 0.02, L0 + 0.24, -0.2, 0.04, C.wood); r.prism([[0, L1 - 0.05], [r.len, L1 - 0.05], [r.len, L1 + 0.35], [n, L1 + 1.55], [0, L1 + 0.35]], -0.16, 0.03, C.wood);
      const x = at(...g[k]); b.add(new T.CylinderGeometry(0.09, 0.09, L1 - L0, 8), C.wood, x[0], (L0 + L1) / 2, x[1]); b.add(new T.ConeGeometry(0.13, 0.75, 6), C.wood, x[0], L1 + 0.7, x[1]); r.box(n - 0.05, n + 0.05, L1 + 1.5, L1 + 1.85, -0.1, 0, C.wood);
      if ((k + 1) % 2 === 0) { const d = (s: number) => Array.from({length: 14}, (_, i): P2 => [n + s * Math.cos(i * Math.PI / 7), L1 + 0.5 + s * Math.sin(i * Math.PI / 7)]); r.slab(d(0.4), 0, 0.08, C.stone); r.face(d(0.4), [d(0.34)], 0.125, C.gold); r.box(n - 0.02, n + 0.02, L1 + 0.5, L1 + 0.78, 0.08, 0.125, C.gold); r.box(n, n + 0.2, L1 + 0.48, L1 + 0.52, 0.08, 0.125, C.gold); }
    });
    const A = 26.7, s0 = oct(1.24), s1 = oct(0.9); s0.forEach((p, k) => { const j = (k + 1) % 8; sheet([[...p, L1 + 0.3], [...s0[j], L1 + 0.3], [...s1[j], L1 + 1.6], [...s1[k], L1 + 1.6]], C.spire); sheet([[...s1[k], L1 + 1.6], [...s1[j], L1 + 1.6], [...c, A]], C.spire); });
    const [x, z] = at(...c); b.add(new T.CylinderGeometry(0.03, 0.05, 3, 6), C.dark, x, A + 1.2, z); b.add(new T.SphereGeometry(0.17, 8, 6), C.gold, x, A + 0.15, z); const f = wall([c[0] - 1, c[1]], [c[0] + 1, c[1]]); f.box(0.62, 1.38, A + 1.3, A + 1.36, -0.03, 0.03, C.dark); f.prism([[0.66, A + 2.45], [0.96, A + 2.3], [1.2, A + 2.5], [1.14, A + 2.85], [1, A + 2.8], [0.95, A + 2.62], [0.7, A + 2.7]], -0.03, 0.03, C.gold);
  }

  // ==== Low apse behind the east gable
  {
    const o: P2[] = [[E, -4.8], [14.2, -4.8], [16.4, -1.8], [16.4, 1.3], [14.2, 4.35], [E, 4.35]], e = 4.45, big: P2[] = [[E, -5.05], [14.33, -5.05], [16.65, -1.88], [16.65, 1.38], [14.33, 4.6], [E, 4.6]];
    for (let i = 0; i < 5; i++) { const f = wall(o[i], o[i + 1]), h = i === 1 || i === 3 ? [round(f.len / 2, 0.9, 1.6, 3.4)] : i === 2 ? [opening(f.len / 2 - 0.5, f.len / 2 + 0.5, 0.15, 2.45)] : []; f.wall(rect(0, f.len, 0, e), h, C.brick, 0, 0.16); f.box(0, f.len, 0, 0.4, 0, 0.06, C.brick); if (i === 2) h.forEach(d => f.blind(d, C.door, 0.14)); else h.forEach(d => iron(f, d, 3)); solidBox(f, -0.05, f.len + 0.05, e - 0.24, e - 0.06, -0.05, 0.24, C.wood); sheet([[...big[i], e], [...big[i + 1], e], [E, M, 6.9]], C.tile, 0.05); }
  }
}
