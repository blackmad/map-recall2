// A street house's saddle seated on its street front (pure).
//
// The roof of a pand is a saddle over the box fitted round its whole plan. On a wedge-shaped or skewed plot that box does not
// follow the street wall: the wall cuts the saddle beside its ridge and the front ends in a slope from one side to the other
// (Brouwersgracht 0363100012173304, David, 26 December 2026: "asymmetric roof seems wrong"). Here the ridge starts over the
// middle of the front and the two slopes fan out to take in the plan behind it.
import type { Rect } from '../roofMesh.js';
import type { StreetFacing } from '../streetGableEnds.js';

type P = readonly [number, number];
export interface StreetWall { a: P; b: P; nx: number; ny: number; len: number; /** The box end nearest it: -1 or 1 along u. */ end: -1 | 1 }

/** A front this wide at least carries the end of a roof. */
export const FRONT_WALL_MIN_M = 3;
/** The ridge runs to the front within this angle (cosine of 45 degrees). */
const AHEAD_COS = Math.SQRT1_2;
/** Joints that turn less than this (sine of 12 degrees) do not end a wall. */
const JOINT_SIN = 0.21;

/** The outline's walls, joined over slight bends, counter-clockwise, each with its outward normal. */
export function wallsOf(outline: readonly P[]): Array<Omit<StreetWall, 'end'>> {
  const last = outline.length - 1, closed = outline[0][0] === outline[last][0] && outline[0][1] === outline[last][1];
  let pts = closed ? outline.slice(0, -1) : outline.slice(), area = 0;
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; });
  if (area < 0) pts = pts.reverse();
  pts = pts.filter((p, i) => { const q = pts[(i + 1) % pts.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.01; });
  const n = pts.length, bends = (i: number) => {
    const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - b[0], vy = c[1] - b[1];
    return ux * vx + uy * vy < 0 || Math.abs(ux * vy - uy * vx) > JOINT_SIN * Math.hypot(ux, uy) * Math.hypot(vx, vy);
  };
  const corners = pts.flatMap((_, i) => bends(i) ? [i] : []);
  return corners.map((i, k) => {
    const a = pts[i], b = pts[corners[(k + 1) % corners.length]], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return { a, b, len, nx: (b[1] - a[1]) / len, ny: (a[0] - b[0]) / len };
  });
}

/** A front drawn in several pieces counts as one wall while its joints stand this close to the line between its ends. */
const WHOLE_WALL_OFF_M = 0.1;

/**
 * The outline's edges, and in place of the pieces of a front that bends slightly the whole front from corner to corner: a
 * gable fitted to its longest piece alone stood beside the wall (Prinsengracht 0363100012172427, 0.7 m short on one side).
 */
export function wholeWalls(ring: readonly P[]): Array<[P, P]> {
  const same = (p: P, q: P) => p[0] === q[0] && p[1] === q[1], index = (p: P) => ring.findIndex(q => same(p, q)), n = ring.length;
  let area = 0;
  ring.forEach((p, i) => { const q = ring[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; });
  const step = area < 0 ? -1 : 1, joined = new Set<number>(), whole: Array<[P, P]> = [];
  for (const w of wallsOf(ring)) {
    const from = index(w.a), to = index(w.b), edges: number[] = [];
    let straight = true;
    for (let i = from; i !== to; i = (i + step + n) % n) {
      edges.push(step > 0 ? i : (i + n - 1) % n);
      straight &&= Math.abs((ring[i][0] - w.a[0]) * w.nx + (ring[i][1] - w.a[1]) * w.ny) <= WHOLE_WALL_OFF_M;
    }
    if (edges.length < 2 || !straight) continue;
    whole.push(step > 0 ? [w.a, w.b] : [w.b, w.a]); edges.forEach(i => joined.add(i));
  }
  return [...ring.flatMap((p, i): Array<[P, P]> => joined.has(i) ? [] : [[p, ring[(i + 1) % n]]]), ...whole];
}

/** The street walls the ridge of `rect` runs to within 45 degrees, the longest first, and the longest street wall beside the ridge. */
export function streetWalls(outline: readonly P[], rect: Rect, facing: StreetFacing): { ahead: StreetWall[]; besideM: number } {
  const ahead: StreetWall[] = [];
  let besideM = 0;
  for (const w of wallsOf(outline)) {
    if (w.len < FRONT_WALL_MIN_M || !(facing({ x0: w.a[0], y0: w.a[1], x1: w.b[0], y1: w.b[1], nx: w.nx, ny: w.ny, len: w.len }) < Infinity)) continue;
    const along = w.nx * rect.ux + w.ny * rect.uy;
    if (Math.abs(along) < AHEAD_COS) besideM = Math.max(besideM, w.len);
    else ahead.push({ ...w, end: along < 0 ? -1 : 1 });
  }
  return { ahead: ahead.sort((p, q) => q.len - p.len), besideM };
}

/** Whether the box's end already stands on the wall (roofMesh.ts gablePieceOnNativeWalls then fits it to the wall exactly). */
export function seatedOn(rect: Rect, wall: StreetWall): boolean {
  const ex = rect.cx + rect.ux * wall.end * rect.len / 2, ey = rect.cy + rect.uy * wall.end * rect.len / 2;
  return wall.len >= rect.wid * 0.6 && wall.len <= rect.wid * 1.5 && Math.abs(wall.nx * rect.ux + wall.ny * rect.uy) >= 0.9
    && Math.hypot((wall.a[0] + wall.b[0]) / 2 - ex, (wall.a[1] + wall.b[1]) / 2 - ey) < 1.05;
}

/** A plan that widens faster than this (45 degrees) behind its front has a wing: the saddle passes it by and a flat lid covers it. */
const FAN_MAX = 1, FAN_BESIDE_WING = 0.2;

/**
 * The saddle whose +u end is the wall, and its four corners ([back, front], each from -v to +v): the sides fan out, or close
 * in, just far enough to hold the whole outline. `lid`: a wing beside or before the front stays outside it, and needs a flat
 * lid at the eaves. Null when the plan behind the wall is too shallow for a ridge.
 */
export function saddleOnWall(outline: readonly P[], wall: StreetWall): { rect: Rect; corners: [[P, P], [P, P]]; lid: boolean } | null {
  const { nx, ny, len } = wall, mx = (wall.a[0] + wall.b[0]) / 2, my = (wall.a[1] + wall.b[1]) / 2, vx = -ny, vy = nx;
  let depth = 0, left = -Infinity, right = -Infinity, lid = false;
  for (const [x, y] of outline) {
    const back = -((x - mx) * nx + (y - my) * ny), v = (x - mx) * vx + (y - my) * vy;
    depth = Math.max(depth, back);
    if (back < 0.3) { lid ||= back < -0.3 || Math.abs(v) > len / 2 + 0.6; continue; }
    left = Math.max(left, (-v - len / 2) / back); right = Math.max(right, (v - len / 2) / back);
  }
  if (depth < 4.5) return null;
  if (left > FAN_MAX) { left = FAN_BESIDE_WING; lid = true; }
  if (right > FAN_MAX) { right = FAN_BESIDE_WING; lid = true; }
  // Where the plan closes in to a point the back keeps some width.
  const floor = (1 - len) / (2 * depth), l = len / 2 + Math.max(left, floor) * depth, r = len / 2 + Math.max(right, floor) * depth;
  const at = (back: number, v: number): P => [mx - nx * back + vx * v, my - ny * back + vy * v];
  return { rect: { cx: mx - nx * depth / 2, cy: my - ny * depth / 2, ux: nx, uy: ny, len: depth, wid: len, coverage: 1, maxDev: 0 }, corners: [[at(depth, -l), at(depth, r)], [wall.a, wall.b]], lid };
}
