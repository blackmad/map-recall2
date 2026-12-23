import type {BuildingTools} from './cultural-builders';
import {poly} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import type {V2} from './canal-gables';

const box = (x0: number, y0: number, x1: number, y1: number): V2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** Heavy square letters in a unit cell; the strokes of one letter never overlap. */
export const BLOCK_LETTERS: Record<string, V2[][]> = {
  T: [box(0, 0.76, 1, 1), box(0.34, 0, 0.66, 0.76)], H: [box(0, 0, 0.32, 1), box(0.68, 0, 1, 1), box(0.32, 0.38, 0.68, 0.62)],
  E: [box(0, 0, 0.34, 1), box(0.34, 0.8, 1, 1), box(0.34, 0.4, 0.84, 0.6), box(0.34, 0, 1, 0.2)], I: [box(0.1, 0, 0.9, 1)],
  M: [box(0, 0, 0.26, 1), box(0.74, 0, 1, 1), [[0.26, 0.55], [0.5, 0.2], [0.74, 0.55], [0.74, 1], [0.5, 0.62], [0.26, 1]]],
  O: [box(0, 0, 0.32, 1), box(0.68, 0, 1, 1), box(0.32, 0, 0.68, 0.2), box(0.32, 0.8, 0.68, 1)], V: [[[0.36, 0], [0.64, 0], [1, 1], [0.68, 1], [0.5, 0.42], [0.32, 1], [0, 1]]],
  S: [box(0, 0.8, 1, 1), box(0, 0.6, 0.32, 0.8), box(0, 0.4, 1, 0.6), box(0.68, 0.2, 1, 0.4), box(0, 0, 1, 0.2)],
  A: [box(0, 0, 0.3, 1), box(0.7, 0, 1, 1), box(0.3, 0.8, 0.7, 1), box(0.3, 0.32, 0.7, 0.52)], R: [box(0, 0, 0.3, 1), box(0.3, 0.8, 1, 1), box(0.72, 0.58, 1, 0.8), box(0.3, 0.4, 1, 0.58), [[0.44, 0.4], [0.68, 0], [1, 0], [0.78, 0.4]]],
  W: [box(0, 0, 0.22, 1), box(0.78, 0, 1, 1), box(0.22, 0, 0.78, 0.2), box(0.4, 0.2, 0.6, 0.72)], Z: [box(0, 0.8, 1, 1), box(0, 0, 1, 0.2), [[0, 0.2], [0.34, 0.2], [1, 0.8], [0.66, 0.8]]],
};
/** A word in block letters from `s` to the right, its foot at `y`: letters `w` wide and `h` high, `d` deep at `out`. */
export function blockWord(b: BuildingTools, F: FR, word: string, s: number, y: number, w: number, h: number, d: number, col: Col, out: number, gap = 0.16) {
  for (const [k, ch] of [...word].entries()) for (const p of BLOCK_LETTERS[ch] ?? []) poly(b, F.f, s + k * w * (1 + gap), y, p.map(([a, c]): V2 => [a * w, c * h]), d, col, out);
}
