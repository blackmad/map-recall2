import type {BuildingTools} from './cultural-builders';
import {opening, rect, solidBox, strokeLetters, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './moadon-synagogue-footprints.json';

/**
 * Synagogue and Jewish youth house "Moadon" in Buitenveldert (1992): low blocks of white concrete brick under broad grey boarded roof edges that
 * slope a little, round a higher block with the entrance. West, south and north sides and the upper windows are measured on panoramas of 2019 to 2023
 * laid flat, heights on the national height scan. The low garden side stands behind a wall in every photo, so its openings are approximate.
 *
 * Axes: `v` runs north, `u` east; y = 0 is the lawn, 0.65 m below Amsterdam level.
 */
const C = {brick: 'greyBrick', board: 'concrete', upper: 'slate', frame: 'blue', glass: 'glass', roof: 'pink', red: 'red', yellow: 'gold', dark: 'dark', pipe: 'copper'} as const;

export function buildMoadonSynagogue(_w: number, _d: number, tools: BuildingTools) {
  const {cut, pane, sheet, wall} = hallKit(tools, source.anchorRD, [119089.139, 482118.648], 0.2, C.brick);
  const window = (f: Front, h: Hole, lights = 1, transoms: number[] = []) => pane(f, h, {frame: C.frame, glass: C.glass, lights, transoms, bar: h.w < 0.6 || h.y1 - h.y0 < 0.5 ? 0.035 : h.w < 1 ? 0.055 : 0.09, depth: 0.15});
  /** Wall with its boarded edge: brick to `y0`, boards from there to the sloping roof. Openings that run up into the boards are cut in both. */
  const side = (p: P2, q: P2, y0: number, top: (u: number, v: number) => number, holes: Hole[] = [], board: 'concrete' | 'slate' = C.board, from = 0) => {
    const f = wall(p, q), L = f.len, a = top(...p) - 0.04, z = top(...q) - 0.04, tall = holes.filter(h => h.y1 > y0); f.wall([[0, from], [L, from], [L, z], [0, a]], holes, C.brick);
    const pts: P2[] = [[0, y0], [L, y0], [L, z], [0, a]], notch = [...tall].sort((m, n) => m.t - n.t).flatMap((h): P2[] => [[h.t - h.w / 2, y0], [h.t - h.w / 2, h.y1], [h.t + h.w / 2, h.y1], [h.t + h.w / 2, y0]]);
    const o = 0.06; f.slab([pts[0], ...notch, pts[1], pts[2], pts[3]], 0, o, board); holes.forEach(h => window(f, h, h.w > 1.6 ? 2 : 1));
    for (let t = 2.3; t < L - 0.6; t += 2.45) if (!tall.some(h => Math.abs(h.t - t) < h.w / 2 + 0.1)) f.box(t - 0.012, t + 0.012, y0 + 0.02, Math.min(a, z) - 0.02, o - 0.01, o + 0.012, C.dark); return f;
  };
  const pipe = (f: Front, t: number, y: number) => f.box(t - 0.045, t + 0.045, 0.1, y, 0.02, 0.13, C.pipe);
  const N = (u: number) => 3.0 + (u + 6.9) * 0.052, E = (u: number) => 3.52 - (u - 3.3) * 0.05, S = (_u: number, v: number) => 4.0 + (v + 5.7) * 0.036, W = (u: number) => 3.0 + (u + 6.9) * 0.14, U = (u: number) => 6.02 - (u + 3.2) * 0.03;
  const b0 = 2.3;

  // ==== North block
  {
    const w = side([-6.9, 14.2], [-6.9, 2.8], b0, N, [opening(5.95, 6.3, 0.8, 2.6), opening(6.4, 8.9, 0.8, 2.2)]), door = opening(0.7, 1.55, 0.05, 2.2); w.blind(door, C.frame, -0.05); w.box(1.6, 1.72, 1.0, 1.4, 0, 0.1, C.board); pipe(w, 1.95, 2.9); pipe(w, 11.2, 2.9);
    side([-6.9, 2.8], [-3.2, 2.8], b0, N); const n = side([3.3, 14.2], [-6.9, 14.2], b0, N, [opening(0.35, 2.65, 0.75, 2.12), opening(3.75, 4.2, 0.75, 2.55), opening(8.4, 8.85, 1.65, 2.55)]); n.box(4.95, 5.3, 0.3, 0.6, 0, 0.05, C.board);
    side([3.3, 8.2], [3.3, 14.2], b0, N, [opening(0.6, 2.6, 0.1, 2.2), opening(3.4, 5.4, 0.1, 2.2)]); sheet([[-7.01, 14.31], [-7.01, 2.69], [-3.2, 2.69], [-3.2, 6], [3.41, 6], [3.41, 14.31]], N, C.roof);
  }
  // ==== Garden wing
  {
    side([9.1, -5.7], [9.1, 8.2], b0, E, [0.6, 3.3, 6.0, 8.7, 11.3].map(t => opening(t, t + 2.0, 0.1, 2.2))); side([9.1, 8.2], [3.3, 8.2], b0, E, [opening(0.6, 2.6, 0.75, 2.12), opening(3.2, 5.2, 0.75, 2.12)]); sheet([[3.2, 8.31], [3.2, -5.7], [9.21, -5.7], [9.21, 8.31]], E, C.roof);
  }
  // ==== South block, with the low part at the street
  {
    side([-3.2, -13.2], [11.5, -13.2], 2.95, S, [opening(0.1, 2.35, 0.84, 2.9)]); const s = wall([-3.2, -13.2], [11.5, -13.2]); s.box(0.1, 2.35, 0.08, 0.8, 0, 0.05, C.board); s.box(0.19, 2.26, 2.12, 2.2, -0.15, -0.05, C.frame); pipe(s, 4.0, 3.5); pipe(s, 9.85, 3.5);
    side([11.5, -13.2], [11.5, -5.7], 2.95, S, [opening(1.2, 3.4, 0.75, 2.2), opening(4.4, 6.6, 0.75, 2.2)]); side([11.5, -5.7], [9.1, -5.7], 2.95, S); side([9.1, -5.7], [3.3, -5.7], 3.05, S, [], C.board, 2.9); side([-3.2, -5.9], [-3.2, -6.8], 2.95, S); side([-3.2, -6.8], [-3.2, -13.2], 2.95, S, [], C.board, 2.7);
    sheet([[-3.31, -13.31], [11.61, -13.31], [11.61, -5.59], [3.3, -5.59], [3.3, -5.7], [-3.31, -5.7]], S, C.roof);
    side([-6.9, -13.2], [-3.2, -13.2], b0, W); side([-6.9, -6.8], [-6.9, -13.2], b0, W, [opening(5.4, 6.2, 0.7, 2.2)]); const n = side([-3.2, -6.8], [-6.9, -6.8], b0, W, [opening(2.75, 3.35, 0.7, 2.2)]); n.blind(opening(0.1, 0.95, 0.05, 2.2), C.frame, -0.05); pipe(n, 3.6, 2.7);
    sheet([[-7.01, -13.31], [-3.2, -13.31], [-3.2, -6.69], [-7.01, -6.69]], W, C.roof);
  }
  // ==== Higher block with the entrance in a tall blue frame
  {
    const p = 5.05, f = wall([-3.2, 6], [-3.2, -5.9]), x = (t: number) => t - 9.05, tall = opening(x(12.62), x(14.12), 0.05, 5.42), slim = opening(x(15.4), x(15.78), 3.2, 5.42), wide = opening(x(16.9), x(18.4), 3.6, 5.42), vents = [[14.95, 16.2], [17.05, 18.25], [19.1, 20.35]];
    const L = f.len, o = 0.06; f.wall([[3.2, 0], [L, 0], [L, 5.96], [0, 5.96], [0, 2.9], [3.2, 2.9]], [tall, slim, wide], C.brick); const notch = [tall, slim, wide].flatMap((h): P2[] => [[h.t - h.w / 2, p], [h.t - h.w / 2, h.y1], [h.t + h.w / 2, h.y1], [h.t + h.w / 2, p]]); f.slab([[0, p], ...notch, [L, p], [L, 5.98], [0, 5.98]], 0, o, C.upper);
    window(f, slim); window(f, wide); const a = tall.t - tall.w / 2, z = tall.t + tall.w / 2; f.blind(tall, C.frame, 0.16); f.box(a + 0.33, z - 0.25, 0.1, 2.25, -0.155, -0.1, C.red); for (const [q, r] of [[a + 0.06, a + 0.27], [z - 0.19, z - 0.05]]) f.box(q, r, 0.15, 2.22, -0.155, -0.11, C.glass); f.box(a + 0.07, z - 0.07, 2.4, 3.6, -0.155, -0.11, C.yellow);
    f.box(a + 0.07, z - 0.07, 3.72, 4.95, -0.155, -0.11, C.glass); f.box(a + 0.07, z - 0.07, 5.05, 5.36, -0.155, -0.11, C.glass);
    for (const [q, r] of vents) f.box(x(q), x(r), 2.2, 2.36, 0, 0.045, C.dark); f.box(x(14.95), x(15.35), 1.25, 1.6, 0, 0.14, C.red); strokeLetters(f, 'MOADON', x(11.15), 4.62, 0.05, 0.34, C.upper, 2.1, 0.08);
    side([-3.2, -5.9], [3.3, -5.9], p, U, [], C.upper, 3.7); side([3.3, 6], [-3.2, 6], p, U, [opening(5.5, 5.85, 4.1, 5.5)], C.upper, 2.9);
    side([3.3, -5.9], [3.3, 6], p, U, [opening(0.5, 2.55, 3.85, 5.5), opening(4.75, 6.3, 5.12, 5.42), opening(8.9, 11, 3.85, 5.5)], C.upper, 3.2); sheet([[-3.31, 6.11], [-3.31, -6.01], [3.41, -6.01], [3.41, 6.11]], U, C.roof);
  }
}
