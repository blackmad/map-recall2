/**
 * Whether the rider can see a landmark now: its wall is on the screen and no nearer building hides it. A card used to
 * open for what stood within 15 m of the path, seen or not (David, 2026-12-26: "show the fact when the building is in
 * view, not just nearby"), and a church across a square, in full view, had to wait until the wheels were at its door.
 */
import type { WorldPoint } from './worldTypes';
import type { FrontageLandmark } from './landmarkFrontage';
import { hidesOffView, type ScreenPointMaybeOff } from './offView';

/** Metres to the nearest wall at which a building is large enough to be what you are looking at. */
export const BUILDING_SIGHT_M = 70;
/** A statue, a tree or a plaque has to be closer. */
export const SMALL_SIGHT_M = 35;
/** In view this long before its card opens: a gap between two houses at speed is not a look. */
export const SIGHT_SECONDS = 0.4;
/** The part of the screen that counts, as a margin on every side. */
const EDGE = 0.06;
/** The sightline starts this far outside the wall: the map's outline and the register's differ by a metre or two. */
const OUT_M = [1.5, 4];
/** Metres between the points tried along the walls, and the most of them for one landmark: riding along a church, the
 *  nearest bit of wall is beside the rider and only the far end is on the screen. */
const WALL_STEP_M = 4;
const WALL_POINTS = 40;
/** Sightlines walked for one landmark, from the nearest point on the screen on. */
const SIGHTLINES = 6;

export interface SightView {
  width: number;
  height: number;
  pxPerMetre: number;
  toScreen(point: WorldPoint): ScreenPointMaybeOff;
  /** The engine's sightline test; null while the buildings around the rider are not loaded. */
  blocked(key: string, point: WorldPoint): boolean | null;
  /** Whether a point lies in a building. */
  built(point: WorldPoint): boolean;
}

type Seen = FrontageLandmark & { id: string };

function nearestOn(p: WorldPoint, a: WorldPoint, b: WorldPoint): WorldPoint {
  const dx = b.x - a.x, dy = b.y - a.y, len2 = dx * dx + dy * dy;
  const t = len2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2)) : 0;
  return { x: a.x + dx * t, y: a.y + dy * t };
}
const away = (a: WorldPoint, b: WorldPoint) => Math.hypot(a.x - b.x, a.y - b.y);
const ownPoint = (l: Seen): WorldPoint => (Number.isFinite(l.ownX) ? { x: l.ownX!, y: l.ownY! } : { x: l.x, y: l.y });

interface Wall extends WorldPoint { /** The way its edge runs. */ dx: number; dy: number }

/** The landmark's nearest point to the rider: on its outline, or its own point when it has none. */
export function nearestPoint(rider: WorldPoint, landmark: Seen): Wall {
  let best: Wall = { ...ownPoint(landmark), dx: 0, dy: 0 }, distance = Infinity;
  for (const ring of landmark.footprint ?? []) {
    for (let i = 0; i + 1 < ring.length; i++) {
      const at = nearestOn(rider, ring[i], ring[i + 1]), d = away(rider, at);
      if (d < distance) { best = { ...at, dx: ring[i + 1].x - ring[i].x, dy: ring[i + 1].y - ring[i].y }; distance = d; }
    }
  }
  return best;
}

/** True or false once known; null while the city around the rider is still loading. */
export function landmarkInSight(rider: WorldPoint, landmark: Seen, view: SightView): boolean | null {
  const onScreen = (p: WorldPoint) => {
    const at = view.toScreen(p);
    return !hidesOffView(at) && at.x > view.width * EDGE && at.x < view.width * (1 - EDGE)
      && at.y > view.height * EDGE && at.y < view.height * (1 - EDGE);
  };
  let waiting = false;
  const seen = (key: string, p: WorldPoint) => {
    if (!onScreen(p)) return false;
    const blocked = view.blocked(key, p);
    if (blocked === null) waiting = true;
    return blocked === false;
  };
  const walls: Wall[] = [];
  const edges = (landmark.footprint ?? []).flatMap(ring => ring.slice(1).map((b, i) => ({ a: ring[i], b, length: away(ring[i], b) })));
  const step = Math.max(WALL_STEP_M * view.pxPerMetre, edges.reduce((sum, edge) => sum + edge.length, 0) / WALL_POINTS);
  for (const { a, b, length } of edges) {
    const n = Math.max(1, Math.round(length / step));
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      walls.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dx: b.x - a.x, dy: b.y - a.y });
    }
  }
  const shown = walls.filter(onScreen).sort((a, b) => away(rider, a) - away(rider, b));
  let tried = 0;
  for (const wall of shown) {
    if (tried >= SIGHTLINES) break;
    // Square out of the wall, on the rider's side. What is built there is the neighbour, or the building itself: this
    // wall does not face the rider.
    const length = Math.hypot(wall.dx, wall.dy) || 1;
    const side = Math.sign(-wall.dy * (rider.x - wall.x) + wall.dx * (rider.y - wall.y)) || 1;
    const p = OUT_M.map(m => m * view.pxPerMetre * side / length)
      .map(out => ({ x: wall.x - wall.dy * out, y: wall.y + wall.dx * out })).find(at => !view.built(at));
    if (!p) continue;
    if (seen(`${landmark.id}:${tried++}`, p)) return true;
  }
  // No outline, or a neighbour against every wall: the building the landmark's own point stands in.
  if (!tried && seen(landmark.id, ownPoint(landmark))) return true;
  return waiting ? null : false;
}

/** Remembers since when each landmark has been in view, and picks the nearest that has been there long enough. */
export class SightWatch<T extends Seen> {
  private since = new Map<string, number>();

  /**
   * The nearest building in view, else the nearest small thing: the plaque on the Dam is not what you look at there.
   * `null` for nothing in view; undefined while it is not known yet what hides what.
   */
  pick(rider: WorldPoint, candidates: readonly T[], now: number, isBuilding: (landmark: T) => boolean, view: SightView): T | null | undefined {
    const still = new Map<string, number>();
    let chosen: T | null = null, best = Infinity, unknown = false;
    for (const landmark of candidates) {
      const distance = away(rider, nearestPoint(rider, landmark));
      const building = isBuilding(landmark);
      if (distance > (building ? BUILDING_SIGHT_M : SMALL_SIGHT_M) * view.pxPerMetre) continue;
      const sight = landmarkInSight(rider, landmark, view);
      if (sight === null) unknown = true;
      if (!sight) continue;
      const since = Math.min(this.since.get(landmark.id) ?? now, now);
      still.set(landmark.id, since);
      const rank = building ? distance : distance + 1e6;
      if (now - since >= SIGHT_SECONDS && rank < best) { chosen = landmark; best = rank; }
    }
    this.since = still;
    return chosen ?? (unknown ? undefined : null);
  }
}
