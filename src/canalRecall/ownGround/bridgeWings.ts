/**
 * How a bridge's edge goes on along the quays beside it (David 2026-12-26 on the Leidsegracht bridge: "much better, parts are
 * still not continuous"). The bridge's stone edge ended a metre before its own brick, at the pavement's height the quay's edge
 * then dropped up to 60 cm within 2 m, and the railing stopped dead. The city's photos from the water (BRU0032, 0038, 0039,
 * 0047, 0074) show one line: the stone runs down from the bridge on to the quay over some metres, and the railing goes with it.
 */
import type { MeshArrays } from './drape.js';
import type { Vec2 } from './surface.js';
import { beam, box, type KitFeet } from './bridgeKit.js';

/** How steeply the stone edge comes down from the bridge, metres a metre. */
export const WING_SLOPE = 0.1;
/** The stone lies at most this far over the pavement beside it, m; where it would have to stand twice as high the bridge stands on a wall of its own (a viaduct) and the quay keeps its line. */
export const WING_LIFT_M = 0.5;
/** The railing goes on for this far at least and at most, m; and this far past where the stone is down. */
const RAIL_MIN_M = 3, RAIL_MAX_M = 12, RAIL_PAST_M = 1.5, RAIL_LEAST_M = 0.6;
/** Two pieces of coping are one line when their ends lie this near, m; a bridge's corner is on it from this near. */
const SAME_M = 0.08, CORNER_M = 1.1;
const POST_STEP_M = 1.9;
/** The rails' line is evened out over this far to either side, m, and lies at most so much nearer to the stone, or higher over it. */
const RAIL_SMOOTH_M = 1.5, RAIL_DOWN_M = 0.15, RAIL_UP_M = 0.3;
/** Within this of a path's middle the stone stays level with the path, m; from there it rises by this much a metre at most. */
const PATH_FREE_M = 0.8, PATH_SLOPE = 0.4;

type V3 = [number, number, number];
/** Where a bridge's stone edge ends, `z` its top; `rail`: its railing ends there too, at `p`. */
export type WingEnd = NonNullable<KitFeet['wings']>[number];
/** A drawn piece of a quay's coping, water on the left; `in`: the way inland. */
export interface CopingPiece { a: V3; b: V3; in: Vec2 }

/** The coping's height at a shore point near a bridge: down from the bridge's stone edge in one slope, never lower than `z`, and with no step across the middle of a path that goes over it. */
export function wingLift(ends: readonly WingEnd[], ways: readonly WingWay[] = []): (x: number, y: number, z: number) => number {
  if (!ends.length) return (_x, _y, z) => z;
  return (x, y, z) => {
    let over = 0;
    for (const e of ends) {
      if (e.stop) continue;
      const d = Math.hypot(e.at[0] - x, e.at[1] - y), r = e.z - WING_SLOPE * d - z;
      // Too high a step fades out rather than ending in a tooth.
      if (r > over) over = Math.max(over, r <= WING_LIFT_M ? r : Math.max(0, 2 * WING_LIFT_M - r));
    }
    if (over > 0) for (const { points } of ways) for (let k = 1; k < points.length; k++) {
      const [ax, ay] = points[k - 1], dx = points[k][0] - ax, dy = points[k][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      over = Math.min(over, Math.max(0, Math.hypot(ax + dx * t - x, ay + dy * t - y) - PATH_FREE_M) * PATH_SLOPE);
    }
    return z + over;
  };
}

const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** The line along the drawn coping from a bridge's corner, away from the bridge; null where no coping starts there. */
export function wingLine(end: WingEnd, pieces: readonly CopingPiece[]): { p: V3; in: Vec2 }[] | null {
  let best: { p: V3; q: V3; in: Vec2; k: number } | null = null, near = CORNER_M;
  pieces.forEach((c, k) => {
    for (const [p, q] of [[c.a, c.b], [c.b, c.a]] as const) {
      // From the point of the piece nearest to the corner: a quay's line often runs on a little under the bridge's own edge.
      const l = flat(p, q) || 1, t = Math.max(0, Math.min(1, ((end.at[0] - p[0]) * (q[0] - p[0]) + (end.at[1] - p[1]) * (q[1] - p[1])) / (l * l)));
      if (l * (1 - t) < 0.02) continue;
      const from: V3 = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t], d = flat(from, end.at);
      if (d < near && ((q[0] - p[0]) * end.away[0] + (q[1] - p[1]) * end.away[1]) / l > -0.6) { near = d; best = { p: from, q, in: c.in, k }; }
    }
  });
  if (!best) return null;
  const first = best as { p: V3; q: V3; in: Vec2; k: number }, used = new Set([first.k]);
  const out = [{ p: first.p, in: first.in }, { p: first.q, in: first.in }];
  for (let long = flat(first.p, first.q); long < RAIL_MAX_M + 4;) {
    const last = out[out.length - 1].p;
    let next: { q: V3; in: Vec2; k: number } | null = null;
    pieces.forEach((c, k) => { if (!used.has(k) && !next) for (const [p, q] of [[c.a, c.b], [c.b, c.a]] as const) if (!next && flat(p, last) < SAME_M && Math.abs(p[2] - last[2]) < 0.3) next = { q, in: c.in, k }; });
    if (!next) break;
    const n = next as { q: V3; in: Vec2; k: number };
    used.add(n.k); long += flat(last, n.q); out.push({ p: n.q, in: n.in });
  }
  return out;
}

/** How far along its line a railing goes on, m: to the next bridge's corner when that is near, else until the stone is down. */
export function wingLength(line: readonly { p: V3 }[], self: WingEnd, ends: readonly WingEnd[]): number {
  let at = 0, down = 0;
  const foot = line[line.length - 1].p[2], total = line.reduce((s, q, i) => s + (i ? flat(q.p, line[i - 1].p) : 0), 0);
  for (let i = 1; i < line.length; i++) {
    at += flat(line[i].p, line[i - 1].p);
    // At the point nearest to its corner.
    if (at > 0.5 && ends.some(e => e !== self && flat(e.at, line[i].p) < CORNER_M && !(i + 1 < line.length && flat(e.at, line[i + 1].p) < flat(e.at, line[i].p)))) return at;
    if (line[i].p[2] > foot + 0.12) down = at;
  }
  return Math.min(total, RAIL_MAX_M, Math.max(RAIL_MIN_M, down + RAIL_PAST_M));
}

/** A street or path by its middle line and half its width, m. */
export interface WingWay { points: readonly Vec2[]; half: number }

/** How far along the line the railing may go before a street or path whose middle passes through it, m. One that only runs beside the quay, however near, doesn't count. */
export function wingFree(line: readonly { p: V3 }[], ways: readonly WingWay[]): number {
  let at = 0, free = Infinity;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1].p, b = line[i].p, l = flat(a, b), ux = (b[0] - a[0]) / (l || 1), uy = (b[1] - a[1]) / (l || 1);
    for (const { points, half } of ways) for (let k = 1; k < points.length; k++) {
      const p = points[k - 1], q = points[k], side = (w: Vec2) => ux * (w[1] - a[1]) - uy * (w[0] - a[0]), sp = side(p), sq = side(q);
      if (sp > 0 === sq > 0) continue;
      const t = sp / (sp - sq), s = (p[0] + (q[0] - p[0]) * t - a[0]) * ux + (p[1] + (q[1] - p[1]) * t - a[1]) * uy;
      if (s >= 0 && s <= l) free = Math.min(free, at + s - half * Math.hypot(q[0] - p[0], q[1] - p[1]) / Math.abs(sp - sq));
    }
    at += l;
  }
  return Math.max(0, free);
}

/** The railings along the quays, from the bridges' own last posts on; `mine`: only for corners in this cell. */
export function wingRails(ends: readonly WingEnd[], pieces: readonly CopingPiece[], mine: (x: number, y: number) => boolean, ways: readonly WingWay[] = []): { mesh: MeshArrays; posts: number; metres: number } {
  const mesh: MeshArrays = { positions: [], uvs: [], indices: [], colors: [] }, done = new Set<string>();
  let posts = 0, metres = 0;
  for (const e of ends) {
    const { rail } = e;
    if (!rail || !mine(e.at[0], e.at[1])) continue;
    const near = pieces.filter(c => flat(c.a, e.at) < RAIL_MAX_M + 6 || flat(c.b, e.at) < RAIL_MAX_M + 6), line = wingLine(e, near);
    if (!line) continue;
    const long = Math.min(wingLength(line, e, ends), wingFree(line, ways));
    if (long < RAIL_LEAST_M) continue;
    // In from the stone's outer edge as on the bridge, mitred at the corners.
    const pts: V3[] = line.map((q, i) => {
      const n = line[Math.min(i + 1, line.length - 1)].in, x = q.in[0] + n[0], y = q.in[1] + n[1], l2 = x * x + y * y, k = l2 > 1 ? 2 / l2 : 1 / Math.sqrt(l2 || 1);
      return [q.p[0] + x * k * rail.inset, q.p[1] + y * k * rail.inset, q.p[2]];
    });
    const put: V3[] = [rail.p];
    for (let i = 0, s = 0; i + 1 < pts.length && s < long; i++) {
      const a = pts[i], b = pts[i + 1], l = flat(line[i].p, line[i + 1].p), t = Math.min(1, (long - s) / (l || 1)), key = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2].map(v => v.toFixed(1)).join();
      if (done.has(key)) break; // The next bridge's railing came this far.
      done.add(key);
      if (i === 0 && flat(a, rail.p) > 0.3) put.push(a);
      put.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
      s += l;
    }
    if (put.length < 2) continue;
    // Posts evenly along it, the rails from knot to knot: corners, bends of the stone and ends.
    const top = railHeights(put), rails = put.map((p, i): V3 => [p[0], p[1], top[i]]);
    const knots = rails.filter((p, i) => i === 0 || i === rails.length - 1 || bent(rails[i - 1], p, rails[i + 1]));
    for (let i = 0; i + 1 < knots.length; i++) for (const h of rail.levels) beam(mesh, [knots[i][0], knots[i][1], knots[i][2] + h], [knots[i + 1][0], knots[i + 1][1], knots[i + 1][2] + h], h === rail.levels[0] ? rail.half * 1.4 : rail.half, rail.colour, true);
    const whole = put.reduce((s, p, i) => s + (i ? flat(p, put[i - 1]) : 0), 0), count = Math.max(1, Math.round(whole / POST_STEP_M));
    for (let k = 1; k <= count; k++) {
      let s = whole * k / count, i = 1;
      while (i < put.length - 1 && s > flat(put[i], put[i - 1])) { s -= flat(put[i], put[i - 1]); i++; }
      const a = put[i - 1], b = put[i], l = flat(a, b) || 1, t = Math.min(1, s / l), last = k === count;
      box(mesh, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], [(b[0] - a[0]) / l, (b[1] - a[1]) / l], rail.post, rail.post, a[2] + (b[2] - a[2]) * t - 0.02, top[i - 1] + (top[i] - top[i - 1]) * t + rail.levels[0] + (last ? 0.12 : 0.02), rail.colour, last);
      posts++;
    }
    metres += whole;
  }
  return { mesh, posts, metres };
}

/** The rails' height along a line of points on the stone: the mean over RAIL_SMOOTH_M to either side (less towards the ends, which keep theirs), so a step in the stone is no kink in the rails; the posts take up the difference. */
export function railHeights(line: readonly V3[]): number[] {
  const at = [0];
  for (let i = 1; i < line.length; i++) at.push(at[i - 1] + flat(line[i], line[i - 1]));
  const end = at[at.length - 1];
  // The area under the stone's line up to `s`.
  const under = (s: number) => { let sum = 0; for (let i = 1; i < line.length && at[i - 1] < s; i++) { const l = at[i] - at[i - 1], t = Math.min(l, s - at[i - 1]), z0 = line[i - 1][2]; if (l > 0) sum += t * (z0 + (line[i][2] - z0) * t / l / 2); } return sum; };
  return line.map((p, i) => { const w = Math.min(RAIL_SMOOTH_M, at[i], end - at[i]); return w < 0.05 ? p[2] : Math.max(p[2] - RAIL_DOWN_M, Math.min(p[2] + RAIL_UP_M, (under(at[i] + w) - under(at[i] - w)) / (2 * w))); });
}

function bent(a: V3, b: V3, c: V3): boolean {
  const t = flat(a, b) / (flat(a, b) + flat(b, c) || 1), at = (k: 0 | 1 | 2) => a[k] + (c[k] - a[k]) * t;
  return Math.hypot(at(0) - b[0], at(1) - b[1]) > 0.02 || Math.abs(at(2) - b[2]) > 0.02;
}
