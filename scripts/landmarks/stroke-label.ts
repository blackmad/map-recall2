/**
 * Names on a front, drawn as thin stroke capitals: flat strips standing `o` off the wall of a masonry-front-kit Front.
 * For short names in single letters (the Scheepvaarthuis front); shop fascias with set type have their own component.
 */
import type {Col, Front, P2} from './masonry-front-kit';

/** Capitals as strokes on a unit cell (x from the left, y from the foot). */
const STROKES: Record<string, P2[][]> = {
  A: [[[0, 0], [0.5, 1], [1, 0]], [[0.2, 0.35], [0.8, 0.35]]], C: [[[1, 0.85], [0.75, 1], [0.25, 1], [0, 0.75], [0, 0.25], [0.25, 0], [0.75, 0], [1, 0.15]]],
  E: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.5], [0.8, 0.5]]], H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]], I: [[[0.5, 0], [0.5, 1]]],
  L: [[[0, 1], [0, 0], [1, 0]]], M: [[[0, 0], [0, 1], [0.5, 0.35], [1, 1], [1, 0]]], O: [[[0.25, 0], [0, 0.25], [0, 0.75], [0.25, 1], [0.75, 1], [1, 0.75], [1, 0.25], [0.75, 0], [0.25, 0]]],
  P: [[[0, 0], [0, 1], [0.8, 1], [1, 0.8], [0.8, 0.48], [0, 0.48]]], R: [[[0, 0], [0, 1], [0.8, 1], [1, 0.8], [0.8, 0.48], [0, 0.48]], [[0.5, 0.48], [1, 0]]],
  S: [[[1, 0.85], [0.75, 1], [0.2, 1], [0, 0.75], [0.2, 0.52], [0.8, 0.48], [1, 0.25], [0.8, 0], [0.25, 0], [0, 0.15]]], T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]],
  U: [[[0, 1], [0, 0.25], [0.25, 0], [0.75, 0], [1, 0.25], [1, 1]]], V: [[[0, 1], [0.5, 0], [1, 1]]],
};

/** One capital in the cell from (t, y) up to (t + w, y + h), its strokes 2·`half` wide. */
export function strokeLetter(f: Front, ch: string, t: number, y: number, w: number, h: number, o: number, c: Col, half = h * 0.07) {
  const line = STROKES[ch]; if (!line) throw new Error(`stroke-label: no capital ${ch}`);
  for (const l of line) for (let i = 1; i < l.length; i++) {
    const [p, q] = [l[i - 1], l[i]].map(([u, v]) => [t + u * w, y + v * h]), L = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / L * half, dy = (q[1] - p[1]) / L * half;
    f.face([[p[0] - dx + dy, p[1] - dy - dx], [q[0] + dx + dy, q[1] + dy - dx], [q[0] + dx - dy, q[1] + dy + dx], [p[0] - dx - dy, p[1] - dy + dx]], [], o, c);
  }
}
/** A word from t0 to t1 with its feet on y. */
export function strokeWord(f: Front, text: string, t0: number, t1: number, y: number, h: number, o: number, c: Col) {
  const adv = (t1 - t0) / text.length; [...text].forEach((ch, i) => strokeLetter(f, ch, t0 + i * adv, y, adv * 0.74, h, o, c));
}
