/**
 * Which foot-only bridges become walk-the-bike links (offline builder for
 * `walk-bridges-v1.json`; runtime half in walkBridges.ts).
 *
 * Candidates: `highway=footway|path` with `bridge` set (not `no`), that the
 * cycling graph does not carry (bikeAccess.ts admits only bike-allowed paths),
 * whose midpoint is over water. Excluded, by name and listed in the report:
 *  - `access=no|private`, `foot=no` (closed to people, not just to bikes),
 *  - `footway=sidewalk|crossing` (a road bridge's pavement: the road carries the bike),
 *  - `area=yes`, `indoor=yes`, `level` other than 0,
 *  - `highway=steps` bridges, and any side whose only way on is steps (no ramp),
 *  - not over water (rail and road overpasses are out of this ruling's scope).
 *
 * Each bridge end walks the flat foot network (footway, path, pedestrian line;
 * not steps; not closed to people) for at most `maxApproachMetres` (40 m: a landing, not a park path) to the
 * nearest point on the cycling graph. Two outcomes are kept:
 *  - `join`: both ends reach the graph, and riding round costs at least
 *    `minDetourMetres` more than walking the link (or the graph does not join
 *    them within `searchMetres`).
 *  - `island`: one end reaches the graph and the other side is a small
 *    foot-only island (at most `maxIslandMetres` of path, no other flat way
 *    to the graph): the link is the bridge, its approach and the island's
 *    paths, so the rider walks over, round and back. The Kleine Jan Wilsbrug
 *    (feedback bdbf1bf2) is this case: its island's only other exit, the
 *    Stammenbrug, has steps at both ends.
 * Everything else is reported with its reason.
 *
 * Walk-the-bike v2 (David, 2026-12-17: "walk the bike on no-bike paths like the Desideriusbrug", "carry it over
 * stepped bridges like the Trapjesbrug": both yes). Two widenings, each bounded:
 *  - Stepped bridges are carried (`carry: true`). A flight of steps counts as part of a bridge when it is short
 *    (at most `maxStepFlightMetres`, 15 m) and touches a foot-only bridge deck at one end: the Trapjesbrug's two 6 m
 *    flights, the Stammenbrug's. A `highway=steps` bridge over water at most `maxStepsBridgeMetres` (30 m) long is
 *    itself a carried deck. Steps anywhere else stay closed: a flight that is not at a bridge (station stairs, dike
 *    stairs, a quay stair), a longer flight, and a steps bridge longer than 30 m (overpasses, stair towers).
 *  - A footbridge into a park whose paths ban bikes is walked (`kind: 'park'`): when the far side's foot network is
 *    larger than an island (`maxIslandMetres`) but every path of it within `maxParkIslandMetres` (4 km) lies in a
 *    `leisure=park` polygon (`inPark`) and is not a sidewalk or crossing, the link is the bridge plus the park's loop.
 *    The Desideriusbrug into the Erasmuspark is this case. `bicycle=no` is never what excludes a foot way here; only
 *    `access`/`foot` = no|private does (closed to people).
 * Unchanged: motorways and trunk roads (bikeAccess.ts), railways (not highways), `access|foot=no|private`,
 * `indoor=yes`, `level` other than 0, `area=yes`, sidewalks and crossings, and anything not over water.
 */
import {
  bikeLoadedFeatures, featureLines, graphNodes, isCarried, routingIndex, SegmentIndex, STITCH_METERS, toXY,
  type LatLon, type OsmWay, type RoutingFeatureLike,
} from './deadEnds.ts';
import { isRideablePathAdmission } from './bikeAccess.ts';
import type { WalkBridgeLink } from './walkBridges.ts';

export type Polygon = LatLon[][]; // outer ring, then holes

export interface WalkBridgeOptions {
  maxApproachMetres?: number;
  minDetourMetres?: number;
  searchMetres?: number;
  maxIslandMetres?: number;
  /** A point is on the graph when this close to its geometry. */
  contactMetres?: number;
  /** Longest flight of steps carried as part of a bridge (v2; 0 turns stepped bridges off). */
  maxStepFlightMetres?: number;
  /** Longest `highway=steps` bridge carried over (v2; 0 turns steps decks off). */
  maxStepsBridgeMetres?: number;
  /** Inside a `leisure=park` polygon (v2): without it no park link is made. */
  inPark?: (point: LatLon) => boolean;
  /** Largest park foot network a park link walks round (v2). */
  maxParkIslandMetres?: number;
}

export type ExclusionReason =
  | 'closed-to-people' | 'sidewalk' | 'area-indoor-level' | 'steps-bridge' | 'not-over-water'
  | 'stairs-only' | 'short-detour' | 'no-contact' | 'large-foot-network' | 'dead-end-island' | 'duplicate-chain'
  | 'long-steps-bridge';

export interface WalkBridgeExclusion {
  osm: string;
  name: string;
  reason: ExclusionReason;
  at: LatLon;
  /** Short detail: the steps way, the detour measured, … */
  detail?: string;
}

const FLAT_FOOT = new Set(['footway', 'path', 'pedestrian']);
const CLOSED = new Set(['no', 'private', 'customers']);
const OPEN = new Set(['yes', 'designated', 'permissive']);

const metres = (a: LatLon, b: LatLon) => { const [ax, ay] = toXY(a), [bx, by] = toXY(b); return Math.hypot(ax - bx, ay - by); };
const lineMetres = (line: readonly LatLon[]) => line.slice(1).reduce((sum, point, i) => sum + metres(line[i], point), 0);
const key7 = ([lat, lon]: LatLon) => `${lat.toFixed(7)},${lon.toFixed(7)}`;
const round6 = (v: number) => Math.round(v * 1e6) / 1e6;

export function closedToPeople(tags: OsmWay['tags']): boolean {
  if (OPEN.has(tags.foot || '')) return false;
  return CLOSED.has(tags.access || '') || CLOSED.has(tags.foot || '');
}

export function isBridge(tags: OsmWay['tags']): boolean {
  return !!tags.bridge && tags.bridge !== 'no';
}

/** Why a footbridge way is not a candidate, or null when it is one. Water is checked separately. */
export function walkBridgeTagExclusion(tags: OsmWay['tags']): ExclusionReason | null {
  if (closedToPeople(tags)) return 'closed-to-people';
  if (tags.footway === 'sidewalk' || tags.footway === 'crossing') return 'sidewalk';
  if (tags.area === 'yes' || tags.indoor === 'yes' || (tags.level && tags.level !== '0')) return 'area-indoor-level';
  return null;
}

function pointInPolygon([lat, lon]: LatLon, polygon: Polygon): boolean {
  const inRing = (ring: LatLon[]) => {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [yi, xi] = ring[i], [yj, xj] = ring[j];
      if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };
  return inRing(polygon[0]) && !polygon.slice(1).some(inRing);
}

/** Water polygons indexed by bounding box on a 0.005° grid. */
export class WaterIndex {
  private cells = new Map<string, number[]>();
  private boxes: Array<[number, number, number, number]>;
  constructor(private polygons: readonly Polygon[]) {
    this.boxes = polygons.map((polygon) => {
      let s = Infinity, w = Infinity, n = -Infinity, e = -Infinity;
      for (const [lat, lon] of polygon[0]) { s = Math.min(s, lat); n = Math.max(n, lat); w = Math.min(w, lon); e = Math.max(e, lon); }
      return [s, w, n, e];
    });
    this.boxes.forEach(([s, w, n, e], index) => {
      for (let gy = Math.floor(s / 0.005); gy <= Math.floor(n / 0.005); gy++) {
        for (let gx = Math.floor(w / 0.005); gx <= Math.floor(e / 0.005); gx++) {
          const key = `${gx},${gy}`;
          (this.cells.get(key) ?? this.cells.set(key, []).get(key)!).push(index);
        }
      }
    });
  }
  contains(point: LatLon): boolean {
    const [lat, lon] = point;
    for (const index of this.cells.get(`${Math.floor(lon / 0.005)},${Math.floor(lat / 0.005)}`) ?? []) {
      const [s, w, n, e] = this.boxes[index];
      if (lat < s || lat > n || lon < w || lon > e) continue;
      if (pointInPolygon(point, this.polygons[index])) return true;
    }
    return false;
  }
}

/** The point halfway along a line. */
export function midpoint(line: readonly LatLon[]): LatLon {
  const half = lineMetres(line) / 2;
  let walked = 0;
  for (let i = 1; i < line.length; i++) {
    const step = metres(line[i - 1], line[i]);
    if (walked + step >= half && step > 0) {
      const t = (half - walked) / step;
      return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t];
    }
    walked += step;
  }
  return line[0];
}

/** Nearest point on the cycling graph's geometry, with the line it lies on. */
class ProjectionIndex {
  private cells = new Map<string, Array<{ line: number; seg: number }>>();
  constructor(readonly lines: readonly LatLon[][], private cell = 25) {
    lines.forEach((line, li) => {
      for (let s = 1; s < line.length; s++) {
        const a = toXY(line[s - 1]), b = toXY(line[s]);
        for (let gx = Math.floor(Math.min(a[0], b[0]) / cell); gx <= Math.floor(Math.max(a[0], b[0]) / cell); gx++) {
          for (let gy = Math.floor(Math.min(a[1], b[1]) / cell); gy <= Math.floor(Math.max(a[1], b[1]) / cell); gy++) {
            const key = `${gx},${gy}`;
            (this.cells.get(key) ?? this.cells.set(key, []).get(key)!).push({ line: li, seg: s });
          }
        }
      }
    });
  }
  nearest(point: LatLon, within: number): { at: LatLon; distance: number; line: number; seg: number; t: number } | null {
    const p = toXY(point);
    let best: { at: LatLon; distance: number; line: number; seg: number; t: number } | null = null;
    for (let gx = Math.floor((p[0] - within) / this.cell); gx <= Math.floor((p[0] + within) / this.cell); gx++) {
      for (let gy = Math.floor((p[1] - within) / this.cell); gy <= Math.floor((p[1] + within) / this.cell); gy++) {
        for (const { line, seg } of this.cells.get(`${gx},${gy}`) ?? []) {
          const A = this.lines[line][seg - 1], B = this.lines[line][seg];
          const a = toXY(A), b = toXY(B);
          const dx = b[0] - a[0], dy = b[1] - a[1];
          const l2 = dx * dx + dy * dy;
          const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
          const d = Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
          if (d <= within && (!best || d < best.distance)) {
            best = { at: [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], distance: d, line, seg, t };
          }
        }
      }
    }
    return best;
  }
}

/** The cycling graph as the game merges it (6 m cells), with end-to-line stitches, for ride distances. */
class RideGraph {
  private adjacency = new Map<string, Array<[string, number]>>();
  private at = new Map<string, LatLon>();
  constructor(features: readonly RoutingFeatureLike[], private lines: readonly LatLon[][], projection: ProjectionIndex) {
    for (const node of graphNodes(features).values()) {
      this.at.set(node.key, node.at);
      this.adjacency.set(node.key, []);
    }
    for (const node of graphNodes(features).values()) {
      for (const next of node.neighbours) this.adjacency.get(node.key)!.push([next, metres(node.at, this.at.get(next)!)]);
    }
    // T-junctions the extract simplified away: an end within the stitch radius of another line joins its nearer vertex.
    for (const line of lines) {
      for (const end of [line[0], line[line.length - 1]]) {
        const hit = projection.nearest(end, STITCH_METERS);
        if (!hit) continue;
        const other = this.lines[hit.line];
        const vertex = hit.t < 0.5 ? other[hit.seg - 1] : other[hit.seg];
        this.join(this.keyOf(end), this.keyOf(vertex));
      }
    }
  }
  keyOf(point: LatLon): string {
    const [x, y] = toXY(point);
    return `${Math.round(x / 6)},${Math.round(y / 6)}`;
  }
  private join(a: string, b: string) {
    if (a === b || !this.adjacency.has(a) || !this.adjacency.has(b)) return;
    const d = metres(this.at.get(a)!, this.at.get(b)!);
    this.adjacency.get(a)!.push([b, d]);
    this.adjacency.get(b)!.push([a, d]);
  }
  /** Ride metres between two points on lines (projections), or null beyond `limit`. */
  distance(from: { line: number; seg: number; at: LatLon }, to: { line: number; seg: number; at: LatLon }, limit: number): number | null {
    if (from.line === to.line && from.seg === to.seg) return metres(from.at, to.at);
    const dist = new Map<string, number>();
    const heap: Array<[number, string]> = [];
    const push = (key: string, d: number) => {
      if (d >= (dist.get(key) ?? Infinity) || !this.adjacency.has(key)) return;
      dist.set(key, d);
      heap.push([d, key]);
      let i = heap.length - 1;
      while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; }
    };
    const pop = () => {
      const top = heap[0], last = heap.pop()!;
      if (heap.length) {
        heap[0] = last;
        let i = 0;
        for (;;) {
          const l = 2 * i + 1, r = l + 1;
          let m = i;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]]; i = m;
        }
      }
      return top;
    };
    const fromLine = this.lines[from.line], toLine = this.lines[to.line];
    push(this.keyOf(fromLine[from.seg - 1]), metres(from.at, fromLine[from.seg - 1]));
    push(this.keyOf(fromLine[from.seg]), metres(from.at, fromLine[from.seg]));
    const goals = new Map([[this.keyOf(toLine[to.seg - 1]), metres(to.at, toLine[to.seg - 1])], [this.keyOf(toLine[to.seg]), metres(to.at, toLine[to.seg])]]);
    let best = Infinity;
    while (heap.length) {
      const [d, key] = pop();
      if (d !== dist.get(key)) continue;
      if (d > limit || d >= best) break;
      const extra = goals.get(key);
      if (extra !== undefined) best = Math.min(best, d + extra);
      for (const [next, w] of this.adjacency.get(key)!) push(next, d + w);
    }
    return best <= limit ? best : null;
  }
}

/** The flat foot network the cycling graph leaves out, keyed by OSM vertex. */
class FootGraph {
  readonly edges = new Map<string, Array<{ to: string; way: number; metres: number }>>();
  readonly point = new Map<string, LatLon>();
  constructor(readonly ways: readonly OsmWay[], allow: (way: OsmWay, index: number) => boolean) {
    ways.forEach((way, index) => {
      if (!allow(way, index)) return;
      for (let i = 1; i < way.line.length; i++) {
        const a = key7(way.line[i - 1]), b = key7(way.line[i]);
        this.point.set(a, way.line[i - 1]); this.point.set(b, way.line[i]);
        const d = metres(way.line[i - 1], way.line[i]);
        (this.edges.get(a) ?? this.edges.set(a, []).get(a)!).push({ to: b, way: index, metres: d });
        (this.edges.get(b) ?? this.edges.set(b, []).get(b)!).push({ to: a, way: index, metres: d });
      }
    });
  }
  /** Shortest walk from `start` (not using `skipWay`) to the first node `goal` accepts, within `limit`. */
  walk(start: LatLon, skipWays: ReadonlySet<number>, goal: (point: LatLon) => boolean, limit: number):
    { nodes: LatLon[]; ways: number[]; metres: number } | null {
    const startKey = key7(start);
    const dist = new Map([[startKey, 0]]);
    const prev = new Map<string, { from: string; way: number }>();
    const open = new Set([startKey]);
    while (open.size) {
      let current = '', best = Infinity;
      for (const key of open) { const d = dist.get(key)!; if (d < best) { best = d; current = key; } }
      open.delete(current);
      const here = this.point.get(current) ?? start;
      if (current !== startKey && goal(here)) {
        const nodes: LatLon[] = [here], ways: number[] = [];
        for (let k = current; prev.has(k); k = prev.get(k)!.from) { ways.unshift(prev.get(k)!.way); nodes.unshift(this.point.get(prev.get(k)!.from) ?? start); }
        return { nodes, ways: [...new Set(ways)], metres: best };
      }
      for (const edge of this.edges.get(current) ?? []) {
        if (skipWays.has(edge.way)) continue;
        const d = best + edge.metres;
        if (d > limit || d >= (dist.get(edge.to) ?? Infinity)) continue;
        dist.set(edge.to, d); prev.set(edge.to, { from: current, way: edge.way }); open.add(edge.to);
      }
    }
    return null;
  }
  /** Every way reachable from `start` without `skipWays`, stopping past `limit` metres of way. */
  component(start: LatLon, skipWays: ReadonlySet<number>, limit: number): { ways: Set<number>; metres: number; truncated: boolean } {
    const ways = new Set<number>();
    let total = 0;
    const seen = new Set([key7(start)]);
    const queue = [key7(start)];
    while (queue.length) {
      const key = queue.pop()!;
      for (const edge of this.edges.get(key) ?? []) {
        if (skipWays.has(edge.way)) continue;
        if (!ways.has(edge.way)) {
          ways.add(edge.way);
          total += lineMetres(this.ways[edge.way].line);
          if (total > limit) return { ways, metres: total, truncated: true };
        }
        if (!seen.has(edge.to)) { seen.add(edge.to); queue.push(edge.to); }
      }
    }
    return { ways, metres: total, truncated: false };
  }
}

/**
 * The island's paths that can be walked round and back: the 2-core of its
 * vertex graph, with `anchor` (where the bridge lands) counted as joined.
 * Stubs (and a deck that ends at steps) are pruned, so the link never adds a
 * new cul-de-sac; an island with no loop has no core.
 */
export function islandLoop(osm: readonly OsmWay[], ways: readonly number[], anchor: LatLon): { paths: LatLon[][]; ways: number[] } {
  const edgeKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  const neighbours = new Map<string, Set<string>>();
  const add = (a: string, b: string) => {
    if (a === b) return;
    (neighbours.get(a) ?? neighbours.set(a, new Set()).get(a)!).add(b);
    (neighbours.get(b) ?? neighbours.set(b, new Set()).get(b)!).add(a);
  };
  for (const w of ways) for (let i = 1; i < osm[w].line.length; i++) add(key7(osm[w].line[i - 1]), key7(osm[w].line[i]));
  const anchorKey = key7(anchor);
  const degree = (key: string) => (neighbours.get(key)?.size ?? 0) + (key === anchorKey ? 1 : 0);
  const queue = [...neighbours.keys()].filter((key) => degree(key) <= 1);
  while (queue.length) {
    const key = queue.pop()!;
    const set = neighbours.get(key);
    if (!set) continue;
    neighbours.delete(key);
    for (const next of set) {
      const other = neighbours.get(next);
      if (!other) continue;
      other.delete(key);
      if (degree(next) <= 1) queue.push(next);
    }
  }
  const kept = new Set<string>();
  for (const [key, set] of neighbours) for (const next of set) kept.add(edgeKey(key, next));
  // A loop the anchor is not on is no use: the rider must reach it.
  if (!neighbours.has(anchorKey)) return { paths: [], ways: [] };
  const paths: LatLon[][] = [];
  const usedWays: number[] = [];
  for (const w of ways) {
    const line = osm[w].line;
    let run: LatLon[] = [];
    for (let i = 1; i < line.length; i++) {
      if (kept.has(edgeKey(key7(line[i - 1]), key7(line[i])))) {
        if (!run.length) run.push(line[i - 1]);
        run.push(line[i]);
      } else if (run.length) { paths.push(run); run = []; }
    }
    if (run.length) paths.push(run);
    if (line.slice(1).some((p, i) => kept.has(edgeKey(key7(line[i]), key7(p))))) usedWays.push(w);
  }
  return { paths, ways: usedWays };
}

export interface WalkBridgeResult {
  links: WalkBridgeLink[];
  excluded: WalkBridgeExclusion[];
  candidates: number;
}

export function findWalkBridgeLinks(
  routing: readonly RoutingFeatureLike[],
  osm: readonly OsmWay[],
  water: WaterIndex,
  options: WalkBridgeOptions = {},
): WalkBridgeResult {
  const maxApproach = options.maxApproachMetres ?? 40;
  const minDetour = options.minDetourMetres ?? 250;
  const search = options.searchMetres ?? 6000;
  const maxIsland = options.maxIslandMetres ?? 600;
  const contact = options.contactMetres ?? STITCH_METERS;
  const maxFlight = options.maxStepFlightMetres ?? 15;
  const maxStepsDeck = options.maxStepsBridgeMetres ?? 30;
  const maxParkIsland = options.maxParkIslandMetres ?? 4000;

  const loaded = bikeLoadedFeatures(routing);
  const lines = loaded.flatMap((feature) => featureLines(feature).filter((line) => {
    const first = line[0], last = line[line.length - 1];
    return !(line.length > 3 && first[0] === last[0] && first[1] === last[1]);
  }));
  const projection = new ProjectionIndex(lines);
  const carried = routingIndex(loaded);
  const ride = new RideGraph(loaded, lines, projection);
  const onGraph = (point: LatLon) => !!projection.nearest(point, contact);

  // Ways the cycling graph does not carry (candidates and steps are drawn from these).
  const notCarried = new Set<number>();
  osm.forEach((way, index) => {
    if (way.line.length < 2) return;
    if (isRideablePathAdmission(way.tags)) return;
    if (!isCarried(carried, way.line)) notCarried.add(index);
  });
  // Carried foot ways stay in: a 3 m landing path the graph runs beside is how the bridge reaches it.
  const walkable = (way: OsmWay) => FLAT_FOOT.has(way.tags.highway || '')
    && !closedToPeople(way.tags) && way.tags.area !== 'yes' && way.tags.indoor !== 'yes';
  const flat = new FootGraph(osm, walkable);
  // Steps graph: the flat network plus steps, to tell "stairs-only" from "no way on".
  const stepsIndex = new Set<number>();
  osm.forEach((way, index) => { if (way.tags.highway === 'steps' && notCarried.has(index) && !closedToPeople(way.tags)) stepsIndex.add(index); });
  const withSteps = new FootGraph(osm, (way, index) => walkable(way) || stepsIndex.has(index));
  // v2 carried steps: a short flight that touches a foot-only bridge deck (or a short steps deck) at one end.
  const isSteppedDeck = (way: OsmWay) => isBridge(way.tags) && water.contains(midpoint(way.line))
    && ((FLAT_FOOT.has(way.tags.highway || '') && way.tags.highway !== 'pedestrian')
      || (way.tags.highway === 'steps' && lineMetres(way.line) <= maxStepsDeck))
    && !walkBridgeTagExclusion(way.tags);
  const deckVertices = new Set<string>();
  if (maxFlight > 0) {
    osm.forEach((way) => {
      if ((way.tags.highway === 'footway' || way.tags.highway === 'path' || way.tags.highway === 'steps') && isBridge(way.tags) && isSteppedDeck(way)) {
        for (const point of way.line) deckVertices.add(key7(point));
      }
    });
  }
  const bridgeFlight = new Set<number>();
  for (const index of stepsIndex) {
    const line = osm[index].line;
    if (isBridge(osm[index].tags) || lineMetres(line) > maxFlight) continue;
    if (deckVertices.has(key7(line[0])) || deckVertices.has(key7(line[line.length - 1]))) bridgeFlight.add(index);
  }
  const carryGraph = new FootGraph(osm, (way, index) => walkable(way) || bridgeFlight.has(index));
  // v2 park links: the park's own foot paths (sidewalks and crossings are the street's, not the park's).
  const inPark = options.inPark;
  const parkFoot = inPark ? new FootGraph(osm, (way) => walkable(way) && way.tags.footway !== 'sidewalk' && way.tags.footway !== 'crossing'
    && 2 * way.line.filter(inPark).length >= way.line.length) : null;

  const excluded: WalkBridgeExclusion[] = [];
  const links: WalkBridgeLink[] = [];
  const seenChains = new Set<string>();
  const parkPathsLinked = new Set<string>();
  const pathKey = (path: readonly LatLon[]) => path.map(key7).join(' ');
  let candidates = 0;
  const nameOf = (way: OsmWay) => (way.tags.name || way.tags['bridge:name'] || '').trim();

  for (const [index, way] of osm.entries()) {
    const tags = way.tags;
    if (!isBridge(tags) || way.line.length < 2) continue;
    const highway = tags.highway || '';
    const at = midpoint(way.line);
    // v2: a short steps deck is carried over; a long one (an overpass stair, a stair tower) stays closed.
    const stepsDeck = highway === 'steps';
    if (stepsDeck && notCarried.has(index) && water.contains(at) && (maxStepsDeck <= 0 || lineMetres(way.line) > maxStepsDeck)) {
      excluded.push({ osm: way.id, name: nameOf(way), reason: maxStepsDeck > 0 ? 'long-steps-bridge' : 'steps-bridge', at, detail: `${Math.round(lineMetres(way.line))} m` });
      continue;
    }
    if (highway !== 'footway' && highway !== 'path' && !stepsDeck) continue;
    if (!notCarried.has(index)) continue; // carried (bike-allowed, or a deck the graph already has)
    const tagReason = walkBridgeTagExclusion(tags);
    if (!water.contains(at)) {
      if (!tagReason) excluded.push({ osm: way.id, name: nameOf(way), reason: 'not-over-water', at });
      continue;
    }
    candidates++;
    if (tagReason) { excluded.push({ osm: way.id, name: nameOf(way), reason: tagReason, at }); continue; }

    const skip = new Set([index]);
    const ends = [way.line[0], way.line[way.line.length - 1]];
    // A level approach first; else (v2) one that climbs a short flight at a bridge's end, carrying the bike.
    const approach = ends.map((end) => onGraph(end)
      ? { nodes: [end], ways: [] as number[], metres: 0 }
      : flat.walk(end, skip, onGraph, maxApproach) ?? (bridgeFlight.size ? carryGraph.walk(end, skip, onGraph, maxApproach) : null));
    const carry = stepsDeck || approach.some((side) => !!side && side.ways.some((w) => bridgeFlight.has(w)));
    const stepsNote = (end: LatLon) => {
      const viaSteps = withSteps.walk(end, skip, onGraph, maxApproach);
      if (!viaSteps) return null;
      const steps = viaSteps.ways.filter((w) => stepsIndex.has(w)).map((w) => osm[w].id);
      return steps.length ? steps : null;
    };

    const makeLink = (kind: WalkBridgeLink['kind'], paths: LatLon[][], wayIndexes: number[], rideMetres: number | null): void => {
      const chainKey = [...new Set(wayIndexes)].sort((a, b) => a - b).join(',');
      if (seenChains.has(chainKey)) { excluded.push({ osm: way.id, name: nameOf(way), reason: 'duplicate-chain', at }); return; }
      seenChains.add(chainKey);
      const bridges = wayIndexes.filter((w) => isBridge(osm[w].tags)).map((w) => osm[w].id);
      const approaches = wayIndexes.filter((w) => !isBridge(osm[w].tags)).map((w) => osm[w].id);
      const rounded = paths.map((path) => path.map(([lat, lon]) => [round6(lat), round6(lon)] as LatLon)
        .filter((p, i, all) => i === 0 || p[0] !== all[i - 1][0] || p[1] !== all[i - 1][1]))
        // The loader drops closed rings (plaza outlines): a path round a pond is loaded as two halves.
        .flatMap((path) => (path.length > 3 && path[0][0] === path[path.length - 1][0] && path[0][1] === path[path.length - 1][1]
          ? [path.slice(0, Math.ceil(path.length / 2)), path.slice(Math.ceil(path.length / 2) - 1)] : [path]))
        .filter((path) => path.length >= 2);
      const length = rounded.reduce((sum, path) => sum + lineMetres(path), 0);
      links.push({
        id: `walk_${way.id.replace(/\D/g, '')}`, kind, bridges: [...new Set(bridges)], approaches: [...new Set(approaches)],
        bridgeName: nameOf(way), lengthMetres: Math.round(length * 10) / 10,
        rideMetres: rideMetres === null ? null : Math.round(rideMetres),
        detourMetres: rideMetres === null ? null : Math.round(rideMetres - length),
        ...(carry ? { carry: true } : {}),
        paths: rounded,
      });
    };

    if (approach[0] && approach[1]) {
      const a = projection.nearest(approach[0].nodes[approach[0].nodes.length - 1], contact)!;
      const b = projection.nearest(approach[1].nodes[approach[1].nodes.length - 1], contact)!;
      const chain = [...[...approach[0].nodes].reverse().slice(0, -1), ...way.line, ...approach[1].nodes.slice(1)];
      const path = [a.at, ...chain, b.at];
      const walkMetres = lineMetres(path);
      const rideMetres = ride.distance(a, b, search);
      if (rideMetres !== null && rideMetres - walkMetres < minDetour) {
        excluded.push({ osm: way.id, name: nameOf(way), reason: 'short-detour', at, detail: `ride ${Math.round(rideMetres)} m vs walk ${Math.round(walkMetres)} m` });
        continue;
      }
      makeLink('join', [path], [index, ...approach[0].ways, ...approach[1].ways], rideMetres);
      continue;
    }
    if (!approach[0] && !approach[1]) {
      const steps = stepsNote(ends[0]) ?? stepsNote(ends[1]);
      excluded.push({ osm: way.id, name: nameOf(way), reason: steps ? 'stairs-only' : 'no-contact', at, detail: steps ? `steps ${steps.join(', ')}` : undefined });
      continue;
    }
    // One side reaches the graph; the other is an island only if its flat foot network is small and closed.
    const side = approach[0] ? 1 : 0;
    const joined = approach[side ^ 1]!;
    const island = flat.component(ends[side], skip, maxIsland);
    const a = projection.nearest(joined.nodes[joined.nodes.length - 1], contact)!;
    const chain = [a.at, ...[...joined.nodes].reverse(), ...(side === 1 ? way.line : [...way.line].reverse())]
      .filter((p, i, all) => i === 0 || key7(p) !== key7(all[i - 1]));
    if (island.truncated && parkFoot && inPark!(ends[side])) {
      // v2 park link: the far side is a park whose own paths (bicycle=no or not) are walked round, up to 4 km of them.
      const park = parkFoot.component(ends[side], skip, maxParkIsland);
      const loop = park.truncated ? null : islandLoop(osm, [...park.ways], ends[side]);
      if (loop?.paths.length) {
        // A park reached by several footbridges (the Erasmuspark has three) carries its loop once: later links add
        // their bridge and only the park paths not already linked.
        const fresh = loop.paths.filter((path) => !parkPathsLinked.has(pathKey(path)));
        for (const path of fresh) parkPathsLinked.add(pathKey(path));
        makeLink('park', [chain, ...fresh], [index, ...joined.ways, ...loop.ways], null);
        continue;
      }
    }
    if (island.truncated) {
      const steps = stepsNote(ends[side]);
      excluded.push({ osm: way.id, name: nameOf(way), reason: steps ? 'stairs-only' : 'large-foot-network', at,
        detail: steps ? `steps ${steps.join(', ')}` : `> ${maxIsland} m of foot-only path beyond` });
      continue;
    }
    const core = islandLoop(osm, [...island.ways], ends[side]);
    if (!core.paths.length) {
      excluded.push({ osm: way.id, name: nameOf(way), reason: 'dead-end-island', at, detail: `${Math.round(island.metres)} m of path beyond, no loop` });
      continue;
    }
    makeLink('island', [chain, ...core.paths], [index, ...joined.ways, ...core.ways], null);
    const exitSteps = stepsNote(ends[side]);
    if (exitSteps) excluded.push({ osm: exitSteps.join(','), name: `${nameOf(way) || way.id} island exit`, reason: 'stairs-only', at, detail: 'the island\'s other exit is steps; not linked' });
  }
  return { links, excluded, candidates };
}
