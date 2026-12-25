import type {BuildingTools} from './cultural-builders';
import {planFrame, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';
import {ledgeStrip, poly, slab} from './nearbar-kit';

/**
 * Parts for old town houses on a (east, north) plan frame: boxes off a wall, iron balconies, arched windows. Used by overtoom-120 and
 * bilderdijkstraat-37.
 */
const {fr, capUp, capDown} = planFrame([0, 0], [1, 0], [0, -1]);
/** The plan point at `t` along the wall, `o` off it. */
export const at = (F: FR, t: number, o: number): P2 => [F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * o, -(F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * o)];
/** A box before (or behind) the wall: from t0 to t1, from o0 to o1 off it. */
export function box(b: BuildingTools, F: FR, t0: number, t1: number, o0: number, o1: number, y0: number, y1: number, c: Col, top: Col = c, under: Col = c) {
  const p = [at(F, t0, o1), at(F, t1, o1), at(F, t1, o0), at(F, t0, o0)];
  p.forEach((q, i) => wall(b, fr(q, p[(i + 1) % 4]), y0, y1, c)); capUp(b, p, y1, top); capDown(b, p, y0, under);
}

/** An iron balcony on two stone brackets, or on a thin iron floor (`iron`). */
export function ironBalcony(b: BuildingTools, F: FR, t: number, y: number, w = 1.9, iron = false) {
  box(b, F, t - w / 2, t + w / 2, 0, 0.75, y - (iron ? 0.09 : 0.16), y, iron ? 'slate' : 'stone'); if (!iron) for (const s of [-1, 1]) slab(b, F.f, t + s * (w / 2 - 0.2), y - 0.7, 0.16, 0.54, 0.4, 'stone');
  const R = sub(F, t - w / 2, w, 0.7), n = 12; for (const r of [0.08, 0.5, 0.88]) ledgeStrip(b, R.f, w / 2, y + r, w, 0.035, 0.035, 'slate'); for (let k = 0; k <= n; k++) ledgeStrip(b, R.f, 0.02 + (w - 0.04) * k / n, y + 0.02, 0.025, 0.88, 0.025, 'slate');
  for (const s of [-1, 1]) for (const r of [0.08, 0.88]) slab(b, F.f, t + s * (w / 2 - 0.02), y + r, 0.035, 0.035, 0.7, 'slate');
}
/** A round-headed window, `h` high to the crown: glass behind the wall, brick spandrels, white bars. The wall must go on over the crown. */
export function archedWindow(b: BuildingTools, F: Face, t: number, y: number, w: number, h: number, brick: Col, depth = 0.17) {
  const r = w / 2, spring = y + h - r, arc = Array.from({length: 13}, (_, i): [number, number] => [r * Math.cos(Math.PI * i / 12), r * Math.sin(Math.PI * i / 12)]);
  F.holes.push({t0: t - r, t1: t + r, y0: y, y1: y + h + 0.02, depth, back: 'glass'});
  for (const s of [1, -1]) poly(b, F.f, t, spring, ([[r, r + 0.02], [r, 0], ...arc.slice(1, 7), [0, r + 0.02]] as [number, number][]).map(p => [p[0] * s, p[1]]), 0.13, brick, -0.13);
  const inner = arc.map(([x, z]): [number, number] => [x * (r - 0.09) / r, z * (r - 0.09) / r]);
  poly(b, F.f, t, spring, [...arc, ...inner.reverse()], 0.07, 'stone', -0.12);
  for (const s of [-1, 1]) ledgeStrip(b, F.f, t + s * (r - 0.045), y + 0.1, 0.09, h - r - 0.1, 0.07, 'stone', -0.12);
  ledgeStrip(b, F.f, t, y, w, 0.1, 0.07, 'stone', -0.12); ledgeStrip(b, F.f, t, spring - 0.05, w - 0.18, 0.1, 0.07, 'stone', -0.12); ledgeStrip(b, F.f, t, y + 0.1, 0.08, h - 0.2, 0.07, 'stone', -0.12);
}
