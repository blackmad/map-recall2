// The play spot by the wooden house on the Zeeburgerdijk: a green rubber square with a climbing net in a frame of round
// logs and, behind it, one swing between two pairs of crossed logs.
//
// How it was read (+x east, +y north): log ends, rope ends and the edge of the rubber, in one fit over four panoramas of
// 26 September 2025 from four sides (mean error 0.16 degrees, about 2 cm at the frame); the far edge of the rubber from the
// 2025 and 2026 aerial photos.
import type { IconSoup, V } from '../streetIcons/soup';
import type { PlayPlace } from './types';

const LOG = '#c3bcae', LOG_PALE = '#d3ccbd', LOG_OLD = '#b0a899', ROPE = '#2b3431', RUBBER = '#4f8f69', KERB = '#cfcbbd', CHAIN = '#b4bec3';
/** Thickness, colour, foot and head of each log. */
export const LOGS: Record<'net' | 'swing', [number, string, V, V][]> = {
  net: [
    [0.14, LOG, [0.08, -2.02, 0], [0.05, -2, 2.2]], [0.15, LOG_PALE, [3.17, -2.07, 0], [3.07, -2, 2.2]],
    [0.13, LOG_OLD, [-0.15, -1.62, 0], [-0.05, -2.08, 1.38]], [0.12, LOG, [0.22, -2.3, 0], [0.17, -2.05, 0.9]],
    [0.13, LOG_PALE, [3.45, -2.64, 0], [3.26, -2.06, 1.3]], [0.13, LOG_OLD, [3.12, -1.72, 0], [3, -2, 1.02]],
    [0.16, LOG_PALE, [-0.1, -2.14, 2.03], [3.24, -2.14, 2.02]],
  ],
  swing: [
    [0.15, LOG, [1.77, 2.72, 0], [0.66, 2.32, 2.84]], [0.15, LOG_PALE, [0.12, 2.66, 0], [1.22, 2.26, 2.78]],
    [0.15, LOG_PALE, [1.65, 0.41, 0], [0.62, 0.82, 2.8]], [0.15, LOG, [0.17, 0.41, 0], [1.18, 0.9, 2.76]],
    [0.13, LOG_OLD, [0.95, 2.5, 2.42], [0.91, 0.58, 2.44]],
  ],
};
/** The climbing net: ten ropes up and six across, 3 of the 10 pinned to the ground with the two outer ones. */
export const NET = { west: 0.4, east: 2.68, y: -2.03, top: 1.97, ups: 10, rows: [0.24, 0.5, 0.75, 1.01, 1.26, 1.52], pinned: [0, 3, 6, 9] };

function log(b: IconSoup, [w, hex, a, c]: [number, string, V, V]): void {
  const under = (p: V, q: V): V => p[2] > 0 ? p : [p[0] - (q[0] - p[0]) * 0.06, p[1] - (q[1] - p[1]) * 0.06, -0.12];
  b.bar(under(a, c), c, w, hex, 10, w * 0.93);
}
function netFrame(b: IconSoup): void {
  for (const l of LOGS.net) log(b, l);
  const { west, east, y, top, ups, rows, pinned } = NET, x = (k: number): number => west + (east - west) * k / (ups - 1);
  for (let k = 0; k < ups; k++) b.bar([x(k), y, pinned.includes(k) ? -0.05 : rows[0]], [x(k), y - 0.05, top], 0.022, ROPE, 5);
  for (const z of rows) for (let k = 0; k + 1 < ups; k++) {
    b.bar([x(k), y, z], [x(k + 1), y, z], 0.022, ROPE, 5); b.blob([x(k), y, z], [0.026, 0.026, 0.026], ROPE, 5);
  }
  for (const z of rows) b.blob([x(ups - 1), y, z], [0.026, 0.026, 0.026], ROPE, 5);
}
function swing(b: IconSoup): void {
  for (const l of LOGS.swing) log(b, l);
  for (const y of [1.3, 1.74]) for (let i = 0; i < 24; i++) { // links, turned a quarter each
    const at = (t: number): V => [0.93 + 0.04 * (1 - t), y, 0.36 + (2.36 - 0.36) * t], w = i % 2 ? 0.012 : 0.02;
    b.bar(at(i / 24), at((i + 1) / 24), w, CHAIN, 4);
  }
  b.box(0.87, 1.28, 0.33, 1.07, 1.76, 0.37, '#2f3436');
}
const EDGE: [number, number][] = [[-3.72, -4.48], [5.05, -4.52], [5.0, 3.36], [-3.65, 3.4]];
function rubber(b: IconSoup): void {
  const inset = (d: number): [number, number][] => EDGE.map(([x, y], i) => [x + (i === 0 || i === 3 ? d : -d), y + (i < 2 ? d : -d)]);
  const slab = (p: [number, number][], z: number, hex: string): void => {
    const v = (i: number, h: number): V => [p[i % 4][0], p[i % 4][1], h];
    b.quad(v(0, z), v(1, z), v(2, z), v(3, z), hex);
    for (let i = 0; i < 4; i++) b.quad(v(i, -0.25), v(i + 1, -0.25), v(i + 1, z), v(i, z), hex);
  };
  slab(EDGE, 0.05, KERB); slab(inset(0.07), 0.06, RUBBER);
}

export const ZEEBURGERDIJK_NET: PlayPlace = {
  id: 'zeeburgerdijk-net', name: 'Zeeburgerdijk climbing net and swing', kind: 'playground', origin: [52.36632, 4.95187], outline: EDGE, pands: [],
  parts: [{ id: 'rubber', foot: [0, 0], build: rubber }, { id: 'net', foot: [0, 0], build: netFrame }, { id: 'swing', foot: [0, 0], build: swing }],
  photos: ['Aerial photo 2026 (PDOK)', 'Panoramas 26 September 2025', 'Aerial photo 2025 (PDOK)'],
  unconfirmed: ['The east edge of the rubber, under branches in every photo, is placed to about 30 cm.'],
};
