// The vessel's deck, its ramp and the curve a rider takes over it (pure). Distances in game pixels, 3 px = 1 m.
import type { Point, VesselKind } from './network';

type Pose = Point & { angle: number };

/**
 * Where the rider stands aboard, forward of the middle. On the ferry (model.mjs: 33 m long, balcony over the middle
 * 16 m, ramps from 14 m) that is the open deck 10 m ahead, with the sky above and the ramp's rails in view. On a
 * canalboat it is the middle, at the wheel.
 */
export const DECK_FORWARD: Record<VesselKind, number> = { ferry: 30, boat: 0 };
/** The deck over the vessel's own zero, metres: the ferry's plating (1.83 m). A canalboat's rider sits in the hull. */
export const DECK_HEIGHT_M: Record<VesselKind, number> = { ferry: 1.83, boat: 0.5 };
/** The ramp's outer edge from the middle of a ferry, with a metre to spare. */
export const RAMP_END = 52;
/** The widest swing a rider takes to line up with the ramp. */
const RAMP_SWING = 45;

export function deckPoint(vessel: Pose, kind: VesselKind): Point {
  const d = DECK_FORWARD[kind];
  return { x: vessel.x + Math.cos(vessel.angle) * d, y: vessel.y + Math.sin(vessel.angle) * d };
}

export type RampPath = readonly Point[];

/**
 * The way between `ashore` and the deck, from the shore: a curve that lines up with the ramp at the end of the ferry
 * nearer the quay (they are double-ended), then straight in over it. Lying along the quay, the ferry is boarded round
 * its end and not through its side. A canalboat has no ramp and is stepped into straight.
 */
export function rampPath(vessel: Pose, kind: VesselKind, ashore: Point): RampPath {
  const deck = deckPoint(vessel, kind);
  if (kind === 'boat') return [{ x: ashore.x, y: ashore.y }, deck];
  const hx = Math.cos(vessel.angle), hy = Math.sin(vessel.angle);
  const along = (ashore.x - vessel.x) * hx + (ashore.y - vessel.y) * hy, end = along >= 0 ? 1 : -1;
  const gate = { x: vessel.x + hx * end * RAMP_END, y: vessel.y + hy * end * RAMP_END };
  const swing = Math.min(RAMP_SWING, Math.hypot(ashore.x - gate.x, ashore.y - gate.y) / 2);
  const c = { x: gate.x + hx * end * swing, y: gate.y + hy * end * swing };
  // Past the end of the hull first (a rider abeam rides along it), then round to the ramp.
  const past = Math.max(0, RAMP_END + swing - Math.abs(along)) * end;
  const b = { x: ashore.x + hx * past, y: ashore.y + hy * past };
  const path: Point[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16, k = 1 - t, w = [k * k * k, 3 * k * k * t, 3 * k * t * t, t * t * t];
    path.push({ x: w[0] * ashore.x + w[1] * b.x + w[2] * c.x + w[3] * gate.x, y: w[0] * ashore.y + w[1] * b.y + w[2] * c.y + w[3] * gate.y });
  }
  path.push(deck);
  return path;
}

export function pathLength(path: RampPath): number {
  let length = 0;
  for (let i = 1; i < path.length; i++) length += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
  return length;
}

/** The point a share `t` of the way along, and the way the path runs there (over a metre and a half either side). */
export function alongPath(path: RampPath, t: number): Pose {
  const total = pathLength(path);
  const at = (d: number): Point => {
    let left = Math.min(total, Math.max(0, d));
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i], step = Math.hypot(b.x - a.x, b.y - a.y);
      if (left <= step && step > 0) return { x: a.x + (b.x - a.x) * left / step, y: a.y + (b.y - a.y) * left / step };
      left -= step;
    }
    return path[path.length - 1];
  };
  const d = total * Math.min(1, Math.max(0, t)), p = at(d), q = at(d - 5), r = at(d + 5);
  return { ...p, angle: Math.atan2(r.y - q.y, r.x - q.x) };
}

/**
 * Progress along the path: begins at the speed the rider came with (`slope`, in path lengths per glide) and comes to
 * rest at the end, where the live vehicle takes over. Slope 0 is the plain smoothstep.
 */
export function glideProgress(u: number, slope: number): number {
  const t = Math.min(1, Math.max(0, u)), m = Math.min(2.5, Math.max(0, Number.isFinite(slope) ? slope : 0));
  return t * t * (3 - 2 * t) + m * t * (1 - t) * (1 - t);
}

/** Shortest turn from `a` to `b` in (-π, π]; for a double-ended ferry either end will do, so at most a quarter turn. */
export function vesselTurn(a: number, b: number, kind: VesselKind): number {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  if (kind !== 'ferry' || Math.abs(d) <= Math.PI / 2) return d;
  return d - Math.sign(d) * Math.PI;
}
