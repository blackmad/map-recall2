/**
 * Cuts a hole for one photo-read opening into the wall it stands on, so its glass can sit back in a reveal instead of on the brick
 * (2026-12-22; `npm run check:window-stickers` counts panes that stand on their wall).
 *
 * Works in the opening's own frame (wallOpenings.ts `Seat`): x along the wall, y up from the sill, z out of the wall, 0 the wall
 * surface. The hole is any convex outline, so arched and round heads are cut to their own shape. Every wall face parallel to the
 * opening from its new back to just in front of the wall is cut by convex clipping (a piece keeps its triangle's plane and winding);
 * the reveal runs from the wall face to `backM`. When the wall does not cover the whole outline, or something stands in
 * front of it (a balcony, a neighbour's wall, another opening), nothing is cut and the caller keeps the opening on the wall.
 */
export type P3 = [number, number, number];
type P2 = [number, number];

export const CUT = {
  /** Faces this far in front of the wall surface still belong to it (m): a course, a pilaster's edge or a small step the window breaks. */
  frontM: 0.155,
  /** A face is parallel to the opening above this cosine: a bowed front's facets still are. */
  parallel: 0.95,
  /** Share of the outline that must be wall. */
  cover: 0.985,
} as const;

/** The part of `poly` left of the edge a -> b (inside a counter-clockwise outline), or right of it with `keep` -1. */
function clip(poly: P3[], a: P2, b: P2, keep: 1 | -1): P3[] {
  const side = (p: P3) => keep * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])), out: P3[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], sp = side(p), sq = side(q);
    if (sp >= 0) out.push(p);
    if ((sp > 0 && sq < 0) || (sp < 0 && sq > 0)) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]); }
  }
  return out;
}
const area = (p: ArrayLike<number>[]) => { let s = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; s += p[i][0] * q[1] - q[0] * p[i][1]; } return s / 2; };

/** `poly` without the convex counter-clockwise `outline`: the convex pieces left, and the piece inside it. */
export function subtractOutline(poly: P3[], outline: readonly P2[]): {left: P3[][]; inside: P3[]} {
  const left: P3[][] = [];
  let rest = poly;
  for (let i = 0; i < outline.length && rest.length >= 3; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length], off = clip(rest, a, b, -1);
    if (off.length >= 3 && Math.abs(area(off)) > 1e-6) left.push(off);
    rest = clip(rest, a, b, 1);
  }
  return {left, inside: rest.length >= 3 && Math.abs(area(rest)) > 1e-7 ? rest : []};
}

export type CutFace = {/** The caller's own index of the triangle. */ id: number; tri: [P3, P3, P3]; /** Glass, a door, a frame. */ opening: boolean};
export type CutResult = {
  /** Triangles to drop, and what is left of each. */
  cut: {id: number; pieces: P3[][]}[];
  /** The reveal's quads, facing into the hole when the frame is right-handed. */
  reveal: [P3, P3, P3, P3][];
  /** The front wall triangle whose material the reveal takes. */
  wall: number;
};

/** Cuts `outline` (counter-clockwise) through `faces`, back to `backM` (negative); a string says why it cannot. */
export function cutOpening(faces: readonly CutFace[], outline: readonly P2[], backM: number): CutResult | string {
  const xs = outline.map(p => p[0]), ys = outline.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const whole = area(outline as unknown as number[][]), cut: CutResult['cut'] = [], front: {id: number; inside: P3[]; z: number}[] = [];
  for (const f of faces) {
    const t = f.tri;
    if (Math.max(t[0][0], t[1][0], t[2][0]) <= x0 || Math.min(t[0][0], t[1][0], t[2][0]) >= x1 || Math.max(t[0][1], t[1][1], t[2][1]) <= y0 || Math.min(t[0][1], t[1][1], t[2][1]) >= y1) continue;
    const e = [0, 1, 2].map(k => t[1][k] - t[0][k]), g = [0, 1, 2].map(k => t[2][k] - t[0][k]);
    const n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]], l = Math.hypot(...n);
    if (l < 1e-9) continue;
    const {left, inside} = subtractOutline(t, outline);
    if (Math.abs(n[2]) / l >= CUT.parallel) {
      if (!inside.length) continue;
      const z = inside.reduce((s, p) => s + p[2], 0) / inside.length;
      if (z < backM - 0.005 || z > CUT.frontM) { if (z > CUT.frontM && z < 1) return 'something in front'; continue; }
      if (f.opening) return 'an opening already';
      cut.push({id: f.id, pieces: left});
      if (n[2] > 0) front.push({id: f.id, inside, z});
      continue;
    }
    // Across the hole (a floor's edge, a cross wall, the reveal of an older hole): the part between the new glass and the wall
    // face would stand in the window. It is cut away, unless it stands further out than a course does.
    const {off, inside: across} = splitPrism(t, outline, backM);
    if (!across.length) continue;
    const reach = Math.max(...across.map(p => p[2])), wide = Math.min(Math.max(...across.map(p => p[0])) - x0, x1 - Math.min(...across.map(p => p[0]))) > 0.03 && Math.min(Math.max(...across.map(p => p[1])) - y0, y1 - Math.min(...across.map(p => p[1]))) > 0.03;
    if (!wide) continue; // it only grazes the hole's edge
    if (reach > CUT.frontM + 0.005) return 'something in front';
    if (f.opening) return 'an opening already';
    cut.push({id: f.id, pieces: off});
  }
  if (!front.length) return 'no wall';
  // The outermost layer must carry the whole outline: a wall with a step or an edge in the hole is left alone.
  const outer = Math.max(...front.map(f => f.z)), layer = front.filter(f => f.z > outer - 0.2);
  if (layer.reduce((s, f) => s + Math.abs(area(f.inside)), 0) < CUT.cover * whole) return 'the wall ends inside it';
  // The reveal starts at whatever surface the hole's edge runs over, piece by piece (the wall, a course crossing it).
  const reveal: CutResult['reveal'] = [];
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), spans: {t0: number; t1: number; z0: number; z1: number}[] = [];
    for (const f of layer) {
      const on = f.inside.map(p => ({t: ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l, d: Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / l, z: p[2]})).filter(p => p.d < 1e-4).sort((p, q) => p.t - q.t);
      if (on.length > 1 && on[on.length - 1].t - on[0].t > 1e-3) spans.push({t0: on[0].t, t1: on[on.length - 1].t, z0: on[0].z, z1: on[on.length - 1].z});
    }
    const stops = [...new Set([0, l, ...spans.flatMap(q => [q.t0, q.t1])].map(t => Math.round(t * 1000) / 1000))].filter(t => t >= 0 && t <= l + 1e-3).sort((p, q) => p - q);
    for (let k = 1; k < stops.length; k++) {
      const t0 = stops[k - 1], t1 = stops[k], mid = (t0 + t1) / 2, zAt = (q: typeof spans[0], t: number) => q.z0 + (q.z1 - q.z0) * (t - q.t0) / (q.t1 - q.t0);
      const top = spans.filter(q => q.t0 <= mid && q.t1 >= mid).sort((p, q) => zAt(q, mid) - zAt(p, mid))[0], at = (t: number): P2 => (t <= 0 ? a : t >= l - 1e-3 ? b : [a[0] + dx * t / l, a[1] + dy * t / l]);
      const p = at(t0), q = at(t1), z0 = top ? zAt(top, t0) : 0, z1 = top ? zAt(top, t1) : 0;
      reveal.push([[p[0], p[1], z0], [q[0], q[1], z1], [q[0], q[1], backM], [p[0], p[1], backM]]);
    }
  });
  return {cut, reveal, wall: layer.reduce((m, f) => (f.z > m.z ? f : m)).id};
}

/** A face that runs into the hole: the pieces outside the prism over `outline` in front of `backM`, and the piece inside it. */
function splitPrism(poly: P3[], outline: readonly P2[], backM: number): {off: P3[][]; inside: P3[]} {
  const off: P3[][] = [], keep = (p: P3[]) => { if (p.length >= 3) off.push(p); };
  let rest = poly;
  for (let i = 0; i < outline.length && rest.length >= 3; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    keep(clip(rest, a, b, -1)); rest = clip(rest, a, b, 1);
  }
  if (rest.length >= 3) { keep(clipZ(rest, backM, -1)); rest = clipZ(rest, backM, 1); }
  return {off, inside: rest.length >= 3 ? rest : []};
}
function clipZ(poly: P3[], z: number, keep: 1 | -1): P3[] {
  const out: P3[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], sp = keep * (p[2] - z), sq = keep * (q[2] - z);
    if (sp >= 0) out.push(p);
    if ((sp > 0 && sq < 0) || (sp < 0 && sq > 0)) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, z]); }
  }
  return out;
}

/** A triangle whose corners are number lists (the position from number `at`), split at every point that lies inside one of its edges, so both sides
 *  of the edge have the same corners. `wants` names the edges that matter. Points off the edge by more than `slack` are not on it. */
export function splitAtPoints(tri: number[][], at: number, points: readonly P3[], wants: (a: number[], b: number[]) => boolean, slack = 1e-3): number[][][] {
  for (let i = 0; i < 3; i++) {
    const a = tri[i], b = tri[(i + 1) % 3], c = tri[(i + 2) % 3];
    if (!wants(a, b)) continue;
    const d = [0, 1, 2].map(k => b[at + k] - a[at + k]), l = Math.hypot(...d);
    if (l < 4 * slack) continue;
    for (const p of points) {
      const e = [0, 1, 2].map(k => p[k] - a[at + k]), t = (e[0] * d[0] + e[1] * d[1] + e[2] * d[2]) / (l * l);
      if (t * l < 2 * slack || (1 - t) * l < 2 * slack || Math.hypot(...[0, 1, 2].map(k => e[k] - d[k] * t)) > slack) continue;
      const v = a.map((n, k) => (k >= at && k < at + 3 ? p[k - at] : n + (b[k] - n) * t));
      return [...splitAtPoints([a, v, c], at, points, wants, slack), ...splitAtPoints([v, b, c], at, points, wants, slack)];
    }
  }
  return [tri];
}
