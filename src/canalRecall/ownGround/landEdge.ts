/**
 * The land's edge at a bridge, as it is really cut (thread bridges, 2026-12-25). The land ends where the water mask cuts it,
 * the walls stand where the map's shores, a street's edge over the water and the bridge's own feet run; where the two
 * disagreed there was an edge with no wall, and one saw in under the land to the sky. So the edge itself is asked: each
 * piece of it that no wall stands along gets one.
 */
import type { Vec2 } from './surface.js';
import type { WaterMask } from './water.js';

type Mask = Pick<WaterMask, 'x0' | 'y0' | 'res' | 'width' | 'height' | 'sdf'>;
type Wall = readonly [Vec2, Vec2];

/** A wall this near the edge closes it, m. */
const AT_WALL_M = 0.2;
/** The edge is asked in steps of this, m. */
const STEP_M = 0.1;
/** Shorter than this is no gap, m. */
const GAP_MIN_M = 0.15;
/** What is drawn may lie this far off the edge as traced, m. */
const STRAIGHT_M = 0.04;

/** The line where the mask cuts the land, water on the left, in the squares whose middle `near` takes. */
export function landEdge(mask: Mask, near: (x: number, y: number) => boolean): Vec2[][] {
  const { x0, y0, res, width: w, height: h, sdf } = mask;
  // Every crossing lies on one side between two texels: a number for the side, so the pieces join up exactly.
  const next = new Map<number, number>(), at = new Map<number, Vec2>(), heads = new Set<number>();
  const cross = (i: number, j: number, up: boolean): number => {
    const k = j * w + i, o = up ? k + w : k + 1, id = k * 2 + (up ? 1 : 0);
    if (!at.has(id)) {
      const t = sdf[k] / (sdf[k] - sdf[o]);
      at.set(id, [x0 + (i + 0.5 + (up ? 0 : t)) * res, y0 + (j + 0.5 + (up ? t : 0)) * res]);
    }
    return id;
  };
  for (let j = 0; j + 1 < h; j++) for (let i = 0; i + 1 < w; i++) {
    const k = j * w + i, a = sdf[k] > 0, b = sdf[k + 1] > 0, c = sdf[k + w + 1] > 0, d = sdf[k + w] > 0;
    if ((a === b && b === c && c === d) || !near(x0 + (i + 1) * res, y0 + (j + 1) * res)) continue;
    // Round the square against the clock: where it goes from water to land the edge leaves, from land to water it comes in.
    const sides = [[a, b, () => cross(i, j, false)], [b, c, () => cross(i + 1, j, true)], [c, d, () => cross(i, j + 1, false)], [d, a, () => cross(i, j, true)]] as const;
    const from: number[] = [], to: number[] = [];
    for (const [p, q, id] of sides) if (p !== q) (p ? to : from).push(id());
    if (from.length === 1) next.set(from[0], to[0]);
    else {
      const middle = sdf[k] + sdf[k + 1] + sdf[k + w] + sdf[k + w + 1] > 0, s = sides.map(([p, q, id]) => (p !== q ? { in: !p, id: id() } : null));
      s.forEach((q, n) => { if (q?.in) next.set(q.id, s[(n + (middle ? 3 : 1)) % 4]!.id); });
    }
  }
  const reached = new Set(next.values());
  for (const id of next.keys()) if (!reached.has(id)) heads.add(id);
  const out: Vec2[][] = [], walk = (start: number) => {
    const line = [at.get(start)!];
    for (let id = next.get(start); next.delete(start) && id !== undefined; start = id, id = next.get(id)) line.push(at.get(id)!);
    if (line.length > 1) out.push(line);
  };
  heads.forEach(walk);
  while (next.size) walk(next.keys().next().value!);
  return out;
}

/** Whether one of the walls stands within `m` of a point. */
function standsNear(walls: readonly Wall[], m: number): (x: number, y: number) => boolean {
  const cell = 2, by = new Map<string, Wall[]>();
  for (const wall of walls) {
    const [[ax, ay], [bx, by_]] = wall;
    for (let i = Math.floor((Math.min(ax, bx) - m) / cell); i <= Math.floor((Math.max(ax, bx) + m) / cell); i++) for (let j = Math.floor((Math.min(ay, by_) - m) / cell); j <= Math.floor((Math.max(ay, by_) + m) / cell); j++) {
      const key = `${i},${j}`, list = by.get(key);
      if (list) list.push(wall); else by.set(key, [wall]);
    }
  }
  return (x, y) => (by.get(`${Math.floor(x / cell)},${Math.floor(y / cell)}`) ?? []).some(([a, b]) => {
    const ex = b[0] - a[0], ey = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1)));
    return Math.hypot(a[0] + ex * t - x, a[1] + ey * t - y) <= m;
  });
}

/** The pieces of the edge no wall stands along, each running on to the walls beside it. */
export function openEdges(edges: readonly (readonly Vec2[])[], walls: readonly Wall[]): Vec2[][] {
  const closed = standsNear(walls, AT_WALL_M), out: Vec2[][] = [];
  for (const line of edges) {
    const pts: Vec2[] = [line[0]];
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i], line[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP_M));
      for (let k = 1; k <= n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
    }
    const open = pts.map(p => !closed(p[0], p[1]));
    for (let i = 0; i < pts.length; i++) {
      if (!open[i]) continue;
      let j = i;
      while (j + 1 < pts.length && open[j + 1]) j++;
      // On past the first point that has a wall: up to the wall itself.
      const past = Math.ceil(AT_WALL_M * 1.5 / STEP_M), run = pts.slice(Math.max(0, i - past), Math.min(pts.length, j + 1 + past));
      if ((j - i + 1) * STEP_M >= GAP_MIN_M) out.push(straighten(run));
      i = j;
    }
  }
  return out;
}

/** The line with only the points it bends at. */
function straighten(line: readonly Vec2[]): Vec2[] {
  const a = line[0], b = line[line.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
  let far = STRAIGHT_M, at = -1;
  for (let i = 1; i + 1 < line.length; i++) {
    const [x, y] = line[i], d = l > 1e-6 ? Math.abs((x - a[0]) * dy - (y - a[1]) * dx) / l : Math.hypot(x - a[0], y - a[1]);
    if (d > far) { far = d; at = i; }
  }
  return at < 0 ? [a, b] : [...straighten(line.slice(0, at + 1)).slice(0, -1), ...straighten(line.slice(at))];
}

/** Where the mesh's steep faces cross height `level`, as walls, of the triangles `near` takes: what is really drawn, whoever drew it. */
export function wallsAt(mesh: { positions: ArrayLike<number>; indices: ArrayLike<number> } | undefined, level: (x: number, y: number) => number, near: (x: number, y: number) => boolean): Wall[] {
  const out: Wall[] = [];
  if (!mesh) return out;
  const { positions: p, indices } = mesh;
  for (let i = 0; i < indices.length; i += 3) {
    const v = [indices[i] * 3, indices[i + 1] * 3, indices[i + 2] * 3];
    if (!v.some(q => near(p[q], p[q + 1]))) continue;
    const z = level(p[v[0]], p[v[0] + 1]), up = v.map(q => p[q + 2] > z);
    if (up[0] === up[1] && up[1] === up[2]) continue;
    const hit: Vec2[] = [];
    for (let k = 0; k < 3; k++) {
      const a = v[k], b = v[(k + 1) % 3];
      if (up[k] === up[(k + 1) % 3]) continue;
      const t = (z - p[a + 2]) / (p[b + 2] - p[a + 2]);
      hit.push([p[a] + (p[b] - p[a]) * t, p[a + 1] + (p[b + 1] - p[a + 1]) * t]);
    }
    if (hit.length === 2) out.push([hit[0], hit[1]]);
  }
  return out;
}

/** Within `m` of one of the bridges' faces, from where one goes down to the water to where the other does. */
export function besideFaces(faces: readonly (readonly [Vec2, Vec2])[], m: number): (x: number, y: number) => boolean {
  return standsNear(faces, m);
}
