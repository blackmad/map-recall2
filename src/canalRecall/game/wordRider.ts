/**
 * A rider who knows only the ticket and the corner signs (2026-12-22). The delivery shift sends one ahead of every bag:
 * a door is handed out when this rider gets there, so the player is never given words that lead astray. Without it
 * 18 of 42 tickets did; the others ran past a street with no sign, or turned too early on a quay.
 *
 * It rides the road network from corner to corner. It keeps to the street it is on, else goes as straight as it can,
 * and turns only where a sign shows the next street of the ticket on the side the ticket says. It never sees the route.
 */
import type { RouteWay } from './delivery';

interface Point { x: number; y: number }

/** The parts of the road graph (`routing/roadGraph.ts`, RoadGraphStorage) it rides on. */
export interface RiderNetwork {
  readonly nodeCount: number;
  readonly x: ArrayLike<number>;
  readonly y: ArrayLike<number>;
  readonly offsets: ArrayLike<number>;
  readonly targets: ArrayLike<number>;
  readonly edgeLink: ArrayLike<number>;
  readonly linkSegOffsets: ArrayLike<number>;
  readonly linkSegIndexes: ArrayLike<number>;
  readonly metadata: ReadonlyArray<{ name?: string } | null | undefined>;
}

export interface WordRide { reached: boolean; riddenM: number }

/** The door is seen from here: the customer stands outside and the corner sign carries both names. */
const SEEN_M = 20;
/** How far on the eye looks to tell which way a street goes. */
const EYE_M = 20;
/** The rider sets off on a road this close. */
const START_M = 25;
/** The crossing's own small links between two streets, together at most this long. */
const CROSSING_M = 30;
/** A turn to a side is between these, degrees. */
const SIDE_MIN = 30, SIDE_MAX = 165;
/** Astray once the ride is this many times the planned way, and this many metres more. */
const LOST_FACTOR = 1.3, LOST_SLACK_M = 50;

/** Degrees from heading `a` to `b`, clockwise positive (y points south), in (-180, 180]. */
function between(a: number, b: number): number {
  const deg = ((b - a) * 180 / Math.PI) % 360;
  return deg > 180 ? deg - 360 : deg <= -180 ? deg + 360 : deg;
}

/** The nearest point to `at` on the line from `a` to `b`. */
function onLine(at: Point, a: Point, b: Point): Point {
  const dx = b.x - a.x, dy = b.y - a.y, len2 = dx * dx + dy * dy;
  const t = len2 ? Math.max(0, Math.min(1, ((at.x - a.x) * dx + (at.y - a.y) * dy) / len2)) : 0;
  return { x: a.x + dx * t, y: a.y + dy * t };
}

/**
 * Ride `way` from `at`, facing `facing`, looking for the door at `door`. `shortestM` is the planned way, `perM` world
 * units a metre; `signed` says whether a sign with that name stands at that corner.
 */
export function rideWords(
  net: RiderNetwork, way: RouteWay, at: Point, facing: number, door: Point, shortestM: number, perM: number,
  signed: (corner: Point, name: string) => boolean,
): WordRide {
  const node = (i: number): Point => ({ x: net.x[i], y: net.y[i] });
  const metres = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y) / perM;
  const heading = (a: Point, b: Point) => Math.atan2(b.y - a.y, b.x - a.x);
  const edgesOf = (i: number) => Array.from({ length: net.offsets[i + 1] - net.offsets[i] }, (_, k) => net.offsets[i] + k);
  const nameOf = (edge: number): string => {
    const link = net.edgeLink[edge];
    for (let i = net.linkSegOffsets[link]; i < net.linkSegOffsets[link + 1]; i++) {
      const name = net.metadata[net.linkSegIndexes[i]]?.name;
      if (name) return name;
    }
    return '';
  };
  /** Which way a street goes from `from`: along its straightest continuation, not its first few metres. */
  const eye = (from: number, edge: number): number => {
    const name = nameOf(edge);
    let a = from, b = net.targets[edge], len = metres(node(a), node(b));
    while (len < EYE_M) {
      const h = heading(node(a), node(b));
      let next = -1, least = 50;
      for (const e of edgesOf(b)) {
        if (net.targets[e] === a) continue;
        const bend = Math.abs(between(h, heading(node(b), node(net.targets[e])))) + (nameOf(e) === name ? 0 : 20);
        if (bend < least) { least = bend; next = net.targets[e]; }
      }
      if (next < 0) break;
      len += metres(node(b), node(next));
      a = b; b = next;
    }
    return heading(node(from), node(b));
  };

  // Setting off: of the roads within reach, the one that fits "left along ..." best.
  const wanted = { straight: 0, left: -90, right: 90, back: 180 }[way.start];
  let first: { cost: number; from: number; edge: number; at: Point } | null = null;
  for (let i = 0; i < net.nodeCount; i++) {
    // Long straight streets have their corners far apart.
    if (Math.abs(net.x[i] - at.x) > 200 * perM || Math.abs(net.y[i] - at.y) > 200 * perM) continue;
    for (const edge of edgesOf(i)) {
      const on = onLine(at, node(i), node(net.targets[edge])), off = metres(at, on);
      if (off > START_M || (way.first && nameOf(edge) !== way.first)) continue;
      const wrong = Math.abs(((between(facing, eye(i, edge)) - wanted + 540) % 360) - 180);
      const cost = wrong + off * 2;
      if (wrong < 75 && (!first || cost < first.cost)) first = { cost, from: i, edge, at: on };
    }
  }
  if (!first) return { reached: false, riddenM: 0 };

  const steps = [...way.steps], limit = shortestM * LOST_FACTOR + LOST_SLACK_M;
  let { from, edge } = first, here = first.at, ridden = metres(at, here), sinceTurn = 0, facingNow = eye(from, edge);
  let through: number[] = [];
  while (ridden < limit) {
    const to = net.targets[edge], corner = node(to), pass = onLine(door, here, corner);
    if (metres(pass, door) < SEEN_M) return { reached: true, riddenM: ridden + metres(here, pass) };
    const len = metres(here, corner), name = nameOf(edge);
    ridden += len; sinceTurn += len;
    // Short pieces at a junction zigzag: the heading follows them only as far as they go.
    if (len > 2) facingNow += between(facingNow, heading(here, corner)) * Math.PI / 180 * Math.min(1, len / 10);
    const came = from;
    from = to; here = corner;
    if (through.length) {
      edge = through[0]; through = through.slice(1);
      if (!through.length) { sinceTurn = 0; facingNow = eye(from, edge); }
      continue;
    }
    const step = steps[0];
    const turn = step && sinceTurn > 4 ? turnHere(step.turn === 'left' ? -1 : 1, step.name, came) : null;
    if (turn) {
      steps.shift();
      edge = turn[0]; through = turn.slice(1);
      if (!through.length) { sinceTurn = 0; facingNow = eye(from, edge); }
      continue;
    }
    let next = -1, least = Infinity;
    for (const e of edgesOf(from)) {
      if (net.targets[e] === came) continue;
      const other = nameOf(e), cost = Math.abs(between(facingNow, eye(from, e))) + (other === name ? 0 : other ? 25 : 45);
      if (cost < least) { least = cost; next = e; }
    }
    if (next < 0) break;
    edge = next;
  }
  return { reached: false, riddenM: ridden };

  /** The edges into street `name` on that side, over the crossing's own links; null when it is not here to be read. */
  function turnHere(side: 1 | -1, name: string, came: number): number[] | null {
    const seen = new Set([came, from]);
    const queue: Array<{ at: number; len: number; edges: number[] }> = [{ at: from, len: 0, edges: [] }];
    while (queue.length) {
      queue.sort((a, b) => a.len - b.len);
      const spot = queue.shift()!;
      for (const e of edgesOf(spot.at)) {
        const to = net.targets[e];
        if (to === came) continue;
        if (nameOf(e) === name) {
          const bend = between(facingNow, eye(spot.at, e)) * side;
          if (bend > SIDE_MIN && bend < SIDE_MAX && signed(node(spot.at), name)) return [...spot.edges, e];
        }
        const len = spot.len + metres(node(spot.at), node(to));
        if (len < CROSSING_M && !seen.has(to)) { seen.add(to); queue.push({ at: to, len, edges: [...spot.edges, e] }); }
      }
    }
    return null;
  }
}
