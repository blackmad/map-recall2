import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import type {Col} from './modern-front-kit';
import {put, type Pt} from './monument-front-kit';

type Frame = {origin: Pt; tangent: Pt; n: Pt};
/** Capitals as strokes in a 1 by 1 box, for large solid letters on a wall or cornice. */
const STROKES: Record<string, Pt[][]> = {
  D: [[[0, 0], [0, 1], [0.55, 1], [0.92, 0.75], [0.92, 0.25], [0.55, 0], [0, 0]]], E: [[[0.85, 0], [0, 0], [0, 1], [0.85, 1]], [[0, 0.5], [0.75, 0.5]]], F: [[[0, 0], [0, 1], [0.85, 1]], [[0, 0.5], [0.75, 0.5]]],
  B: [[[0, 0], [0, 1], [0.6, 1], [0.82, 0.76], [0.6, 0.53], [0, 0.53]], [[0.6, 0.53], [0.92, 0.27], [0.65, 0], [0, 0]]], I: [[[0, 0], [0, 1]]], J: [[[0.5, 1], [0.5, 0.25], [0.3, 0], [0, 0.05]]],
  N: [[[0, 0], [0, 1], [0.85, 0], [0.85, 1]]], K: [[[0, 0], [0, 1]], [[0.85, 1], [0.05, 0.45]], [[0.3, 0.62], [0.9, 0]]], O: [[[0.3, 0], [0, 0.3], [0, 0.7], [0.3, 1], [0.65, 1], [0.95, 0.7], [0.95, 0.3], [0.65, 0], [0.3, 0]]],
  M: [[[0, 0], [0, 1], [0.45, 0.35], [0.9, 1], [0.9, 0]]],
  L: [[[0, 1], [0, 0], [0.8, 0]]], T: [[[0, 1], [0.9, 1]], [[0.45, 1], [0.45, 0]]], U: [[[0, 1], [0, 0.25], [0.25, 0], [0.65, 0], [0.9, 0.25], [0.9, 1]]], A: [[[0, 0], [0.45, 1], [0.9, 0]], [[0.2, 0.33], [0.7, 0.33]]],
  R: [[[0, 0], [0, 1], [0.6, 1], [0.86, 0.75], [0.6, 0.47], [0, 0.47]], [[0.45, 0.47], [0.9, 0]]],
};
const WIDTH: Record<string, number> = {I: 0.5, J: 0.88, ' ': 0.3};
/** `width` metres of `text` centred at t with its foot at y, strokes `px` wide. */
export function lettering(b: BuildingTools, f: Frame, text: string, t: number, y: number, width: number, h: number, out: number, colour: Col, px = 0.22) {
  const adv = (c: string) => WIDTH[c] ?? 1.28, sum = [...text].reduce((n, c) => n + adv(c), -0.33), k = width / sum; let u = t - width / 2;
  for (const c of text) {
    for (const line of STROKES[c] ?? []) for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]], dx = (q[0] - p[0]) * k, dy = (q[1] - p[1]) * h;
      put(b, f, new T.BoxGeometry(Math.hypot(dx, dy) + px * 0.9, px, 0.16).rotateZ(Math.atan2(dy, dx)), u + (p[0] + q[0]) / 2 * k, y + (p[1] + q[1]) / 2 * h, out + 0.002 * i, colour);
    }
    u += adv(c) * k;
  }
}
