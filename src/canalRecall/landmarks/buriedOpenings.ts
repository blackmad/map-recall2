/**
 * Windows nobody can see: glass and frames that lie a few centimetres behind an unbroken wall. Valley had whole storeys of them (2026-12-26).
 * Many of its walls were wound inside out on two-sided materials, so every step that sets a window "just in front" by the winding set it inside.
 *
 * The side of a wall that counts is the one that shows from outside, whatever its winding. Walls that only ever show their back are turned round
 * (on a two-sided material that changes nothing you see), and an opening hidden close behind a wall is mirrored through it. This runs before
 * faceResolver.ts, which reads "in front" from the winding.
 */
import {PlaneCells, RESOLVER_DEFAULTS, dot, frame, labelPatches, readTriangles, type ResolverSoup, type V3} from './faceGeometry';

export interface Unburied {/** Triangles to turn round. */ flip: Set<number>; /** By vertex: the wall plane it is mirrored through. */ mirror: Map<number, {n: V3; d: number}>; /** Hidden openings brought out (m2). */ area: number}

/** How deep behind its wall an opening still counts as misplaced (m), and the least area worth touching a model for (m2). */
export const BURIED_REACH = 0.08, WORTH_M2 = 10;
const PART_MAX_TRIANGLES = 300, PIXEL_M = 0.1, MAX_SIDE = 1600, SEEN_PX = 4;

/** How many pixels of each triangle show from outside, front and back, over a ring of directions at eye height and one looking down. */
export function sidesSeen(tris: ReturnType<typeof readTriangles>): {front: Int32Array; back: Int32Array} {
  const front = new Int32Array(tris.length), back = new Int32Array(tris.length);
  for (const tilt of [0.05, 0.6]) for (let a = 0; a < 16; a++) {
    const t = (a * Math.PI) / 8 + 0.03, look: V3 = [Math.sin(t) * Math.cos(tilt), Math.sin(tilt), Math.cos(t) * Math.cos(tilt)], [u, v] = frame(look);
    const flat = tris.map(({p}) => p.map(q => [dot(u, q), dot(v, q), dot(look, q)]));
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const p of flat) for (const q of p) { u0 = Math.min(u0, q[0]); u1 = Math.max(u1, q[0]); v0 = Math.min(v0, q[1]); v1 = Math.max(v1, q[1]); }
    const px = Math.max(PIXEL_M, (u1 - u0) / MAX_SIDE, (v1 - v0) / MAX_SIDE), w = Math.ceil((u1 - u0) / px) + 1, h = Math.ceil((v1 - v0) / px) + 1;
    const depth = new Float32Array(w * h).fill(-Infinity), owner = new Int32Array(w * h).fill(-1);
    flat.forEach((p, i) => {
      const [A, B, C] = p.map(q => [(q[0] - u0) / px, (q[1] - v0) / px, q[2]]), den = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]);
      if (Math.abs(den) < 1e-9) return;
      for (let y = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))); y <= Math.min(h - 1, Math.max(A[1], B[1], C[1])); y++) for (let x = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))); x <= Math.min(w - 1, Math.max(A[0], B[0], C[0])); x++) {
        const s = ((B[1] - C[1]) * (x + 0.5 - C[0]) + (C[0] - B[0]) * (y + 0.5 - C[1])) / den, r = ((C[1] - A[1]) * (x + 0.5 - C[0]) + (A[0] - C[0]) * (y + 0.5 - C[1])) / den;
        if (s < 0 || r < 0 || s + r > 1) continue;
        const z = s * A[2] + r * B[2] + (1 - s - r) * C[2], k = y * w + x;
        if (z > depth[k]) { depth[k] = z; owner[k] = i; }
      }
    });
    for (const i of owner) if (i >= 0) { if (dot(tris[i].n, look) > 0) front[i]++; else back[i]++; }
  }
  return {front, back};
}

/** What to turn round and what to bring out. Nothing when less than WORTH_M2 of opening is hidden this way. `twoSided` by material. */
export function buriedOpenings(s: ResolverSoup, twoSided: boolean[]): Unburied {
  const none: Unburied = {flip: new Set(), mirror: new Map(), area: 0}, cosTol = Math.cos((RESOLVER_DEFAULTS.angle * Math.PI) / 180);
  const tris = readTriangles(s), area = labelPatches(tris, cosTol), opening = (i: number) => !!s.materials[tris[i].m].opening;
  // Both windings together: a turned copy of every opening finds the walls it lies against, whichever way either is wound.
  const both = [...tris, ...tris.filter((_, i) => opening(i)).map(t => ({...t, n: t.n.map(x => -x) as V3, d: -t.d}))], source = [...tris.keys(), ...tris.map((_, i) => i).filter(opening)];
  const cells = new PlaneCells(both, BURIED_REACH), pairs: {win: number; wall: number; along: number}[] = [];
  cells.overlaps(BURIED_REACH, cosTol, (a, b) => opening(source[a]) === opening(source[b]) || s.materials[tris[source[opening(source[a]) ? b : a]].m].seeThrough === true, (q, r, lo, hi) => {
    // lo..hi: how far q lies in front of r, along the winding of r.
    const winIsQ = opening(source[q]), mid = (lo + hi) / 2;
    pairs.push({win: source[winIsQ ? q : r], wall: source[winIsQ ? r : q], along: winIsQ ? mid : -mid});
  });
  if (!pairs.length) return none;
  const {front, back} = sidesSeen(tris), patchFront = new Map<number, number>(), patchBack = new Map<number, number>();
  tris.forEach((t, i) => { patchFront.set(t.patch, (patchFront.get(t.patch) ?? 0) + front[i]); patchBack.set(t.patch, (patchBack.get(t.patch) ?? 0) + back[i]); });
  /** 1: shows its front, -1: only its back, 0: both or neither. */
  const side = (i: number): number => { const f = patchFront.get(tris[i].patch)!, b = patchBack.get(tris[i].patch)!; return f + b < SEEN_PX ? 0 : b > 50 * f ? -1 : f > 50 * b ? 1 : 0; };
  const parent = tris.map((_, i) => i), find = (i: number): number => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; }, at = new Map<string, number>();
  tris.forEach((t, i) => { if (opening(i)) t.p.forEach(q => { const key = `${t.m}:${q.map(x => Math.round(x * 1e3))}`, j = at.get(key); if (j === undefined) at.set(key, i); else parent[find(i)] = find(j); }); });
  const pieces = new Map<number, number[]>();
  tris.forEach((_, i) => { if (opening(i)) { const r = find(i), l = pieces.get(r); if (l) l.push(i); else pieces.set(r, [i]); } });
  // A hidden piece goes through the wall that hides it most widely.
  const best = new Map<number, {wall: number; size: number}>();
  for (const {win, wall, along} of pairs) {
    const way = side(wall), root = find(win);
    if (!way || along * way > -RESOLVER_DEFAULTS.tie || !best.has(root) && pieces.get(root)!.length > PART_MAX_TRIANGLES) continue;
    if (pieces.get(root)!.some(i => front[i] + back[i] >= SEEN_PX)) continue;
    const size = area[tris[wall].patch], old = best.get(root);
    if (!old || size > old.size) best.set(root, {wall, size});
  }
  const out: Unburied = {flip: new Set(), mirror: new Map(), area: 0};
  for (const [root, {wall}] of best) {
    const {n, d} = tris[wall];
    for (const i of pieces.get(root)!) {
      if (Math.abs(dot(tris[i].n, n)) > cosTol) out.area += tris[i].area;
      for (let k = 0; k < 3; k++) out.mirror.set(s.indices[tris[i].i * 3 + k], {n, d});
      // Mirrored, a solid is inside out and turned back; a sheet ends up facing the side the wall shows.
      const sheet = pieces.get(root)!.every(j => Math.abs(dot(tris[j].n, tris[i].n)) > cosTol);
      if (!sheet || dot(tris[i].n, n) * side(wall) < 0) out.flip.add(tris[i].i);
    }
  }
  if (out.area < WORTH_M2) return none;
  tris.forEach((t, i) => { if (!best.has(find(i)) && twoSided[t.m] && side(i) < 0) out.flip.add(t.i); });
  return out;
}
