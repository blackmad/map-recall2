/**
 * Fronts of horizontal timber boards (weatherboarding, "rabat"): the wall is built from lapped courses instead of a flat
 * colour, so it catches light and shade like the real thing. Each course leans out at its foot and tucks under the one above;
 * planks of 3 to 5 m take one of a few tones, so weathered wood does not read as paint. Openings are cut as in
 * modern-front-kit.ts (`opening` works on a boarded face unchanged) and get a casing standing proud of the boards.
 *
 * First used on the Zeeburgerdijk (timber rows of 2002, lane building coverage 2026-12-22); the wooden dyke houses of Noord
 * are the reason it is a kit.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addPolys, geom, P, type Col, type Face, type FR, type Hole} from './modern-front-kit';
import {holedWall} from '../../src/canalRecall/landmarks/holedWall';

type Pt = [number, number, number];
type Quad = {pts: Pt[]};
export type BoardOpts = {
  /** Height of one course. */ course?: number;
  /** How far the foot of a course stands off the wall. */ lap?: number;
  /** Plank tones, the first the most common. */ tones: Col[];
  /** Different numbers give different plank joints and tones. */ seed?: number;
  /** Leave the lowest metres of the wall bare (a plinth or a steel edge drawn there by the caller). */ foot?: number;
  /** Top of the wall at t (a roof line falling along the wall); planks are cut along it. */
  topAt?: (t: number) => number;
};

/** The boards' tops stand this far off the wall behind them: closer and the two would fight for the same pixels. */
export const PROUD = 0.032;
/** Open joint between two planks; also keeps every plank its own small sheet for the hole audit. */
const JOINT = 0.006;
/** A steady pseudo-random number in 0..1: the same wall gets the same planks in every export. */
const dice = (a: number, b: number, c: number) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };

/** Free stretches of 0..len between openings over the height ya..yb. */
export function freeRuns(len: number, holes: readonly {t0: number; t1: number; y0: number; y1: number}[], ya: number, yb: number): [number, number][] {
  const cuts = holes.filter(h => h.y0 < yb - 1e-6 && h.y1 > ya + 1e-6).map(h => [Math.max(0, h.t0), Math.min(len, h.t1)]).sort((p, q) => p[0] - q[0]);
  const out: [number, number][] = [];
  let at = 0;
  for (const [a, b] of cuts) { if (a > at + 1e-6) out.push([at, a]); at = Math.max(at, b); }
  if (at < len - 1e-6) out.push([at, len]);
  return out;
}

/** The boards of one wall as quads per tone, in wall-local (t, y, o). Pure, so it is tested without a model. */
export function boardQuads(W: {len: number; y0: number; y1: number; holes: readonly Hole[]}, o: BoardOpts): Map<Col, Quad[]> {
  const F = {...W, y0: W.y0 + (o.foot ?? 0)};
  const course = o.course ?? 0.24, lap = o.lap ?? 0.035, seed = o.seed ?? 1, out = new Map<Col, Quad[]>();
  const put = (c: Col, pts: Pt[]) => { const list = out.get(c); if (list) list.push({pts}); else out.set(c, [{pts}]); };
  const n = Math.max(1, Math.round((F.y1 - F.y0) / course)), h = (F.y1 - F.y0) / n;
  for (let k = 0; k < n; k++) {
    const ya = F.y0 + k * h, yb = ya + h, lean = (y: number) => PROUD + lap * (yb - y) / h;
    // plank joints of this course
    const joints = [0];
    for (let t = 1 + 3 * dice(seed, k, 0), j = 1; t < F.len; t += 3 + 2 * dice(seed, k, j), j++) joints.push(t);
    joints.push(F.len);
    // a window head or sill inside the course splits it, so boards end exactly at the opening
    const ys = [...new Set([ya, yb, ...F.holes.flatMap(q => [q.y0, q.y1]).filter(y => y > ya + 1e-3 && y < yb - 1e-3)])].sort((p, q) => p - q);
    for (let s = 0; s + 1 < ys.length; s++) {
      const [y0, y1] = [ys[s], ys[s + 1]];
      for (const [a, b] of freeRuns(F.len, F.holes, y0, y1)) for (let j = 0; j + 1 < joints.length; j++) {
        let t0 = Math.max(a, joints[j]), t1 = Math.min(b, joints[j + 1]);
        if (o.topAt) {
          // cut the plank where the roof line comes down through this course
          const h0 = o.topAt(t0) - yb, h1 = o.topAt(t1) - yb;
          if (h0 < 0 && h1 < 0) continue;
          if (h0 < 0) t0 += (t1 - t0) * h0 / (h0 - h1); else if (h1 < 0) t1 = t0 + (t1 - t0) * h0 / (h0 - h1);
        }
        t1 -= JOINT;
        if (t1 - t0 < 0.02) continue;
        const r = dice(seed + 9, k, j), c = o.tones[r < 0.5 ? 0 : 1 + Math.floor((r - 0.5) * 2 * (o.tones.length - 1)) % Math.max(1, o.tones.length - 1)] ?? o.tones[0];
        put(c, [[t0, y0, lean(y0)], [t1, y0, lean(y0)], [t1, y1, lean(y1)], [t0, y1, lean(y1)]]);
        if (s === 0) put(c, [[t0, ya, PROUD - 0.01], [t1, ya, PROUD - 0.01], [t1, ya, PROUD + lap], [t0, ya, PROUD + lap]]);
      }
    }
  }
  return out;
}

/** Draw a boarded wall: a flat closed wall with its openings, the boards standing off it. `F` is a Face literal, never one from `face()`. */
export function boardedWall(b: BuildingTools, F: Face, o: BoardOpts) {
  for (const [c, qs] of boardQuads(F, o)) addPolys(b, F.f, qs, c);
  const a = o.topAt?.(0) ?? F.y1, z = o.topAt?.(F.len) ?? F.y1, y1 = Math.min(a, z, F.y1), hw = holedWall(F.len, F.y0, y1, F.holes);
  addPolys(b, F.f, hw.face as Quad[], o.tones[0]);
  F.holes.forEach((h, i) => {
    addPolys(b, F.f, hw.reveals[i] as Quad[], h.reveal ?? o.tones[0]);
    if (h.back) addPolys(b, F.f, [hw.backs[i] as Quad], h.back);
  });
  // the wedge under a falling roof line
  if (Math.abs(a - z) > 1e-3) addPolys(b, F.f, [{pts: a > z ? [[0, y1, 0], [F.len, y1, 0], [0, a, 0]] : [[0, y1, 0], [F.len, y1, 0], [F.len, z, 0]]}], o.tones[0]);
}
/** A wall to hand to `opening` and then `boardedWall`. */
export const boardFace = (F: FR, y0: number, y1: number, c: Col): Face => ({...F, y0, y1, c, holes: []});

/** Flat casing round an opening, `w` wide, its face `out` off the wall. */
export function casing(b: BuildingTools, F: FR, t: number, y: number, w: number, h: number, c: Col, cw = 0.08, out = 0.11) {
  const [a, z, lo, hi] = [t - w / 2, t + w / 2, y, y + h], [A, Z, L, H] = [a - cw, z + cw, lo - cw, hi + cw];
  addPolys(b, F.f, [
    {pts: [[A, L, out], [Z, L, out], [z, lo, out], [a, lo, out]]}, {pts: [[Z, L, out], [Z, H, out], [z, hi, out], [z, lo, out]]},
    {pts: [[Z, H, out], [A, H, out], [a, hi, out], [z, hi, out]]}, {pts: [[A, H, out], [A, L, out], [a, lo, out], [a, hi, out]]},
    {pts: [[A, L, 0], [Z, L, 0], [Z, L, out], [A, L, out]]}, {pts: [[A, H, out], [Z, H, out], [Z, H, 0], [A, H, 0]]},
    {pts: [[A, L, 0], [A, L, out], [A, H, out], [A, H, 0]]}, {pts: [[Z, L, out], [Z, L, 0], [Z, H, 0], [Z, H, out]]},
    {pts: [[a, lo, out], [z, lo, out], [z, lo, 0], [a, lo, 0]]}, {pts: [[a, hi, 0], [z, hi, 0], [z, hi, out], [a, hi, out]]},
    {pts: [[a, lo, 0], [a, hi, 0], [a, hi, out], [a, lo, out]]}, {pts: [[z, lo, out], [z, hi, out], [z, hi, 0], [z, lo, 0]]},
  ], c);
}

/** Closed solid between two quads of native points listed the same way round (a sloping roof slab, a wedge). */
export function solid(b: BuildingTools, lower: Pt[], upper: Pt[], c: Col) {
  const n = lower.length, mid = [...lower, ...upper].reduce((m, p) => m.add(new T.Vector3(...p).multiplyScalar(1 / (2 * n))), new T.Vector3()), pos: number[] = [];
  const quad = (q: Pt[]) => {
    const v = q.map(p => new T.Vector3(...p)), normal = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])), centre = v.reduce((m, p) => m.add(p.clone().multiplyScalar(1 / v.length)), new T.Vector3());
    const w = normal.dot(centre.sub(mid)) < 0 ? [...q].reverse() : q;
    for (let i = 1; i + 1 < w.length; i++) pos.push(...w[0], ...w[i], ...w[i + 1]);
  };
  quad(lower); quad(upper);
  for (let i = 0; i < n; i++) quad([lower[i], lower[(i + 1) % n], upper[(i + 1) % n], upper[i]]);
  b.add(geom(pos), c);
}
export {P};
