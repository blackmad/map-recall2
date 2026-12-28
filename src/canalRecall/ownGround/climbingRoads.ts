// Raised roads that lie on the ground all the same: a ramp up a bank (lane bridge-ends 2026-12-26).
//
// The survey gives a ramp to a car park's roof or a viaduct the bridge's level. With no bridge modelled there the polygon was left out and bare land
// showed (52.390617, 4.915599). Most such polygons do stand clear of the ground, and the measured ground runs on level under those. Where it climbs
// evenly along the way on the polygon, the road lies on it, and so does what the way runs on to at the top, with what lies
// against that at the same height: 45 polygons in the city, 5,580 m2 that showed bare land.
import { emptyMesh, vertex, type MeshArrays } from './drape.js';
import type { HeightFn, Vec2 } from './surface.js';

interface RaisedIndex { records: readonly { h: number }[]; own: number; ringsOf(k: number): readonly (readonly Vec2[])[]; findAll(x: number, y: number): readonly number[] }
interface Way { points: readonly Vec2[]; tags: Readonly<Record<string, string>> }

/** The climb along the way, its steepest metre and its mean slope, metres; the way's least length on the polygon. */
const CLIMB_MIN_M = 1, STEP_MAX_M = 0.35, SLOPE_MAX = 0.2, LENGTH_MIN_M = 6;
/** How far under the ramp's top the ground may lie past it, metres. */
const TOP_FALL_M = 0.5;
/** A polygon against it may lie this much lower or higher where they do not touch, metres, a quarter of it lower still (the bank's edge); the tiles ways are looked up by. */
const EDGE_FALL_M = 1, TILE_M = 32, HELD_MAX = 0.1;
/** The neighbours' raised roads are followed this far from the cell's own, metres. */
const NEAR_M = 150;
/** Two polygons this near each other touch, metres; at most about so many points of one are asked for its height. */
const TOUCH_M = 0.2, SAMPLES = 400;
/** A wall is drawn from this height on, and stands this deep in the ground, metres. */
const WALL_MIN_M = 0.03, WALL_FOOT_M = 0.1;

const isYes = (v: string | undefined) => !!v && v !== 'no';

/** The steepest a road or path climbs over SLOPE_OVER_M, rise over run; steeper is the bank at a bridge's end, though OSM has no bridge there (a footway dips
 * 5 m and climbs again at 52.388784, 4.836892; the Karspeldreef at 52.3117, 4.9663). Mapped steps may be steeper. */
const ROAD_SLOPE_MAX = 0.2, SLOPE_OVER_M = 3;
/** A car park keeps its level to its edge: where the ground falls more than EDGE_SAG_M under what lies EDGE_REACH_M further in, metres. */
const EDGE_REACH_M = 2.5, EDGE_SAG_M = 0.15;

/** `heights`: the polygons to draw, each with its road's level; `on`: is a point on one of them, a neighbour's too? */
export interface ClimbingRoads { heights: Map<number, HeightFn>; on: (x: number, y: number) => boolean }

/** The cell's own raised polygons that lie on climbing ground, level from side to side as a built ramp is: the bank it stands on fell away under half of one. The neighbours' are followed as well: a car park goes on past the cell's edge. `carried`: something modelled carries a road there (a deck, water). */
export function climbingRaised(index: RaisedIndex, ways: readonly Way[], ground: (x: number, y: number) => number, carried: (x: number, y: number) => boolean): ClimbingRoads {
  const out = new Set<number>(), heights = new Map<number, HeightFn>(), on = (x: number, y: number) => index.findAll(x, y).some(k => out.has(k)), boxes: { k: number; b: [number, number, number, number] }[] = [];
  for (let k = 0; k < index.records.length; k++) {
    if (index.records[k].h < 1) continue;
    const b: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const p of index.ringsOf(k)[0] ?? []) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); }
    boxes.push({ k, b });
  }
  // A cell with none of its own has nothing to draw.
  if (!boxes.length || boxes[0].k >= index.own) return { heights, on };
  const reach: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { k, b } of boxes) if (k < index.own) { reach[0] = Math.min(reach[0], b[0] - NEAR_M); reach[1] = Math.min(reach[1], b[1] - NEAR_M); reach[2] = Math.max(reach[2], b[2] + NEAR_M); reach[3] = Math.max(reach[3], b[3] + NEAR_M); }
  for (let i = boxes.length - 1; i >= 0; i--) { const { b } = boxes[i]; if (b[0] > reach[2] || b[2] < reach[0] || b[1] > reach[3] || b[3] < reach[1]) boxes.splice(i, 1); }
  const tiles = new Set<string>(), tile = (v: number) => Math.floor(v / TILE_M), boxOf = new Map(boxes.map(q => [q.k, q.b]));
  for (const { b } of boxes) for (let i = tile(b[0]); i <= tile(b[2]); i++) for (let j = tile(b[1]); j <= tile(b[3]); j++) tiles.add(`${i},${j}`);
  const never = new Set<number>(), tops: { k: number; next: number[] }[] = [];
  for (const w of ways) {
    const under = new Map<number, number[]>(), along: { x: number; y: number; z: number; ks: number[] }[] = [];
    for (let i = 1; i < w.points.length; i++) {
      const [p, q] = [w.points[i - 1], w.points[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      for (let t = 0; t < l; t += 1) {
        const x = p[0] + (q[0] - p[0]) * t / l, y = p[1] + (q[1] - p[1]) * t / l;
        if (!tiles.has(`${tile(x)},${tile(y)}`)) { along.push({ x, y, z: NaN, ks: [] }); continue; }
        const ks = index.findAll(x, y).filter(k => index.records[k].h >= 1), z = ks.length ? ground(x, y) : NaN;
        along.push({ x, y, z, ks });
        for (const k of ks) {
          if (carried(x, y)) never.add(k);
          const l = under.get(k); if (l) l.push(z); else under.set(k, [z]);
        }
      }
    }
    const ramps: [number, number][] = [];
    for (const [k, z] of under) {
      if (z.length < 4) continue;
      if (isYes(w.tags.bridge) || isYes(w.tags.tunnel)) { never.add(k); continue; }
      const climb = Math.abs(z[z.length - 1] - z[0]);
      if (z.length >= LENGTH_MIN_M && climb > CLIMB_MIN_M && climb > 0.8 * (Math.max(...z) - Math.min(...z)) && climb / z.length < SLOPE_MAX && z.every((v, i) => !i || Math.abs(v - z[i - 1]) < STEP_MAX_M)) {
        ramps.push([k, Math.max(...z)]);
        if (w.tags.highway !== 'steps' && z.some((v, i) => i >= SLOPE_OVER_M && Math.abs(v - z[i - SLOPE_OVER_M]) > ROAD_SLOPE_MAX * SLOPE_OVER_M)) continue;
        out.add(k); if (!heights.has(k)) heights.set(k, levelAlong(along.filter(q => q.ks.includes(k)), ground));
      }
    }
    // What the way runs on to at the ramp's top without a step lies on the same ground: a car park (52.390773, 4.915094). Lower it may be the street
    // under a viaduct, which the measured ground shows with the bridge taken out.
    for (const [k, top] of ramps) for (const dir of [1, -1]) {
      const reached = new Map<number, number>();
      for (let i = dir > 0 ? along.reduce((a, q, n) => (q.ks.includes(k) ? n : a), 0) : along.findIndex(q => q.ks.includes(k)); i + dir >= 0 && i + dir < along.length; i += dir) {
        const q = along[i + dir];
        if (!q.ks.length || Math.abs(q.z - along[i].z) >= STEP_MAX_M || q.z < top - TOP_FALL_M) break;
        for (const j of q.ks) reached.set(j, (reached.get(j) ?? 0) + 1);
      }
      tops.push({ k, next: [...reached].filter(([, n]) => n >= 4).map(([j]) => j) });
    }
  }
  // Not from a ramp that a bridge carries.
  const flat: number[] = [];
  for (const { k, next } of tops) if (!never.has(k)) for (const j of next) if (!never.has(j) && !out.has(j)) { out.add(j); flat.push(j); }
  for (const k of never) out.delete(k);
  // And what lies against it at the same height, though no way runs there: the car park's parking rows.
  const groundOn = (k: number): number[] => {
    const b = boxOf.get(k)!, z: number[] = []; let held = 0; const step = Math.max(0.5, Math.sqrt((b[2] - b[0]) * (b[3] - b[1]) / SAMPLES));
    for (let x = b[0] + step / 2; x < b[2]; x += step) for (let y = b[1] + step / 2; y < b[3]; y += step) if (index.findAll(x, y).includes(k)) { if (carried(x, y)) held++; else z.push(ground(x, y)); }
    // The fringe of a bridge beside it is no bridge under it.
    return held > HELD_MAX * (held + z.length) ? [] : z.sort((p, q) => p - q);
  };
  for (let n = 0; n < flat.length; n++) {
    const from = boxOf.get(flat[n])!;
    for (const { k, b } of boxes) {
      if (out.has(k) || never.has(k) || b[0] > from[2] + TOUCH_M || b[2] < from[0] - TOUCH_M || b[1] > from[3] + TOUCH_M || b[3] < from[1] - TOUCH_M) continue;
      // The ground along the edge they share: a car park may slope over its length, so its pieces' own middles differ.
      const ring = index.ringsOf(k)[0], shared: number[] = [];
      ring.forEach((p, i) => {
        const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / l * TOUCH_M, ny = -(q[0] - p[0]) / l * TOUCH_M;
        for (let t = 0.25; t < l; t += 0.5) { const x = p[0] + (q[0] - p[0]) * t / l, y = p[1] + (q[1] - p[1]) * t / l; if (index.findAll(x + nx, y + ny).includes(flat[n]) || index.findAll(x - nx, y - ny).includes(flat[n])) shared.push(ground(x, y)); }
      });
      if (!shared.length) continue;
      shared.sort((p, q) => p - q);
      const z = groundOn(k), level = shared[shared.length >> 1];
      if (z.length && z[z.length >> 2] > level - EDGE_FALL_M && z[Math.floor(z.length * 0.95)] < level + EDGE_FALL_M) { out.add(k); flat.push(k); }
    }
  }
  const top = new Set(flat), onTop = (x: number, y: number) => index.findAll(x, y).some(k => top.has(k));
  const level: HeightFn = (x, y) => {
    const g = ground(x, y);
    let z = g;
    for (let a = 0; a < 8; a++) { const u = x + EDGE_REACH_M * Math.cos(a * Math.PI / 4), v = y + EDGE_REACH_M * Math.sin(a * Math.PI / 4); if (onTop(u, v)) z = Math.max(z, ground(u, v) - EDGE_SAG_M); }
    return z;
  };
  for (const k of flat) heights.set(k, level);
  for (const k of heights.keys()) if (k >= index.own || !out.has(k)) heights.delete(k);
  return { heights, on };
}

/** A ramp's level: the ground under the nearest point of its way, and never under the ground itself. */
function levelAlong(line: readonly { x: number; y: number; z: number }[], ground: HeightFn): HeightFn {
  return (x, y) => {
    let best = Infinity, z = line[0].z;
    for (let i = 0; i + 1 < line.length; i++) {
      const a = line[i], b = line[i + 1], dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(a.x + dx * t - x, a.y + dy * t - y);
      if (d < best) { best = d; z = a.z + (b.z - a.z) * t; }
    }
    return Math.max(z, ground(x, y));
  };
}

/** The walls under the climbing roads' open edges, down to the ground: from a road's top (`lift` over its level) where nothing of them lies past the edge. */
export function climbingWalls(index: RaisedIndex, roads: ClimbingRoads, ground: HeightFn, lift: (k: number) => number): MeshArrays {
  const m = emptyMesh();
  for (const [k, height] of roads.heights) for (const ring of index.ringsOf(k)) for (let i = 0; i < ring.length; i++) {
    const p = ring[i], q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(l), up = lift(k);
    if (l < 0.01) continue;
    const nx = (q[1] - p[1]) / l * TOUCH_M, ny = -(q[0] - p[0]) / l * TOUCH_M;
    for (let j = 0; j < n; j++) {
      const at = (t: number): Vec2 => [p[0] + (q[0] - p[0]) * t / n, p[1] + (q[1] - p[1]) * t / n], a = at(j), b = at(j + 1), c = at(j + 0.5);
      if (roads.on(c[0] + nx, c[1] + ny) && roads.on(c[0] - nx, c[1] - ny)) continue;
      const za = height(a[0], a[1]), zb = height(b[0], b[1]), ga = ground(a[0], a[1]), gb = ground(b[0], b[1]);
      if (za - ga < WALL_MIN_M && zb - gb < WALL_MIN_M) continue;
      const v = [vertex(m, a[0], a[1], za + up), vertex(m, b[0], b[1], zb + up), vertex(m, b[0], b[1], gb - WALL_FOOT_M), vertex(m, a[0], a[1], ga - WALL_FOOT_M)];
      m.indices.push(v[0], v[1], v[2], v[0], v[2], v[3], v[0], v[2], v[1], v[0], v[3], v[2]);
    }
  }
  return m;
}
