import type {BuildingTools} from './cultural-builders';
import {turned} from './flat-block-kit';
import {opening, rect, solidBox, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './de-verbinding-footprints.json';

/**
 * De Verbinding, Louis Couperusstraat 133 in Slotermeer (1964): a church hall under three round vaults, buff brick in a white concrete frame,
 * with a big relief of two birds over the entrance, and a low white wing towards the school next door. The entrance front, the street side and the
 * water side are measured on panoramas laid flat (2020 to 2025), the vaults on the national height scan. The wall above the low wing is seen
 * only at an angle and drawn as the street side without its window.
 *
 * Axes: `u` to the left as seen from the entrance front, `v` out of that front (the building behind it negative); y = 0 is the pavement.
 */
const C = {brick: 'brick', wall: 'concrete', white: 'white', frame: 'stone', glass: 'glass', blue: 'blue', blind: 'pink', wood: 'bronze', orange: 'copper', roof: 'slate', dark: 'dark'} as const;
const W = 18.6, D = -19.2, L = 33.6, SPRING = 14.45, CROWN = 16.15, BAND0 = 3, BAND1 = 3.8, BAY = 6, FIRST = 0.3, LOW = 7.15;
/** One bird of the relief on a field of 7.5 by 4.5 m, read off a photograph laid flat: lines of (pixels from the left, pixels from the top), 120 to a metre. The other is its mirror image. */
const BIRD: P2[][] = [
  [[120, 130], [125, 300], [185, 340], [250, 360]], [[120, 130], [200, 150], [280, 200], [305, 300]], [[140, 188], [235, 200], [247, 340]], [[140, 235], [200, 240], [217, 330]], [[140, 270], [192, 275]], [[140, 303], [200, 308]],
  [[305, 320], [330, 240], [400, 175], [500, 140], [495, 235], [465, 270]], [[320, 290], [380, 220], [490, 195]], [[340, 300], [400, 255], [465, 265]], [[320, 340], [380, 300], [450, 310], [490, 345], [500, 385], [470, 430], [420, 455], [360, 460], [345, 420], [360, 375], [425, 350]],
  [[418, 375], [432, 361], [446, 375], [432, 389], [418, 375]], [[380, 440], [430, 400], [490, 390]], [[250, 360], [240, 385], [140, 445]], [[262, 405], [130, 490], [140, 520]], [[272, 440], [140, 525], [175, 590]], [[287, 480], [180, 590], [225, 600]], [[302, 520], [225, 600]],
  [[250, 350], [290, 420], [325, 470], [345, 585]], [[370, 470], [388, 585]], [[400, 465], [420, 585]], [[435, 460], [445, 585]], [[345, 585], [445, 585]],
];

export function buildDeVerbinding(_w: number, _d: number, tools: BuildingTools) {
  const {b, wall, sheet} = turned(tools, source.anchorRD, [116670.8, 487745.1], 104.75);
  const arc = (k: number, n: number, w = BAY, y0 = SPRING, y1 = CROWN): P2 => { const r = (w * w / 4 + (y1 - y0) ** 2) / (2 * (y1 - y0)), q = Math.asin(w / 2 / r) * (2 * k / n - 1); return [w / 2 + r * Math.sin(q), y1 - r + r * Math.cos(q)]; };
  const N = 12, lit = (f: Front, h: Hole, lights: number, depth = 0.12, transoms: number[] = [], o = 0) => f.glaze(h, {frame: C.white, glass: C.glass, depth, lights, transoms, bar: 0.09, rail: true}, o);
  const pair = (f: Front, hs: Hole[], blind = false) => hs.forEach(h => { if (blind) { f.blind(h, C.blind, 0.09); f.box(h.t - 0.05, h.t + 0.05, h.y0, h.y1, -0.09, -0.02, C.white); } else lit(f, h, 2); });

  // ==== The two fronts under the vaults: brick panels with round tops, set back between white ribs
  const gable = (f: Front, at: (n: number) => number, ground: (f: Front) => void) => {
    ground(f); solidBox(f, 0, W, BAND1 - 0.02, BAND1 + 0.12, -0.2, 0.05, C.frame);
    for (let n = 0; n < 3; n++) {
      const t = at(n), panel: P2[] = [[t + 0.2, BAND1 + 0.1], [t + BAY - 0.2, BAND1 + 0.1], ...Array.from({length: N + 1}, (_, k): P2 => { const p = arc(N - k, N, BAY - 0.4, SPRING - 0.1, CROWN - 0.2); return [t + 0.2 + p[0], p[1]]; })];
      f.prism(panel, -0.3, -0.14, C.brick);
      for (let k = 0; k < N; k++) { const p = arc(k, N), q = arc(k + 1, N), i = arc(k, N, BAY - 0.4, SPRING - 0.1, CROWN - 0.2), j = arc(k + 1, N, BAY - 0.4, SPRING - 0.1, CROWN - 0.2); f.prism([[t + 0.2 + i[0], i[1]], [t + 0.2 + j[0], j[1]], [t + q[0], q[1] + 0.06], [t + p[0], p[1] + 0.06]], -0.3, 0.1, C.wall); }
    }
    for (let n = 0; n < 4; n++) { const t = Math.min(at(0), at(2)) + n * BAY, e = n === 0 || n === 3 ? 0.3 : 0.32; solidBox(f, t - e, t + e, BAND1 + 0.08, SPRING + 0.12, -0.3, 0.06, C.wall); f.column(t, 0.12, 0.6, SPRING - 0.2, 0.055, C.frame, 6); solidBox(f, t - 0.16, t + 0.16, SPRING - 0.25, SPRING + 0.05, 0.05, 0.22, C.frame); }
  };
  const front = wall([W, 0], [0, 0]), U = W, w = (u1: number, u0: number, y0 = 1.3, y1 = 2.9) => opening(U - u1, U - u0, y0, y1);
  gable(front, n => W - FIRST - (n + 1) * BAY, f => {
    const shut = w(17.6, 12.65), two = w(11.75, 6.85), door = opening(U - 4.75, U - 2.35, 0.48, 2.92), side = opening(U - 2.2, U - 1, 0.62, 2.92), slim = opening(U - 5.85, U - 4.9, 0.62, 2.92);
    f.wall(rect(0, W, 0, BAND1), [shut, two, door, side, slim], C.wall, 0, 0.16); pair(f, [shut], true); pair(f, [two]); lit(f, side, 1, 0.12, [1.25, 2.4]); lit(f, slim, 1, 0.12, [1.25]);
    f.glaze(door, {frame: C.wood, glass: C.glass, depth: 0.12, lights: 2, transoms: [0.95], bar: 0.13, rail: true});
  });

  // ==== The relief over the entrance: a white box with a cap, two birds in orange lines, on two posts over the steps
  const E0 = U - 7.1, E1 = U + 0.05, FACE = 1.35, w0 = (E0 + E1) / 2;
  solidBox(front, E0, E1, 3.12, 7.5, -0.1, FACE, C.wall); solidBox(front, E0 - 0.1, E1 + 0.1, 7.48, 7.66, -0.1, FACE + 0.14, C.frame);
  for (const m of [-1, 1]) for (const line of BIRD) for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]].map(([x, y]): P2 => [w0 + m * (520 - x) / 120 * 0.94, 7.47 - (y - 95) / 120 * 0.965]), n = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / n * 0.055, dy = (q[1] - p[1]) / n * 0.055;
    const bar: P2[] = [[p[0] - dx + dy, p[1] - dy - dx], [q[0] + dx + dy, q[1] + dy - dx], [q[0] + dx - dy, q[1] + dy + dx], [p[0] - dx - dy, p[1] - dy + dx]]; front.prism(bar, FACE - 0.02, FACE + 0.05 + (i % 2) * 0.004, C.orange);
  }
  for (const t of [E0 + 0.35, E1 - 0.3]) solidBox(front, t - 0.14, t + 0.14, 0.4, 3.14, FACE - 0.5, FACE - 0.2, C.wall);
  [0.16, 0.32, 0.48].forEach((y, k) => solidBox(front, E0 + k * 0.1, E1, 0, y, -0.05, FACE + 0.75 - k * 0.32, C.frame));
  const [x, z] = front.at(U - 9.45, -0.09), [nx, nz] = front.at(U - 9.45, 0.91); b.sign('De Verbinding', x, 4.75, z, 0.1, C.orange, 3.5, Math.atan2(nx - x, nz - z));

  // ==== Street side: a wall of glass by the entrance, brick, and windows between posts below
  const sideWall = (f: Front, from: number, foot: number, glass?: Hole) => {
    f.wall(rect(0, f.len, from, SPRING + 0.3), [opening(0.35, f.len - 0.6, foot, 13.4)], C.wall, 0, 0.14);
    f.wall(rect(0.35, f.len - 0.6, foot, 13.4), glass ? [glass] : [], C.brick, -0.12, 0.12); if (glass) lit(f, glass, 4, 0.1, [4.95, 7.65, 10.4], -0.12);
    solidBox(f, -0.02, f.len + 0.02, SPRING + 0.28, SPRING + 0.38, -0.3, 0.05, C.frame);
  };
  const north = wall([0, 0], [0, D]), low = [[0.7, 6], [6.9, 12.2], [13, 18.2]].map(([a, e]) => opening(a, e, 1.25, 2.9));
  north.wall(rect(0, -D, 0, BAND1), low, C.wall, 0, 0.18); pair(north, low); sideWall(north, BAND1, BAND1 + 0.1, opening(0.42, 5.95, 3.98, 13.3)); sideWall(wall([W, D], [W, 0]), 0, LOW + 0.25);

  // ==== Water side, and the vaults
  const back = wall([0, D], [W, D]), bk = [[0.9, 6], [6.9, 12], [12.9, 18]].map(([a, e]) => opening(a, e, 1.25, 2.9));
  gable(back, n => FIRST + n * BAY, f => { f.wall(rect(0, W, 0, BAND1), bk, C.wall, 0, 0.18); pair(f, bk); });
  for (let n = 0; n < 3; n++) for (let k = 0; k < N; k++) { const p = arc(k, N), q = arc(k + 1, N), u = FIRST + n * BAY; sheet([[u + p[0], -0.05, p[1]], [u + p[0], D + 0.05, p[1]], [u + q[0], D + 0.05, q[1]], [u + q[0], -0.05, q[1]]], C.roof); }
  for (const [a, e] of [[-0.05, FIRST], [W - FIRST, W + 0.05]]) sheet([[a, 0, SPRING], [a, D, SPRING], [e, D, SPRING], [e, 0, SPRING]], C.roof);

  // ==== The low wing: white posts and bands, windows in pairs, a glazed bay beside the church
  const wing = (f: Front, x0: (t: number) => number, door: boolean) => {
    const at = (a: number, e: number, y0: number, y1: number) => { const p = x0(a), q = x0(e); return opening(Math.min(p, q), Math.max(p, q), y0, y1); };
    const big = at(0.25, 5.5, 3.95, 6.3), up = [[6.15, 8.45], [9.1, 11.4], [12, 14.3]].map(([a, e]) => at(a, e, 3.95, 6.3)), dn = [...(door ? [] : [[0.35, 2.4]]), [3.2, 5.4], [6.15, 8.45], [9.1, 11.4], [12, 14.3]].map(([a, e]) => at(a, e, 1.25, 2.95)), dr = at(0.25, 2.5, 0.5, 2.95);
    f.wall(rect(0, f.len, 0, LOW), [big, ...up, ...dn, ...(door ? [dr] : [])], C.wall, 0, 0.18); lit(f, big, 4); dn.forEach(h => lit(f, h, 2)); up.forEach(h => { lit(f, h, 2, 0.12, [4.5]); f.box(h.t - h.w / 2 + 0.1, h.t + h.w / 2 - 0.1, 4.03, 4.45, -0.16, -0.05, C.blue); });
    if (door) { f.glaze(dr, {frame: C.wood, glass: C.glass, depth: 0.12, lights: 2, transoms: [1], bar: 0.12, rail: true}); solidBox(f, dr.t - 1.4, dr.t + 1.4, 0, 0.45, -0.05, 1.3, C.frame); }
    solidBox(f, 0, f.len, LOW - 0.12, LOW + 0.08, -0.3, 0.06, C.frame);
  };
  const wf = wall([L, -0.3], [W, -0.3]); wing(wf, t => wf.len - t, true); const wb = wall([W, D + 0.3], [L, D + 0.3]); wing(wb, t => t, false);
  wall([L, D + 0.3], [L, -0.3]).wall(rect(0, -D - 0.6, 0, LOW), [], C.wall); sheet([[W, -0.3, LOW], [L, -0.3, LOW], [L, D + 0.3, LOW], [W, D + 0.3, LOW]], C.dark);
  const [bx, bz] = wf.at(wf.len - 1.9, 0.03), [cx, cz] = wf.at(wf.len - 1.9, 1.03); b.sign('FYSIOCOUPERUS', bx, 3.33, bz, 0.06, C.blue, 3, Math.atan2(cx - bx, cz - bz));
}
