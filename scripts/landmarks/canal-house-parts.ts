import {outline, opening, rect, solidBox, type Col, type Front, type Hole, type P2} from './masonry-front-kit';

/** Small parts that single canal houses share: gables standing over their roof, copings, wall anchors, French railings. Colours come from the caller. */
export const arched = (a: number, z: number, y0: number, y1: number, rise: number): Hole => ({t: (a + z) / 2, w: z - a, y0, y1, rise, seg: 6});
export const span = (a: number, z: number, y0: number, y1: number): Hole => opening(a, z, y0, y1);

export const anchor = (f: Front, t: number, y: number, c: Col, high = 0.6) => solidBox(f, t - 0.025, t + 0.025, y, y + high, 0.005, 0.05, c);

/** A coping along an open line, `w` wide, inside the line. */
export function coping(f: Front, line: P2[], w: number, out: number, c: Col) {
  for (let i = 0; i + 1 < line.length; i++) { const [p, q] = [line[i], line[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n: P2 = [(q[1] - p[1]) / l * w, -(q[0] - p[0]) / l * w]; f.prism([[p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]], q, p], -0.32, out, c); }
}

/** The back of a gable that stands up over its roof, from `y0` up to the line (left to right). */
export function gableBack(f: Front, line: P2[], y0: number, c: Col) { const g = f.sub([f.len, -0.3], [0, -0.3]); g.face([[0, y0], [f.len, y0], ...line.map(([t, y]): P2 => [f.len - t, y])], [], 0, c); }

/** A low iron railing before a pair of glass doors. */
export function railing(f: Front, h: Hole, high: number, c: Col, bars: number) {
  const a = h.t - h.w / 2 - 0.03, z = h.t + h.w / 2 + 0.03; for (const y of [h.y0 + 0.05, h.y0 + high]) solidBox(f, a, z, y, y + 0.03, 0.035, 0.065, c);
  for (let i = 0; i <= bars; i++) { const t = a + (z - a - 0.024) * i / bars; solidBox(f, t, t + 0.024, h.y0 + 0.07, h.y0 + high + 0.01, 0.035, 0.065, c); }
}

/** A panelled door leaf standing back in its opening. */
export function doorLeaf(f: Front, h: Hole, depth: number, c: Col, panel: Col) { f.face(outline(h), [], -depth, c); f.slab(rect(h.t - h.w / 2 + 0.12, h.t + h.w / 2 - 0.12, h.y0 + 0.15, h.y0 + (h.y1 - h.y0) * 0.42), -depth, -depth + 0.03, panel); }
