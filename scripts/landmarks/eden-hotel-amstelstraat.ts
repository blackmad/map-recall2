/**
 * The Amstelstraat side of the Eden Hotel's block: the brown-brick wing with two pointed gables, its cut-off corner with the oriel, its
 * front on the side street, and the hotel's own back entrance beside the alley.
 *
 * Rebuilt 2026-12-23 from straightened Gemeente Amsterdam panoramas (CC BY 4.0): the corner had been a blank wall, the shop fronts were
 * missing and the windows were painted on. Amstelstraat b_20241211_0954_Track19_Sphere_00125, 00128 and 00129 and
 * TMX7316010203-002865_pano_0002_000154 (colours); corner and side street b_20241203_1333_Track01_Sphere_00274 and 00275. The heights read
 * there are drawn a little taller (TALL), up to the roof edges of the 3DBAG shell.
 */
import type {BuildingTools} from './cultural-builders';
import {Front, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {block, letters, reheight, slabWall, solid} from './shell-front-kit';
import {strip} from './street-course-kit';

const DARK: Col = 'pink', BROWN: Col = 'greyBrick', TAN: Col = 'ochre', STONE: Col = 'blue', WHITE: Col = 'frame', RED: Col = 'bronze', METAL: Col = 'green', PIPE: Col = 'sandstone', PALE: Col = 'concrete', SLATE: Col = 'slate';
const TALL = 1.08;
export const SIDE: [P2, P2] = [[-25.788, 14.191], [-27.72, 23.54]], WING: [P2, P2] = [[-27.72, 23.54], [-29.46, 32.15]], CORNER: [P2, P2] = [[-29.46, 32.15], [-27.84, 34.375]];
export const LONG: [P2, P2] = [[-27.84, 34.375], [-10.05, 35.93]], ENTRANCE: [P2, P2] = [[-9.029, 36.024], [0.492, 36.708]], EAST: [P2, P2] = [[0.492, 36.708], [2.506, 36.873]];
const hole = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});
const ROWS: [number, number][] = [[4.05, 5.8], [7, 8.8], [9.9, 11.75]];

/** White window with a light above the transom, a stone sill and a stone lintel. */
function sash(f: Front, h: Hole, lights = 1) {
  f.glaze(h, {frame: WHITE, depth: 0.16, lights, transoms: h.y1 - h.y0 > 1.5 ? [h.y0 + (h.y1 - h.y0) * 0.74] : [], bar: 0.07, rail: true});
  solid(f, h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.1, h.y0, 0, 0.1, STONE); solid(f, h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y1, h.y1 + 0.1, 0, 0.08, STONE);
}
/** Large window of small panes over the shop front, on a white sill. */
function panes(f: Front, h: Hole, lights: number) {
  f.glaze(h, {frame: WHITE, depth: 0.16, lights, transoms: [h.y0 + (h.y1 - h.y0) / 3, h.y0 + (h.y1 - h.y0) * 2 / 3], bar: 0.06, rail: true});
  solid(f, h.t - h.w / 2 - 0.03, h.t + h.w / 2 + 0.03, h.y0 - 0.2, h.y0, 0, 0.12, WHITE);
}
/** Red-brown shop front: panelled foot, three lights under a row of small ones, a painted beam above. */
function shop(f: Front, h: Hole, word = '') {
  const a = h.t - h.w / 2, e = h.t + h.w / 2;
  f.glaze(h, {frame: RED, depth: 0.22, lights: 3, transoms: [0.72, 2.1], bar: 0.07, rail: true}); f.box(a + 0.07, e - 0.07, 0.08, 0.66, -0.2, -0.11, METAL);
  for (const y of [0.34, 0.66]) f.box(a, e, y, y + 0.05, -0.12, -0.06, RED); solid(f, a - 0.02, e + 0.02, h.y1, h.y1 + 0.3, -0.1, 0.07, RED);
  if (word) letters(f, word, h.t, h.y1 + 0.07, 0.17, 1.1, 0.07, 0.09, PALE);
}
const pipe = (f: Front, t: number, y1: number) => solid(f, t - 0.05, t + 0.05, 0.3, y1, 0.02, 0.13, METAL);
/** Corbelled brick courses under a coping. */
function corbels(f: Front, t0: number, t1: number, y: number) { for (const k of [0, 1]) strip(f, t0, t1, y + k * 0.14, y + k * 0.14 + 0.08, 0, 0.05 + k * 0.03, BROWN, true); }
/** Upright pointed gable of brick with a small window, a stone edge and a block on top, in front of a short ridge. */
function gable(f: Front, t: number, half: number, y: number, top: number) {
  const eye: Hole = {...hole(t, 0.9, y + 0.1, y + 1.4), rise: 0.14, seg: 5}, n = 0.2;
  slabWall(f, [[t - half, y - 0.02], [t + half, y - 0.02], [t + n, top], [t - n, top]], [eye], DARK, 0.16); f.glaze(eye, {frame: WHITE, depth: 0.14, bar: 0.07, rail: true}); solid(f, t - 0.5, t + 0.5, y, y + 0.1, -0.05, 0.09, STONE);
  for (const s of [-1, 1]) { const low: P2 = [t + s * half, y], high: P2 = [t + s * n, top], up = (p: P2): P2 => [p[0] + s * 0.02, p[1] + 0.14]; f.slab(s > 0 ? [low, up(low), up(high), high] : [low, high, up(high), up(low)], -0.38, 0.07, STONE); }
  solid(f, t - 0.27, t + 0.27, top, top + 0.22, -0.4, 0.1, STONE);
  f.tris([[t - half, y, -0.35], [t, top - 0.2, -0.35], [t, top - 0.2, -3.2], [t - half, y, -0.35], [t, top - 0.2, -3.2], [t - half, y, -3.2], [t + half, y, -3.2], [t, top - 0.2, -3.2], [t, top - 0.2, -0.35], [t + half, y, -3.2], [t, top - 0.2, -0.35], [t + half, y, -0.35], [t - half, y, -3.2], [t, top - 0.2, -3.2], [t + half, y, -3.2]], SLATE);
}
/** Shallow open attic over a bay: a band of small lights at the back under a brick segment. */
const attic = (t: number, w: number): Hole => ({...hole(t, w, 13.1, 14.25), rise: 0.3, seg: 6});
function drawAttic(f: Front, h: Hole, depth = 0.22) {
  f.glaze({...h, y1: 14.1, rise: 0.22}, {frame: WHITE, depth, lights: 4, bar: 0.06, rail: true}); f.box(h.t - h.w / 2, h.t + h.w / 2, 13.75, 14.05, 0.01 - depth, -0.12, DARK);
  strip(f, h.t - h.w / 2 - 0.25, h.t + h.w / 2 + 0.25, 12.95, 13.08, 0, 0.16, STONE, true); corbels(f, h.t - h.w / 2, h.t + h.w / 2, 12.2); corbels(f, h.t - h.w / 2, h.t + h.w / 2, 14.55);
}

function long(b: BuildingTools) {
  const f = new Front(b, ...LONG), W = f.len, at = (x: number) => 0.45 + (x - 0.2) * 1.02, bays = [[1.35, 2.7], [4.6, 5.95], [7.85, 9.2], [11.1, 12.45], [14.9, 16.2]].map(p => p.map(at)), mid = bays.map(([a, e]) => (a + e) / 2);
  const wins = bays.flatMap((p, i) => p.flatMap(t => [...ROWS.slice(i ? 0 : 1), ...(i % 4 ? [] : [[12.75, 14.05] as [number, number]])].map(([y0, y1]) => hole(t, 0.82, y0, y1)))), shops = mid.map(t => hole(t, 2.45, 0.05, 2.72)), big = hole(mid[0], 2.4, 3.3, 5.5), attics = [1, 2, 3].map(i => attic(mid[i], 2.2));
  slabWall(f, rect(0.01, W - 0.01, 0, 15.75), [...wins, ...shops, big, ...attics], DARK, 0.3);
  wins.forEach(h => sash(f, h)); shops.forEach((h, i) => shop(f, h, i ? '' : 'BRASSERIE')); panes(f, big, 5); attics.forEach(h => drawAttic(f, h));
  const piers = [0.3, 3.6, 6.9, 10.2, 13.9, 17.1].map(at); piers.forEach((t, i) => { const w = i % 5 ? 0.36 : 0.28; f.box(t - w, t + w, 0, 15.5, 0, 0.09, DARK); solid(f, t - w - 0.04, t + w + 0.04, 15.5, 16, -0.36, 0.13, DARK); solid(f, t - w - 0.08, t + w + 0.08, 16, 16.1, -0.4, 0.17, STONE); if (i % 5) { f.box(t - 0.05, t + 0.05, 0.3, 14.7, 0.09, 0.19, METAL); } });
  for (const i of [0, 4]) { solid(f, mid[i] - 1.45, mid[i] + 1.42, 15.75, 15.87, -0.38, 0.08, STONE); corbels(f, mid[i] - 1.2, mid[i] + 1.2, 14.6); }
  solid(f, mid[2] - 1.35, mid[2] + 1.35, 15.3, 15.75, -0.05, 0.42, PALE); solid(f, mid[2] - 1.35, mid[2] + 1.35, 15.75, 15.85, -0.36, 0.45, PALE);
  gable(f, mid[1], 1.72, 15.75, 18.5); gable(f, mid[3], 1.72, 15.75, 18.5);
}

function side(b: BuildingTools) {
  // plain red-brown house with a deep gutter, first in the side street
  const f = new Front(b, ...SIDE), W = f.len, cs: [number, number][] = [[0.8, 0.85], [2.25, 1.5], [3.7, 0.85], [5.4, 0.85], [6.85, 1.5], [8.3, 0.85]], wins = [[4.05, 5.6], [6.9, 8.55], [9.8, 11.4], [12.7, 13.95]].flatMap(([y0, y1]) => cs.map(([t, w]) => hole(t, w, y0, y1))), shops = [hole(2.25, 3.3, 0.05, 2.95), hole(6.85, 3.3, 0.05, 2.95)];
  slabWall(f, rect(0.01, W - 0.01, 0, 14.75), [...wins, ...shops], BROWN, 0.3); wins.forEach(h => sash(f, h, h.w > 1 ? 2 : 1)); shops.forEach(h => shop(f, h)); pipe(f, 4.55, 14.7);
  strip(f, 0.02, W - 0.02, 13.3, 13.38, 0, 0.06, PALE, true); solid(f, -0.05, W + 0.02, 14.75, 14.92, -0.36, 0.75, PALE); solid(f, -0.08, W + 0.02, 14.92, 15.12, -0.36, 0.85, SLATE);
  // the wing's own bay under a gable, then the corner bay
  const g = new Front(b, ...WING), L = g.len, three = [1.01, 2.29, 3.55], two = [5.55, 6.9], up = [...three.flatMap(t => ROWS.map(([y0, y1]) => hole(t, 0.82, y0, y1))), ...two.flatMap(t => [...ROWS.slice(1), [12.75, 14.05] as [number, number]].map(([y0, y1]) => hole(t, 0.82, y0, y1)))];
  const low = [hole(2.28, 3.2, 0.05, 2.72), hole(6.22, 2.45, 0.05, 2.72)], big = hole(6.22, 2.4, 3.3, 5.5), a = attic(2.28, 3); slabWall(g, rect(0.01, L - 0.01, 0, 15.75), [...up, ...low, big, a], DARK, 0.3);
  up.forEach(h => sash(g, h)); shop(g, low[0]); shop(g, low[1], 'BRASSERIE'); panes(g, big, 5); drawAttic(g, a);
  for (const t of [0.24, 4.5, L - 0.3]) { const w = t > 1 && t < 5 ? 0.36 : 0.22; g.box(t - w, t + w, 0, 15.5, 0, 0.09, DARK); solid(g, t - w - 0.04, t + w + 0.04, 15.5, 16, -0.36, 0.13, DARK); solid(g, t - w - 0.08, t + w + 0.08, 16, 16.1, -0.4, 0.17, STONE); }
  g.box(4.45, 4.55, 0.3, 14.7, 0.09, 0.19, METAL); solid(g, 4.9, L - 0.55, 15.75, 15.87, -0.38, 0.08, STONE); corbels(g, 5, 7.4, 14.6); gable(g, 2.28, 1.72, 15.75, 18.5);
}

function corner(b: BuildingTools) {
  const f = new Front(b, ...CORNER), W = f.len, m = W / 2, door = hole(m, 1.5, 0.05, 2.72), big = hole(m, 1.5, 3.3, 5.5), small = hole(m, 1.2, 13.75, 14.35), eye: Hole = {...hole(m, 0.95, 16.05, 17.35), rise: 0.16, seg: 5};
  slabWall(f, rect(0.01, W - 0.01, 0, 18.7), [door, big, small, eye], DARK, 0.3); panes(f, big, 3); sash(f, small, 2); f.glaze(eye, {frame: WHITE, depth: 0.16, bar: 0.07, rail: true}); solid(f, m - 0.55, m + 0.55, 15.95, 16.05, -0.05, 0.09, STONE);
  for (const s of [-1, 1]) f.box(m + s * 1.12 - 0.2, m + s * 1.12 + 0.2, 0, 5.5, 0, 0.08, DARK); corbels(f, m - 0.75, m + 0.75, 17.75); solid(f, -0.1, W + 0.1, 18.7, 18.85, -0.4, 0.12, STONE);
  // the door under its sign
  f.glaze({...door, y1: 2.05}, {frame: METAL, depth: 0.24, lights: 1, transoms: [0.85], bar: 0.22, rail: true}); solid(f, m - 0.75, m + 0.75, 2.05, 2.72, -0.28, -0.06, METAL); letters(f, 'BEURS', m, 2.22, 0.28, 0.95, -0.06, -0.03, 'gold'); solid(f, m - 0.78, m + 0.78, 2.72, 3.02, -0.1, 0.07, RED);
  // three-sided oriel over two floors, on stepped brick courses with stone edges
  const plan = (k: number): P2[] => [[m - 0.63 - 0.62 * k, 0], [m - 0.6 * k, 0.78 * k], [m + 0.6 * k, 0.78 * k], [m + 0.63 + 0.62 * k, 0]].map(([t, o]) => [t, o - 0.01] as P2), ring = (k: number): P2[] => [[plan(k)[0][0], -0.2], ...plan(k), [plan(k)[3][0], -0.2]];
  for (const [i, k] of [0.35, 0.6, 0.82].entries()) { block(f, ring(k), 5.72 + i * 0.36, 5.98 + i * 0.36, DARK); block(f, ring(k + 0.05), 5.98 + i * 0.36, 6.08 + i * 0.36, PIPE); }
  const p = plan(1), y0 = 6.8, y1 = 13.1; for (const i of [0, 1, 2]) {
    const s = f.sub(p[i], p[i + 1]), w = s.len, ws = [hole(w / 2, i === 1 ? 0.96 : w - 0.4, 7.3, 9.15), hole(w / 2, i === 1 ? 0.96 : w - 0.4, 10.3, 12.2)];
    s.wall(rect(0, w, y0, y1), ws, DARK, 0, 0.12); s.face(rect(0, w, y0, y1), [], -0.14, DARK); ws.forEach(h => { s.glaze(h, {frame: WHITE, depth: 0.1, lights: i === 1 ? 2 : 1, transoms: [h.y0 + 1.35], bar: 0.09, rail: true}); strip(s, 0.02, w - 0.02, h.y0 - 0.12, h.y0 - 0.02, 0, 0.05, STONE, true); strip(s, 0.02, w - 0.02, h.y1 + 0.02, h.y1 + 0.12, 0, 0.05, STONE, true); });
  }
  block(f, ring(1), y0 - 0.02, y0, DARK); block(f, ring(1.05), y1, y1 + 0.12, STONE); block(f, ring(0.6), y1 + 0.12, y1 + 0.4, SLATE);
}

function entrance(b: BuildingTools) {
  const f = new Front(b, ...ENTRANCE), W = f.len, small = [0.8, 1.68, 2.55, 3.85, 4.73, 5.6, 6.95, 7.8, 8.73].map(t => hole(t, 0.56, 12.7, 14.2)), rows: [number, number][] = [[4.15, 5.5], [6.95, 8.3], [9.7, 11.1]], slots = [hole(1.7, 2.3, 15.2, 15.75), hole(7.82, 2.3, 15.2, 15.75)];
  const wide = rows.flatMap(([y0, y1]) => [hole(2.17, 1.36, y0, y1), hole(7.35, 1.4, y0, y1)]), narrow = rows.flatMap(([y0, y1]) => [hole(0.85, 0.56, y0, y1), hole(8.69, 0.56, y0, y1)]), shops = [hole(1.7, 2.3, 0.05, 2.7), hole(7.82, 2.3, 0.05, 2.7)], door = hole(4.76, 2.3, 0.05, 2.7);
  slabWall(f, rect(0.01, W - 0.01, 0, 16.1), [...small, ...wide, ...narrow, ...slots, ...shops, door], DARK, 0.3);
  const metal = {frame: METAL, bar: 0.06, rail: true}; small.forEach(h => f.glaze(h, {...metal, depth: 0.22})); wide.forEach(h => f.glaze(h, {...metal, depth: 0.2, lights: 2})); narrow.forEach(h => { f.glaze(h, {...metal, depth: 0.2}); for (const y of [0.3]) f.box(h.t - 0.28, h.t + 0.28, h.y0 + y, h.y0 + y + 0.05, -0.08, -0.04, METAL); });
  slots.forEach(h => f.blind(h, METAL, 0.28)); shops.forEach(h => f.glaze(h, {...metal, depth: 0.2, lights: 2, bar: 0.1})); f.glaze(door, {...metal, depth: 0.29, lights: 2, transoms: [2.25], bar: 0.12});
  for (const [a, e] of [[0.5, 2.9], [6.65, 9.02]]) { solid(f, a, e, 11.15, 11.32, -0.05, 0.12, PALE); solid(f, a, e, 15.08, 15.2, 0, 0.09, PALE); solid(f, a, e, 3.24, 3.36, -0.05, 0.1, PALE); }
  f.disc(4.76, 15.42, 0.24, 0.06, METAL, 12); solid(f, -0.03, W + 0.03, 16.1, 16.4, -0.38, 0.1, PIPE); for (const t of [0.3, 2.9, 4.1, 5.4, 6.6, 9.2]) solid(f, t - 0.12, t + 0.12, 15.95, 16.1, -0.05, 0.16, PIPE);
  for (const t of [3.22, 6.3]) { solid(f, t - 0.05, t + 0.05, 0.3, 14.9, 0.02, 0.13, METAL); solid(f, t - 0.32, t + 0.32, 0, 0.28, -0.05, 0.2, PIPE); }
  // glazed metal bay in the middle: windows on three floors, closed panels between
  const o = 0.5, a = 3.52, e = 5.98; solid(f, a, e, 4, 11.5, -0.02, o - 0.2, METAL); const g = f.sub([a, o], [e, o]), wins = rows.flatMap(([y0, y1]) => [[0.31, 0.5], [0.92, 0.56], [1.54, 0.56], [2.15, 0.5]].map(([t, w]) => hole(t, w, y0 + 0.02, y1 + 0.1)));
  g.wall(rect(0, e - a, 4, 11.5), wins, METAL, 0, 0.05); g.rim(rect(0, e - a, 4, 11.5), -0.2, 0, METAL); wins.forEach(h => g.face([[h.t - h.w / 2, h.y0], [h.t + h.w / 2, h.y0], [h.t + h.w / 2, h.y1], [h.t - h.w / 2, h.y1]], [], -0.045, 'glass')); for (const t of [0.62, 1.23, 1.84]) g.box(t - 0.03, t + 0.03, 4, 11.5, 0, 0.05, METAL);
  // beam with the hotel's name
  solid(f, 0.33, 9.2, 2.74, 3.2, -0.05, 0.27, METAL); letters(f, 'EDEN HOTEL AMSTERDAM', 4.76, 2.86, 0.24, 3.3, 0.27, 0.3, 'gold'); for (const t of [0.95, 8.6]) solid(f, t - 0.13, t + 0.13, 2.84, 3.1, 0.26, 0.33, 'gold');
  // iron gate of the alley, and the end of the pale house next door that belongs to this block
  const gate = f.sub([-1.0, -0.2], [-0.02, -0.2]); solid(gate, 0, 0.98, 0, 2.75, -0.05, 0, METAL); const n = new Front(b, ...EAST); slabWall(n, rect(0.01, n.len - 0.01, 0, 16.2), [], TAN, 0.2); solid(n, 0, n.len, 16.2, 16.4, -0.38, 0.12, PALE); solid(n, 0, n.len, 5.9, 6.5, -0.05, 0.14, PALE); solid(n, 0, n.len, 0, 0.55, -0.05, 0.06, STONE);
}

export function amstelstraat(tools: BuildingTools) { const b = reheight(tools, y => y * TALL); long(b); side(b); corner(b); entrance(b); }
