/**
 * The missing piece of wall between two walls of a model that simply stop (note db01db2e, Kinkerstraat 206-242: where a front
 * steps back, the short side of the step was never built, so a rider looks into the model).
 *
 * `scripts/landmarks/closed-slits.json` lists the places per model, as model-slits.ts finds them (`--close`), each looked at
 * first: an open loggia is no slit. build-manual-landmarks.ts calls closeSlits() on the finished parts, so a builder of any
 * age takes them. A piece runs from the first wall end to the second, over the heights where both walls stand, in the paint of
 * the wall it continues.
 */
import fs from 'node:fs';
import path from 'node:path';
import * as T from 'three';
import type {SignatureModelSpec} from '../../src/canalRecall/landmarks/signaturePlacement';
import {modelFrame, type Part} from './wall-windows';

type P = [number, number];
/** Metres east and south of the model's anchor: the two wall ends, and the way to the eye that saw through the slit. */
export type ClosedSlit = {ends: [P, P]; view: P};
export const closedSlitsFile = (root: string) => path.join(root, 'scripts/landmarks/closed-slits.json');

/** How close to a listed wall end a wall must stand (m), and the height of one sample. */
const NEAR_M = 0.06, STEP_M = 0.1;

/** Heights over which a wall stands at (x, z), as the longest run, with the triangle that carries it. */
function standing(tris: Float32Array, x: number, z: number, near: number): {y0: number; y1: number; tri: number} | null {
  const at = new Map<number, number>();
  for (let t = 0; t < tris.length / 9; t++) {
    const v = [0, 3, 6].map(k => [tris[t * 9 + k], tris[t * 9 + k + 1], tris[t * 9 + k + 2]]);
    if (v.every(p => p[0] < x - near) || v.every(p => p[0] > x + near) || v.every(p => p[2] < z - near) || v.every(p => p[2] > z + near)) continue;
    const lo = Math.ceil(Math.min(...v.map(p => p[1])) / STEP_M - 0.5), hi = Math.floor(Math.max(...v.map(p => p[1])) / STEP_M - 0.5);
    for (let i = lo; i <= hi; i++) { if (at.has(i)) continue; const y = (i + 0.5) * STEP_M, q: number[][] = [];
      for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3]; if ((a[1] < y) === (b[1] < y)) continue; const f = (y - a[1]) / (b[1] - a[1]); q.push([a[0] + (b[0] - a[0]) * f, a[2] + (b[2] - a[2]) * f]); }
      if (q.length !== 2) continue;
      const [p, r] = q, l2 = (r[0] - p[0]) ** 2 + (r[1] - p[1]) ** 2, f = l2 ? Math.min(1, Math.max(0, ((x - p[0]) * (r[0] - p[0]) + (z - p[1]) * (r[1] - p[1])) / l2)) : 0;
      if (Math.hypot(p[0] + (r[0] - p[0]) * f - x, p[1] + (r[1] - p[1]) * f - z) < near) at.set(i, t); }
  }
  let best: {y0: number; y1: number; tri: number} | null = null;
  for (const i of [...at.keys()].sort((a, b) => a - b)) { if (at.has(i - 1)) continue; let e = i; while (at.has(e + 1)) e++;
    if (!best || e + 1 - i > (best.y1 - best.y0) / STEP_M) best = {y0: i * STEP_M, y1: (e + 1) * STEP_M, tri: at.get((i + e) >> 1)!}; }
  return best;
}

/** Adds the listed pieces of wall; null for a model that has none. `open`: places where no wall stands at one of the ends. */
export function closeSlits<C extends string>(root: string, spec: SignatureModelSpec, parts: Part<C>[]): {closed: number; open: number} | null {
  const list = (JSON.parse(fs.readFileSync(closedSlitsFile(root), 'utf8')) as Record<string, ClosedSlit[]>)[spec.id];
  if (!list) return null;
  const {tris, toLocal, k, c} = modelFrame(spec, parts), owner: Part<C>[] = [];
  for (const p of parts) for (let n = (p.g.index ? p.g.index.count : p.g.getAttribute('position').count) / 3; n > 0; n--) owner.push(p);
  let closed = 0;
  for (const {ends, view} of list) {
    const [a, b] = ends.map(e => { const l = toLocal(e[0], e[1]); return [l[0] + c[0], l[1] + c[2]]; }), v = toLocal(view[0], view[1]), sa = standing(tris, a[0], a[1], NEAR_M / k), sb = standing(tris, b[0], b[1], NEAR_M / k);
    if (!sa || !sb) continue;
    const y0 = Math.max(sa.y0, sb.y0), y1 = Math.min(sa.y1, sb.y1); if (y1 - y0 < 1) continue;
    // Counter-clockwise as the eye sees it; a mirrored model is turned round when it is placed.
    const right = (b[1] - a[1]) * -v[0] + (b[0] - a[0]) * v[1] > 0, turn = right === !spec.mirror, [p, q] = turn ? [a, b] : [b, a], g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([p[0], y0, p[1], q[0], y0, q[1], q[0], y1, q[1], p[0], y0, p[1], q[0], y1, q[1], p[0], y1, p[1]], 3)); g.computeVertexNormals();
    parts.push({...owner[(sa.y1 - sa.y0 <= sb.y1 - sb.y0 ? sa : sb).tri], g}); closed++;
  }
  return {closed, open: list.length - closed};
}
