import type {BuildingTools} from './cultural-builders';
import {opening, outline, rect, solidBox, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './al-houda-moskee-footprints.json';

/**
 * Al Houda mosque and the neighbourhood office beside it on the J. Drijverweg in Amsterdam-Noord (1974): one low building with many corners, glazed walls in white frames
 * behind blue posts under a deep blue edge, and in the middle a higher part of brown brick with tall corner windows under blue boards.
 * Measured on panoramas laid flat (24 September 2025, 19 December 2018, 24 December 2021) and the national height scan. The south-west side towards the flats is on no street
 * photo; it is drawn like the south-east one.
 *
 * Axes: `v` towards the J. Drijverweg, `u` towards the Spelderholt; y = 0 is the pavement.
 */
const C = {brick: 'brick', edge: 'blue', frame: 'white', glass: 'glass', door: 'bronze', board: 'concrete', roof: 'slate', rim: 'stone'} as const;
const LOW = 3.75, SOFFIT = 2.85, SILL = 0.5, HIGH = 5.1;
/** The low part, anticlockwise; the first eleven walls and the last one stand free, the higher part closes it on the north-east. */
const RING: P2[] = [
  [-2.3, 12.85], [-1.56, 12.85], [-1.56, 14.83], [-14.72, 14.83], [-14.72, 7.08], [-9.34, 7.08], [-9.34, 2.05], [-12.77, 2.05], [-12.77, -1.35], [-14.76, -1.35], [-14.76, -9.12], [-12.8, -9.12], [-12.8, -12.58], [-9.36, -12.58], [-9.36, -14.6], [-1.6, -14.6],
  [-1.6, -12.6], [1.45, -12.6], [1.45, -14.62], [9.21, -14.62], [9.21, -6.83], [3.81, -6.83], [3.81, -1.44], [1.82, -1.44], [1.82, 1.66], [14.6, 1.66], [14.6, 9.4], [12.62, 9.4], [12.62, 8.5], [9.7, 8.5], [9.7, 6.6], [7, 6.6], [7, 4.2], [3.6, 4.2], [3.6, 7], [1.2, 7], [1.2, 8.5], [-2.3, 8.5]];
const FREE = 27;
const TALL: P2[] = [[-2.3, 12.85], [-2.3, 8.5], [1.2, 8.5], [1.2, 7], [3.6, 7], [3.6, 4.2], [7, 4.2], [7, 6.6], [9.7, 6.6], [9.7, 8.5], [12.62, 8.5], [12.62, 12.85], [9.23, 12.85], [9.23, 14.82], [7.25, 14.82], [7.25, 18.23], [3.46, 18.23], [3.46, 14.82], [1.48, 14.82], [1.48, 12.85]];

export function buildAlHoudaMoskee(_w: number, _d: number, tools: BuildingTools) {
  const {wall, cut, pane, flat} = hallKit(tools, source.anchorRD, [124840.64, 490499.66], 33.45, C.brick);
  const glaze = (f: Front, h: Hole, lights: number, bar = 1.65) => pane(f, h, {frame: C.frame, glass: C.glass, depth: 0.12, lights, transoms: [bar], bar: 0.09});
  const post = (f: Front, t: number) => solidBox(f, t - 0.07, t + 0.07, 0, SOFFIT, -0.05, 0.12, C.edge);

  // ==== The low part: windows to the corners, brick between them, or glass all along towards the street
  for (let i = 0; i < FREE; i++) {
    const f = wall(RING[i], RING[i + 1]), L = f.len, all = i === 24 || i === 25, door = i === 23;
    const spans: P2[] = door ? [] : all ? (() => { const n = Math.round(L / 1.9), w = L / n; return Array.from({length: n}, (_, j): P2 => [j * w + 0.06, (j + 1) * w - 0.06]); })() : L < 1 ? [] : L < 4 ? [[0.3, L / 2 - 0.12], [L / 2 + 0.12, L - 0.3]] : L < 9 ? [[0.12, 1.9], [L - 1.9, L - 0.12]] : [[0.12, 1.9], [L / 2 - 0.95, L / 2 + 0.95], [L - 1.9, L - 0.12]];
    const holes = spans.map(([a, b]) => opening(a, b, SILL, SOFFIT - 0.12)), gate = opening(1, 2.05, 0.06, 2.35), panel = opening(2.15, 2.95, 0.5, SOFFIT - 0.12);
    cut(f, rect(0, L, 0, LOW - 0.02), door ? [gate, panel] : holes, C.brick, 0.12); holes.forEach(h => glaze(f, h, all || L < 4 ? 1 : 2));
    if (door) { pane(f, gate, {frame: C.frame, glass: C.edge, depth: 0.1, lights: 1, bar: 0.07}); glaze(f, panel, 1); }
    if (L > 7) { const n = Math.round((L - 4.6) / 2.7); for (let j = 0; j <= Math.max(1, n); j++) post(f, all ? 2.04 + j * (L - 2.9) / Math.max(1, n) : 2.35 + j * (L - 4.7) / Math.max(1, n)); }
    const board = i === 25 ? [1.5, 4.2] : i === 19 ? [2.5, 5] : i === 24 ? [3.9, 6.4] : null;
    solidBox(f, -0.14, L + 0.14, SOFFIT, LOW - 0.02, -0.02, 0.15, C.edge); if (board) solidBox(f, board[0], board[1], SOFFIT + 0.03, LOW - 0.06, 0.1, 0.19, C.board);
    for (let t = 2.7; t < L - 0.5; t += 2.7) if (!board || t < board[0] - 0.1 || t > board[1] + 0.1) solidBox(f, t - 0.012, t + 0.012, SOFFIT + 0.02, LOW - 0.05, 0.1, 0.165, C.rim);
  }
  flat(RING, LOW + 0.06, 0.1, C.rim, C.roof, Array.from({length: RING.length - FREE}, (_, i) => FREE + i), 0.18);

  // ==== The higher part of brick
  const blue = opening(1.62, 2.4, 0.06, 2.1), white = opening(0.5, 1, 0.06, 2.05), plate = (f: Front, a: number, b: number) => solidBox(f, a, b, 4.25, HIGH - 0.02, -0.05, 0.16, C.edge);
  TALL.forEach((p, i) => {
    const f = wall(p, TALL[(i + 1) % TALL.length]), L = f.len, corner = i === 12 || i === 13 || i === 17 || i === 18, tall = opening(0.1, L - 0.1, 1.7, 4.2), slot = opening(0.12, L - 0.12, 0.12, 0.5);
    cut(f, rect(0, L, 0, HIGH), corner ? [tall, slot] : i === 14 ? [blue] : i === 15 ? [white] : [], C.brick, 0.1);
    if (corner) { glaze(f, tall, 1, 2.8); pane(f, slot, {frame: C.frame, glass: C.edge, depth: 0.08, lights: 1, bar: 0.07}); plate(f, -0.15, L + 0.15); }
    if (i === 14) { pane(f, blue, {frame: C.frame, glass: C.edge, depth: 0.08, lights: 1, bar: 0.06}); solidBox(f, 1.55, 1.8, 2.75, 3.05, 0, 0.14, C.board); }
    if (i === 15) pane(f, white, {frame: C.frame, glass: C.board, depth: 0.08, lights: 1, bar: 0.05});
    if (i === 11) for (let y = 2.8; y < 3.15; y += 0.11) solidBox(f, 2.8, 3.25, y, y + 0.06, 0, 0.05, C.rim);
  });
  flat(TALL, HIGH + 0.06, 0.12, C.rim, C.roof, [], 0.07);
  // the panels on the low roof
  for (let j = 0; j < 4; j++) { const f = wall([-9 + j * 0.2, -8 + j * 2.6], [-1 + j * 0.2, -8 + j * 2.6]); f.prism([[0, LOW + 0.05], [f.len, LOW + 0.05], [f.len, LOW + 0.2], [0, LOW + 0.2]], -1.6, 0, C.glass); }
}
