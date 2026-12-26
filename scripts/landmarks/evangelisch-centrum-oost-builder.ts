import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deepFoot, turned} from './flat-block-kit';
import {deck, opening, rect, solidBox, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './evangelisch-centrum-oost-footprints.json';

/**
 * Evangelisch Centrum (1914), Oost: a meeting hall of brown brick panels between beige timber strips, under one long tiled roof. Three gables with
 * wide arched windows on the south side, a square tower with red boards on the south-east corner, a gabled porch between two doors, a low wing and
 * a slanting entrance on the north side. South, east and north sides are measured on panoramas of 2024 and 2025 laid flat, plan on the register,
 * roofs on the national height scan. The west end stands against the houses behind it.
 *
 * Axes: `u` eastwards along the hall, `v` northwards, y = 0 is the pavement (0.5 m above NAP).
 */
const C = {brick: 'brick', strip: 'concrete', white: 'white', glass: 'glass', tile: 'slate', rust: 'red', roof: 'pink', board: 'copper', door: 'bronze', zinc: 'ochre', sign: 'blue', entry: 'gold', dark: 'dark'} as const;
const W = -21.7, WW = -26.3, E = 14.1, S = -11.2, N = 4.2, M = -3.5, RID = 12, EAVE = 6.2, K = (RID - EAVE) / (N - M), LOW = 4.25, HIP = 8.78, HS = 4.28;
const roofAt = (v: number) => RID - K * Math.abs(v - M);

export function buildEvangelischCentrumOost(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall} = turned(deepFoot(tools), source.anchorRD, [124176.9, 486442.3], -0.64);
  const poly = (p: [number, number, number][], c: Col) => { const s = p.map(([u, v, y]) => { const g = at(u, v); return [g[0], y, g[1]]; }), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(s.slice(2).flatMap((q, i) => [s[0], s[i + 1], q]).flat(), 3)); g.computeVertexNormals(); b.add(g, c); };
  const flat = (r: P2[], y: number, c: Col = C.roof) => deck(b, r.map(p => at(...p)), y, c);
  /** Timber strips: uprights and rails on the brick. */
  const up = (f: Front, ts: number[], y0: number, y1: number, w = 0.16) => ts.forEach(t => f.box(Math.max(0, t - w / 2), Math.min(f.len, t + w / 2), y0, y1, -0.01, 0.05, C.strip));
  const rail = (f: Front, y: number, t0 = 0, t1 = f.len, w = 0.15) => f.box(t0, t1, y - w / 2, y + w / 2, -0.01, 0.055, C.strip);
  const pane = (f: Front, h: Hole, lights: number, transoms: number[] = [], glass: Col = C.glass) => f.glaze(h, {frame: C.white, glass, depth: 0.14, lights, transoms, bar: 0.05, rail: true});
  const door = (f: Front, h: Hole, c: Col = C.door) => { f.blind(h, c, 0.14); f.box(h.t - 0.02, h.t + 0.02, h.y0 + 0.02, h.y1 - 0.02, -0.15, -0.09, C.dark); };
  const eaves = (f: Front, t0: number, t1: number, y: number, out = 0.45) => solidBox(f, t0, t1, y - 0.1, y + 0.08, -0.08, out, C.strip);

  // ==== The long roof with its hipped west end
  const GABLES = [6.3, 10.9, 24.4], HALF = 2.25, TOP = 6.9, PEAK = 8.4, back = (y: number) => S + (y - EAVE) / K, cuts = [W, ...GABLES.flatMap(g => [W + g - HALF, W + g + HALF]), E];
  for (let i = 0; i < cuts.length; i += 2) poly([[cuts[i], S, EAVE], [cuts[i + 1], S, EAVE], [cuts[i + 1], M, RID], [cuts[i], M, RID]], C.tile);
  for (const g of GABLES) { const u = W + g; poly([[u - HALF, back(TOP), TOP], [u, back(PEAK), PEAK], [u, M, RID], [u - HALF, M, RID]], C.tile); poly([[u, back(PEAK), PEAK], [u + HALF, back(TOP), TOP], [u + HALF, M, RID], [u, M, RID]], C.tile); }
  poly([[W, M, RID], [E, M, RID], [E, 2, roofAt(2)], [9.6, N, EAVE], [W, N, EAVE]], C.tile);
  poly([[W, M, RID], [WW, M + HS, HIP], [WW, M - HS, HIP]], C.tile); poly([[W, M, RID], [WW, M - HS, HIP], [W, M - HS, HIP]], C.tile); poly([[W, M, RID], [W, M + HS, HIP], [WW, M + HS, HIP]], C.tile);

  // ==== South side with its three gables
  {
    const f = wall([W, S], [E, S]), L = f.len, half = HALF, G = GABLES;
    const arch = (t: number): Hole => ({...opening(t - 1.5, t + 1.5, 4.08, 7.15), rise: 0.75}), big = G.map(arch), wins = [[1.7, 2.95, 4.08], [14.8, 16.15, 4.08], [19.3, 20.6, 4.08], [28.1, 29.55, 4.08], [32.7, 34.1, 4.4]].map(([a, z, y]) => opening(a, z, y, 5.95)), low = [[28.1, 29.55], [32.7, 34.1]].map(([a, z]) => opening(a, z, 1.15, 3.3)), doors = [[6, 7.6], [14.75, 16.2], [23.6, 25.15]].map(([a, z]) => opening(a, z, 0.08, 2.72)), side = [[5.35, 5.85], [7.8, 8.3], [22.9, 23.45], [25.35, 25.9]].map(([a, z]) => opening(a, z, 1.25, 2.7));
    f.wall([[0, 0], [L, 0], [L, EAVE], ...[...G].reverse().flatMap((g): P2[] => [[g + half, EAVE], [g + half, TOP], [g, PEAK], [g - half, TOP], [g - half, EAVE]]), [0, EAVE]], [...big, ...wins, ...low, ...doors, ...side], C.brick, 0, 0.18);
    big.forEach((h, i) => { pane(f, h, 3, [5.05, 6.05], i === 2 ? C.white : C.glass); for (const k of [-1, 0, 1]) f.box(h.t + k - 0.02, h.t + k + 0.02, 4.1, 6.4, -0.15, -0.1, C.white); }); wins.forEach((h, i) => { pane(f, h, i > 2 ? 2 : 3, [4.7, 5.35]); f.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.1, h.y0 + 0.04, -0.05, 0.09, C.strip); }); low.forEach(h => { pane(f, h, 2, [2.6]); f.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.1, h.y0 + 0.04, -0.05, 0.09, C.strip); }); doors.forEach(h => door(f, h)); side.forEach(h => pane(f, h, 1, [], C.white));
    const slot = [0, ...G.flatMap(g => [g - half, g + half]), L]; for (let i = 0; i < slot.length; i += 2) if (slot[i + 1] - slot[i] > 0.3) eaves(f, slot[i], slot[i + 1], EAVE); rail(f, 3.98); up(f, [0.1, 4.2, 4.75, 7.9, 9.3, 12.55, 13.6, 17.6, 22.3, 26.6, 27.3, 30.4, 31.7, 35], 0, 6.05); up(f, [2.3, 10.9, 19.95], 0, 3.9);
    for (const t of [8.6, 17.35, 31.45]) { f.box(t - 0.06, t + 0.06, 0.1, 6, 0.06, 0.18, C.zinc); }
    for (const [i, g] of G.entries()) {
      const d = back; for (const s of [-1, 1]) {
        const u = W + g, e: [number, number, number][] = [[u + s * half, S, TOP], [u, S, PEAK], [u, d(PEAK), PEAK], [u + s * half, d(TOP), TOP]]; poly(s < 0 ? e : [...e].reverse(), i === 2 ? C.tile : C.rust); const c: [number, number, number][] = [[u + s * half, S, EAVE], [u + s * half, S, TOP], [u + s * half, d(TOP), TOP]]; poly(s < 0 ? c : [...c].reverse(), C.brick);
        const p: P2[] = [[g, PEAK - 0.1], [g + s * (half + 0.3), TOP - 0.3], [g + s * (half + 0.3), TOP - 0.08], [g, PEAK + 0.12]]; f.prism(s < 0 ? [...p].reverse() : p, -0.05, 0.5, C.strip);
      }
    }
  }

  // ==== West end: low annexes on both sides of the hipped part
  {
    for (const [a, z] of [[S, M - HS], [M + HS, N]]) flat([[WW, a], [W, a], [W, z], [WW, z]], LOW);
    const s = wall([WW, S], [W, S]), h = opening(2, 3.2, 3.05, 3.95); s.wall(rect(0, s.len, 0, LOW), [h], C.brick, 0, 0.16); pane(s, h, 2); eaves(s, 0, s.len, LOW, 0.35); rail(s, 2.95); up(s, [0.1, 2.6, 4.5], 0, 4.1);
    const w = wall([WW, N], [WW, S]), t = (v: number) => N - v; w.wall([[0, 0], [w.len, 0], [w.len, LOW], [t(M - HS), LOW], [t(M - HS), HIP], [t(M + HS), HIP], [t(M + HS), LOW], [0, LOW]], [], C.brick, 0, 0.1);
    wall([WW, M - HS], [W, M - HS]).wall(rect(0, W - WW, LOW, HIP), [], C.brick); wall([W, M + HS], [WW, M + HS]).wall(rect(0, W - WW, LOW, HIP), [], C.brick);
    for (const south of [true, false]) { const f = south ? wall([W, M - HS], [W, S]) : wall([W, N], [W, M + HS]), l = f.len; f.wall(south ? [[0, LOW], [l, LOW], [l, EAVE], [0, HIP]] : [[0, LOW], [l, LOW], [l, HIP], [0, EAVE]], [], C.brick); }
    // shed on the north side
    const a = -22.9, z = -17, q = 7.2, H = 2.6; const n = wall([z, q], [a, q]); n.wall(rect(0, z - a, 0, H), [], C.brick); solidBox(n, 0, z - a, H - 0.05, H + 0.1, -0.2, 0.12, C.strip); wall([a, q], [a, N]).wall(rect(0, q - N, 0, H), [], C.brick); flat([[a, N], [z, N], [z, q], [a, q]], H); wall([WW, N], [a, N]); const m = wall([W, N], [WW, N]); m.wall(rect(0, m.len, 0, LOW), [], C.brick); eaves(m, 0, m.len, LOW, 0.3);
  }

  // ==== North side: hall wall, the wing, the slanting entrance
  {
    const f = wall([9.6, N], [W, N]), wins = [6, 3].map(u => opening(9.6 - u - 0.65, 9.6 - u + 0.65, 4.45, 5.9)); f.wall(rect(0, f.len, 0, EAVE), wins, C.brick, 0, 0.18); wins.forEach(h => pane(f, h, 2)); eaves(f, 0, 8.6, EAVE); rail(f, 4.35, 0, 8.6); up(f, [1.9, 5.1, 8.2], 4.1, 6.05); eaves(f, 27.1, f.len, EAVE);
    const X0 = -17, X1 = 0.95, Y = 8.3, n = wall([X1, Y], [X0, Y]), L = n.len, t = (x: number) => x - 16.05, hs = [[17.5, 19], [22.05, 23.4], [26, 27.45], [30.35, 31.85]].map(([a, z]) => opening(t(a), t(z), 4.12, 5.9)), d = opening(t(30.45), t(31.75), 0.08, 2.9);
    n.wall(rect(0, L, 0, EAVE), [...hs, d], C.brick, 0, 0.18); hs.forEach((h, i) => { pane(n, h, 2, [5.3]); n.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, 4.02, 4.16, -0.05, 0.09, C.strip); if (i === 3) n.box(h.t - 0.6, h.t - 0.1, 4.2, 5.25, -0.1, -0.05, C.white); }); door(n, d); rail(n, 3.96); up(n, [17.25, 20.7, 24.6, 28.9, 33.3].map(t), 0, 6.05); up(n, [19.2, 22.7, 26.7].map(t), 0, 3.9); eaves(n, -0.3, L + 0.3, EAVE); n.box(0.1, 0.22, 0.1, 6, 0.06, 0.18, C.zinc);
    for (const [p, q] of [[[X1, N], [X1, Y]], [[X0, Y], [X0, N]]] as [P2, P2][]) { const s = wall(p, q); s.wall(rect(0, s.len, 0, EAVE), [], C.brick); eaves(s, 0, s.len, EAVE, 0.3); } flat([[X0, N], [X1, N], [X1, Y], [X0, Y]], EAVE);
    const e = wall([9.6, N], [X1, 8.3]), H = 3.95, gate = opening(0.7, 2.3, 0.08, 2.35), eyes = [5.2, 7.9].map(a => opening(a - 0.3, a + 0.3, 2.55, 3.25)); e.wall(rect(0, e.len, 0, H), [gate, ...eyes], C.brick, 0, 0.18); eyes.forEach(h => pane(e, h, 1)); door(e, gate, C.entry); e.box(0.4, 2.6, 2.6, 3.4, 0, 0.1, C.sign); eaves(e, 0, e.len, H, 0.3); rail(e, 2.45, 2.7); up(e, [0.1, 2.75, e.len - 0.1], 0, 3.8); flat([[9.6, N], [X1, 8.3], [X1, N]], H);
    // slanting wall towards the porch, two storeys of windows
    const g = wall([E, 2], [9.6, N]), G = g.len, up2 = opening(1.75, 2.85, 4.1, 5.85), lo = opening(1.75, 2.85, 1.3, 3.35); g.wall([[0, 0], [G, 0], [G, EAVE], [0, roofAt(2)]], [up2, lo], C.brick, 0, 0.18); for (const h of [up2, lo]) { pane(g, h, 2, [h.y1 - 0.6]); g.box(h.t - 0.63, h.t + 0.63, h.y0 - 0.1, h.y0 + 0.04, -0.05, 0.09, C.strip); } rail(g, 3.9); up(g, [0.1, 1.1, 3.5, G - 0.1], 0, 6); g.prism([[0, roofAt(2) - 0.12], [G, EAVE - 0.12], [G, EAVE + 0.08], [0, roofAt(2) + 0.08]], -0.05, 0.4, C.strip);
  }

  // ==== East front: gable, porch between two doors
  {
    const f = wall([E, S], [E, 2]), t = (v: number) => v - S; f.wall([[0, 0], [f.len, 0], [f.len, roofAt(2)], [t(M), RID], [0, EAVE]], [], C.brick); rail(f, 7.1, 1, f.len); up(f, [t(-0.9), f.len - 0.1], 0, 7.05); up(f, [t(-0.9)], 7.15, roofAt(-0.9) - 0.3); up(f, [t(-6.1)], 7.15, roofAt(-6.1) - 0.3);
    for (const [a, z] of [[S, M], [M, 2]]) f.prism([[t(a), roofAt(a) - 0.2], [t(z), roofAt(z) - 0.2], [t(z), roofAt(z) + 0.1], [t(a), roofAt(a) + 0.1]], -0.05, 0.4, C.strip);
    const U = 16.55, a = -6, z = -1, H = 5.95, P = 7.75, p = wall([U, a], [U, z]), L = p.len, hs = [1, 2.2, 3.4].map(x => opening(x - 0.05, x + 0.75, 4.45, 5.25)); p.wall([[0, 0], [L, 0], [L, H], [L / 2, P], [0, H]], hs, C.brick, 0, 0.16); hs.forEach(h => { pane(p, h, 2, [], C.white); p.box(h.t - 0.46, h.t + 0.46, 4.35, 4.49, -0.05, 0.08, C.strip); }); p.prism([[0.15, H + 0.02], [L - 0.15, H + 0.02], [L / 2, P - 0.1]], -0.01, 0.06, C.board); p.box(0, L, H - 0.1, H + 0.04, -0.01, 0.1, C.strip); for (let k = 1; k < 12; k++) { const x = 0.2 + k * (L - 0.4) / 12, y = P - 0.35 - Math.abs(x - L / 2) * (P - H) / (L / 2); if (y > H + 0.1) p.box(x - 0.02, x + 0.02, H + 0.04, y, 0.05, 0.1, C.board); }
    for (const [q0, q1, y0, y1] of [[a, M, H, P], [M, z, P, H]]) { p.prism([[q0 - a + (q0 === a ? -0.35 : 0), y0 - 0.06 - (q0 === a ? 0.25 : 0)], [q1 - a + (q1 === z ? 0.35 : 0), y1 - 0.06 - (q1 === z ? 0.25 : 0)], [q1 - a + (q1 === z ? 0.35 : 0), y1 + 0.14 - (q1 === z ? 0.25 : 0)], [q0 - a + (q0 === a ? -0.35 : 0), y0 + 0.14 - (q0 === a ? 0.25 : 0)]], -0.1, 0.35, C.strip); poly([[E, q0, y0], [U, q0, y0], [U, q1, y1], [E, q1, y1]], C.rust); }
    for (const v of [a, z]) { const s = v === a ? wall([E, a], [U, a]) : wall([U, z], [E, z]); s.wall(rect(0, s.len, 0, H), [], C.brick); }
    p.box(1.25, 3.65, 2.72, 3.55, -0.01, 0.07, C.white); p.box(1.6, 2.2, 2.85, 3.05, 0.065, 0.115, C.sign); p.box(1.55, 2.25, 3.13, 3.4, 0.065, 0.115, C.board); p.box(2.55, 3.45, 3.2, 3.36, 0.065, 0.115, C.sign); p.box(2.7, 3.3, 2.9, 3.06, 0.065, 0.115, C.sign);
    // door bays with a lean-to roof
    for (const [q0, q1] of [[-7.8, a], [z, 1]]) { const u = 16.2, g = wall([u, q0], [u, q1]), l = g.len, m = l / 2 + (q0 < -5 ? 0.1 : -0.1), d = opening(m - 0.55, m + 0.55, 0.08, 2.4), o = opening(m - 0.55, m + 0.55, 2.55, 3.4); g.wall(rect(0, l, 0, 3.95), [d, o], C.brick, 0, 0.16); door(g, d, C.entry); pane(g, o, 1, [], C.white); solidBox(g, -0.02, l + (q1 > 0 ? 0.25 : 0.02), 3.85, 4.03, -0.1, 0.35, C.strip); poly([[E, q0, 5], [u, q0, 3.95], [u, q1, 3.95], [E, q1, 5]], C.rust); if (q1 > 0) wall([u, q1], [E, q1]).wall([[0, 0], [u - E, 0], [u - E, 5], [0, 3.95]], [], C.brick); }
  }

  // ==== Corner tower
  {
    const u0 = E - 0.12, u1 = 16.85, v0 = -10.85, v1 = -7.8, H = 10.15, c: P2[] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    c.forEach((p, i) => {
      const f = wall(p, c[(i + 1) % 4]), L = f.len, m = L / 2, seen = i < 2, eye = opening(m - 0.22, m + 0.22, 3.3, 4.1), hs = seen ? [eye] : []; f.wall(rect(0, L, 0, H), hs, C.brick, 0, 0.16); hs.forEach(h => pane(f, h, 1, [], C.white));
      if (i < 3) {
      f.box(0.1, L - 0.1, 8.85, H - 0.12, -0.01, 0.05, C.board); f.box(0.1, L - 0.1, 6.95, 7.4, -0.01, 0.05, C.board); f.box(0.45, L - 0.45, 7.5, 8.75, -0.01, 0.05, C.white); f.box(m - 0.025, m + 0.025, 7.5, 8.75, 0.04, 0.1, C.strip); for (const y of [6.88, 7.45, 8.8]) f.box(0.1, L - 0.1, y - 0.05, y + 0.05, -0.01, 0.1, C.strip);
      for (const t of [0.1, 0.5, L - 0.5, L - 0.1]) f.box(Math.max(0.01, t - 0.07), Math.min(L - 0.01, t + 0.07), t < 0.3 || t > L - 0.3 ? 0 : 0.01, H - 0.12, -0.01, t < 0.3 || t > L - 0.3 ? 0.095 : 0.12, C.strip);
      }
      solidBox(f, -0.45, L + 0.45, H - 0.12, H + 0.08, -0.05, 0.45, C.strip);
    });
    const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, y = H + 0.08, r: P2[] = [[u0 - 0.45, v0 - 0.45], [u1 + 0.45, v0 - 0.45], [u1 + 0.45, v1 + 0.45], [u0 - 0.45, v1 + 0.45]]; r.forEach((p, i) => { const q = r[(i + 1) % 4]; poly([[...p, y], [...q, y], [cu, cv, 11.15]], C.rust); }); const g = at(cu, cv); b.add(new T.CylinderGeometry(0.12, 0.16, 0.5, 8), C.zinc, g[0], 11.3, g[1]); b.add(new T.CylinderGeometry(0.24, 0.24, 0.08, 8), C.zinc, g[0], 11.62, g[1]);
  }
}
