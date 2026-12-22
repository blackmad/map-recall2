// Which way the bike faces when it comes off a ferry (pure).
//
// The access line from the stop to its land point says how to reach the street, not where the street goes: at
// Buiksloterweg it runs along the waterfront, so a rider holding forward turned round at the point and was back on the
// ferry within seconds (random ride 2026-12-22). The heading is the route's when it passes the landing, else the way
// along the streets at the landing that gets furthest from the pier.
import type { Point, Segment } from './network';

/** A street or route point this close to the landing belongs to it (px, 3 px = 1 m). */
export const LANDING_JOIN = 24;
/** How far ahead the way on is judged (px): 40 m. */
export const LANDING_LOOK = 120;
/** The heading points at the way on this far ahead (px): 6 m, past the jog where an access meets its street. */
export const LANDING_AIM = 18;

const NOT_STREET = new Set(['ferry', 'ferry-access', 'canal-dock']);
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** The point `reach` along `path` from its start (its end when shorter). */
function along(path: readonly Point[], reach: number): Point {
  let left = reach;
  for (let i = 1; i < path.length; i++) {
    const d = dist(path[i - 1], path[i]);
    if (d >= left && d > 0) { const t = left / d; return { x: path[i - 1].x + (path[i].x - path[i - 1].x) * t, y: path[i - 1].y + (path[i].y - path[i - 1].y) * t }; }
    left -= d;
  }
  return path[path.length - 1];
}
const lengthOf = (path: readonly Point[]) => path.reduce((sum, p, i) => sum + (i ? dist(path[i - 1], p) : 0), 0);

/** The nearest point of a polyline, and the vertex after it. */
function nearestOn(path: readonly Point[], at: Point): { x: number; y: number; next: number; distance: number } | null {
  let best: { x: number; y: number; next: number; distance: number } | null = null;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], dx = path[i].x - a.x, dy = path[i].y - a.y;
    const t = Math.max(0, Math.min(1, ((at.x - a.x) * dx + (at.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    const p = { x: a.x + t * dx, y: a.y + t * dy }, distance = dist(p, at);
    // The later of two equal passes: a route that comes back to the pier leaves it by the last one.
    if (!best || distance <= best.distance) best = { ...p, next: i, distance };
  }
  return best;
}

/**
 * The heading (radians, screen space) for a bike set down at `land` off a vessel at `pier`, or null when no street or
 * route is near enough to say (the caller keeps the access heading). No water test: the rendered water covers the quay
 * at Buiksloterweg and Zeeburgereiland, streets and all. A route that puts to sea here is one with no street under it.
 */
export function landingHeading(
  land: Point, pier: Point, segments: readonly Segment[], route?: readonly Point[] | null,
): number | null {
  const aim = (path: readonly Point[]) => { const p = along(path, LANDING_AIM); return dist(p, land) > 1 ? Math.atan2(p.y - land.y, p.x - land.x) : null; };
  const box = LANDING_LOOK + LANDING_JOIN;
  const near = segments.filter(s => !NOT_STREET.has(s.type) && s.points.length > 1
    && s.points.some((p, i) => Math.abs(p.x - land.x) <= box && Math.abs(p.y - land.y) <= box
      || i > 0 && (nearestOn([s.points[i - 1], p], land)?.distance ?? Infinity) <= LANDING_JOIN));
  const onStreet = (p: Point) => near.some(s => (nearestOn(s.points, p)?.distance ?? Infinity) <= LANDING_JOIN / 2);
  if (route && route.length > 1) {
    const on = nearestOn(route, land);
    if (on && on.distance <= LANDING_JOIN) {
      const ahead = [land, on, ...route.slice(on.next)];
      if (lengthOf(ahead) >= LANDING_AIM && onStreet(along(ahead, LANDING_AIM * 2))) return aim(ahead);
    }
  }
  let best: { path: Point[]; score: number } | null = null;
  const offer = (path: Point[]) => {
    const score = dist(along(path, LANDING_LOOK), pier);
    if (!best || score > best.score + 1) best = { path, score };
  };
  // Every way on: along each street at the landing, both ways, on through two junctions.
  const extend = (path: Point[], from: Segment, hops: number) => {
    const end = path[path.length - 1];
    if (lengthOf(path) >= LANDING_LOOK || !hops) { offer(path); return; }
    let on = false;
    for (const s of near) if (s !== from) s.points.forEach((p, i) => {
      if (dist(p, end) > 1) return;
      if (i + 1 < s.points.length) { on = true; extend([...path, ...s.points.slice(i + 1)], s, hops - 1); }
      if (i > 0) { on = true; extend([...path, ...s.points.slice(0, i).reverse()], s, hops - 1); }
    });
    if (!on) offer(path);
  };
  for (const s of near) {
    const on = nearestOn(s.points, land);
    if (!on || on.distance > LANDING_JOIN) continue;
    const start = { x: on.x, y: on.y };
    extend([land, start, ...s.points.slice(on.next)], s, 2);
    extend([land, start, ...s.points.slice(0, on.next).reverse()], s, 2);
  }
  return best ? aim((best as { path: Point[] }).path) : null;
}
