import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {turned} from './flat-block-kit';
import {opening, outline, solidBox, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './montessori-lyceum-hobbemakade-footprints.json';

/**
 * Montessori Lyceum, Hobbemakade 51 and Pieter de Hoochstraat 59 (1912): a long wing on the canal with a pediment and a bay window in
 * the middle, a hall with tall arched windows and a copper lantern on the corner, and a classroom wing along the square behind it.
 * Every wall is measured on panoramas laid flat on it (boat January 2021; street January and March 2022, January 2023), roofs on the
 * national height scan and the 2025 aerial. The third wing of the register's outline was pulled down and on the
 * last photos (July 2025) its ground is a building site, so nothing stands there.
 *
 * Axes: `u` away from the yard towards the canal, `v` northwards along it, y = 0 is the pavement.
 */
const C = {brick: 'brick', slate: 'slate', white: 'white', frame: 'frame', glass: 'glass', dark: 'dark', stone: 'stone', wood: 'bronze', copper: 'green', tan: 'ochre', red: 'red', lead: 'concrete', cab: 'sandstone'} as const;
/** One row of windows: foot, head and where the glazing bar crosses. */
type Row = [number, number, number];
const CANAL: Row[] = [[11.45, 13.75, 12.85], [6.5, 9.4, 8.45], [2.55, 5.07, 4.15]], MIDDLE: Row[] = [[10.25, 12.4, 11.6], [6.45, 8.9, 8.1], [1.4, 4.22, 3.3]], NORTH: Row[] = [[11.4, 14.1, 13.1], [6.5, 9.6, 8.5], [1.65, 4.85, 3.75]];
const E = 15.5, RU = 7.8, W = -0.7, N = 74.2;

export function buildMontessoriLyceumHobbemakade(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall, sheet} = turned(tools, source.anchorRD, [120855.5, 485345.8], 357.75);
  type V3 = [number, number, number];
  const pane = (c: number, w: number, [y0, y1]: readonly number[]) => opening(c - w / 2, c + w / 2, y0, y1);
  /** A stretch of wall t0..t1 with its windows: [middle, width, row, lights]. Each has a white cross frame and a stone sill. */
  type Win = [number, number, Row, number?];
  const stretch = (f: Front, t0: number, t1: number, top: number, wins: Win[], more: Hole[] = [], o = 0, y0 = 0) => {
    const hs = wins.map(([c, w, r]) => pane(c, w, r));
    f.wall([[t0, y0], [t1, y0], [t1, top], [t0, top]], [...hs, ...more], C.brick, o, 0.2);
    wins.forEach(([c, w, r, lights], i) => { f.glaze(hs[i], {frame: C.white, glass: C.glass, depth: 0.2, bar: 0.1, lights: lights ?? (w > 1.2 ? 2 : 1), transoms: [r[2]], rail: true}, o); f.box(c - w / 2 - 0.1, c + w / 2 + 0.1, r[0] - 0.16, r[0] - 0.035, o, o + 0.1, C.stone); });
  };
  const grid = (cs: number[], w: number, rows: Row[], lights?: number): Win[] => rows.flatMap(r => cs.map((c): Win => [c, w, r, lights]));
  /** White boxed eaves. */
  const eave = (f: Front, t0: number, t1: number, y: number, out = 0.5, o = 0) => { solidBox(f, t0, t1, y - 0.28, y, o - 0.1, o + out, C.white); f.box(t0, t1, y - 0.62, y - 0.42, o, o + 0.07, C.brick); };
  const pipe = (f: Front, t: number, y: number, o = 0) => f.box(t - 0.06, t + 0.06, 0.2, y, o, o + 0.12, C.lead);
  /** A dormer with a small gable, its front at `o` behind the wall. */
  const dormer = (f: Front, c: number, w: number, y0: number, h: number, o = -0.05, n = 2) => {
    f.prism([[c - w / 2, y0], [c + w / 2, y0], [c + w / 2, y0 + h - 0.4], [c, y0 + h], [c - w / 2, y0 + h - 0.4]], o - 2.2, o, C.cab);
    const g = (w - 0.4) / n; for (let i = 0; i < n; i++) f.box(c - w / 2 + 0.2 + i * g + 0.05, c - w / 2 + 0.2 + (i + 1) * g - 0.05, y0 + 0.25, y0 + h - 0.68, o - 0.02, o + 0.04, C.glass);
  };
  /** Chimney with a slate hood. */
  const chimney = (u: number, v: number, y0: number, y1: number, w = 1.15, d = 1.15) => { const f = wall([u - w / 2, v - d / 2], [u + w / 2, v - d / 2]); solidBox(f, 0, w, y0, y1, -d, 0, C.brick); solidBox(f, -0.2, w + 0.2, y1, y1 + 0.16, -d - 0.2, 0.2, C.slate); solidBox(f, 0.25, w - 0.25, y1 + 0.16, y1 + 0.5, -d + 0.25, -0.25, C.slate); };
  /** Mansard over a rectangle: steep from the eaves to `brk`, then up to a ridge between two points. A side in `off` is left out. */
  const mansard = (r: [number, number, number, number], e: number, over: number, brk: number, inset: number, p: P2, q: P2, ridge: number, off: number[] = []) => {
    const [u0, v0, u1, v1] = r;
    const loop = (k: number, y: number): V3[] => { const a = u0 - k, c = u1 + k, l = v0 - k, h = v1 + k; return [[a, l, y], [c, l, y], [c, h, y], [a, h, y]]; };
    const A = loop(over, e), B = loop(-inset, brk), P: V3 = [...p, ridge], Q: V3 = [...q, ridge], along = p[0] === q[0];
    for (let i = 0; i < 4; i++) {
      if (off.includes(i)) continue; const j = (i + 1) % 4;
      sheet([A[i], A[j], B[j], B[i]], C.slate, 0.12);
      const top = along ? [[P], [Q, P], [Q], [P, Q]][i] : [[Q, P], [Q], [P, Q], [P]][i]; sheet([B[i], B[j], ...top], C.slate, 0.12);
    }
  };

  const circle = (t: number, y: number, r: number): P2[] => Array.from({length: 20}, (_, i) => [t + r * Math.cos(i * Math.PI / 10), y + r * Math.sin(i * Math.PI / 10)]);
  // ==== Canal side, from the south
  const east = wall([E, 0], [E, N]);
  stretch(east, 0, 19.1, 15.35, [...grid([2.12, 4.19, 6.27, 13.1, 15.4, 17.6], 1.1, CANAL.slice(0, 2)), ...grid([9.7], 1.75, CANAL.slice(0, 2)), ...grid([2.27, 5.93, 13.36, 17.3], 1.75, CANAL.slice(2)), ...grid([8.6, 9.6, 10.6], 0.8, [[3.7, 5.07, 4.5]])], [opening(9.1, 10.14, 0.1, 2.4)]);
  east.box(9.1, 10.14, 0.1, 2.4, -0.24, -0.16, C.red); east.box(9.6, 9.64, 0.1, 2.35, -0.16, -0.14, C.dark);
  for (const g of [-1, 1]) { east.box(9.62 + g * 1.05 - 0.45, 9.62 + g * 1.05 + 0.45, 0.1, 2.5, 0, 0.14, C.stone); east.box(9.62 + g * 0.93 - 0.17, 9.62 + g * 0.93 + 0.17, 1.1, 2.3, 0.14, 0.19, C.dark); }
  solidBox(east, 7.95, 11.3, 2.5, 2.95, 0, 0.3, C.stone);
  for (const c of [1.5, 2.75, 3.95, 5.15, 12.7, 14, 15.3, 16.5]) east.box(c - 0.32, c + 0.32, 0.5, 1.4, 0, 0.05, C.dark);
  east.box(0, 8, 1.75, 1.88, 0, 0.06, C.stone); east.box(11.3, 19.1, 1.75, 1.88, 0, 0.06, C.stone);
  east.box(0, 0.9, 0, 15, 0, 0.14, C.brick); eave(east, -0.5, 19.7, 15.35); for (const c of [3.5, 6.3, 9.7, 13.1, 16.2]) dormer(east, c, 1.65, 15.45, 2.2);
  stretch(east, 19.1, 21.2, 14, [[20.3, 1.05, [11.3, 13, 12.3]], [20.3, 1.05, [6.4, 9.2, 8.2]]], [], -0.25, 5.79); stretch(east, 19.1, 21.2, 5.8, [[19.95, 0.5, [3.5, 5, 4.4]], [20.7, 0.5, [3.5, 5, 4.4]]], [opening(19.85, 20.8, 0.12, 2)], -0.25); east.box(19.85, 20.8, 0.12, 2, -0.5, -0.42, C.dark); for (const t of [19.1, 21.2]) solidBox(east, t - 0.03, t + 0.03, 0, 13.9, -0.26, -0.002, C.brick);
  stretch(east, 21.2, 29.9, 14, grid([23.7, 27.95], 1.9, MIDDLE)); eave(east, 19.1, 29.9, 14); for (const c of [23.8, 28.05]) dormer(east, c, 1.6, 14.35, 2.15); pipe(east, 21.3, 13.7);
  const blinds = (c: number) => { for (const [y0, y1] of MIDDLE) { const h = opening(c - 0.47, c + 0.47, y0, y1); east.surround(h, C.brick, 0.1, 0.05); east.box(c - 0.57, c + 0.57, y0 - 0.12, y0 - 0.01, 0, 0.09, C.stone); } }; blinds(25.85);
  stretch(east, 52.9, 60.5, 13.9, [...grid([54.5, 58.8], 1.9, MIDDLE), [56.65, 0.95, MIDDLE[1]]]); eave(east, 52.9, 60.5, 13.95); for (const c of [54.7, 59]) dormer(east, c, 1.6, 14.35, 2.1);

  // two stair towers with a raised shoulder on either side
  const stair = (t0: number, t1: number, wins: Win[], extra: Hole[]) => {
    const o = 0.18, c = (t0 + t1) / 2; stretch(east, t0, t1, 17.9, wins, extra, o);
    for (const t of [t0, t1]) solidBox(wall(t === t0 ? [E - 4.4, t] : [E + o, t], t === t0 ? [E + o, t] : [E - 4.4, t]), 0, 4.4 + o, 0, 17.9, -0.3, 0, C.brick);
    solidBox(east, t0 + 0.02, t1 - 0.02, 13.5, 17.6, -4.42, -0.4, C.brick); sheet([[E - 4.4, t0, 17.85], [E + o, t0, 17.85], [E + o, t1, 17.85], [E - 4.4, t1, 17.85]], C.lead);
    for (const t of [t0 + 0.45, t1 - 0.45]) { solidBox(east, t - 0.45, t + 0.45, 17.9, 18.45, -0.4, o, C.brick); solidBox(east, t - 0.52, t + 0.52, 18.45, 18.58, -0.46, o + 0.08, C.stone); }
    solidBox(east, t0 + 0.9, t1 - 0.9, 17.9, 18.02, -0.4, o + 0.08, C.stone); east.box(c - 1.5, c + 1.5, 16.35, 16.9, o, o + 0.07, C.brick);
  };
    stair(29.9, 34.3, grid([32.1], 2.35, [[13.2, 15.7, 14.6], [8.35, 10.9, 9.9], [4.45, 7, 6]], 3), []); east.slab(circle(32.05, 2.1, 0.48), 0.18, 0.235, C.stone); east.slab(circle(32.05, 2.1, 0.36), 0.235, 0.29, C.dark);
  stair(48.5, 52.9, [...grid([49.95, 51.45], 0.8, [[13.6, 15.65, 14.9]]), ...grid([50.7], 2.35, [[10.2, 12.3, 11.5], [6.3, 8.9, 8]], 3)], []);
  // the canal door in its stone portal
  const P0 = 50.7, arch: Hole = {t: P0, w: 1.7, y0: 0.05, y1: 2.6, rise: 0.85, seg: 10}, po = 0.75;
  east.slab([[P0 - 1.95, 0], [P0 + 1.95, 0], [P0 + 1.95, 3.1], [P0 - 1.95, 3.1]], 0.18, po, C.stone, [outline(arch)]); east.face(outline(arch), [], 0.3, C.wood); east.box(P0 - 0.02, P0 + 0.02, 0.05, 2.5, 0.3, 0.32, C.dark);
  solidBox(east, P0 - 2.1, P0 + 2.1, 3.1, 3.3, 0.18, po + 0.12, C.stone); solidBox(east, P0 - 1.55, P0 + 1.55, 3.3, 4.75, 0.18, po - 0.25, C.stone);
  east.box(P0 - 0.5, P0 + 0.5, 3.4, 4.55, po - 0.25, po - 0.2, C.dark); for (const g of [-1, 1]) east.box(P0 + g * 1.05 - 0.2, P0 + g * 1.05 + 0.2, 3.4, 4.3, po - 0.25, po - 0.2, C.dark);
  const brow = Array.from({length: 9}, (_, i): P2 => { const x = -1.75 + i * 3.5 / 8; return [P0 + x, 5.35 - 0.6 * (x / 1.75) ** 2]; }); east.prism([[P0 - 1.75, 4.6], [P0 + 1.75, 4.6], ...[...brow].reverse()], 0.18, po - 0.1, C.stone);

  // the middle under its pediment, with the two-storey bay window
  const M = 41.4, m0 = 34.3, m1 = 48.5, ap = 20.35, top: Row = [13.85, 15.8, 15.15];
  stretch(east, m0, m1, 16.4, [...grid([36.65, 46.1], 1.6, [top, ...MIDDLE]), ...grid([40.05, 42.75], 1.6, [top, MIDDLE[2]])]);
  east.prism([[m0 - 0.1, 16.4], [m1 + 0.1, 16.4], [M, ap - 0.2]], -0.4, 0.02, C.tan); solidBox(east, m0 - 0.3, m1 + 0.3, 16.3, 16.48, -0.1, 0.32, C.white);
  const rake = (f: Front, c: number, half: number, y0: number, y1: number, th: number, out: number, col: Col, back = -0.3) => { for (const g of [-1, 1]) { const r: P2[] = [[c + g * half, y0], [c, y1], [c, y1 + th], [c + g * half, y0 + th]]; f.prism(g < 0 ? r : r.reverse(), back, out, col); } };
  rake(east, M, 7.6, 16.35, ap, 0.3, 0.5, C.white, -0.2);
  for (const [dx, y, r] of [[0, 18.35, 0.95], [-1.45, 18.35, 0.42], [1.45, 18.35, 0.42], [-3.05, 17.35, 0.36], [3.05, 17.35, 0.36]]) { east.disc(M + dx, y, r, 0.08, C.red, 16); east.disc(M + dx, y, r * 0.62, 0.13, r > 0.9 ? C.tan : C.stone, 12); }
  const bay: P2[] = [[E, 39.05], [E + 1.15, 40.15], [E + 1.15, 42.75], [E, 43.85]];
  bay.slice(0, -1).forEach((p, i) => {
    const f = wall(p, bay[i + 1]), hs: Win[] = [[10.55, 12.9, 12.1], [6.5, 9.15, 8.25]].flatMap(r => (i === 1 ? [0.27, 0.73].map(k => f.len * k) : [f.len / 2]).map((c): Win => [c, 0.92, r as Row, i === 1 ? 2 : 1]));
    const hl = hs.map(([c, w, r]) => pane(c, w, r)); f.wall([[0, 5.2], [f.len, 5.2], [f.len, 13.3], [0, 13.3]], hl, C.brick, 0, 0.16);
    hs.forEach(([, , r, l], n) => f.glaze(hl[n], {frame: C.white, glass: C.glass, depth: 0.16, bar: 0.09, lights: l, transoms: [r[2]], rail: true}));
    for (const y of [6.3, 10.35]) f.box(-0.03, f.len + 0.03, y, y + 0.14, 0, 0.09, C.stone);
  });
  const plate = (k: number, y0: number, y1: number, c: Col) => { const r = bay.map(([u, v]): V3 => [E + (u - E) * (1 + k), 41.45 + (v - 41.45) * (1 + k * 0.55), y1]); sheet([...r.slice(0, 4)], c, y1 - y0); };
  plate(0.35, 13.3, 13.6, C.white); plate(0.35, 4.95, 5.22, C.stone); plate(-0.3, 4.55, 4.95, C.stone); solidBox(east, 41.15, 41.75, 3.3, 4.6, 0, 0.35, C.stone);

  // the hall on the corner: three round windows, striped corners, a small pediment
  const h0 = 60.5, H = 67.5;
  const rounds: [number, number, number][] = [[H, 12.35, 1.5], [H - 4.85, 12.2, 0.65], [H + 4.85, 12.2, 0.65]], triple = [66.25, 67.5, 68.75].map(c => opening(c - 0.44, c + 0.44, 3.75, 5.5));
  east.face([[h0, 0], [N, 0], [N, 15.4], [h0, 15.4]], [...triple.map(h => outline(h)), ...rounds.map(([t, y, r]) => circle(t, y, r))], 0, C.brick);
  for (const h of triple) { east.rim(outline(h), -0.2, 0, C.brick, true); east.glaze(h, {frame: C.white, glass: C.glass, lights: 1, depth: 0.2, bar: 0.1, rail: true}); }
  for (const [t, y, r] of rounds) { east.rim(circle(t, y, r), -0.2, 0, C.brick, true); east.face(circle(t, y, r), [], -0.2, C.glass); east.face(circle(t, y, r), [circle(t, y, r - 0.1)], -0.15, C.dark); east.slab(circle(t, y, r + 0.2), 0, 0.05, C.brick, [circle(t, y, r)]); if (r > 1) for (const d of [-0.5, 0.5]) east.box(t - 1.38, t + 1.38, y + d - 0.04, y + d + 0.04, -0.2, -0.13, C.dark); else east.box(t - 0.13, t + 0.13, 4.2, 4.95, 0, 0.06, C.white); }
  for (const t of [h0 + 0.55, N - 0.55]) { east.box(t - 0.55, t + 0.55, 0, 15, 0, 0.12, C.brick); for (let k = 0; k < 5; k++) east.box(t - 0.55, t + 0.55, 0.9 + k * 1.02, 1.25 + k * 1.02, 0.12, 0.17, C.stone); }
  east.box(h0 + 1.1, N - 1.1, 5.85, 6, 0, 0.12, C.stone); for (let k = 0; k < 5; k++) east.box(h0 + 1.1, N - 1.1, 0.75 + k, 0.8 + k, 0, 0.05, C.brick);
  eave(east, h0, H - 3.95, 15.4); eave(east, H + 3.95, N + 0.6, 15.4); east.prism([[H - 3.9, 15.12], [H + 3.9, 15.12], [H, 18]], -0.9, 0.12, C.brick); rake(east, H, 4.05, 15.15, 18, 0.28, 0.55, C.white, -0.9); east.slab(circle(H, 16.5, 0.42), 0.12, 0.17, C.stone); east.slab(circle(H, 16.5, 0.28), 0.17, 0.215, C.glass);

  // ==== Square side, from the canal corner
  const HW = 26.5, CW = 32.3, GW = 58, L = 71.6, north = wall([E, N], [E - L, N]);
  const tallest = [3.1, 8.35, 13.6, 18.8, 23.9], arches = tallest.map((c): Hole => ({t: c, w: 2.4, y0: 8.7, y1: 13.5, rise: 1.2, seg: 10}));
  stretch(north, 0, HW, 15.4, tallest.map((c): Win => [c, 2.25, [1.4, 4.95, 3.55]]), arches, -0.1);
  for (const h of arches) { north.glaze(h, {frame: C.lead, glass: C.glass, depth: 0.2, bar: 0.07, lights: 1, transoms: [9.9, 11.1, 12.3], rail: true}, -0.1); north.hood(h, C.brick, 0.35, 0.09, 0.05, -0.1); north.box(h.t - 1.35, h.t + 1.35, 8.55, 8.68, -0.1, 0.02, C.stone);
    const d: P2[] = [[h.t, 6.85], [h.t + 0.4, 7.25], [h.t, 7.65], [h.t - 0.4, 7.25]]; north.face(d, [], -0.05, C.red); }
  for (const t of [0.6, 5.75, 11, 16.2, 21.35, 26]) { const w = t < 1 || t > 25 ? 0.55 : 0.5; north.box(t - w, t + w, 0, 14.9, -0.1, 0.25, C.brick); for (let k = 0; k < 5; k++) north.box(t - w - 0.02, t + w + 0.02, 0.9 + k * 1.02, 1.25 + k * 1.02, 0.2, 0.3, C.stone); }
  for (let i = 0; i < 5; i++) { const a = [1.15, 6.25, 11.5, 16.7, 21.85][i], z = [5.25, 10.5, 15.7, 20.85, 25.45][i]; north.box(a, z, 5.75, 5.92, -0.1, 0.04, C.stone); north.box(a, z, 14.2, 14.6, -0.1, 0, C.copper); }
  /** Deep eaves on rafters. */
  const deep = (f: Front, t0: number, t1: number, y: number, o = 0) => { solidBox(f, t0, t1, y - 0.2, y, o - 0.1, o + 1, C.white); const a = Math.max(t0, 0.1), z = Math.min(t1, f.len - 0.1), n = Math.round((z - a) / 0.9); for (let i = 0; i < n; i++) { const t = a + (i + 0.5) * (z - a) / n; f.box(t - 0.07, t + 0.07, y - 0.42, y - 0.2, o, o + 0.85, C.cab); } };
  deep(north, -0.6, HW + 0.4, 15.4);
  // the way in: a stone barrel hood over oak doors
  stretch(north, HW, CW, 14.6, grid([29.5], 2.1, [[10.9, 13.7, 12.7], [6.45, 9.5, 8.4]]), [], -0.2); eave(north, HW, CW, 14.6, 0.3, -0.2);
  const D = 29.2, hood = (r: number, y: number, n = 12): P2[] => Array.from({length: n + 1}, (_, i): P2 => { const a = Math.PI * i / n; return [D + r * Math.cos(a), y + r * 0.85 * Math.sin(a)]; }), outer: P2[] = [[D - 2.35, 0], [D + 2.35, 0], ...hood(2.35, 3.55)], inner: P2[] = [[D - 1.75, 0.02], [D + 1.75, 0.02], ...hood(1.75, 3.25)];
  north.slab(outer, -0.2, 1.3, C.stone, [inner]); north.face(inner, [], -0.12, C.stone); const lip: P2[] = [...hood(2.5, 3.55), ...hood(2.3, 3.55).reverse()]; north.slab(lip, -0.1, 1.45, C.lead);
  const fan: Hole = {t: D, w: 2.3, y0: 2.55, y1: 3.95, rise: 1.15, seg: 10}; north.slab(outline(fan), -0.12, -0.08, C.white); north.slab(outline({...fan, w: 2.06, y0: 2.67, y1: 3.83, rise: 1.03}), -0.08, -0.04, C.glass); for (const g of [-0.36, 0.36]) north.box(D + g - 0.03, D + g + 0.03, 2.6, 3.72, -0.04, 0.01, C.white);
  north.box(D - 1.15, D + 1.15, 0.05, 2.5, -0.12, 0, C.wood); north.box(D - 0.02, D + 0.02, 0.05, 2.45, 0, 0.02, C.dark); for (const g of [-0.58, 0.58]) north.box(D + g - 0.34, D + g + 0.34, 1.2, 2.15, 0, 0.05, C.glass);
  // classrooms in pairs between flat piers
  const pairs = [33.6, 36, 39.8, 42.4, 46.35, 48.65, 51.5, 53.8];
  stretch(north, CW, GW, 15.4, [...grid(pairs, 1.85, NORTH), ...grid([56.7], 1.45, [[8.95, 11.9, 10.9], [4.1, 6.95, 5.9]]), ...grid([56.25, 57.1], 0.55, [[1.45, 2.4, 2]])]);
  const oval: P2[] = Array.from({length: 14}, (_, i) => [56.7 + 0.75 * Math.cos(i * Math.PI / 7), 13.85 + 0.45 * Math.sin(i * Math.PI / 7)]); north.slab(oval, 0, 0.04, C.white); north.slab(oval.map(([t, y]): P2 => [56.7 + (t - 56.7) * 0.8, 13.85 + (y - 13.85) * 0.75]), 0.04, 0.08, C.glass);
  for (const t of [32.45, 37.9, 44.35, 55.2]) north.box(t - 0.3, t + 0.3, 0, 14.95, 0, 0.12, C.brick); for (const t of [37.9, 44.35]) pipe(north, t + 0.45, 15.1);
  const tile = (f: Front, cs: number[], ys: number[]) => { for (const c of cs) for (const y of ys) f.box(c - 0.2, c + 0.2, y - 0.2, y + 0.2, 0, 0.05, C.red); }; tile(north, pairs, [10.65, 5.8]);
  deep(north, CW - 0.4, GW - 0.2, 15.4);
  // gabled end with its great arched window
  const G = 64.8, great: Hole = {t: G, w: 3.05, y0: 12.3, y1: 16.9, rise: 1.52, seg: 12}, gap = 19.9, gy = (t: number) => gap - Math.abs(t - G) * 0.62, ends = grid([60.6, 63.45, 66.3, 69.2], 1.9, NORTH.slice(1)), upper = grid([60.6, 69.2], 1.9, NORTH.slice(0, 1)), all = [...ends, ...upper];
  north.wall([[GW, 0], [L, 0], [L, gy(L)], [G, gap], [GW, gy(GW)]], [great, ...all.map(([c, w, r]) => pane(c, w, r))], C.brick, 0.12, 0.2);
  for (const [c, w, r] of all) { north.glaze(pane(c, w, r), {frame: C.white, glass: C.glass, depth: 0.2, bar: 0.1, lights: 2, transoms: [r[2]], rail: true}, 0.12); north.box(c - 1.05, c + 1.05, r[0] - 0.16, r[0] - 0.035, 0.12, 0.22, C.stone); }
  north.glaze(great, {frame: C.white, glass: C.glass, depth: 0.2, bar: 0.12, lights: 4, transoms: [13.8, 15.3], rail: true}, 0.12); north.hood(great, C.stone, 0.18, 0.07, 0.3, 0.12); solidBox(north, G - 0.5, G + 0.5, 17.4, 18.3, 0.1, 0.3, C.stone); tile(north.sub([0, 0.12], [L, 0.12]), [60.6, 63.45, 66.3, 69.2], [10.65, 5.8]);
  rake(north, G, 7.5, gy(G + 7.5), gap, 0.3, 1.05, C.white, -0.3);
  for (const g of [-1, 1]) for (let i = 0; i < 8; i++) { const t = G + g * (0.6 + i * 0.82); north.box(t - 0.07, t + 0.07, gy(t) - 0.24, gy(t) + 0.02, 0.12, 0.95, C.cab); }

  // ==== West end: striped portal on the Pieter de Hoochstraat
  const X = E - L, west = wall([X, N], [X, 56.45]), split = 11.7;
  const niche: Hole = {t: 9.2, w: 2.3, y0: 7.4, y1: 10.7, rise: 1.15, seg: 10};
  stretch(west, 0, split, 15.4, [[2.2, 1.9, [13, 14.5, 14.45], 2], [5.7, 2.45, [13, 14.5, 14.45], 3], [9.2, 1.9, [13, 14.5, 14.45], 2], [3.05, 0.85, [4.9, 5.6, 5.55]]], [niche]);
  west.face(outline(niche), [], -0.2, C.brick); west.hood(niche, C.brick, 0.3, 0.07); const lun: Hole = {t: 9.2, w: 1.9, y0: 7.5, y1: 8.9, rise: 0.95, seg: 10}; west.slab(outline(lun), -0.2, -0.16, C.white); west.slab(outline({...lun, w: 1.66, y0: 7.62, y1: 8.78, rise: 0.83}), -0.16, -0.12, C.glass);
  stretch(west, split, west.len, 15.4, [...grid([13.2, 16.2], 1.85, [[12.6, 14.1, 14.05]]), ...grid([13.2, 16.2], 1.1, [[9.9, 10.8, 10.75], [4.9, 5.8, 5.75], [2.15, 3.05, 3]])], [], -0.3);
  solidBox(west, split - 0.06, split, 0, 15.2, -0.32, -0.002, C.brick);
  for (const t of [0.3, 3.95, 7.5, split - 0.3]) west.box(t - 0.3, t + 0.3, 0, 14.9, 0, 0.14, C.brick); deep(west, -0.9, split + 0.2, 15.4); deep(west, split + 0.2, west.len + 0.5, 15.4, -0.3);
  const Q = 9.2, warch: Hole = {t: Q, w: 2, y0: 0.05, y1: 3.2, rise: 1, seg: 10};
  west.slab([[Q - 2.3, 0], [Q + 2.3, 0], [Q + 2.3, 5.9], [Q - 2.3, 5.9]], 0, 0.45, C.brick, [outline(warch)]); west.face(outline(warch), [], 0.1, C.white); west.box(Q - 0.98, Q + 0.98, 0.05, 2.1, 0.1, 0.16, C.wood); west.box(Q - 0.02, Q + 0.02, 0.05, 2.05, 0.16, 0.18, C.dark); west.slab(outline({...warch, w: 1.8, y0: 2.25, y1: 3.08, rise: 0.82}), 0.1, 0.14, C.glass);
  west.hood(warch, C.stone, 0.4, 0.09, 0, 0.45); for (const g of [-1, 1]) for (let k = 0; k < 5; k++) west.box(Q + g * 1.92 - 0.42, Q + g * 1.92 + 0.42, 0.2 + k * 0.86, 0.62 + k * 0.86, 0.45, 0.52, C.stone);
  for (const [dx, w] of [[-1, 0.5], [0, 0.75], [1, 0.5]]) { west.box(Q + dx - w / 2 - 0.1, Q + dx + w / 2 + 0.1, 4.25, 5.55, 0.45, 0.52, C.stone); west.box(Q + dx - w / 2, Q + dx + w / 2, 4.35, 5.45, 0.52, 0.57, C.dark); }
  const wb = Array.from({length: 9}, (_, i): P2 => { const x = -2.3 + i * 4.6 / 8; return [Q + x, 6.75 - 0.75 * (x / 2.3) ** 2]; }); west.prism([[Q - 2.3, 5.9], [Q + 2.3, 5.9], ...[...wb].reverse()], 0, 0.5, C.stone); solidBox(west, Q - 2.45, Q + 2.45, 5.75, 5.95, 0, 0.65, C.stone);

  // ==== Yard side of the classroom wing; the boarded strip is where the third wing stood
  const south = wall([X + 0.3, 56.45], [-15.4, 56.45]), s0 = X + 0.3, S = (u: number) => u - s0;
  stretch(south, 0, south.len, 15.4, [...grid([-41.1, -38.8, -37].map(S), 1.05, NORTH.slice(1)), ...grid([-40, -37.2].map(S), 1.4, NORTH.slice(0, 1)), ...grid([-33, -29, -26.2, -23.4, -19.5, -16.9].map(S), 1.75, NORTH)]);
  south.box(S(-49), S(-45.8), 0.1, 13.4, 0, 0.14, C.dark); for (let i = 0; i < 5; i++) south.box(S(-49) + 0.3 + i * 0.65, S(-49) + 0.36 + i * 0.65, 0.1, 13.4, 0.14, 0.18, C.wood);
  for (const u of [-51, -44.3]) for (const [y0, y1] of [[1.5, 4.6], [6.4, 9.4], [11, 13.8]]) south.box(S(u) - (u < -50 ? 1.5 : 0.8), S(u) + (u < -50 ? 1.5 : 0.8), y0, y1, 0, 0.09, C.white);
  for (const u of [-34.8, -21.4]) { south.box(S(u) - 0.3, S(u) + 0.3, 0, 15, 0, 0.12, C.brick); pipe(south, S(u) + 0.45, 15.1); } south.box(0, south.len, 0.75, 0.9, 0, 0.07, C.stone); eave(south, -0.4, south.len, 15.4, 0.6);
  tile(south, [-29, -26.2, -23.4, -19.5, -16.9].map(S), [10.65, 5.8]);
  // stair block with its balcony between the two wings
  const tw: P2[] = [[-15.4, 56.4], [-15.4, 53.5], [-14, 52.7], [-10.4, 52.7], [-8.6, 54.4], [-8.6, 72], [-15.4, 72]];
  tw.forEach((p, i) => { const f = wall(p, tw[(i + 1) % tw.length]); stretch(f, 0, f.len, 18.2, i === 2 ? [...grid([0.9, 2.7], 0.85, [[13.5, 15.2, 14.6], [8.6, 10.6, 9.9], [4.4, 6.4, 5.7], [1.5, 2.3, 2.25]])] : i === 0 || i === 4 ? grid([1.6], 0.85, [[8.6, 10.6, 9.9], [4.4, 6.4, 5.7]]) : []); solidBox(f, -0.05, f.len + 0.05, 18.05, 18.3, -0.3, 0.12, C.stone); if (i > 0 && i < 4) f.box(-0.1, f.len + 0.1, 12.9, 13.1, 0, 0.6, C.stone); });
  sheet(tw.map(([u, v]): V3 => [u, v, 18.2]), C.lead);
  solidBox(wall([-11.6, 57], [-10.2, 57]), 0, 1.4, 18.2, 26.5, -1.4, 0, C.brick);
  const hs = wall([-8.6, 58.2], [2.5, 58.2]); stretch(hs, 0, hs.len, 15.4, grid([2, 5.2, 8.4], 1.75, NORTH.slice(0, 2)), [opening(4.4, 6, 0.1, 2.7)]); hs.box(4.4, 6, 0.1, 2.7, -0.24, -0.12, C.dark); eave(hs, 0, hs.len, 15.4);

  // ==== Yard side of the canal wing
  const yn = wall([2.5, 58.2], [2.5, 35]), Y = (v: number) => 58.2 - v, ys = wall([W, 35], [W, 0]), Z = (v: number) => 35 - v;
  stretch(yn, 0, Y(50.8), 14, grid([55.9, 52.9].map(Y), 1.7, MIDDLE)); eave(yn, 0, Y(50.8), 14); for (const v of [55.9, 52.9]) dormer(yn, Y(v), 1.6, 14.35, 2.1);
  stretch(yn, Y(50.8), Y(38), 16.4, [...grid([49.8, 47.7, 41.8, 39.8].map(Y), 1.1, [top, ...MIDDLE]), ...grid([44.8].map(Y), 1.9, [top, ...MIDDLE.slice(0, 2)])], [], 0.12);
  yn.prism([[Y(50.9), 16.4], [Y(37.9), 16.4], [Y(44.4), 19.9]], -0.4, 0.14, C.brick); solidBox(yn, Y(51), Y(37.8), 16.3, 16.46, 0, 0.4, C.white); rake(yn, Y(44.4), 6.9, 16.35, 19.95, 0.28, 0.5, C.white, -0.2); yn.slab(circle(Y(44.4), 17.9, 0.7), 0.14, 0.19, C.stone); yn.slab(circle(Y(44.4), 17.9, 0.45), 0.19, 0.24, C.glass);
  const yd: Hole = {t: Y(44.8), w: 2.4, y0: 1.3, y1: 4.2, rise: 0.6, seg: 8}; yn.slab([[yd.t - 1.8, 0], [yd.t + 1.8, 0], [yd.t + 1.8, 4.9], [yd.t - 1.8, 4.9]], 0.12, 0.4, C.stone, [outline(yd)]); yn.face(outline(yd), [], 0.2, C.dark); for (const g of [-0.6, 0, 0.6]) yn.box(yd.t + g - 0.05, yd.t + g + 0.05, 1.3, 3.9, 0.2, 0.26, C.white);
  stretch(yn, Y(38), yn.len, 14, grid([36.3].map(Y), 1.5, MIDDLE)); eave(yn, Y(38), yn.len, 14); dormer(yn, Y(36.3), 1.6, 14.35, 2.1);
  solidBox(wall([W, 35], [2.5, 35]), 0, 3.2, 13.5, 13.94, -0.2, 0, C.brick); const jog = wall([2.5, 35], [W, 35]); stretch(jog, 0, jog.len, 14, []);
  stretch(ys, 0, Z(30.2), 14, grid([32.6].map(Z), 1.7, MIDDLE)); eave(ys, 0, Z(30.2), 14); dormer(ys, Z(32.6), 1.6, 14.35, 2.1);
  stretch(ys, Z(30.2), Z(18.4), 14.3, grid([27.7, 23.8, 20].map(Z), 1.85, MIDDLE)); eave(ys, Z(30.2), Z(18.4), 14.3); dormer(ys, Z(24), 8.8, 14.6, 2.2, -0.05, 9);
  stretch(ys, Z(18.4), 35, 15.35, [...grid([14.1, 11.9, 9, 6.9, 4.05, 1.95].map(Z), 1.4, CANAL), ...grid([16.8].map(Z), 1.05, CANAL)], [], 0.1); eave(ys, Z(18.4), 35.5, 15.35, 0.5, 0.1); for (const [v, w, n] of [[14.2, 1.65, 2], [9.4, 3.3, 4], [4.2, 1.65, 2]]) dormer(ys, Z(v), w, 15.45, 2.2, -0.05, n); for (const v of [18.2, 12.9, 8, 3]) pipe(ys, Z(v), 15, 0.1);

  // ==== South end: a tall stair window over a side door
  const se = wall([W, 0], [E, 0]); stretch(se, 0, se.len, 15.35, [...grid([2.55, 6.8, 13.2], 1.6, [[11.3, 13.6, 12.7], [6.4, 9.25, 8.1], [2.4, 4.9, 4]]), [10, 1.65, [10.95, 13.6, 13.5], 3], [10, 1.65, [6.4, 9.4, 9.3], 3], [10, 1.65, [4.05, 5.15, 5.1], 3]], [opening(9.35, 10.65, 1.6, 3.85)]);
  se.box(9.35, 10.65, 1.6, 3.85, -0.24, -0.14, C.dark); se.box(9.6, 10.4, 2.5, 3.6, -0.14, -0.09, C.glass); for (const g of [-1, 1]) for (const y of [1.65, 2.25, 2.85, 3.45]) se.box(10 + g * 1.15 - 0.25, 10 + g * 1.15 + 0.25, y, y + 0.32, 0, 0.17, C.stone); se.box(8.6, 11.4, 5.25, 5.45, 0, 0.18, C.stone);
  for (const c of [2, 3.1, 4.2, 5.3, 6.35, 12.6, 13.8]) se.box(c - 0.3, c + 0.3, 0.3, 1.25, 0, 0.05, C.dark); se.box(0, 8.7, 1.75, 1.88, 0, 0.06, C.stone); se.box(11.4, se.len, 1.75, 1.88, 0, 0.06, C.stone);
  solidBox(se, 9, 11, 0, 1.55, 0, 1.4, C.stone); for (const g of [-1, 1]) for (let i = 0; i < 7; i++) { const a = 10 + g * (1 + i * 0.3), z = a + g * 0.3; solidBox(se, Math.min(a, z), Math.max(a, z), 0, 1.35 - i * 0.2, 0.05, 1.35, C.stone); }
  for (const t of [9.02, 10.98]) se.box(t - 0.03, t + 0.03, 1.55, 2.5, 1.3, 1.36, C.slate); se.box(9, 11, 2.45, 2.52, 1.3, 1.36, C.slate); for (const t of [0.45, 8.6, 11.35, se.len - 0.45]) se.box(t - 0.42, t + 0.42, 0, 15, 0, 0.1, C.brick);
  eave(se, -0.5, se.len + 0.5, 15.35); for (const c of [6.9, 10, 13.1]) dormer(se, c, 1.65, 15.45, 2.2);

  // ==== Roofs
  mansard([W, 0, E, 19.1], 15.33, 0.05, 18, 0.95, [7.5, 7.6], [7.5, 11.4], 21.4); chimney(7.5, 7.7, 20.9, 23.3); chimney(7.5, 11.2, 20.9, 23.3); chimney(2.2, 0.9, 15.2, 18.3, 0.8, 0.8);
  /** One side of the long roof: steep from the eaves, then up to the ridge. Behind a pavilion it starts inside the wall. */
  const flank = (ue: number, v0: number, v1: number, e: number, behind = false) => {
    const g = Math.sign(RU - ue), a = behind ? ue + g * 0.5 : ue - g * 0.05, c = ue + g * 0.85;
    sheet([[a, v0, behind ? 15.8 : e], [a, v1, behind ? 15.8 : e], [c, v1, 17], [c, v0, 17]], C.slate, 0.12); sheet([[c, v0, 17], [c, v1, 17], [RU, v1, 19.9], [RU, v0, 19.9]], C.slate, 0.12);
  };
  flank(E, 18.7, 30.1, 13.98); flank(E, 30.1, 52.7, 13.98, true); flank(E, 52.7, 60.8, 13.98); flank(W, 18.2, 30.2, 14.28); flank(W, 30.2, 35, 13.98); flank(2.5, 35, 38.1, 13.98); flank(2.5, 38.1, 50.7, 13.98, true); flank(2.5, 50.7, 60, 13.98);
  wall([RU, 35], [W, 35]).prism([[0, 13.9], [RU - W, 13.9], [RU - W - 0.85, 16.95], [0, 19.85]], -0.15, 0, C.slate);
  for (const [ue, half, c, y0, y1] of [[E + 0.3, 7.5, M, 16.5, 20.5], [2.3, 6.8, 44.4, 16.5, 20.1]]) for (const g of [-1, 1]) sheet([[ue, c + g * half, y0], [RU, c + g * half, y0], [RU, c, y1], [ue, c, y1]], C.slate, 0.12);
  for (const v of [24.5, 32, 37, 49, 54.5]) chimney(RU, v, 19, 21.8);
  sheet([[-8.6, 58.2, 15.38], [2.6, 58.2, 15.38], [2.6, 61.5, 17.9], [-8.6, 61.5, 17.9]], C.slate, 0.12); mansard([-8.6, 60.45, E, N], 15.38, 0.05, 18.4, 1.1, [-1.5, 66.4], [9, 66.4], 21.9); mansard([X, 56.45, -15.4, N], 15.38, 0.05, 18.3, 1.1, [-47.5, 64.6], [-23.5, 64.6], 23.3, [2]);
  // the slope over the square starts at the eaves beside the gabled end and inside the wall behind it
  const Gu = E - GW, nb = N - 1.1; sheet([[Gu, N + 0.05, 15.38], [-15.35, N + 0.05, 15.38], [-16.5, nb, 18.3], [Gu, nb, 18.3]], C.slate, 0.12); sheet([[X - 0.05, N - 0.4, 15.7], [Gu, N - 0.4, 15.7], [Gu, nb, 18.3], [X + 1.1, nb, 18.3]], C.slate, 0.12); sheet([[X + 1.1, nb, 18.3], [-16.5, nb, 18.3], [-23.5, 64.6, 23.3], [-47.5, 64.6, 23.3]], C.slate, 0.12);
  for (const g of [-1, 1]) sheet([[E - G - g * 7.3, N + 0.9, gy(G + 7.3) + 0.38], [E - G - g * 7.3, 69, gy(G + 7.3) + 0.38], [E - G, 66, gap + 0.38], [E - G, N + 0.9, gap + 0.38]], C.slate, 0.12);
  for (const u of [-47, -42.3, -37.6, -33, -28.4]) chimney(u, 62.9, 22.2, 25.2);
  // round-headed roof lights over the square, dormers over the yard
  const eye = (f: Front, c: number, y: number, o: number) => { const h: Hole = {t: c, w: 1.2, y0: y, y1: y + 1.5, rise: 0.6, seg: 8}; f.prism(outline(h), o - 1.8, o, C.cab); f.slab(outline({...h, w: 0.8, y0: y + 0.25, y1: y + 1.28, rise: 0.4}), o, o + 0.04, C.glass); };
  for (const c of [3.1, 8.35, 13.6, 18.8, 23.9, 35, 41, 47.5, 54.5]) eye(north, c, 15.9, -0.08); eye(west, 5.7, 15.9, -0.08); for (const u of [-48, -41, -35.5, -28.6, -22.8]) dormer(south, S(u), 1.4, 15.6, 2);

  // ==== Copper lantern over the hall, and its little sister
  const ring8 = (u: number, v: number, r: number, y0: number, y1: number, r1: number, c: Col, n = 8) => { const p = at(u, v); b.add(new T.CylinderGeometry(r1, r, y1 - y0, n, 1, false), c, p[0], (y0 + y1) / 2, p[1]); };
  const tu = 6.2, tv = 67.3, base = wall([tu - 2.2, tv - 2.2], [tu + 2.2, tv - 2.2]); solidBox(base, 0, 4.4, 19.5, 23.4, -4.4, 0, C.slate); solidBox(base, -0.15, 4.55, 23.4, 23.6, -4.55, 0.15, C.lead); solidBox(base, 0.6, 3.8, 23.6, 25.9, -3.8, -0.6, C.slate); solidBox(base, 0.45, 3.95, 25.9, 26.1, -3.95, -0.45, C.copper);
  for (const u of [0.2, 4.2]) for (const o of [-0.2, -4.2]) solidBox(base, u - 0.2, u + 0.2, 23.6, 24.9, o - 0.2, o + 0.2, C.slate);
  for (const f of [wall([tu - 1.6, tv - 1.6], [tu + 1.6, tv - 1.6]), wall([tu + 1.6, tv - 1.6], [tu + 1.6, tv + 1.6]), wall([tu + 1.6, tv + 1.6], [tu - 1.6, tv + 1.6]), wall([tu - 1.6, tv + 1.6], [tu - 1.6, tv - 1.6])]) { const h: Hole = {t: 1.6, w: 1, y0: 23.8, y1: 25.5, rise: 0.5, seg: 8}; f.slab(outline(h), 0, 0.04, C.white); f.slab(outline({...h, w: 0.76, y0: 23.92, y1: 25.38, rise: 0.38}), 0.04, 0.08, C.glass); }
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4; ring8(tu + 1.2 * Math.cos(a), tv + 1.2 * Math.sin(a), 0.16, 26.1, 28.2, 0.16, C.copper, 5); } ring8(tu, tv, 0.7, 26.1, 28.2, 0.7, C.dark);
  ring8(tu, tv, 1.6, 28.2, 28.45, 1.6, C.copper); ring8(tu, tv, 1.4, 28.45, 29.2, 1, C.copper); ring8(tu, tv, 1, 29.2, 29.7, 0.15, C.copper); ring8(tu, tv, 0.05, 29.7, 31.2, 0.03, C.dark, 5);
  ring8(-5, 66.4, 0.75, 19.8, 21.9, 0.75, C.copper); ring8(-5, 66.4, 0.95, 21.9, 22.05, 0.95, C.copper); ring8(-5, 66.4, 0.8, 22.05, 22.9, 0.1, C.copper);
}
