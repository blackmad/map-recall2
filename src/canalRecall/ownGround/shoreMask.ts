// The land's cut at a quay, true to the shore. The cut is a distance field on a one metre raster, read smoothly between its
// points. Where a quay turns, or a canal is narrower than a few metres, that field rounds the corner off: the land then ran up
// to half a metre past the wall and showed as a pale splinter over the water (Atlas Maiorbrug 52.37454, 4.87933, 26 Dec 2026).
// Here the field is corrected until it says "water" just outside every shore and "land" under the coping's inner half, where it said so before.

import { maskDistance, type WaterMask } from './water.js';
import type { HeightFn, Vec2 } from './surface.js';

/** Every this far (m) along a shore the field is asked. */
const ASK_M = 0.25;
/** Just outside the wall it must say water, and this far inland (still under the coping, QUAY_CAP_M) land, m. */
export const OUTSIDE_M = 0.03, INLAND_M = 0.25;
/** By this much, m: a mask texel holds steps of 3 cm. */
const SURE_M = 0.02;
const SWEEPS = 12;

/**
 * The mask's distances with the cut moved on to these shores (land right of a→b). Only points beside a wrong answer change;
 * the outside wins where both cannot be had (a pier narrower than the raster), since the coping covers the inside.
 * `keep(x, y)`: land outside the shore that is meant to be there (a quay head the survey has in the mapped water).
 */
export function trueToShores(m: WaterMask, shores: readonly (readonly Vec2[])[], rect: readonly [number, number, number, number], keep?: (x: number, y: number) => boolean): Float32Array {
  const { x0, y0, res, width: w, height: h, range } = m, s = Float32Array.from(m.sdf);
  const ask: number[] = [];
  for (const l of shores) for (let k = 0; k + 1 < l.length; k++) {
    const [ax, ay] = l[k], dx = l[k + 1][0] - ax, dy = l[k + 1][1] - ay, len = Math.hypot(dx, dy);
    if (len < 1e-3 || Math.max(ax, ax + dx) < rect[0] || Math.min(ax, ax + dx) > rect[2] || Math.max(ay, ay + dy) < rect[1] || Math.min(ay, ay + dy) > rect[3]) continue;
    const nx = dy / len, ny = -dx / len, n = Math.max(1, Math.ceil(len / ASK_M));
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = ax + dx * t, y = ay + dy * t; if (!keep?.(x - nx * OUTSIDE_M, y - ny * OUTSIDE_M)) ask.push(x, y, nx, ny); }
  }
  /** Moves the field at a point to `want`, by the least change of the four raster points round it, when it lies on the wrong side of it. */
  const hold = (x: number, y: number, want: number): boolean => {
    const fx = (x - x0) / res - 0.5, fy = (y - y0) / res - 0.5, i = Math.floor(fx), j = Math.floor(fy);
    if (i < 0 || j < 0 || i + 1 >= w || j + 1 >= h) return false;
    const u = fx - i, v = fy - j, a = j * w + i, c = a + w;
    const ka = (1 - u) * (1 - v), kb = u * (1 - v), kc = (1 - u) * v, kd = u * v;
    const d = s[a] * ka + s[a + 1] * kb + s[c] * kc + s[c + 1] * kd;
    if (want < 0 ? d <= want : d >= want) return false;
    const f = (want - d) / (ka * ka + kb * kb + kc * kc + kd * kd), put = (k: number, by: number) => { s[k] = Math.max(-range, Math.min(range, s[k] + by)); };
    put(a, f * ka); put(a + 1, f * kb); put(c, f * kc); put(c + 1, f * kd);
    return true;
  };
  // Behind the wall the land only keeps what it had: put back where the raster has none, it grew a knob beside a bridge's opening (52.34415, 4.83699).
  const back: number[] = [];
  for (let k = 0; k < ask.length; k += 4) { const x = ask[k] + ask[k + 2] * INLAND_M, y = ask[k + 1] + ask[k + 3] * INLAND_M; if (maskDistance(m, x, y) >= 0) back.push(x, y); }
  for (let sweep = 0; sweep < SWEEPS; sweep++) {
    let moved = false;
    for (let k = 0; k < back.length; k += 2) if (hold(back[k], back[k + 1], SURE_M)) moved = true;
    for (let k = 0; k < ask.length; k += 4) if (hold(ask[k] - ask[k + 2] * OUTSIDE_M, ask[k + 1] - ask[k + 3] * OUTSIDE_M, -SURE_M)) moved = true;
    if (!moved) break;
  }
  return s;
}

/** Land this far (m) outside a quay's wall shows as a splinter from the other bank. */
const PAST_M = 0.06, PAST_ASK_M = 0.1;
/** Metres of these shores where the land goes on past a wall with a stone edge (`quay`, `land`: the drawn heights; `kept`: the land's cut). */
export function landPastWall(shores: readonly (readonly Vec2[])[], land: HeightFn, quay: HeightFn, kept: (x: number, y: number) => boolean): { m: number; at: Vec2 | null } {
  let m = 0, at: Vec2 | null = null;
  for (const l of shores) for (let k = 0; k + 1 < l.length; k++) {
    const dx = l[k + 1][0] - l[k][0], dy = l[k + 1][1] - l[k][1], len = Math.hypot(dx, dy), n = Math.max(1, Math.round(len / PAST_ASK_M));
    if (len < 1e-3) continue;
    const nx = dy / len, ny = -dx / len;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = l[k][0] + dx * t, y = l[k][1] + dy * t, X = x - nx * PAST_M, Y = y - ny * PAST_M;
      if (!kept(X, Y) || quay(x + nx * 0.15, y + ny * 0.15) === -Infinity || land(X, Y) === -Infinity || quay(X, Y) !== -Infinity) continue;
      m += len / n; at ??= [X, Y];
    }
  }
  return { m, at };
}
