/**
 * What a roof cut at its walls has lost, and where on the wall it belongs (David's ride note 3b59f783, 2026-12-22,
 * Beursstraat: "these tops look way too flat"). A fitted roof box that hangs over a skewed or notched outline is cut at
 * the walls (roofMesh.ts sourceRoofWithinOutline), and every part standing proud of them goes with the cut: the cornice
 * (0.42 m proud), the barge boards, the eaves boards. The front ended in a bare brick edge. One city-centre tile had about
 * 1,000 such roofs in 6,834 buildings. Pure geometry; roofMesh.ts draws. `?cutTrim=0` (CUT_TRIM=0 in Node) turns it off.
 */
export type P2 = [number, number];
export type P3 = readonly [number, number, number];
export interface EndRect { cx: number; cy: number; ux: number; uy: number; len: number; wid: number }

export function cutTrimOn(): boolean {
  const g = globalThis as { __canalRecallCutTrim?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallCutTrim === 'boolean') return g.__canalRecallCutTrim;
  try { return (new URLSearchParams(g.location?.search ?? '').get('cutTrim') ?? g.process?.env?.CUT_TRIM) !== '0'; } catch { return true; }
}

/** A front traced in pieces is one front while its joints turn less than this (degrees). */
const JOINT_DEG = 8;
/** The wall under a gable end: this much of its width or more, and no more than this. */
const WIDTH_MIN = 0.6, WIDTH_MAX = 1.4;
/** The wall stands this near the fitted end (m). */
const REACH_M = 3;

export interface FrontChord { a: P2; b: P2; n: P2; len: number }

/** The straight stretch of wall that stands under end `e` (-1 | 1) of a fitted gable box, or null. `ring` is open. */
export function frontChord(ring: readonly P2[], rect: EndRect, e: number): FrontChord | null {
  const N = ring.length;
  let area = 0; for (let i = 0; i < N; i++) { const [x0, y0] = ring[i], [x1, y1] = ring[(i + 1) % N]; area += x0 * y1 - x1 * y0; }
  const s = area > 0 ? 1 : -1, ex = rect.ux * e, ey = rect.uy * e, fx = rect.cx + ex * rect.len / 2, fy = rect.cy + ey * rect.len / 2;
  const normal = (i: number, j: number): [number, number, number] => { const dx = ring[j][0] - ring[i][0], dy = ring[j][1] - ring[i][1], l = Math.hypot(dx, dy) || 1; return [s * dy / l, -s * dx / l, l]; };
  const cosJoint = Math.cos(JOINT_DEG * Math.PI / 180);
  let best: FrontChord | null = null, bestD = REACH_M;
  for (let i = 0; i < N; i++) {
    const first = normal(i, (i + 1) % N);
    for (let k = 1; k < N; k++) {
      const j = (i + k) % N;
      if (k > 1) { const p = normal((j + N - 1) % N, j); if (p[0] * first[0] + p[1] * first[1] < cosJoint) break; }
      const [nx, ny, len] = normal(i, j);
      if (nx * ex + ny * ey < 0.85 || len < rect.wid * WIDTH_MIN || len > rect.wid * WIDTH_MAX) continue;
      const d = Math.hypot((ring[i][0] + ring[j][0]) / 2 - fx, (ring[i][1] + ring[j][1]) / 2 - fy) + Math.abs(len - rect.wid) * 0.5;
      if (d < bestD) { bestD = d; best = { a: ring[i], b: ring[j], n: [nx, ny], len }; }
    }
  }
  return best;
}

/** Whether every point stands on the vertical plane over the chord, `inM` behind to `outM` before it. */
export function onChord(points: readonly P3[], c: FrontChord, inM: number, outM: number, slackM = 0.3): boolean {
  const tx = (c.b[0] - c.a[0]) / c.len, ty = (c.b[1] - c.a[1]) / c.len;
  return points.every(p => { const dx = p[0] - c.a[0], dy = p[1] - c.a[1], d = dx * c.n[0] + dy * c.n[1], t = dx * tx + dy * ty; return d >= -inM && d <= outM && t >= -slackM && t <= c.len + slackM; });
}

export interface RoofEdgeSegment { a: [number, number, number]; b: [number, number, number]; n: P2 }

/** The lines where the cut roof's slopes end on the walls, merged along each wall; `slopes` are triangles. */
export function wallTopSegments(ring: readonly P2[], slopes: readonly (readonly [P3, P3, P3])[], floorZ: number): RoofEdgeSegment[] {
  const N = ring.length, out: RoofEdgeSegment[] = [];
  let area = 0; for (let i = 0; i < N; i++) { const [x0, y0] = ring[i], [x1, y1] = ring[(i + 1) % N]; area += x0 * y1 - x1 * y0; }
  const s = area > 0 ? 1 : -1;
  for (let i = 0; i < N; i++) {
    const p = ring[i], q = ring[(i + 1) % N], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (len < 0.4) continue;
    const tx = (q[0] - p[0]) / len, ty = (q[1] - p[1]) / len, segs: [number, number, number, number][] = [];
    for (const t of slopes) for (let k = 0; k < 3; k++) {
      const u = t[k], v = t[(k + 1) % 3], on = (w: P3) => Math.abs((w[0] - p[0]) * ty - (w[1] - p[1]) * tx) < 0.005;
      if (!on(u) || !on(v)) continue;
      const tu = (u[0] - p[0]) * tx + (u[1] - p[1]) * ty, tv = (v[0] - p[0]) * tx + (v[1] - p[1]) * ty;
      if (Math.abs(tu - tv) < 0.02 || Math.min(tu, tv) < -0.02 || Math.max(tu, tv) > len + 0.02) continue;
      segs.push(tu < tv ? [tu, Math.max(floorZ, u[2]), tv, Math.max(floorZ, v[2])] : [tv, Math.max(floorZ, v[2]), tu, Math.max(floorZ, u[2])]);
    }
    segs.sort((a, b) => a[0] - b[0]);
    const merged: typeof segs = [];
    for (const g of segs) {
      const m = merged[merged.length - 1];
      if (m && Math.abs(g[0] - m[2]) < 0.03 && Math.abs(g[1] - m[3]) < 0.03) {
        const at = m[1] + (g[3] - m[1]) * (m[2] - m[0]) / (g[2] - m[0]);
        if (Math.abs(at - m[3]) < 0.02) { m[2] = g[2]; m[3] = g[3]; continue; }
      }
      merged.push([...g]);
    }
    for (const [t0, z0, t1, z1] of merged) out.push({ a: [p[0] + tx * t0, p[1] + ty * t0, z0], b: [p[0] + tx * t1, p[1] + ty * t1, z1], n: [s * ty, -s * tx] });
  }
  return out;
}
