/**
 * Lettering bent from iron rod, after the names on the Gunters & Meuser shop (Egelantiersgracht, 1917): each letter is a few lines with curled
 * ends, not a filled shape. Capitals only, and only those a building here needs. A line is a flat ribbon facing the street; `gap` draws it as
 * two rods beside each other, the way the big names there are made.
 */
import type {Col, Front, P2} from './masonry-front-kit';

type Glyph = {w: number; lines: P2[][]};
/** Points of an arc round (cx, cy) from angle a0 to a1 (degrees, counter-clockwise), its radius going from r to r1. */
const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n: number, r1 = r, squeeze = 1): P2[] => Array.from({length: n + 1}, (_, k) => {
  const a = (a0 + (a1 - a0) * k / n) * Math.PI / 180, q = r + (r1 - r) * k / n; return [cx + q * squeeze * Math.cos(a), cy + q * Math.sin(a)];
});
const foot = (t: number): P2[] => [[t - 0.1, 0], [t + 0.1, 0]];
const E: P2[][] = [[[0.17, 0], [0.17, 1]], [[0, 0.88], [0, 1], [0.5, 1], [0.54, 0.86]], [[0.02, 0.46], [0.02, 0.56], [0.42, 0.56], [0.42, 0.46]], [[0, 0.1], [0, 0], [0.5, 0], [0.56, 0.16]]];
const V: P2[] = [[0, 1], [0.1, 0.97], [0.34, 0], [0.58, 1]];

export const IRON_GLYPHS: Record<string, Glyph> = {
  G: {w: 0.86, lines: [[...arc(0.46, 0.5, 0.5, 48, 290, 12, 0.5, 0.92), ...arc(0.46, 0.44, 0.42, 300, 720, 14, 0.1, 0.92)]]},
  U: {w: 0.78, lines: [[[0, 0.9], [0.04, 1], [0.12, 1], [0.16, 0.9], ...arc(0.42, 0.26, 0.26, 180, 360, 7), ...arc(0.56, 0.86, 0.14, 0, 300, 7, 0.05)]]},
  N: {w: 0.78, lines: [[[0, 1], [0.12, 1], [0.12, 0]], [[0.12, 1], [0.64, 0], [0.64, 1]], [[0.54, 1], [0.76, 1]], foot(0.12)]},
  T: {w: 0.78, lines: [[[0, 0.76], [0, 0.88], [0.06, 0.96], [0.7, 0.96], [0.76, 0.88], [0.76, 0.76]], [[0.38, 0.96], [0.38, 0]], foot(0.38)]},
  E: {w: 0.58, lines: E},
  R: {w: 0.74, lines: [[[0.14, 0], [0.14, 1]], [[0, 0.88], [0, 1], ...arc(0.36, 0.72, 0.28, 90, -90, 7), [0, 0.44], [0, 0.36]], [[0.36, 0.44], [0.54, 0.06], [0.64, 0], [0.74, 0.08]], foot(0.14)]},
  O: {w: 0.7, lines: [arc(0.35, 0.5, 0.5, 90, 450, 14, 0.5, 0.7)]},
  1: {w: 0.24, lines: [[[0, 0.8], [0.14, 1], [0.14, 0]]]},
  7: {w: 0.5, lines: [[[0, 0.84], [0.02, 1], [0.5, 1], [0.2, 0]]]},
  9: {w: 0.52, lines: [[...arc(0.26, 0.7, 0.28, -10, 350, 10, 0.28, 0.85), [0.46, 0.3], [0.3, 0.02], [0.1, 0.04]]]},
  S: {w: 0.62, lines: [[...arc(0.44, 0.86, 0.06, 200, 380, 4), ...arc(0.36, 0.79, 0.2, 40, 250, 8), ...arc(0.32, 0.31, 0.31, 70, -450, 17, 0.06)]]},
  '&': {w: 0.8, lines: [[[0.78, 0], [0.2, 0.68], ...arc(0.36, 0.82, 0.17, 190, -60, 8), [0.2, 0.48], ...arc(0.3, 0.26, 0.26, 120, 330, 8), [0.68, 0.34], [0.7, 0.48], [0.8, 0.48]]]},
  M: {w: 0.98, lines: [[[0, 0.9], [0.04, 1], [0.14, 1], [0.14, 0]], [[0.14, 1], [0.48, 0.24], [0.84, 1], [0.84, 0]], [[0.84, 1], [0.96, 1]], foot(0.14), foot(0.84)]},
  H: {w: 0.76, lines: [[[0.1, 0], [0.1, 1]], [[0.66, 0], [0.66, 1]], [[0.1, 0.6], [0.3, 0.6], [0.38, 0.52], [0.46, 0.6], [0.66, 0.6]], foot(0.1), foot(0.66), [[0, 1], [0.2, 1]], [[0.56, 1], [0.76, 1]]]},
  A: {w: 0.76, lines: [[[0.02, 0], [0.32, 1], [0.44, 1], [0.74, 0]], [[0.14, 0.38], [0.32, 0.38], [0.38, 0.3], [0.44, 0.38], [0.62, 0.38]]]},
  D: {w: 0.72, lines: [[[0, 1], ...arc(0.22, 0.5, 0.5, 90, -90, 10, 0.5, 0.94), [0, 0]], [[0.12, 0], [0.12, 1]]]},
  L: {w: 0.54, lines: [[[0.12, 1], [0.12, 0], [0.48, 0], [0.54, 0.16]], [[0, 1], [0.24, 1]]]},
  I: {w: 0.24, lines: [[[0.12, 0], [0.12, 1]], [[0, 1], [0.24, 1]], foot(0.12), [[0.02, 0.6], [0.22, 0.6]]]},
  J: {w: 0.42, lines: [[[0.32, 1], ...arc(0.18, 0.16, 0.14, 0, -200, 6)], [[0.16, 1], [0.42, 1]], [[0.22, 0.6], [0.42, 0.6]]]},
  Z: {w: 0.62, lines: [[[0.02, 0.84], [0.06, 1], [0.56, 1], [0.04, 0], [0.54, 0], [0.6, 0.16]], [[0.14, 0.5], [0.46, 0.5]]]},
  W: {w: 0.98, lines: [V, V.map(([t, y]) => [t + 0.38, y] as P2)]},
};
const SPACE = 0.42, APART = 0.13;

/** The line `p` moved `by` to its left, corners mitred. */
function beside(p: P2[], by: number): P2[] {
  const n = p.slice(1).map((q, i): P2 => { const l = Math.hypot(q[0] - p[i][0], q[1] - p[i][1]); return [-(q[1] - p[i][1]) / l, (q[0] - p[i][0]) / l]; });
  return p.map(([t, y], i) => {
    const a = n[Math.max(0, i - 1)], b = n[Math.min(n.length - 1, i)], m: P2 = [a[0] + b[0], a[1] + b[1]], d = Math.max(0.5, (m[0] * m[0] + m[1] * m[1]) / 2);
    return [t + m[0] * by / d, y + m[1] * by / d];
  });
}

/** `text` from t0 to t1 with its feet at `y`, `h` high, standing `o` out of the wall. */
export function ironWord(f: Front, text: string, t0: number, t1: number, y: number, h: number, o: number, c: Col, rod = 0.03, gap = 0) {
  const glyphs = [...text].map(ch => ch === ' ' ? null : IRON_GLYPHS[ch] ?? (() => { throw new Error(`iron-letters: no letter ${ch}`); })());
  const widths = glyphs.map(g => g ? g.w + APART : SPACE), total = widths.reduce((s, w) => s + w, 0) - APART, k = (t1 - t0) / total, v: [number, number, number][] = [];
  let at = 0;
  for (const [i, g] of glyphs.entries()) {
    for (const line of g?.lines ?? []) {
      const p = line.map(([u, w]) => [t0 + (at + u) * k, y + w * h] as P2);
      for (const [lo, hi] of gap ? [[-gap / 2 - rod, -gap / 2], [gap / 2, gap / 2 + rod]] : [[-rod / 2, rod / 2]]) {
        const a = beside(p, lo), b = beside(p, hi);
        for (let j = 0; j + 1 < p.length; j++) { const q = [a[j], a[j + 1], b[j + 1], b[j]].map(([t, w]) => [t, w, o] as [number, number, number]); v.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
      }
    }
    at += widths[i];
  }
  f.tris(v, c);
}
