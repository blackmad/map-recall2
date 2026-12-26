// Raised roads that lie on the ground all the same: a ramp up a bank (lane bridge-ends 2026-12-26).
//
// The survey gives a ramp to a car park's roof or a viaduct the bridge's level. With no bridge modelled there the polygon was left out and bare land
// showed (52.390617, 4.915599). Most such polygons do stand clear of the ground, and the measured ground runs on level under those. Where it climbs
// evenly along the way on the polygon, the road lies on it, and so does what the way runs on to at the top: twelve polygons in the city, 4,122 m2 that showed
// bare land.
import type { Vec2 } from './surface.js';

interface RaisedIndex { records: readonly { h: number }[]; own: number; ringsOf(k: number): readonly (readonly Vec2[])[]; findAll(x: number, y: number): readonly number[] }
interface Way { points: readonly Vec2[]; tags: Readonly<Record<string, string>> }

/** The climb along the way, its steepest metre and its mean slope, metres; the way's least length on the polygon. */
const CLIMB_MIN_M = 1, STEP_MAX_M = 0.35, SLOPE_MAX = 0.2, LENGTH_MIN_M = 6;
/** How far under the ramp's top the ground may lie past it, metres. */
const TOP_FALL_M = 0.5;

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
  const never = new Set<number>(), tops: { k: number; next: number[] }[] = [];
  for (const w of ways) {
    const on = new Map<number, number[]>(), along: { z: number; ks: number[] }[] = [];
    for (let i = 1; i < w.points.length; i++) {
      const [p, q] = [w.points[i - 1], w.points[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (!boxes.some(({ b }) => Math.max(p[0], q[0]) >= b[0] && Math.min(p[0], q[0]) <= b[2] && Math.max(p[1], q[1]) >= b[1] && Math.min(p[1], q[1]) <= b[3])) continue;
      for (let t = 0; t < l; t += 1) {
        const x = p[0] + (q[0] - p[0]) * t / l, y = p[1] + (q[1] - p[1]) * t / l;
        const ks = index.findAll(x, y).filter(k => k < index.own && index.records[k].h >= 1), z = ground(x, y);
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
        if (Math.abs(q.z - along[i].z) >= STEP_MAX_M || q.z < top - TOP_FALL_M || !q.ks.length) break;
        for (const j of q.ks) reached.set(j, (reached.get(j) ?? 0) + 1);
      }
      tops.push({ k, next: [...reached].filter(([, n]) => n >= 4).map(([j]) => j) });
    }
  }
  // Not from a ramp that a bridge carries.
  for (const { k, next } of tops) if (!never.has(k)) for (const j of next) out.add(j);
  for (const k of never) out.delete(k);
  return out;
}
