// Raised roads that lie on the ground all the same: a ramp up a bank (lane bridge-ends 2026-12-26).
//
// The survey gives a ramp to a car park's roof or a viaduct the bridge's level. With no bridge modelled there the polygon was left out and bare land
// showed (52.390617, 4.915599). Most such polygons do stand clear of the ground, and the measured ground runs on level under those. Where it climbs
// evenly along the way on the polygon, the road lies on it: ten polygons in the city, 1,758 m2 that showed bare land.
import type { Vec2 } from './surface.js';

interface RaisedIndex { records: readonly { h: number }[]; own: number; ringsOf(k: number): readonly (readonly Vec2[])[]; findAll(x: number, y: number): readonly number[] }
interface Way { points: readonly Vec2[]; tags: Readonly<Record<string, string>> }

/** The climb along the way, its steepest metre and its mean slope, metres; the way's least length on the polygon. */
const CLIMB_MIN_M = 1, STEP_MAX_M = 0.35, SLOPE_MAX = 0.2, LENGTH_MIN_M = 6;

const isYes = (v: string | undefined) => !!v && v !== 'no';

/** The cell's own raised polygons that lie on climbing ground. `carried`: something modelled carries a road there (a deck, water). */
export function climbingRaised(index: RaisedIndex, ways: readonly Way[], ground: (x: number, y: number) => number, carried: (x: number, y: number) => boolean): Set<number> {
  const out = new Set<number>(), boxes: { k: number; b: [number, number, number, number] }[] = [];
  for (let k = 0; k < index.own; k++) {
    if (index.records[k].h < 1) continue;
    const b: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const p of index.ringsOf(k)[0] ?? []) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); }
    boxes.push({ k, b });
  }
  if (!boxes.length) return out;
  const never = new Set<number>();
  for (const w of ways) {
    const on = new Map<number, number[]>();
    for (let i = 1; i < w.points.length; i++) {
      const [p, q] = [w.points[i - 1], w.points[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (!boxes.some(({ b }) => Math.max(p[0], q[0]) >= b[0] && Math.min(p[0], q[0]) <= b[2] && Math.max(p[1], q[1]) >= b[1] && Math.min(p[1], q[1]) <= b[3])) continue;
      for (let t = 0; t < l; t += 1) {
        const x = p[0] + (q[0] - p[0]) * t / l, y = p[1] + (q[1] - p[1]) * t / l;
        for (const k of index.findAll(x, y)) {
          if (k >= index.own || index.records[k].h < 1) continue;
          if (carried(x, y)) never.add(k);
          const z = on.get(k); if (z) z.push(ground(x, y)); else on.set(k, [ground(x, y)]);
        }
      }
    }
    for (const [k, z] of on) {
      if (z.length < 4) continue;
      if (isYes(w.tags.bridge) || isYes(w.tags.tunnel)) { never.add(k); continue; }
      const climb = Math.abs(z[z.length - 1] - z[0]);
      if (z.length >= LENGTH_MIN_M && climb > CLIMB_MIN_M && climb > 0.8 * (Math.max(...z) - Math.min(...z)) && climb / z.length < SLOPE_MAX && z.every((v, i) => !i || Math.abs(v - z[i - 1]) < STEP_MAX_M)) out.add(k);
    }
  }
  for (const k of never) out.delete(k);
  return out;
}
