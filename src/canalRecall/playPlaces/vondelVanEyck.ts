// The Aldo van Eyck playground in the Vondelpark, by the bandstand: a round concrete sandpit in three arcs, a climbing mound
// of six-sided posts, a climbing dome with a crawl arch, and nine turning bars on ten posts round a red rubber circle.
//
// How each was read (origin 52.35937 N, 4.87133 E; +x east, +y north):
//  sandpit   outer 4.45 m, wall 0.4 m, arcs at bearings 36-133, 157-255 and 273-372: the 2022, 2025 and 2026 aerial photos agree
//  bars      a regular twelve-sided ring of 2.69 m with ten posts; fitted to five panoramas of 2022 and 2025, worst error 0.16 degrees (7 cm)
//  mound     seven-post landings triangulated from four or five panoramas of 31 July 2025; 35 single posts from the nearest one
//  dome      six ribs, one cut by the arch, four six-sided rings: panoramas of January and July 2025
import { IconSoup, type V } from '../streetIcons/soup';
import { STEEL, barFence } from './shapes';
import type { PlayPlace } from './types';

const CONCRETE = '#cdc8bc', RUBBER = '#a9574b';
const bearing = (deg: number, r: number): [number, number] => [Math.sin(deg * Math.PI / 180) * r, Math.cos(deg * Math.PI / 180) * r];

export const SANDPIT = { at: [2.34, 1.98] as [number, number], outer: 4.45, wall: 0.4, height: 0.3, arcs: [[36, 133], [157, 255], [273, 372.5]] as [number, number][] };
function sandpit(b: IconSoup): void {
  const { outer: R, wall, height: h, arcs } = SANDPIT, r = R - wall;
  for (const [a0, a1] of arcs) {
    const n = 16, p = (i: number, q: number, z: number): V => [...bearing(a0 + (a1 - a0) * i / n, q), z] as V;
    for (let i = 0; i < n; i++) {
      b.quad(p(i, R, h), p(i + 1, R, h), p(i + 1, r, h), p(i, r, h), '#dcd8cd');
      b.quad(p(i + 1, R, -0.1), p(i, R, -0.1), p(i, R, h), p(i + 1, R, h), CONCRETE);
      b.quad(p(i, r, -0.1), p(i + 1, r, -0.1), p(i + 1, r, h), p(i, r, h), CONCRETE);
    }
    b.quad(p(0, R, -0.1), p(0, r, -0.1), p(0, r, h), p(0, R, h), CONCRETE); b.quad(p(n, r, -0.1), p(n, R, -0.1), p(n, R, h), p(n, r, h), CONCRETE);
  }
}

/** Post k of the turning bars stands at bearing 31.66 + 30k; bar k runs from post k to post k + 1 at this height, metres. */
export const BARS = { at: [-1.66, -8.39] as [number, number], radius: 2.69, first: 31.66, heights: [0.6, 0.96, 0.75, 0.56, 0.93, 1.13, 1.32, 0.86, 0.66] };
function turningBars(b: IconSoup): void {
  disc(b, -0.05, 0.1, 3.95);
  const post = (k: number): [number, number] => bearing(BARS.first + 30 * k, BARS.radius);
  BARS.heights.forEach((h, k) => {
    // Each bar is one bent tube: the higher bar's end turns down into the post it shares.
    const [ax, ay] = post(k), [bx, by] = post(k + 1), l = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / l, uy = (by - ay) / l, r = 0.09, H = h - r;
    const pts: V[] = [[ax, ay, -0.05], [ax, ay, H], [ax + ux * r * 0.3, ay + uy * r * 0.3, H + r * 0.7], [ax + ux * r, ay + uy * r, h], [bx - ux * r, by - uy * r, h], [bx - ux * r * 0.3, by - uy * r * 0.3, H + r * 0.7], [bx, by, H], [bx, by, -0.05]];
    const lower = (j: number) => j >= 0 && j < BARS.heights.length && (BARS.heights[j] > h);
    const from = lower(k - 1) ? 3 : 0, to = lower(k + 1) ? 4 : 7;
    if (from) b.bar([ax, ay, h], pts[4], 0.05, STEEL, 8);
    if (to === 4) b.bar(pts[3], [bx, by, h], 0.05, STEEL, 8);
    for (let i = from; i < to; i++) b.bar(pts[i], pts[i + 1], 0.05, STEEL, 8);
  });
}
function disc(b: IconSoup, x: number, y: number, r: number, hex = RUBBER): void { b.drum(x, y, -0.2, 0.08, r, hex, 40); b.drum(x, y, -0.2, 0.065, r + 0.05, '#b3aa9a', 40); }

/** Rows of the mound's posts: [row j, first i, heights in cm (0: no post)]; post (i, j) stands at i along `turn` and j along `turn` + 60 degrees. */
export const MOUND = { at: [-6.904, -2.137] as [number, number], pitch: 0.255, turn: 0.0466, rows: [
  [-7, 0, [40, 37, 34, 31, 52, 55, 71]],
  [-6, -2, [46, 43, 40, 37, 61, 64, 72, 59, 104, 50, 31]],
  [-5, -3, [49, 46, 64, 67, 95, 79, 64, 60, 55, 49, 37]],
  [-4, -5, [40, 45, 73, 76, 97, 113, 95, 111, 63, 42, 41, 34]],
  [-3, -5, [63, 63, 116, 116, 97, 95, 101, 80, 62, 63, 67, 68, 49]],
  [-2, -6, [63, 63, 116, 116, 116, 105, 119, 112, 107, 77, 97, 97, 52, 49]],
  [-1, -8, [45, 46, 63, 63, 116, 116, 110, 137, 137, 119, 102, 115, 115, 70, 52, 43]],
  [0, -9, [54, 39, 67, 96, 109, 89, 132, 137, 137, 137, 111, 115, 115, 115, 55, 52]],
  [1, -9, [60, 43, 64, 98, 89, 89, 87, 137, 137, 117, 101, 115, 115, 61, 55, 37]],
  [2, -9, [48, 57, 84, 89, 89, 89, 108, 107, 131, 110, 82, 94, 67, 58, 46]],
  [3, -9, [56, 75, 56, 89, 89, 86, 95, 102, 89, 71, 67, 73, 61, 52, 34]],
  [4, -9, [45, 63, 50, 72, 79, 116, 116, 95, 70, 60, 54, 54, 47, 40]],
  [5, -9, [51, 44, 44, 87, 116, 116, 116, 108, 95, 56, 42, 34, 26]],
  [6, -10, [38, 44, 44, 44, 88, 116, 116, 96, 67, 67, 56, 52, 34]],
  [7, -10, [27, 44, 44, 51, 60, 85, 84, 67, 67, 67, 49, 42]],
  [8, -9, [26, 39, 67, 49, 70, 55, 67, 67, 46]],
  [9, -7, [37, 48, 52, 48, 43]],
] as [number, number, number[]][] };
function mound(b: IconSoup): void {
  const { pitch: w, turn, rows } = MOUND, h = new Map<string, number>(), r = w / Math.sqrt(3) * 0.985;
  for (const [j, i0, hs] of rows) hs.forEach((v, k) => { if (v) h.set(`${i0 + k},${j}`, v / 100); });
  const side = ['#8b8073', '#82776b', '#95897b', '#7a7065'], top = ['#cdc4b0', '#c4bba6', '#d6cdb9'];
  const next = [[0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1], [1, 0]];
  for (const [key, z] of h) {
    const [i, j] = key.split(',').map(Number), a = turn, x = w * (i * Math.cos(a) + j * Math.cos(a + Math.PI / 3)), y = w * (i * Math.sin(a) + j * Math.sin(a + Math.PI / 3));
    const v = (k: number, q: number, zz: number): V => { const t = a + Math.PI / 6 + k * Math.PI / 3; return [x + Math.cos(t) * q, y + Math.sin(t) * q, zz]; }, tone = Math.abs(i * 5 + j * 3);
    for (let k = 0; k < 6; k++) {
      b.tri([x, y, z], v(k, r * 0.9, z), v(k + 1, r * 0.9, z), top[tone % top.length]);
      b.quad(v(k, r, z - 0.025), v(k + 1, r, z - 0.025), v(k + 1, r * 0.9, z), v(k, r * 0.9, z), '#b3a994');
      // Only the part of a face that stands clear of the next post.
      const [di, dj] = next[k], low = h.get(`${i + di},${j + dj}`) ?? -0.15;
      if (low < z - 0.03) b.quad(v(k, r, low - 0.03), v(k + 1, r, low - 0.03), v(k + 1, r, z - 0.025), v(k, r, z - 0.025), side[(tone + k) % side.length]);
    }
  }
}

export const DOME = { at: [9.3, 8.3] as [number, number], /** Bearing of the rib over the crawl arch. */ arch: 258, rings: [[1.02, 0.36], [0.9, 0.66], [0.66, 0.93], [0.4, 1.1]] as [number, number][], foot: 1.17 };
function dome(b: IconSoup): void {
  disc(b, -0.35, -0.05, 2.9);
  const w = 0.048, rib = (k: number, r: number, z: number): V => [...bearing(DOME.arch + 60 * k, r), z] as V, line = [[DOME.foot, -0.05], ...DOME.rings] as [number, number][];
  for (let k = 0; k < 6; k++) for (let i = 0; i + 1 < line.length; i++) {
    if (!k && i < 2) continue;
    b.bar(rib(k, ...line[i]), rib(k, ...line[i + 1]), w, STEEL, 8);
  }
  DOME.rings.forEach(([r, z], q) => {
    for (let k = 0; k < 6; k++) {
      let from = rib(k, r, z), to = rib(k + 1, r, z);
      // The lowest ring stops at the arch on both sides of the cut rib.
      if (!q && k === 0) from = from.map((v, i) => v + (to[i] - v) * 0.52) as V;
      if (!q && k === 5) to = to.map((v, i) => v + (from[i] - v) * 0.52) as V;
      b.bar(from, to, w, STEEL, 8);
    }
  });
  const top = rib(0, 0.95, 0.56), u = bearing(DOME.arch + 90, 1), n = 10;
  const arch = (i: number): V => { const t = i / n * Math.PI, s = Math.cos(t), z = Math.sin(t); const out = 1.12 - 0.16 * z; return [...bearing(DOME.arch, out).map((v, k) => v + u[k] * 0.62 * s), z * top[2] - 0.03] as V; };
  for (let i = 0; i < n; i++) b.bar(arch(i), arch(i + 1), w, STEEL, 8);
  b.bar(arch(n / 2), rib(0, ...DOME.rings[1]), w, STEEL, 8);
}

function bench(b: IconSoup): void { // seat to +y
  for (const x of [-0.7, 0.7]) { b.box(x - 0.04, -0.2, 0, x + 0.04, 0.22, 0.42, '#39423f'); b.bar([x, -0.2, 0.4], [x, -0.33, 0.86], 0.06, '#39423f'); }
  for (const y of [-0.15, 0, 0.15]) b.box(-0.9, y - 0.06, 0.42, 0.9, y + 0.06, 0.47, '#a9805a');
  for (const z of [0.6, 0.76]) b.box(-0.9, -0.31, z, 0.9, -0.27, z + 0.12, '#a9805a');
}
function bin(b: IconSoup): void {
  b.box(-0.3, -0.24, 0, 0.3, 0.24, 0.82, '#3c4c4c'); b.box(-0.24, 0.2, 0.56, 0.24, 0.25, 0.76, '#1b2323');
  for (let k = 0; k < 6; k++) { const t0 = k / 6 * Math.PI, t1 = (k + 1) / 6 * Math.PI, p = (t: number, y: number): V => [-Math.cos(t) * 0.31, y, 0.82 + Math.sin(t) * 0.14]; b.quad(p(t1, -0.25), p(t0, -0.25), p(t0, 0.25), p(t1, 0.25), '#5b7072'); b.tri([0, 0.25, 0.82], p(t1, 0.25), p(t0, 0.25), '#4c6062'); b.tri([0, -0.25, 0.82], p(t0, -0.25), p(t1, -0.25), '#4c6062'); }
}
function dogSign(b: IconSoup): void { // face to +y: a white dog on green, struck through in red
  b.bar([0, 0, 0], [0, 0, 2.95], 0.06, '#aab3b6', 6); b.box(-0.22, 0.03, 2.47, 0.22, 0.05, 2.91, '#1f8a5b');
  const q = (x0: number, z0: number, x1: number, z1: number, hex = '#f4f6f3') => b.quad([x1, 0.055, z0], [x0, 0.055, z0], [x0, 0.055, z1], [x1, 0.055, z1], hex);
  q(-0.1, 2.65, 0.1, 2.76); q(0.05, 2.72, 0.16, 2.82); q(-0.14, 2.72, -0.09, 2.83); for (const x of [-0.1, -0.05, 0.03, 0.08]) q(x, 2.55, x + 0.03, 2.66);
  b.quad([0.2, 0.06, 2.49], [0.16, 0.06, 2.49], [-0.2, 0.06, 2.89], [-0.16, 0.06, 2.89], '#d9493c'); b.quad([0.2, 0.06, 2.49], [-0.16, 0.06, 2.89], [-0.2, 0.06, 2.89], [0.16, 0.06, 2.49], '#d9493c');
}

/** The fence as the city's base map surveyed it; at the way in the two panoramas place the gate posts a little further out. */
const SURVEY: [number, number][] = [[-12.2, -2.1], [-13.8, -6.5], [-13.8, -9.8], [-12.8, -12.8], [-10.9, -14.8], [-8.3, -15.6], [-4.3, -15.3], [1.6, -12], [5.4, -10.3], [9, -6.7], [10.7, -4.8], [14.1, -0.2], [14.6, 3.3], [14.3, 6], [14.3, 7.7], [11.9, 11.4], [9.7, 12.7], [7.2, 13], [4, 12.3], [1, 10.9], [-1.9, 8.9], [-5.5, 5.5], [-6.3, 6.2], [-8.2, 4.6]];
export const GATE = { posts: [[-9.07, 3.31], [-11.42, 1.09]] as [number, number][], /** Far ends of the leaves: the first closed, the second ajar, as on 31 July 2025. */ leaves: [[-10.2, 2.24], [-10.17, 1.05]] as [number, number][] };
function fence(b: IconSoup): void { // about the first gate post
  const [o, q] = GATE.posts, at = (p: [number, number]): [number, number] => [p[0] - o[0], p[1] - o[1]];
  barFence(b, [q, ...SURVEY, o].map(at));
  GATE.posts.forEach((p, i) => { const [x, y] = at(p); b.box(x - 0.07, y - 0.07, -0.3, x + 0.07, y + 0.07, 1, '#1d3b33'); barFence(b, [p, GATE.leaves[i]].map(at)); });
}

export const VONDEL_VAN_EYCK: PlayPlace = {
  id: 'vondelpark-van-eyck', name: 'Vondelpark playground (Aldo van Eyck)', kind: 'playground', origin: [52.35937, 4.87133], outline: [...SURVEY, [-7.1, 3.5], [-9.5, 1.3]], pands: [],
  noHedge: [[-13.6, -0.3], [-8.9, -0.3], [-8.9, 4.05], [-13.6, 4.05]], // half the gate
  parts: [
    { id: 'sandpit', foot: SANDPIT.at, build: sandpit },
    { id: 'bars', foot: BARS.at, build: turningBars },
    { id: 'mound', foot: MOUND.at, build: mound },
    { id: 'dome', foot: DOME.at, build: dome },
    { id: 'fence', foot: GATE.posts[0], build: fence },
    ...([[8.18, -0.06], [7.6, -2.3], [6.73, -4.74], [5.77, -6.95], [8.55, 2.17]] as [number, number][]).map((foot, i) => ({ id: `bollard-${i + 1}`, foot, build: (b: IconSoup) => { b.drum(0, 0, -0.1, 0.46, 0.115, '#a7a196', 10); b.drum(0, 0, 0.46, 0.52, 0.08, '#bcb6aa', 10); } })),
    ...([[-4.7, 7.8], [-1.8, 9.4]] as [number, number][]).map((foot, i) => ({ id: `bench-${i + 1}`, foot, yaw: Math.PI + 0.5, build: bench })),
    { id: 'bin-1', foot: [-6.8, 5.2], yaw: 0.75, build: bin }, { id: 'bin-2', foot: [-10.7, -3.6], yaw: 1.4, build: bin },
    { id: 'dog-sign', foot: [-12.2, 0.6], yaw: 0.8, build: dogSign },
  ],
  photos: ['Aerial photo 2026 (PDOK)', 'Panoramas 31 July 2025', 'Panoramas 15 January 2025', 'Panoramas 22 March 2022'],
  unconfirmed: [
    'The side of the climbing mound that faces the pond: its post heights are estimated from the outline, because no photo looks from there.',
    'Chalk drawings and numbers on the mound in July 2025 are left off, as passing graffiti.',
    'A sixth and seventh concrete bollard in the north-east corner: seen, but not placed closely enough.',
  ],
};
