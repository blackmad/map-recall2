import type {Acc, C} from './tier-kit';
import {bar, quad, type Face} from './block-massing-kit';

/**
 * Uniqlo's square logo pair (Kalverstraat 11 and Rokin, panoramas of June 2025): two red lightboxes side by side, the
 * left one in katakana (yu ni / ku ro), the right one UNI / QLO, in white block strokes. Strokes are rectangles
 * [x0, y0, x1, y1] on a unit glyph cell, y up; N's diagonal is the one slanted stroke.
 */
type Stroke = readonly [number, number, number, number];
const W = 0.2;
const BOX: readonly Stroke[] = [[0, 0, W, 1], [1 - W, 0, 1, 1], [W, 0, 1 - W, W], [W, 1 - W, 1 - W, 1]];
const GLYPH = {
  yu: [[0.05, 1 - W, 0.8, 1], [0.8 - W, W, 0.8, 1 - W], [0, 0, 1, W]],
  ni: [[0.12, 0.8 - W, 0.88, 0.8], [0, 0, 1, W]],
  ku: [[0, 0.5, W, 1], [W, 1 - W, 1, 1], [1 - W, 0, 1, 1 - W], [0.3, 0, 1 - W, W]],
  ro: BOX,
  U: [[0, 0, W + 0.05, 1], [0.95 - W, 0, 1, 1], [W + 0.05, 0, 0.95 - W, W]],
  N: [[0, 0, W, 1], [1 - W, 0, 1, 1]],
  I: [[0.38, 0, 0.62, 1]],
  Q: [...BOX, [0.55, -0.12, 0.75, W + 0.16]],
  L: [[0, 0, W + 0.05, 1], [W + 0.05, 0, 0.95, W]],
  O: BOX,
} as const satisfies Record<string, readonly Stroke[]>;
type G = keyof typeof GLYPH;
export const UNIQLO_ROWS: Readonly<Record<'kana' | 'latin', readonly (readonly G[])[]>> = {kana: [['yu', 'ni'], ['ku', 'ro']], latin: [['U', 'N', 'I'], ['Q', 'L', 'O']]};
const PROUD = 0.035;

/** One red square of side `size` centred on (tc, yc), its back on the plane `o`; `bare`: only the strokes (the red is already there). */
export function uniqloSquare(acc: Acc, f: Face, tc: number, yc: number, size: number, o: number, kind: 'kana' | 'latin', bare = false) {
  const front = bare ? o : o + 0.1;
  if (!bare) bar(acc, 'red' as C, f, tc - size / 2, tc + size / 2, yc - size / 2, yc + size / 2, o, front);
  const inner = size * 0.72, gap = size * 0.09, rowH = (inner - gap) / 2, x0 = tc - inner / 2, y0 = yc - inner / 2;
  UNIQLO_ROWS[kind].forEach((row, r) => {
    const w = (inner - gap * (row.length - 1)) / row.length, y = y0 + (1 - r) * (rowH + gap);
    row.forEach((g, i) => {
      const x = x0 + i * (w + gap), P = (u: number, v: number) => f.P(x + u * w, y + v * rowH, front + PROUD);
      for (const [a, b, c, d] of GLYPH[g]) quad(acc, 'white' as C, P(a, b), P(c, b), P(c, d), P(a, d));
      if (g === 'N') quad(acc, 'white' as C, P(1 - W - 0.12, 0), P(1 - W, 0), P(W + 0.12, 1), P(W, 1));
    });
  });
}
/** The pair, centred on `tc`. */
export function uniqloSquares(acc: Acc, f: Face, tc: number, yc: number, size: number, o: number) {
  const s = size / 2 + 0.05;
  uniqloSquare(acc, f, tc - s, yc, size, o, 'kana');
  uniqloSquare(acc, f, tc + s, yc, size, o, 'latin');
}
