/**
 * Lean pieces for long, richly moulded brick and stone fronts (Amstel Hotel, Conservatorium): courses, uprights, cornice blocks and arch
 * bands that draw only the sides a rider can see, so that a building with two hundred framed windows stays inside the model budget.
 */
import {type Front, type Col, type Hole, type P2} from './masonry-front-kit';

type P3 = [number, number, number];

/** A course seen from the street: its front and underside, its top where a rider can look down on it, and its ends when asked for. */
export function strip(f: Front, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: Col, ends = false) {
  f.quad([t0, y0, o1], [t1, y0, o1], [t1, y1, o1], [t0, y1, o1], c); f.quad([t0, y0, o0], [t1, y0, o0], [t1, y0, o1], [t0, y0, o1], c); if (y1 < 5) f.quad([t0, y1, o1], [t1, y1, o1], [t1, y1, o0], [t0, y1, o0], c);
  const long = t1 - t0 > 13.5; // a long course is closed at the back as well: the model check wants no wide open sheets
  if (long) { f.quad([t1, y0, o0], [t0, y0, o0], [t0, y1, o0], [t1, y1, o0], c); if (y1 >= 5) f.quad([t0, y1, o1], [t1, y1, o1], [t1, y1, o0], [t0, y1, o0], c); }
  if (ends || long) { f.quad([t1, y0, o1], [t1, y0, o0], [t1, y1, o0], [t1, y1, o1], c); f.quad([t0, y0, o0], [t0, y0, o1], [t0, y1, o1], [t0, y1, o0], c); }
}
/** Blocks under a cornice: front, underside and sides (their tops are in the moulding). */
export function blocks(f: Front, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, pitch: number, c: Col) {
  const n = Math.max(1, Math.round((t1 - t0) / pitch)), p = (t1 - t0) / n;
  for (let k = 0; k < n; k++) { const a = t0 + p * (k + 0.27), e = t0 + p * (k + 0.73); f.quad([a, y0, o1], [e, y0, o1], [e, y1, o1], [a, y1, o1], c); f.quad([a, y0, o0], [e, y0, o0], [e, y0, o1], [a, y0, o1], c); f.quad([e, y0, o1], [e, y0, o0], [e, y1, o0], [e, y1, o1], c); f.quad([a, y0, o0], [a, y0, o1], [a, y1, o1], [a, y1, o0], c); }
}
/** An upright: its front and two sides. */
export function post(f: Front, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: Col) {
  f.quad([t0, y0, o1], [t1, y0, o1], [t1, y1, o1], [t0, y1, o1], c); f.quad([t1, y0, o1], [t1, y0, o0], [t1, y1, o0], [t1, y1, o1], c); f.quad([t0, y0, o0], [t0, y0, o1], [t0, y1, o1], [t0, y1, o0], c);
}
/** The stone band round an arched opening, in six pieces: its jambs, its curve and the outer edge. */
export function archBand(f: Front, h: Hole, w: number, out: number, STONE: Col = 'stone') {
  const r = h.w / 2, cy = h.y1 - r, N = 6, p = (q: number, d: number): P2 => [h.t + d * Math.cos(q), cy + d * Math.sin(q)], qs = Array.from({length: N + 1}, (_, k) => Math.PI * k / N);
  const inner: P2[] = [[h.t + r, h.y0], ...qs.map(q => p(q, r)), [h.t - r, h.y0]], outer: P2[] = [[h.t + r + w, h.y0], ...qs.map(q => p(q, r + w)), [h.t - r - w, h.y0]];
  for (let i = 0; i + 1 < inner.length; i++) { const [a, b, c, d] = [inner[i], outer[i], outer[i + 1], inner[i + 1]]; f.quad([...a, out], [...b, out], [...c, out], [...d, out], STONE); f.quad([...b, 0], [...c, 0], [...c, out], [...b, out], STONE); }
}
