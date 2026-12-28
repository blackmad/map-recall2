import {anchor, arched, doorLeaf, railing, span} from './canal-house-parts';
import type {BuildingTools} from './cultural-builders';
import {rect, solidBox, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './herengracht-149-footprints.json';

/**
 * Herengracht 149: a white plastered canal house, two windows wide under curved hoods with ornaments, a door and two barred windows at the pavement, and a hoist door that breaks
 * through the white cornice. Measured on panoramas from the water (January 2021) and the street (2019, 2024) laid flat, and on the national height scan.
 *
 * Axes: the front looks west at u = 0; `u` runs back from the canal, `v` to the north. y = 0 is the pavement.
 */
const C = {wall: 'concrete', trim: 'stone', dark: 'dark', glass: 'glass', door: 'bronze', roof: 'slate', iron: 'blue'} as const;
const CORNICE = 15.7, TOP = 17.5, ROOF = 18.3;

export function buildHerengracht149(_w: number, _d: number, tools: BuildingTools) {
  const {wall, cut, pane, plain, flat, sheet} = hallKit(tools, source.anchorRD, [121056.171, 487602.117], 32.76, C.wall);
  const W: P2 = [0.1, -5.02], B: P2 = [9.75, -4.59], front = wall([0, 0], W), L = front.len;
  const rows: [number, number, number][] = [[3, 5.78, 0.13], [6.8, 9.1, 0.13], [10.1, 12.2, 0.13], [13.15, 14.75, 0.13]], wins = rows.flatMap(([a, b, r], i) => [1.42, 3.55].map(t => ({h: arched(t - 0.62, t + 0.62, a, b, r), i, t})));
  const door = arched(0.38, 1.46, 0.12, 1.97, 0.08), low = [arched(1.93, 3.05, 0.66, 1.95, 0.08), arched(3.42, 4.56, 0.66, 1.95, 0.08)], hoist = span(2.42, 3.36, 15.95, 17.6);
  cut(front, rect(0, L, 0, CORNICE), [...wins.map(w => w.h), door, ...low]);
  const light = (h: Hole, bars: number[]) => { pane(front, h, {frame: C.dark, glass: C.glass, depth: 0.16, lights: 2, transoms: bars, bar: 0.07}); solidBox(front, h.t - h.w / 2 - 0.07, h.t + h.w / 2 + 0.07, h.y0 - 0.1, h.y0 - 0.005, -0.1, 0.06, C.trim); };
  for (const {h, i, t} of wins) {
    light(h, [h.y0 + (h.y1 - h.y0) * (i === 0 ? 0.62 : i === 3 ? 0.4 : 0.66)]);
    // the hood: a shallow arch on two drops, an ornament in the middle
    const y = h.y1 + 0.16, arc = [-0.86, -0.56, -0.28, 0, 0.28, 0.56, 0.86].map((d): P2 => [t + d, y + 0.2 * (1 - (d / 0.86) ** 2)]);
    front.prism([...arc, ...arc.map(([a, b]): P2 => [a, b + 0.12]).reverse()], 0, 0.1, C.trim); solidBox(front, t - 0.13, t + 0.13, y + 0.1, y + 0.42, 0, 0.14, C.trim);
    for (const d of [-0.84, 0.76]) { solidBox(front, t + d, t + d + 0.08, y - 0.72, y + 0.02, 0, 0.05, C.trim); solidBox(front, t + d - 0.02, t + d + 0.1, y - 0.86, y - 0.7, 0, 0.08, C.trim); }
  }
  for (const [, y] of rows) for (const t of [0.22, 2.48, L - 0.16]) anchor(front, t, y + 0.22, C.iron, 0.32);
  low.forEach(h => { light(h, []); for (let i = 1; i < 6; i++) solidBox(front, h.t - h.w / 2 + i * h.w / 6 - 0.012, h.t - h.w / 2 + i * h.w / 6 + 0.012, h.y0, h.y1 - 0.09, -0.07, -0.045, C.iron); }); doorLeaf(front, door, 0.18, C.door, C.dark); solidBox(front, 0.3, 1.54, 0, 0.12, -0.18, 0.3, C.trim);
  solidBox(front, -0.02, L + 0.02, 2.68, 2.8, -0.03, 0.05, C.trim);
  // ==== Cornice, and the hoist door through it
  front.wall(rect(0, 2.3, CORNICE, TOP - 0.1), [], C.trim); front.wall(rect(3.48, L, CORNICE, TOP - 0.1), [], C.trim);
  for (const [a, z] of [[-0.02, 2.3], [3.48, L + 0.02]]) { solidBox(front, a, z, CORNICE, CORNICE + 0.18, -0.05, 0.1, C.trim); solidBox(front, a, z, 16.72, 16.95, -0.05, 0.22, C.trim); solidBox(front, a, z, 16.95, TOP, -0.35, 0.48, C.trim); }
  cut(front, [[2.3, CORNICE], [3.48, CORNICE], [3.48, 17.9], [2.89, 18.3], [2.3, 17.9]], [hoist], C.trim, 0.14); pane(front, hoist, {frame: C.dark, glass: C.glass, depth: 0.12, lights: 2, transoms: [16.7], bar: 0.09});
  for (const [p, q] of [[[2.89, 18.45], [2.12, 17.93]], [[3.66, 17.93], [2.89, 18.45]]] as [P2, P2][]) front.prism(p[0] < q[0] ? [p, q, [q[0], q[1] + 0.12], [p[0], p[1] + 0.12]] : [q, p, [p[0], p[1] + 0.12], [q[0], q[1] + 0.12]], -1.3, 0.2, C.trim);
  plain([1.25, -3.48], [0.02, -3.48], TOP - 0.4, 17.9, C.trim); plain([0, -2.3], [1.25, -2.3], TOP - 0.4, 17.9, C.trim); solidBox(front, 2.81, 2.97, 17.98, 18.16, -0.4, 1.4, C.trim);

  // ==== The house behind: a flat roof that starts a step back, and the lower rear part
  const E = 11.5, S: P2 = [E, -3.84], N: P2 = [E, -0.01];
  for (const [a, z] of [[0, -2.3], [-3.48, -4.99]]) sheet([[0, a], [0, z], [1.25, z], [1.25, a]], u => u < 1 ? TOP - 0.1 : ROOF - 0.06, C.roof, [1, 3]);
  const main: P2[] = [W, B, [10.64, -3.88], S, N, [0, 0]]; for (let i = 0; i < 5; i++) plain(main[i], main[i + 1], 0, TOP - 0.12);
  const top: P2[] = [[1.25, -4.97], B, [10.64, -3.88], S, N, [1.25, 0]]; top.forEach((p, i) => plain(p, top[(i + 1) % 6], TOP - 0.4, ROOF - 0.06)); flat(top, ROOF + 0.06, 0.14, C.trim, C.roof, [], 0.03);
  const rear: P2[] = [S, [15.27, -3.68], [15.15, -0.03], N]; for (let i = 0; i < 3; i++) plain(rear[i], rear[i + 1], 0, 12.1); flat(rear, 12.22, 0.14, C.trim, C.roof, [3], 0.03);
  // a small terrace railing at the pavement
  const f = front.sub([1.75, 1.05], [L, 1.05]), h = span(0.03, f.len - 0.03, 0, 0.9); railing(f, h, 0.85, C.iron, 5);
}
