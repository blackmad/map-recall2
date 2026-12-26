// Raised roads that lie on the ground all the same: a ramp up a bank (lane bridge-ends 2026-12-26).
//
// The survey gives a ramp to a car park's roof or a viaduct the bridge's level. With no bridge modelled there the polygon was left out and bare land
// showed (52.390617, 4.915599). Most such polygons do stand clear of the ground, and the measured ground runs on level under those. Where it climbs
// evenly along the way on the polygon, the road lies on it, and so does what the way runs on to at the top, with what lies
// against that at the same height: 35 polygons in the city, 5,312 m2 that showed bare land.
import type { Vec2 } from './surface.js';

interface RaisedIndex { records: readonly { h: number }[]; own: number; ringsOf(k: number): readonly (readonly Vec2[])[]; findAll(x: number, y: number): readonly number[] }
interface Way { points: readonly Vec2[]; tags: Readonly<Record<string, string>> }

/** The climb along the way, its steepest metre and its mean slope, metres; the way's least length on the polygon. */
const CLIMB_MIN_M = 1, STEP_MAX_M = 0.35, SLOPE_MAX = 0.2, LENGTH_MIN_M = 6;
/** How far under the ramp's top the ground may lie past it, metres. */
const TOP_FALL_M = 0.5;
/** One end of a polygon against it may lie this much lower or higher, metres (the bank's edge); the tiles ways are looked up by. */
const EDGE_FALL_M = 1, TILE_M = 32;
/** The neighbours' raised roads are followed this far from the cell's own, metres. */
const NEAR_M = 150;
/** Two polygons this near each other touch, metres; at most about so many points of one are asked for its height. */
const TOUCH_M = 0.2, SAMPLES = 400;

const isYes = (v: string | undefined) => !!v && v !== 'no';

/** The cell's own raised polygons that lie on climbing ground. The neighbours' are followed as well: a car park goes on past the cell's edge. `carried`: something modelled carries a road there (a deck, water). */
export function climbingRaised(index: RaisedIndex, ways: readonly Way[], ground: (x: number, y: number) => number, carried: (x: number, y: number) => boolean): Set<number> {
  const out = new Set<number>(), boxes: { k: number; b: [number, number, number, number] }[] = [];
  for (let k = 0; k < index.records.length; k++) {
    if (index.records[k].h < 1) continue;
    const b: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const p of index.ringsOf(k)[0] ?? []) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); }
    boxes.push({ k, b });
  }
  // A cell with none of its own has nothing to draw.
  if (!boxes.length || boxes[0].k >= index.own) return out;
  const reach: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { k, b } of boxes) if (k < index.own) { reach[0] = Math.min(reach[0], b[0] - NEAR_M); reach[1] = Math.min(reach[1], b[1] - NEAR_M); reach[2] = Math.max(reach[2], b[2] + NEAR_M); reach[3] = Math.max(reach[3], b[3] + NEAR_M); }
  for (let i = boxes.length - 1; i >= 0; i--) { const { b } = boxes[i]; if (b[0] > reach[2] || b[2] < reach[0] || b[1] > reach[3] || b[3] < reach[1]) boxes.splice(i, 1); }
  const tiles = new Set<string>(), tile = (v: number) => Math.floor(v / TILE_M), boxOf = new Map(boxes.map(q => [q.k, q.b]));
  for (const { b } of boxes) for (let i = tile(b[0]); i <= tile(b[2]); i++) for (let j = tile(b[1]); j <= tile(b[3]); j++) tiles.add(`${i},${j}`);
  const never = new Set<number>(), tops: { k: number; next: number[] }[] = [];
  for (const w of ways) {
    const on = new Map<number, number[]>(), along: { z: number; ks: number[] }[] = [];
    for (let i = 1; i < w.points.length; i++) {
      const [p, q] = [w.points[i - 1], w.points[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      for (let t = 0; t < l; t += 1) {
        const x = p[0] + (q[0] - p[0]) * t / l, y = p[1] + (q[1] - p[1]) * t / l;
        if (!tiles.has(`${tile(x)},${tile(y)}`)) { along.push({ z: NaN, ks: [] }); continue; }
        const ks = index.findAll(x, y).filter(k => index.records[k].h >= 1), z = ks.length ? ground(x, y) : NaN;
        along.push({ z, ks });
        for (const k of ks) {
          if (carried(x, y)) never.add(k);
          const l = on.get(k); if (l) l.push(z); else on.set(k, [z]);
        }
      }
    }
    const ramps: [number, number][] = [];
    for (const [k, z] of on) {
      if (z.length < 4) continue;
      if (isYes(w.tags.bridge) || isYes(w.tags.tunnel)) { never.add(k); continue; }
      const climb = Math.abs(z[z.length - 1] - z[0]);
      if (z.length >= LENGTH_MIN_M && climb > CLIMB_MIN_M && climb > 0.8 * (Math.max(...z) - Math.min(...z)) && climb / z.length < SLOPE_MAX && z.every((v, i) => !i || Math.abs(v - z[i - 1]) < STEP_MAX_M)) { out.add(k); ramps.push([k, Math.max(...z)]); }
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
  const heights = (k: number): number[] => {
    const b = boxOf.get(k)!, z: number[] = [], step = Math.max(0.5, Math.sqrt((b[2] - b[0]) * (b[3] - b[1]) / SAMPLES));
    for (let x = b[0] + step / 2; x < b[2]; x += step) for (let y = b[1] + step / 2; y < b[3]; y += step) if (index.findAll(x, y).includes(k)) { if (carried(x, y)) return []; z.push(ground(x, y)); }
    return z.sort((p, q) => p - q);
  };
  for (let n = 0; n < flat.length; n++) {
    const from = boxOf.get(flat[n])!, own = heights(flat[n]), level = own[own.length >> 1];
    for (const { k, b } of boxes) {
      if (out.has(k) || never.has(k) || b[0] > from[2] + TOUCH_M || b[2] < from[0] - TOUCH_M || b[1] > from[3] + TOUCH_M || b[3] < from[1] - TOUCH_M) continue;
      const ring = index.ringsOf(k)[0], touches = ring.some((p, i) => {
        const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / l * TOUCH_M, ny = -(q[0] - p[0]) / l * TOUCH_M;
        for (let t = 0.25; t < l; t += 0.5) { const x = p[0] + (q[0] - p[0]) * t / l, y = p[1] + (q[1] - p[1]) * t / l; if (index.findAll(x + nx, y + ny).includes(flat[n]) || index.findAll(x - nx, y - ny).includes(flat[n])) return true; }
        return false;
      });
      if (!touches) continue;
      const z = heights(k);
      if (z.length && Math.abs(z[z.length >> 1] - level) < TOP_FALL_M && z[Math.floor(z.length * 0.05)] > level - EDGE_FALL_M && z[Math.floor(z.length * 0.95)] < level + EDGE_FALL_M) { out.add(k); flat.push(k); }
    }
  }
  for (const k of out) if (k >= index.own) out.delete(k);
  return out;
}
