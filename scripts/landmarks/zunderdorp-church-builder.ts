import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deepFoot, turned} from './flat-block-kit';
import {deck, opening, outline, rect, round, solidBox, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './zunderdorp-church-footprints.json';

/**
 * Church of Zunderdorp: a brick village tower of the late Middle Ages in three stages, with pointed blind arches, open clocks and a slate spire
 * behind a parapet, and the church against it, plastered white on the south side and bare brick on the north. A low brick house stands
 * against its south-east corner. West, south and north sides are measured on panoramas of 2019 and 2025, plan on the register, heights on the
 * national height scan. The upper stages of the tower are the same on all four sides.
 *
 * Axes: `u` eastwards along the church, `v` northwards, y = 0 is the street west of the tower (0.35 m below NAP).
 */
const C = {brick: 'brick', nave: 'greyBrick', stone: 'stone', plaster: 'concrete', white: 'white', glass: 'glass', dark: 'dark', tile: 'slate', spire: 'copper', door: 'bronze', gold: 'ochre'} as const;
const U = 6.6, V0 = -0.2, V1 = 6.6, S1 = 8.05, S2 = 14.6, S3 = 22.1, TOP = 23.1;
const point = (t: number, w: number, y0: number, y1: number, rise = w * 0.8, seg = 8): Hole => ({t, w, y0, y1, rise, pointed: true, seg});

export function buildZunderdorpChurch(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall, sheet} = turned(deepFoot(tools), source.anchorRD, [126386.5, 491093.3], 5);

  // ==== Tower
  const sides = [wall([0, V1], [0, V0]), wall([0, V0], [U, V0]), wall([U, V0], [U, V1]), wall([U, V1], [0, V1])];
  sides.forEach((f, i) => {
    const L = f.len, m = L / 2;
    // lowest stage: the portal in the west front, plain brick on the others
    if (i === 0) {
      const niche = point(m, 3.3, 0.15, 7.55, 2.7, 12), inner = point(m, 2.6, 0.2, 7, 2.15, 12), door: Hole = {t: m, w: 2.05, y0: 0.3, y1: 3.15, rise: 0.45}, window = point(m, 1.95, 3.95, 6.6, 1.6, 10);
      f.wall(rect(0, L, 0, S1), [niche], C.brick, 0, 0.2); f.wall(outline(niche), [inner], C.brick, -0.16, 0.2); f.wall(outline(inner), [door, window], C.brick, -0.32, 0.2);
      f.blind(door, C.door, 0.18, -0.32); f.box(m - 0.02, m + 0.02, 0.32, 3.05, -0.49, -0.45, C.dark); f.surround(door, C.stone, 0.24, 0.07, -0.32); f.box(m - 1.2, m + 1.2, 3.72, 3.92, -0.34, -0.22, C.stone);
      f.glaze(window, {frame: C.white, glass: C.glass, depth: 0.12, lights: 3, bar: 0.08, rail: true}, -0.32);
      solidBox(f, m - 1.3, m + 1.3, 0, 0.25, -0.4, 0.35, C.stone);
    } else f.wall(rect(0, L, 0, S1), [], C.brick);
    for (const [a, z] of i === 0 ? [[0, m - 1.66], [m + 1.66, L]] : [[0, L]]) f.box(a, z, 0, 1.5, 0, 0.06, C.brick);
    // middle stage: two blind pointed arches with a pair of lancets in each
    const pair = [m - 1.42, m + 1.42].map(t => point(t, 1.75, S1 + 0.55, 13.75, 1.4)); f.wall(rect(0, L, S1, S2), pair, C.brick, 0, 0.14);
    for (const h of pair) { const two = [-0.4, 0.4].map(k => point(h.t + k, 0.62, h.y0 + 0.25, 12.6, 0.5)); f.wall(outline(h), two, C.brick, -0.14, 0.12); two.forEach(k => f.blind(k, C.brick, 0.12, -0.14)); }
    if (i === 0) f.box(m + 1.38, m + 1.5, 9.9, 10.6, -0.14, -0.08, C.dark);
    // belfry: the same pair of arches, taller, with louvred openings and the clock laid over their heads
    const tall = [m - 1.42, m + 1.42].map(t => point(t, 1.95, 15.3, 21.8, 1.5)); f.wall(rect(0, L, S2, TOP), tall, C.brick, 0, 0.16);
    for (const h of tall) {
      const inner = h.t < m ? 1 : -1, q = point(h.t + inner * 0.5, 0.68, 16.9, 20.1, 0.55); f.wall(outline(h), [q], C.brick, -0.16, 0.2); f.blind(q, C.dark, 0.2, -0.16);
      for (let k = 0; k < 5; k++) f.box(q.t - 0.33, q.t + 0.33, 17.15 + k * 0.52, 17.23 + k * 0.52, -0.35, -0.2, C.stone); f.box(h.t - inner * 0.05 - 0.04, h.t - inner * 0.05 + 0.04, 15.35, 20.6, -0.17, -0.08, C.brick);
    }
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; f.put(new T.BoxGeometry(0.2, 0.42, 0.08).rotateZ(-a).translate(m + 0.85 * Math.sin(a), 21.05 + 0.85 * Math.cos(a), 0.04), C.stone); }
    for (const [a, l] of [[0.9, 0.85], [-1.9, 0.6]]) f.put(new T.BoxGeometry(0.09, l, 0.05).translate(0, l / 2 - 0.08, 0).rotateZ(-a).translate(m, 21.05, 0.1), C.gold);
    // string courses, parapet and corner stones
    for (const y of [S1, S2]) f.box(-0.08, L + 0.08, y - 0.1, y + 0.08, -0.02, 0.1, C.stone);
    f.box(-0.12, L + 0.12, S3, S3 + 0.24, -0.02, 0.14, C.stone); f.box(-0.06, L + 0.06, S3 + 0.24, TOP, -0.02, 0.06, C.brick); f.prism(rect(-0.1, L + 0.1, TOP - 0.01, TOP + 0.1), -0.35, 0.1, C.stone);
    for (let k = 0; k < 24; k++) { const y = 1.75 + k * 0.84, l = k % 2 ? 0.28 : 0.5; if (Math.abs(y - S1) < 0.4 || Math.abs(y - S2) < 0.4) continue; if (y < 14.5 || k % 2) { f.box(0, l, y, y + 0.26, -0.02, 0.045, C.stone); f.box(L - 0.78 + l, L, y, y + 0.26, -0.02, 0.045, C.stone); } }
  });
  deck(b, ([[0, V0], [U, V0], [U, V1], [0, V1]] as P2[]).map(p => at(...p)), TOP - 0.35, C.dark);
  {
    const m: P2 = [U / 2, (V0 + V1) / 2], h = 2.62, y = TOP - 0.35, A = 32.9, c: P2[] = [[m[0] - h, m[1] - h], [m[0] + h, m[1] - h], [m[0] + h, m[1] + h], [m[0] - h, m[1] + h]];
    c.forEach((p, i) => sheet([[...p, y], [...c[(i + 1) % 4], y], [...m, A]], C.spire, 0.06)); const [x, z] = at(...m);
    b.add(new T.CylinderGeometry(0.035, 0.05, 3.1, 6), C.dark, x, A + 1.45, z); b.add(new T.SphereGeometry(0.16, 8, 6), C.gold, x, A + 0.35, z);
    const f = wall([m[0] - 1, m[1]], [m[0] + 1, m[1]]); f.box(0.55, 1.45, A + 1.5, A + 1.56, -0.03, 0.03, C.dark); f.prism([[0.62, A + 2.75], [0.95, A + 2.6], [1.15, A + 2.85], [1.12, A + 3.2], [1, A + 3.15], [0.95, A + 2.95], [0.7, A + 3.05]], -0.03, 0.03, C.gold);
  }

  // ==== Church: white to the south, brick to the north
  const N0 = -1.5, N1 = 7.95, E = 25, EAVE = 7.75, RID = 14.05, M = (N0 + N1) / 2, len = E - U, mids = [2.6, 7.05, 11.55, 16.05], piers = [0.4, 4.65, 9.1, 13.55, len - 0.4];
  const leaded = (f: Front, h: Hole) => { f.glaze(h, {frame: C.dark, glass: C.glass, depth: 0.2, lights: 5, transoms: [0.6, 1.2, 1.8, 2.4].map(k => h.y0 + k), bar: 0.05, rail: true}); f.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.1, h.y0 + 0.06, -0.06, 0.07, C.stone); };
  for (const s of [true, false]) {
    const f = s ? wall([U, N0], [E, N0]) : wall([E, N1], [U, N1]), c: Col = s ? C.plaster : C.nave, t = (k: number) => s ? k : len - k, holes = mids.map((k, i) => round(t(k), 1.4, !s ? 3.2 : i === 0 ? 3.7 : i === 3 ? 4.3 : 3.2, 6.7)), door = s ? [opening(2, 3.2, 0.15, 2.4)] : [];
    f.wall(rect(0, len, 0, EAVE), [...holes, ...door], c, 0, 0.22); holes.forEach(h => leaded(f, h)); door.forEach(h => { f.blind(h, C.white, 0.12); f.surround(h, C.stone, 0.08, 0.05); });
    for (const k of piers) f.run([[-0.02, 0], [0.68, 0], [0.68, 5.9], [0, 6.9]], t(k) - 0.23, t(k) + 0.23, c); f.box(0, len, 0, 0.55, 0, 0.07, c);
    f.box(0, len, EAVE - 0.32, EAVE - 0.02, -0.02, 0.18, C.white);
    sheet([[U, s ? N0 : N1, EAVE], [E, s ? N0 : N1, EAVE], [E, M, RID], [U, M, RID]], C.tile);
  }
  for (const e of [true, false]) {
    const f = e ? wall([E, N0], [E, N1]) : wall([U, N1], [U, N0]), L = f.len, c: Col = e ? C.nave : C.plaster, eye = e ? [round(L / 2, 0.8, 10.6, 11.6)] : [];
    f.wall([[0, 0], [L, 0], [L, EAVE], [L / 2, RID], [0, EAVE]], eye, c, 0, 0.18); eye.forEach(h => f.blind(h, C.dark, 0.16));
    // raking coping with shoulders and a block at the top
    const rise = (RID - EAVE) / (L / 2), y = (q: number) => EAVE + rise * Math.min(q, L - q);
    for (const s of [0, 1]) { const p = s ? L - 0.7 : 0.7, a: P2 = [p, y(p)], z: P2 = [L / 2, RID], up: P2[] = s ? [z, a, [a[0], a[1] + 0.35], [z[0], z[1] + 0.35]] : [a, z, [z[0], z[1] + 0.35], [a[0], a[1] + 0.35]]; f.prism(up, -0.35, 0.05, C.white); f.prism(s ? rect(L - 0.72, L + 0.1, EAVE - 0.35, y(0.7) + 0.35) : rect(-0.1, 0.72, EAVE - 0.35, y(0.7) + 0.35), -0.45, 0.08, c); f.prism(s ? rect(L - 0.78, L + 0.16, y(0.7) + 0.35, y(0.7) + 0.47) : rect(-0.16, 0.78, y(0.7) + 0.35, y(0.7) + 0.47), -0.5, 0.13, C.stone); }
    f.prism(rect(L / 2 - 0.28, L / 2 + 0.28, RID, RID + 0.95), -0.45, 0.08, c); if (e) for (const q of [2.4, 4.7, 7]) f.box(q - 0.04, q + 0.04, 6.6, 7.3, -0.01, 0.05, C.dark);
  }

  // ==== Low house against the south-east corner
  {
    const a = 20.35, z = 24.9, n = N0, s = -10.7, e = 3.75, r = 6.7, m = (a + z) / 2, ring: [P2, P2][] = [[[a, n], [a, s]], [[a, s], [z, s]], [[z, s], [z, n]]];
    ring.forEach(([p, q], i) => {
      const f = wall(p, q), win = i === 0 ? [1.9, 3.9, 5.9, 7.7].map(t => opening(t - 0.45, t + 0.45, 1.35, 2.95)) : i === 1 ? [opening(3.1, 3.9, 1.35, 2.95)] : [1.2, 2.7].map(t => opening(t - 0.45, t + 0.45, 2.1, 2.85)).concat([4.5, 6, 7.6].map(t => opening(t - 0.45, t + 0.45, 1.35, 2.95))), door = i === 1 ? [opening(1, 2, 0.35, 2.75)] : [];
      f.wall(rect(0, f.len, 0, e), [...win, ...door], C.nave, 0, 0.14); win.forEach(h => { f.glaze(h, {frame: C.white, glass: C.glass, depth: 0.1, lights: 3, transoms: h.y0 > 2 ? [] : [1.9, 2.42], bar: 0.05, rail: true}); f.box(h.t - 0.52, h.t + 0.52, h.y0 - 0.1, h.y0 + 0.06, -0.05, 0.07, C.stone); }); door.forEach(h => { f.blind(h, C.dark, 0.12); f.surround(h, C.white, 0.1, 0.05); });
      f.box(-0.02, f.len + 0.02, e - 0.5, e - 0.13, -0.02, 0.18, C.white);
    });
    const g = 0.27, y = e, o: P2[] = [[a - g, s - g], [z + g, s - g], [z + g, n - 0.05], [a - g, n - 0.05]], h0: P2 = [m, s + 2.4], h1: P2 = [m, n - 2.2]; const p3 = (p: P2, k: number) => [...p, k] as [number, number, number];
    sheet([p3(o[0], y), p3(o[1], y), p3(h0, r)], C.tile, 0.1); sheet([p3(o[1], y), p3(o[2], y), p3(h1, r), p3(h0, r)], C.tile, 0.1); sheet([p3(o[3], y), p3(o[0], y), p3(h0, r), p3(h1, r)], C.tile, 0.1); sheet([p3(o[2], y), p3(o[3], y), p3(h1, r)], C.tile, 0.1);
    const c = wall([m - 0.4, -6], [m + 0.4, -6]); solidBox(c, 0, 0.8, 5.6, 7.42, -0.6, 0, C.nave); solidBox(c, -0.06, 0.86, 7.4, 7.56, -0.66, 0.06, C.stone);
  }
}
