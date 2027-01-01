/**
 * Pieces shared by landmarks whose street fronts are drawn by hand before a 3DBAG shell: a front as a closed slab, the shell set back
 * behind it, solid lettering, and boxes closed on all sides. The openings themselves are masonry-front-kit's.
 */
import * as T from 'three';
import {wordOutlines} from './letter-outlines';
import {Front, type Col, type Hole, type P2} from './masonry-front-kit';
import type {BuildingTools} from './cultural-builders';
import type {Surface} from './worship-shell';

type P3 = [number, number, number];

/** A box closed on all six sides, for parts that show their back over a roof. */
export const solid = (f: Front, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: Col) => f.put(new T.BoxGeometry(t1 - t0, y1 - y0, o1 - o0).translate((t0 + t1) / 2, (y0 + y1) / 2, (o0 + o1) / 2), c);

/** Solid letters from depth o0 to o1, centred on `t` with their feet at `y`. `back`: closed behind too. `up`: the word reads upward. */
export function letters(f: Front, text: string, t: number, y: number, height: number, width: number, o0: number, o1: number, c: Col, {back = false, up = false} = {}) {
  const at = ([u, v]: number[], o: number): P3 => up ? [t + height / 2 - v, y + u, o] : [t + u, y + v, o], v: P3[] = [];
  for (const part of wordOutlines(text, height, width).parts) {
    for (const [p, q, r] of part.tris) { v.push(at(p, o1), at(q, o1), at(r, o1)); if (back) v.push(at(r, o0), at(q, o0), at(p, o0)); }
    for (const ring of part.rings) ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; v.push(at(p, o1), at(p, o0), at(q, o0), at(p, o1), at(q, o0), at(q, o1)); });
  }
  f.tris(v, c);
}

/** A front as a slab of its own, 0.35 m thick: the wall with its openings, its edges and its back. */
export function slabWall(f: Front, ring: P2[], holes: Hole[], c: Col, depth: number) {
  f.wall(ring, holes, c, 0, depth); f.rim(ring, -0.35, 0, c); backFace(f, ring, -0.35, c);
}
/** The back of a slab: the counter-clockwise `ring` at depth `o`, facing the roof behind the front. */
export function backFace(f: Front, ring: P2[], o: number, c: Col) {
  const back = ring.map(([t, y]) => [t, y, o] as P3);
  for (const k of T.ShapeUtils.triangulateShape(ring.map(p => new T.Vector2(...p)), [])) f.tris([back[k[2]], back[k[1]], back[k[0]]], c);
}

/** Shell surfaces with every corner that lies on one of the street `lines` moved `by` metres inward, so shell and slab both stay closed. */
export function setBackShell(surfaces: readonly Surface[], lines: readonly P2[][], by = 0.4): Surface[] {
  const move = (p: number[]): number[] => {
    let [x, z] = [p[0], p[2]];
    for (const line of lines) for (const [i, [ax, az]] of line.slice(0, -1).entries()) {
      const [ex, ez] = line[i + 1], l = Math.hypot(ex - ax, ez - az), tx = (ex - ax) / l, tz = (ez - az) / l, s = (p[0] - ax) * tx + (p[2] - az) * tz;
      if (s < -0.1 || s > l + 0.1 || Math.abs((p[0] - ax) * tz - (p[2] - az) * tx) > 0.15) continue;
      x += tz * by; z -= tx * by; break;
    }
    return [x, p[1], z];
  };
  return surfaces.map(s => ({...s, rings: s.rings.map(r => r.map(move))}));
}

/** A closed solid through native points: each face is a ring, turned away from the middle of all points (so the solid must be roughly convex). */
export function hull(b: BuildingTools, faces: readonly (readonly [P3[], Col])[]) {
  const all = faces.flatMap(([r]) => r), m = [0, 1, 2].map(i => all.reduce((s, p) => s + p[i], 0) / all.length), f = new Front(b, [0, 0], [1, 0]);
  for (const [r, c] of faces) for (let i = 1; i + 1 < r.length; i++) {
    const [p, q, s] = [r[0], r[i], r[i + 1]], u = q.map((v, k) => v - p[k]), w = s.map((v, k) => v - p[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (Math.hypot(...n) < 1e-6) continue;
    f.tris(n.reduce((a, v, k) => a + v * (p[k] - m[k]), 0) >= 0 ? [p, q, s] : [p, s, q], c);
  }
}

/** Tools that move every height with `map`: for a front whose street the game lays at another level than the photograph shows. */
export function reheight(b: BuildingTools, map: (y: number) => number): BuildingTools {
  return {...b, add(g, c) {
    const p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setY(i, map(p.getY(i)));
    p.needsUpdate = true; g.computeVertexNormals(); b.add(g, c);
  }};
}

/** An upright block over a plan of (along the front, out of it) points in counter-clockwise order seen from above, closed all round. */
export function block(f: Front, plan: P2[], y0: number, y1: number, c: Col) {
  const at = ([t, o]: P2, y: number): P3 => [t, y, o], v: P3[] = [];
  plan.forEach((p, i) => { const q = plan[(i + 1) % plan.length]; v.push(at(p, y0), at(q, y0), at(q, y1), at(p, y0), at(q, y1), at(p, y1)); });
  for (let i = 1; i + 1 < plan.length; i++) v.push(at(plan[0], y1), at(plan[i], y1), at(plan[i + 1], y1), at(plan[0], y0), at(plan[i + 1], y0), at(plan[i], y0));
  f.tris(v, c);
}
