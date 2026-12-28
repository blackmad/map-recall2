import type {BuildingTools} from './cultural-builders';
import {opening, rect, solidBox, strokeLetters, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './calvariekerk-footprints.json';

/**
 * Calvariekerk on the Derkinderenstraat in Slotervaart (1957), now The Blessing: a brown brick church under one low roof. Both long sides are seven tall bays of leaded glass
 * between concrete posts, each under a small gable of its own that runs back into the roof. At the front a field of grey plaster between four ribs, a six-sided window with a
 * cross, and a porch on white posts under a thin canopy. Measured on panoramas laid flat (2018 to 2025) and the national height scan; the two long sides mirror each other.
 * The yard behind the church stands behind its own wall: the lower part of the back is not on any photo.
 *
 * Axes: `v` from the front to the back (to the east), `u` from the north side to the south side; y = 0 is the pavement at the front.
 */
const C = {brick: 'brick', rib: 'concrete', edge: 'stone', roof: 'slate', glass: 'glass', lead: 'dark', door: 'bronze', white: 'white', plaster: 'ochre', step: 'greyBrick', green: 'green', blue: 'blue', yard: 'sandstone'} as const;
const MID = 8.37, RIDGE = 12.75, FALL = 0.325, FRONT = -26.34, BACK = 8.73, NARROW: P2 = [1.94, 14.79], WIDE: P2 = [0.27, 16.47], V0 = -25.01, V1 = 7.4;
/** The glass stands between these two, seven bays of 2.7 m; the gables over them are PEAK high. */
const G0 = -18.96, G1 = 0, BAYS = 7, PITCH = (G1 - G0) / BAYS, PEAK = 11.1, SILL = 2, OUT = 0.45;
const top = (u: number) => RIDGE - FALL * Math.abs(u - MID);

export function buildCalvariekerk(_w: number, _d: number, tools: BuildingTools) {
  const {wall, cut, pane, sheet, flat, plain} = hallKit(tools, source.anchorRD, [117800.604, 486428.202], 89.24, C.brick);
  const leaf = (f: Front, h: Hole, lights = 1) => pane(f, h, {frame: C.lead, glass: C.door, depth: 0.12, lights, transoms: [h.y0 + 1.05], bar: 0.07});
  /** Small square window in a concrete frame. */
  const box = (f: Front, h: Hole) => { const [l, r] = [h.t - h.w / 2, h.t + h.w / 2]; pane(f, h, {frame: C.lead, glass: C.glass, depth: 0.12, lights: 1, bar: 0.05});
    for (const [t0, t1, y0, y1] of [[l - 0.18, r + 0.18, h.y1, h.y1 + 0.18], [l - 0.18, r + 0.18, h.y0 - 0.18, h.y0], [l - 0.18, l, h.y0, h.y1], [r, r + 0.18, h.y0, h.y1]]) solidBox(f, t0, t1, y0, y1, -0.1, 0.07, C.rib); };

  // ==== The two long sides: closed brick at both ends, folded glass between
  for (const south of [false, true]) {
    const U = south ? WIDE[1] : WIDE[0], O = south ? 16.74 : 0, line = (u: number, v0: number, v1: number) => south ? wall([u, v0], [u, v1]) : wall([u, v1], [u, v0]), y = top(U) - 0.05;
    const part = (v0: number, v1: number, windows: P2[], door: number, glazed: boolean) => {
      const f = line(U, v0, v1), t = (v: number) => south ? v - v0 : v1 - v, holes = windows.map(([v, low]) => opening(t(v) - 0.47, t(v) + 0.47, low, low + 0.95)), d = opening(t(door) - 0.5, t(door) + 0.5, 0.75, 2.95);
      cut(f, rect(0, f.len, 0, y), [...holes, d]); holes.forEach(h => box(f, h));
      if (glazed) pane(f, d, {frame: C.door, glass: C.glass, depth: 0.12, lights: 1, transoms: [1.35, 1.9, 2.4], bar: 0.12}); else leaf(f, d, 1);
      for (let k = 0; k < 3; k++) solidBox(f, d.t - 0.9, d.t + 0.9, 0, 0.75 - k * 0.25, k ? 0.02 + k * 0.35 : -0.1, 0.37 + k * 0.35, C.step);
      for (const s of [v0 + 0.18, v1 - 0.18]) if (s < G0 - 2 || s > G1 + 2) solidBox(f, t(s) - 0.05, t(s) + 0.05, 0.1, y - 0.25, 0.01, 0.11, C.rib);
    };
    part(V0, G0, [[-23.05, 6.35], [-21, 6.35]], -21.05, false); part(G1, V1, south ? [[1.3, 6.35], [3.35, 6.35], [5.4, 6.35], [5.4, 2.8]] : [[1.3, 6.35], [3.35, 6.35], [5.4, 6.35], [5.4, 2.8], [3.4, 2.8]], 1.2, true);
    // the ends of the glass front, which stands 0.27 m out
    for (const v of [G0, G1]) { const low = v === G0; plain(...((low === south ? [[U, v], [O, v]] : [[O, v], [U, v]]) as [P2, P2]), 0, y, C.rib); }
    const f = line(O, G0, G1), foot = top(U) - 0.12, half = PITCH / 2, w = half - 0.17, peak = PEAK - 0.3;
    for (let k = 0; k < BAYS; k++) {
      const c = (k + 0.5) * PITCH, spring = foot - 0.02, g: P2[] = [[c - w, SILL], [c + w, SILL], [c + w, spring], [c, peak], [c - w, spring]];
      f.face([[c - half, 0], [c + half, 0], [c + half, foot], [c, PEAK - 0.08], [c - half, foot]], [g], 0, C.rib); f.rim(g, -0.16, 0, C.rib, true); f.face(g, [], -0.12, C.glass);
      f.patch(c - half + 0.17, c + half - 0.17, 0, SILL - 0.05, 0.012, C.brick);
      for (const q of [SILL + 0.04, 3.25, 4.5, 5.75, 7, 8.2]) solidBox(f, c - w, c + w, q - (q > 8 ? 0.07 : 0.035), q + (q > 8 ? 0.07 : 0.035), -0.13, -0.05, C.lead);
      for (const s of [-1, 0, 1]) solidBox(f, c + s * w / 2 - 0.025, c + s * w / 2 + 0.025, SILL, s ? (spring + peak) / 2 - 0.05 : peak - 0.05, -0.13, -0.06, C.lead);
      // the little roof: two planes that die into the big one
      const tip = MID - (RIDGE - PEAK) / FALL, e = WIDE[0] - OUT, m = (u: number) => south ? 2 * MID - u : u, vc = south ? G0 + c : G1 - c, valley = top(m(e)) + 0.02;
      for (const s of [-1, 1]) {
        const plane = (_u: number, v: number) => PEAK + 0.02 - (PEAK - valley) * Math.min(1, Math.abs(v - vc) / half); sheet([[m(e), vc + s * half], [m(e), vc], [m(tip), vc]], plane, C.roof, [0], 0.05);
        const lip: P2[] = [[c, PEAK - 0.27], [c + s * half, valley - 0.29], [c + s * half, valley - 0.05], [c, PEAK - 0.03]]; f.prism(s > 0 ? lip : lip.reverse(), 0.005, OUT - 0.02, C.edge);
      }
    }
    for (let k = 0; k <= BAYS; k++) { const c = k * PITCH; solidBox(f, Math.max(0, c - 0.17), Math.min(f.len, c + 0.17), 0, foot - 0.1, -0.05, 0.1, C.rib); if (k % 2) solidBox(f, c - 0.05, c + 0.05, 0.2, foot - 0.15, 0.1, 0.2, C.step); }
  }

  // ==== The front: the plaster field between four ribs over an open porch
  const f = wall([NARROW[0], FRONT], [NARROW[1], FRONT]), t = (u: number) => u - NARROW[0], M = t(MID), gable = (f: Front, holes: Hole[], more: P2[][] = []) => { const e = top(NARROW[0]) - 0.05, ring: P2[] = [[0, 0], [f.len, 0], [f.len, e], [M, RIDGE - 0.05], [0, e]]; f.face(ring, [...holes.map(h => rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1)), ...more], 0, C.brick); };
  const porch = opening(M - 3, M + 3, 0.75, 3.75), hex = (r: number): P2[] => Array.from({length: 6}, (_, k) => [M + r * 0.92 * Math.sin(k * Math.PI / 3), 7.85 - r * Math.cos(k * Math.PI / 3)]);
  gable(f, [porch], [hex(0.95)]); f.rim(rect(porch.t - 3, porch.t + 3, 0.75, 3.75), -1.3, 0, C.brick, true);
  const field = (a: number, z: number): P2[] => [[a, 4], [z, 4], [z, top(z + NARROW[0]) - 0.3], ...(a < M && z > M ? [[M, RIDGE - 0.3] as P2] : []), [a, top(a + NARROW[0]) - 0.3]];
  f.face(field(M - 3, M + 3), [hex(0.95)], 0.02, C.plaster); f.face(hex(0.95), [hex(0.72)], 0.06, C.brick); f.rim(hex(0.95), 0, 0.06, C.brick); f.rim(hex(0.72), -0.16, 0.06, C.brick, true); f.face(hex(0.72), [], -0.12, C.glass);
  solidBox(f, M - 0.03, M + 0.03, 7.3, 8.42, -0.1, -0.05, C.white); solidBox(f, M - 0.42, M + 0.42, 8.05, 8.11, -0.1, -0.05, C.white);
  for (const x of [-2.9, -1.35, 1.35, 2.9]) {
    solidBox(f, M + x - 0.13, M + x + 0.13, 4, top(MID + x) - 0.26, -0.05, 0.2, C.rib); solidBox(f, M + x - 0.18, M + x + 0.18, 0.75, 3.8, -0.45, -0.05, C.edge);
  }
  const back = opening(M - 2.9, M + 2.9, 0.75, 3.7), r = wall([NARROW[0], FRONT + 1.3], [NARROW[1], FRONT + 1.3]); r.patch(back.t - 3, back.t + 3, 0.75, 3.75, 0, C.door);
  for (const [a, z, n] of [[-2.7, -1.5, 1], [-1.05, 1.05, 2], [1.5, 2.7, 1]]) for (let k = 0; k < n; k++) { const l = M + a + (z - a) * k / n + 0.14, e = M + a + (z - a) * (k + 1) / n - 0.14; solidBox(r, l, e, 1.15, 2.7, -0.02, 0.05, C.glass); solidBox(r, l, e, 2.95, 3.5, -0.02, 0.05, C.glass); }
  solidBox(f, M - 3, M + 3, 0.6, 0.75, -1.3, 0.35, C.step); for (let k = 0; k < 4; k++) solidBox(f, M - 3.6 - k * 0.3, M + 3.6 + k * 0.3, 0, 0.75 - k * 0.19, -0.05, 0.9 + k * 0.32, C.step);
  solidBox(f, M - 4, M + 4, 3.75, 4.02, -0.12, 1.25, C.lead);
  strokeLetters(f, 'THE BLESSING', M - 1.25, 4.05, 1.1, 0.52, C.green, 3.4, 0.09, 0.05); strokeLetters(f, 'AMSTERDAM', M + 2, 4.05, 1.1, 0.46, C.blue, 2.4, 0.07, 0.05);
  for (const x of [-5.1, 5.1]) { solidBox(f, M + x - 0.45, M + x + 0.45, 1.65, 3, 0.01, 0.1, C.lead); f.patch(M + x - 0.36, M + x + 0.36, 1.74, 2.91, 0.13, C.rib); }

  // ==== Steps in the outline, the back with its wide window over the yard, the yard walls and the low building behind
  const h = (u: number) => top(u) - 0.05;
  for (const [p, q] of [[[NARROW[1], FRONT], [NARROW[1], V0]], [[NARROW[1], V1], [NARROW[1], BACK]], [[NARROW[0], V0], [NARROW[0], FRONT]], [[NARROW[0], BACK], [NARROW[0], V1]]] as [P2, P2][]) plain(p, q, 0, h(NARROW[0]));
  for (const [p, q] of [[[NARROW[1], V0], [WIDE[1], V0]], [[WIDE[0], V0], [NARROW[0], V0]], [[WIDE[1], V1], [NARROW[1], V1]], [[NARROW[0], V1], [WIDE[0], V1]]] as [P2, P2][]) { const s = wall(p, q); s.face([[0, 0], [s.len, 0], [s.len, h(q[0])], [0, h(p[0])]], [], 0, C.brick); }
  const rear = wall([NARROW[1], BACK], [NARROW[0], BACK]), wide = opening(M - 3.2, M + 3.2, 4.2, 7.1), lower = [-2.2, 2.2].map(x => opening(M + x - 0.8, M + x + 0.8, 1, 2.6)); gable(rear, [wide, ...lower]);
  [wide, ...lower].forEach(o => { rear.rim(rect(o.t - o.w / 2, o.t + o.w / 2, o.y0, o.y1), -0.2, 0, C.brick, true); pane(rear, o, {frame: C.rib, glass: C.glass, depth: 0.14, lights: o === wide ? 5 : 2, transoms: o === wide ? [6.1] : [], bar: o === wide ? 0.14 : 0.08}); });
  const stack = wall([1.96, 7.45], [3.4, 7.45]); solidBox(stack, 0, 1.44, 0, 14.4, -1.27, 0, C.brick); solidBox(stack, -0.08, 1.52, 14.4, 14.55, -1.35, 0.08, C.rib);
  const yard = (p: P2, q: P2, y0 = 0, y1 = 2.45) => { const s = wall(p, q); solidBox(s, 0, s.len, y0, y1, -0.22, 0, C.yard); solidBox(s, 0, s.len, y1, y1 + 0.08, -0.26, 0.04, C.rib); };
  yard([14.65, BACK], [14.65, 12.65]); yard([2.07, 12.65], [2.07, BACK]); wall([2.07, 12.65], [2.07, BACK]).patch(2.9, 3.8, 0.1, 2.2, 0.015, C.door);
  const LOW: P2[] = [[2.07, 12.65], [14.65, 12.65], [14.65, 16.3], [2.07, 16.3]]; LOW.forEach((p, i) => plain(p, LOW[(i + 1) % 4], 0, 2.6, C.yard)); flat(LOW, 2.66, 0.14, C.edge, C.roof);

  // ==== The big roof with its pale edge: the wide middle and the narrower ends
  const TIP = MID - (RIDGE - PEAK) / FALL, folds = Array.from({length: BAYS}, (_, k): P2[] => [[WIDE[0] - OUT, G0 + k * PITCH], [TIP, G0 + (k + 0.5) * PITCH]]).flat();
  for (const m of [(u: number) => u, (u: number) => 2 * MID - u]) {
    const w = WIDE[0] - OUT, n = NARROW[0] - OUT, slab = (u0: number, v0: number, v1: number, edge: P2[] = [[u0, v0], [u0, v1]]) => {
      const r: P2[] = [[MID, v1], [MID, v0], ...edge]; sheet(r.map(([u, v]): P2 => [m(u), v]), u => top(u) + 0.02, C.roof, r.map((_, k) => k).filter(k => k > 0 && (edge.length === 2 || k < 3 || k > r.length - 3)), 0.05);
    };
    const lip = (u0: number, v0: number, v1: number, u1 = u0 + 0.6) => sheet([[m(u1), v1], [m(u1), v0], [m(u0 + 0.02), v0], [m(u0 + 0.02), v1]], u => top(u) - 0.032, C.edge, undefined, 0.25);
    // the edge of the middle part goes in and out with the little gables, whose planes close it
    slab(w, V0 - OUT, V1 + OUT, [[w, V0 - OUT], ...folds, [w, G1], [w, V1 + OUT]]); lip(w, V0 - OUT + 0.02, G0); lip(w, G1, V1 + OUT - 0.02); lip(w + 0.58, V0 - OUT + 0.02, V0 - OUT + 0.4, n + 0.3); lip(w + 0.58, V1 + OUT - 0.4, V1 + OUT - 0.02, n + 0.3);
    slab(n, FRONT - OUT, V0 - OUT); lip(n, FRONT - OUT + 0.02, V0 - OUT); lip(n + 0.58, FRONT - OUT + 0.02, FRONT + 0.1, MID); slab(n, V1 + OUT, BACK + 0.3); lip(n, V1 + OUT, BACK + 0.28); lip(n + 0.58, BACK - 0.1, BACK + 0.28, MID);
  }
}
