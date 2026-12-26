import type {BuildingTools} from './cultural-builders';
import {opening, outline, rect, solidBox, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './looiersgracht-70-footprints.json';

/**
 * Simon de Looier, Looiersgracht 70 (1894): a small protestant chapel with a front of orange-red brick between four pilasters of dark brick, a pointed gable with a white
 * line under it, round-arched windows with leaded glass and a wide door in a white frame. The house beside it belongs to the same building: low purple-brown walls under a tiled
 * roof with a garage door on the canal, and windows and a dormer on the side street. Measured on panoramas laid flat (2020), the register outline and the national height scan.
 * The ivy on the garage gable is not drawn. The rear and the east side stand against the neighbours.
 *
 * Axes: `v` along the canal front to the east-north-east, `u` to the canal; y = 0 is the pavement.
 */
const C = {brick: 'brick', house: 'greyBrick', dark: 'sandstone', white: 'white', trim: 'stone', glass: 'glass', door: 'bronze', green: 'green', tile: 'red', roof: 'slate'} as const;
const J: P2 = [19.43, 5.88], K: P2 = [19.66, 17.11], RIDGE = 11.5, AISLE = 6, NAVE = 8.95, FRONT = 0.35;

export function buildLooiersgracht70(_w: number, _d: number, tools: BuildingTools) {
  const {wall, cut, pane, sheet} = hallKit(tools, source.anchorRD, [120468.914, 486850.366], 63.22, C.brick);
  const arch = (t0: number, t1: number, y0: number, y1: number): Hole => ({...opening(t0, t1, y0, y1), rise: (t1 - t0) / 2});

  // ==== The chapel front, a wall that stands above the roofs behind it
  const f = wall(J, K), M = 5.61, big = arch(4.7, 6.58, 4.52, 7.83), up = [2.28, 8.94].map(t => arch(t - 0.5, t + 0.5, 3.41, 5.5)), low = [2.28, 8.94].map(t => arch(t - 0.5, t + 0.5, 0.05, 2.66)), gate = opening(4.34, 6.92, 0.04, 2.8);
  const line: P2[] = [[f.len, 6.24], [9.74, 6.24], [7.59, 8.38], [7.59, 9.13], [6.75, 9.13], [M, 10.38], [4.47, 9.13], [3.56, 9.13], [3.56, 8.38], [1.48, 6.24], [0, 6.24]], ring: P2[] = [[0, 0], [f.len, 0], ...line];
  f.slab(ring, -FRONT, 0, C.brick, [big, ...up, ...low, gate].map(h => outline(h)));
  { const b = wall([19.31, 17.12], [19.08, 5.89]); b.face(ring.map(([t, y]): P2 => [f.len - t, y]).reverse(), [big, ...up, ...low, gate].map(h => outline(h).map(([t, y]): P2 => [f.len - t, y]).reverse()), 0, C.brick); }
  // coping: a dark band that follows every slope, and the white line under the middle gable
  line.slice(1).forEach((q, i) => { const p = line[i]; if (Math.abs(p[0] - q[0]) < 0.01) return; f.prism([[q[0], q[1] - 0.2], [p[0], p[1] - 0.2], [p[0], p[1] + 0.06], [q[0], q[1] + 0.06]], -FRONT - 0.03, 0.14, C.dark); f.prism([[q[0], q[1] - 0.34], [p[0], p[1] - 0.34], [p[0], p[1] - 0.2], [q[0], q[1] - 0.2]], -0.05, 0.07, C.dark); });
  for (const [p, q] of [[[4.29, 8.46], [4.65, 8.46]], [[4.65, 8.46], [M, 9.55]], [[M, 9.55], [6.57, 8.46]], [[6.57, 8.46], [6.95, 8.46]]] as [P2, P2][]) f.prism([p, q, [q[0], q[1] + 0.19], [p[0], p[1] + 0.19]], -0.05, 0.045, C.trim);
  solidBox(f, M - 0.09, M + 0.09, 9.29, 10.81, -0.1, 0.24, C.dark); f.disc(M, 8.82, 0.13, 0.012, C.dark, 10);

  // pilasters of dark brick with their caps, corbels and feet; the white stones beside the door
  const pier = (t0: number, t1: number, y: number, caps: [number, number][]) => { solidBox(f, t0, t1, 0, y, -0.05, 0.1, C.dark); solidBox(f, t0 - 0.05, t1 + 0.05, 0, 0.42, -0.05, 0.17, C.dark); caps.forEach(([a, z]) => solidBox(f, Math.max(-0.02, t0 - 0.09), Math.min(f.len + 0.02, t1 + 0.09), a, z, -FRONT, 0.22, C.dark)); };
  for (const [a, z] of [[0.04, 0.80], [10.51, 11.20]]) pier(a, z, 6.58, [[5.97, 6.12], [6.51, 6.73]]);
  for (const [a, z] of [[3.60, 4.27], [6.97, 7.56]]) { pier(a, z, 9.5, [[8.77, 8.91], [9.42, 9.63]]); solidBox(f, a - 0.04, z + 0.04, 7.57, 7.78, 0, 0.2, C.dark); solidBox(f, a - 0.12, z + 0.12, 2.22, 2.48, 0, 0.24, C.trim); }
  for (const [a, z] of [[0.80, 1.78], [2.78, 3.60], [7.56, 8.44], [9.44, 10.51]]) solidBox(f, a, z, 0, 0.34, -0.05, 0.07, C.dark);

  // windows: white frames, leaded panes, a round light in the head; arches of dark brick over them
  const bars = (h: Hole) => solidBox(f, h.t - h.w / 2 - 0.06, h.t + h.w / 2 + 0.06, h.y0 - 0.1, h.y0 - 0.01, -0.25, 0.07, C.dark);
  pane(f, big, {frame: C.white, glass: C.glass, depth: 0.24, lights: 4, transoms: [5.22, 6.03, 6.79], bar: 0.08, oculus: true}); bars(big); f.hood(big, C.dark, 0.3, 0.03, 0.2);
  for (const h of up) { pane(f, h, {frame: C.white, glass: C.glass, depth: 0.22, lights: 2, transoms: [4.18, 5.03], bar: 0.08, oculus: true}); bars(h); f.hood(h, C.dark, 0.24, 0.03, 0.14); }
  for (const h of low) { pane(f, h, {frame: C.white, glass: C.glass, depth: 0.2, lights: 1, transoms: [0.68, 2.09], bar: 0.09}); solidBox(f, h.t - h.w / 2 + 0.09, h.t + h.w / 2 - 0.09, 0.12, 0.64, -0.21, -0.17, C.door); f.hood(h, C.dark, 0.26, 0.03, 0.1); }
  // the door: two dark leaves, narrow lights beside them and small ones above, all in white
  f.face(outline(gate), [], -0.2, C.white); solidBox(f, 4.28, 6.96, 2.8, 3.19, -0.05, 0.03, C.dark); solidBox(f, 5.01, 6.29, 0.05, 2.16, -0.22, -0.14, C.door); solidBox(f, M + 0.02, M + 0.05, 0.05, 2.16, -0.15, -0.11, C.door);
  for (const [a, z, y0, y1, c] of [[4.56, 4.88, 0.73, 2.14, C.glass], [6.43, 6.74, 0.73, 2.14, C.glass], [4.56, 4.88, 0.18, 0.61, C.door], [6.43, 6.74, 0.18, 0.61, C.door], [4.56, 4.88, 2.3, 2.61, C.glass], [6.43, 6.74, 2.3, 2.61, C.glass], [5.04, 5.59, 2.3, 2.61, C.glass], [5.71, 6.26, 2.3, 2.61, C.glass]] as [number, number, number, number, string][]) f.patch(a, z, y0, y1, -0.15, c);
  // the two signs on their iron arm
  solidBox(f, M - 0.24, M - 0.2, 4.12, 4.17, 0, 0.95, C.door); solidBox(f, M - 0.24, M - 0.2, 3.71, 3.97, 0.3, 0.9, C.door); solidBox(f, M - 0.24, M - 0.2, 3.15, 3.6, 0.25, 0.95, C.door);

  // ==== The chapel behind its front: a gabled nave between two flat aisles
  const side = (p: P2, q: P2, y0: number, y1: number, c: string) => wall(p, q).face(rect(0, Math.hypot(q[0] - p[0], q[1] - p[1]), y0, y1), [], 0, c), B = 1.1, E = 19.3, V0 = 8.4, V1 = 14.6;
  side([19.66, 17.11], [1.14, 17.02], 0, AISLE - 0.04, C.brick); side([1.14, 17.02], [B, 5.88], 0, AISLE - 0.04, C.brick); side([B, 5.88], [E, 5.88], 0, AISLE - 0.04, C.brick);
  sheet([[B, 5.88], [E, 5.88], [E, V0], [B, V0]], () => AISLE + 0.03, C.roof, undefined, 0.08); sheet([[B, V1], [E, V1], [E, 17.08], [B, 17.02]], () => AISLE + 0.03, C.roof, undefined, 0.08);
  const nave = (_u: number, v: number) => AISLE + (NAVE - AISLE) * (v < RIDGE ? (v - V0) / (RIDGE - V0) : (V1 - v) / (V1 - RIDGE)); sheet([[B, V0], [E, V0], [E, RIDGE], [B, RIDGE]], nave, C.roof, undefined, 0.08); sheet([[B, RIDGE], [E, RIDGE], [E, V1], [B, V1]], nave, C.roof, undefined, 0.08);
  wall([B, V1], [B, V0]).face([[0, AISLE - 0.05], [V1 - V0, AISLE - 0.05], [V1 - RIDGE, NAVE - 0.03]], [], 0, C.brick);

  // ==== The house: side street, canal gable, roof of tiles with a dormer, and the higher flat part behind it
  const s = wall([0, 0], [19.41, 0]), EAVE = 3.6, TOP = 5.9, TV = 2.9, sill = (h: Hole) => { pane(s, h, {frame: C.white, glass: C.glass, depth: 0.16, lights: 1, bar: 0.08}); solidBox(s, h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05, h.y0 - 0.09, h.y0 - 0.01, -0.12, 0.05, C.dark); };
  const row = [[1, 1.95], [2.65, 3.55], [7.8, 8.85], [9.3, 10.35], [10.8, 11.85], [12.25, 13.3], [13.75, 14.8]].map(([a, z]) => opening(a, z, 1.2, 2.65)), entry = opening(5.5, 6.6, 0.05, 3);
  cut(s, rect(0, s.len, 0, 3.12), [...row, entry], C.house); row.forEach(sill); pane(s, entry, {frame: C.white, glass: C.glass, depth: 0.2, lights: 1, transoms: [2.12], bar: 0.09}); solidBox(s, 5.62, 6.48, 0.08, 2.06, -0.22, -0.15, C.door); solidBox(s, -0.02, s.len + 0.05, 3.1, EAVE, -0.12, 0.08, C.trim);
  const g = wall([19.41, 0], [19.43, 5.88]), garage = opening(0.45, 2.75, 0.05, 2.35), shape = (len: number): P2[] => [[len, 0], [len, 4.45], [4.6, 4.45], [TV, TOP], [0, EAVE - 0.05]];
  cut(g, [[0, 0], ...shape(5.88)], [garage], C.house); g.face(outline(garage), [], -0.18, C.green); for (const y of [0.5, 0.95, 1.4, 1.85]) solidBox(g, 0.47, 2.73, y, y + 0.03, -0.19, -0.165, C.dark);
  const back = wall([0, 6.91], [0, 0]); back.face([[0, 0], [6.91, 0], [6.91, EAVE - 0.05], [6.91 - TV, TOP], [6.91 - 4.6, 4.45], [0, 4.45]], [], 0, C.house); side([B, 6.91], [0, 6.91], 0, 4.45, C.house);
  const pitch = (_u: number, v: number) => v < TV ? EAVE + (TOP - EAVE) * v / TV : TOP - (TOP - 4.45) * (v - TV) / (4.6 - TV); sheet([[-0.05, 0], [19.46, 0], [19.46, TV], [-0.05, TV]], (u, v) => pitch(u, v) + 0.03, C.tile, undefined, 0.08); sheet([[-0.05, TV], [19.46, TV], [19.46, 4.6], [-0.05, 4.6]], (u, v) => pitch(u, v) + 0.03, C.tile, undefined, 0.08);
  sheet([[0, 4.6], [19.44, 4.6], [19.44, 5.88], [B, 5.88], [B, 6.91], [0, 6.91]], () => 4.48, C.roof, undefined, 0.08);
  const box = (a: number, z: number, v0: number, v1: number, y0: number, y1: number, c: string, top: string) => { side([a, v0], [z, v0], y0, y1, c); side([z, v0], [z, v1], y0, y1, c); side([z, v1], [a, v1], y0, y1, c); side([a, v1], [a, v0], y0, y1, c); sheet([[a - 0.05, v0 - 0.05], [z + 0.05, v0 - 0.05], [z + 0.05, v1], [a - 0.05, v1]], () => y1 + 0.06, top, undefined, 0.08); };
  box(5.6, 16.2, 3, 5.86, 4.3, 5.86, C.house, C.roof);
  const D = wall([8, 0.75], [13.2, 0.75]), lights = [0, 1, 2, 3].map(k => opening(0.2 + k * 1.22, 1.32 + k * 1.22, 4.4, 5.25)); D.wall(rect(0, 5.2, 4.1, 5.45), lights, C.trim, 0, 0.1); lights.forEach(h => pane(D, h, {frame: C.white, glass: C.glass, depth: 0.1, lights: 1, bar: 0.07})); side([13.2, 0.75], [13.2, 3], 4.1, 5.45, C.trim); side([8, 3], [8, 0.75], 4.1, 5.45, C.trim); sheet([[7.9, 0.6], [13.3, 0.6], [13.3, 3], [7.9, 3]], () => 5.55, C.trim, undefined, 0.14);
}
