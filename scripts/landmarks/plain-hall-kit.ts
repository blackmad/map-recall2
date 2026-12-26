import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deepFoot, turned} from './flat-block-kit';
import {deck, outline, rect, solidBox, type Col, type Front, type Glazing, type Hole, type P2} from './masonry-front-kit';

export type P3 = [number, number, number];

/**
 * What plain halls and small churches need on top of masonry-front-kit: walls named by two ground points in the building's own axes, openings cut
 * with their reveals, thick sloping sheets and tent roofs. `origin` is a point in the national grid, `bearing` the direction of the v axis.
 */
export function hallKit(tools: BuildingTools, anchorRD: readonly number[], origin: P2, bearing: number, brick: Col) {
  const {b, at, wall} = turned(deepFoot(tools), anchorRD as P2, origin, bearing);
  const tri = (p: P3[], c: Col) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p.flatMap(([u, v, y]) => { const a = at(u, v); return [a[0], y, a[1]]; }), 3)); g.computeVertexNormals(); b.add(g, c); };
  /** Face `edge` with holes cut in it, their reveals `depth` deep. */
  const cut = (f: Front, edge: P2[], holes: Hole[] = [], c: Col = brick, depth = 0.2) => { f.face(edge, holes.map(h => outline(h)), 0, c); holes.forEach(h => f.rim(outline(h), -depth, 0, c, true)); };
  const pane = (f: Front, h: Hole, g: Glazing) => f.glaze(h, {depth: 0.14, bar: 0.06, rail: true, ...g});
  /** Roof plane over a ground outline, 6 cm thick. `keep` lists the edges (by index of their first corner) that need a closing strip; a shared ridge or valley needs none. */
  const sheet = (r: P2[], y: (u: number, v: number) => number, c: Col, keep: number[] = r.map((_, i) => i), thick = 0.06) => {
    const v2 = r.map(p => new T.Vector2(...p)), ccw = T.ShapeUtils.area(v2) > 0, up = ([u, v]: P2): P3 => [u, v, y(u, v)], low = ([u, v]: P2): P3 => [u, v, y(u, v) - thick];
    for (const k of T.ShapeUtils.triangulateShape(v2, [])) { const [i, j, l] = k.map(n => r[n]), left = (j[0] - i[0]) * (l[1] - i[1]) - (j[1] - i[1]) * (l[0] - i[0]) > 0, [p, q] = left ? [j, l] : [l, j]; tri([i, p, q].map(up), c); tri([i, q, p].map(low), c); }
    for (const k of keep) { const e = [r[k], r[(k + 1) % r.length]], [i, j] = ccw ? e : [e[1], e[0]]; tri([low(i), low(j), up(j)], c); tri([low(i), up(j), up(i)], c); }
  };
  /** Pyramid, closed below, over a convex ground outline (anticlockwise seen from above, u to the right and v up) that rises from `eave` to one point. */
  const tent = (r: P2[], eave: number, [u, v, y]: P3, c: Col) => { r.forEach((p, i) => tri([[...p, eave], [...r[(i + 1) % r.length], eave], [u, v, y]], c)); for (let i = 1; i < r.length - 1; i++) tri([[...r[0], eave], [...r[i + 1], eave], [...r[i], eave]], c); };
  /** Flat roof with a boarded edge of `high` metres round it, over an outline taken anticlockwise. */
  const flat = (r: P2[], top: number, high: number, edge: Col, roof: Col, skip: number[] = [], out = 0.1) => {
    r.forEach((p, i) => { if (skip.includes(i)) return; const f = wall(p, r[(i + 1) % r.length]); solidBox(f, -out + 0.01, f.len + out - 0.01, top - high, top, -0.25, out, edge); }); deck(b, r.map(p => at(...p)), top - 0.07, roof);
  };
  const plain = (p: P2, q: P2, y0: number, y1: number, c: Col = brick) => { const f = wall(p, q); f.wall(rect(0, f.len, y0, y1), [], c); return f; };
  return {b, at, wall, tri, cut, pane, sheet, tent, flat, plain};
}
