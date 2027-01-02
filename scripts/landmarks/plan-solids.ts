/**
 * Solids over an outline that is not square: a house between party walls that run a degree or two apart. An outline is a list of ground
 * points [x east, z south] in the order a viewer walks it from the left end of the front, along the front and then to the back, so a
 * `Front` from each point to the next one looks outward.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, type Col, type P2} from './masonry-front-kit';

type P3 = [number, number, number];
const raw = (b: BuildingTools, v: P3[], c: Col) => new Front(b, [0, 0], [1, 0]).tris(v, c);

/** The outline with edge i moved `by[i]` metres outward. */
export function grow(ring: readonly P2[], by: readonly number[]): P2[] {
  const n = ring.length, lines = ring.map((p, i) => {
    const q = ring[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]), t: P2 = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    return {p: [p[0] - t[1] * by[i], p[1] + t[0] * by[i]] as P2, t};
  });
  return ring.map((_, i) => {
    const a = lines[(i + n - 1) % n], c = lines[i], k = a.t[0] * c.t[1] - a.t[1] * c.t[0];
    if (Math.abs(k) < 1e-6) return c.p;
    const s = ((c.p[0] - a.p[0]) * c.t[1] - (c.p[1] - a.p[1]) * c.t[0]) / k;
    return [a.p[0] + a.t[0] * s, a.p[1] + a.t[1] * s];
  });
}

/** A level sheet over the outline at height y, looking up or down, with holes. */
export function sheet(b: BuildingTools, ring: readonly P2[], y: number, c: Col, {down = false, holes = [] as P2[][]} = {}) {
  const v = (r: readonly P2[]) => r.map(([x, z]) => new T.Vector2(x, z)), all = [...ring, ...holes.flat()];
  raw(b, T.ShapeUtils.triangulateShape(v(ring), holes.map(v)).flatMap(([i, j, k]) => {
    const [p, q, r] = [all[i], all[j], all[k]], up = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) < 0;
    return ((up !== down ? [p, q, r] : [p, r, q]) as P2[]).map(([x, z]): P3 => [x, y, z]);
  }), c);
}

/** An upright block over the outline, closed all round. */
export function block(b: BuildingTools, ring: readonly P2[], y0: number, y1: number, c: Col) {
  ring.forEach((p, i) => { const f = new Front(b, p, ring[(i + 1) % ring.length]); f.patch(0, f.len, y0, y1, 0, c); });
  sheet(b, ring, y1, c); sheet(b, ring, y0, c, {down: true});
}

/** A hipped roof over four corners. The ridge runs from the middle of edge 0 to the middle of edge 2, starting `run` metres in from each.
 * Returns the two ends of the ridge. */
export function hipped(b: BuildingTools, quad: readonly P2[], y0: number, y1: number, run: readonly [number, number], c: Col): [P2, P2] {
  const mid = (p: P2, q: P2): P2 => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], [a, e, g, h] = quad, m = mid(a, e), n = mid(g, h);
  const l = Math.hypot(n[0] - m[0], n[1] - m[1]), at = (s: number): P2 => [m[0] + (n[0] - m[0]) * s / l, m[1] + (n[1] - m[1]) * s / l], r = at(run[0]), s = at(l - run[1]);
  const lo = (p: P2): P3 => [p[0], y0, p[1]], hi = (p: P2): P3 => [p[0], y1, p[1]];
  raw(b, [lo(a), lo(e), hi(r), lo(g), lo(h), hi(s), lo(e), lo(g), hi(s), lo(e), hi(s), hi(r), lo(h), lo(a), hi(r), lo(h), hi(r), hi(s)], c);
  return [r, s];
}
