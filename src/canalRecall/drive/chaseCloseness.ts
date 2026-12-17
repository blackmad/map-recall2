// A closer chase camera that pulls back where the corridor matters.
//
// Design rethink (2026-12-17, classic change 4): the rider read as ~10 px in
// chase view, "watching a diorama from a helicopter". The chase camera now
// moves in while you ride along a street and pulls back to today's framing
// when you stand still (the start of a ride stays zoomed out, user
// 2026-10-24) and as a bend or junction on the route comes up, so the turn
// and the streets around it stay on screen.
//
// `closeness` is 0 (today's chase) .. 1 (closest). The world view turns it
// into extra map zoom and a slightly lower camera (engine/gameCamera.ts).

/** Extra map zoom at closeness 1 (log2: +0.9 is ~1.9x closer). */
export const CHASE_CLOSE_ZOOM = 0.9;
/** Extra pitch at closeness 1, degrees (a larger pitch is a lower camera). */
export const CHASE_CLOSE_PITCH = 4;
/** Speed fraction of top speed where the camera starts moving in, and where it is fully in. */
export const CLOSE_SPEED_FROM = 0.15;
export const CLOSE_SPEED_FULL = 0.55;
/** A bend this close (metres) pulls the camera fully back; beyond `CLOSE_BEND_CLEAR_M` it does not pull at all. */
export const CLOSE_BEND_BACK_M = 18;
export const CLOSE_BEND_CLEAR_M = 65;
/** A change of heading over this many degrees is a bend worth seeing. */
export const BEND_DEG = 35;
/** Seconds to move in (slow) and to pull back (quicker). */
export const CLOSE_IN_TAU_S = 1.6;
export const CLOSE_OUT_TAU_S = 0.55;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (t: number): number => { const x = clamp01(t); return x * x * (3 - 2 * x); };

/** How close the camera wants to be for a speed fraction and the distance to the next bend (Infinity: none). */
export function closenessTarget(speedFraction: number, bendAheadM: number): number {
  const speed = smooth((speedFraction - CLOSE_SPEED_FROM) / (CLOSE_SPEED_FULL - CLOSE_SPEED_FROM));
  const bend = Number.isFinite(bendAheadM)
    ? smooth((bendAheadM - CLOSE_BEND_BACK_M) / (CLOSE_BEND_CLEAR_M - CLOSE_BEND_BACK_M))
    : 1;
  return speed * bend;
}

/** One frame-rate independent step of `current` toward `target`: in slowly, out quicker. */
export function stepCloseness(current: number, target: number, dtS: number, reducedMotion = false): number {
  if (!Number.isFinite(current)) return clamp01(target);
  if (reducedMotion || !(dtS > 0)) return clamp01(target);
  const tau = target < current ? CLOSE_OUT_TAU_S : CLOSE_IN_TAU_S;
  const next = current + (target - current) * (1 - Math.exp(-Math.min(dtS, 0.25) / tau));
  return Math.abs(target - next) < 1e-3 ? clamp01(target) : clamp01(next);
}

export interface Pt { x: number; y: number }

/**
 * Metres along `path` from the point nearest `at` to the first bend: where the
 * route's heading, sampled every `stepM`, has turned more than `BEND_DEG` from
 * the heading at the rider. Infinity when the route runs straight for
 * `lookM`, or there is no route. `pxPerM` converts world px to metres.
 * `hint` is the last nearest index (returned as `index`), so a frame scans a
 * short window.
 */
export function bendAhead(
  path: readonly Pt[] | null | undefined,
  at: Pt,
  pxPerM: number,
  hint = 0,
  lookM = 90,
  stepM = 8,
): { distanceM: number; index: number } {
  const n = path?.length ?? 0;
  if (!path || n < 2 || !(pxPerM > 0)) return { distanceM: Infinity, index: 0 };
  let best = -1, bestD = Infinity;
  const scan = (from: number, to: number) => {
    for (let i = Math.max(0, from); i < Math.min(n, to); i++) {
      const d = (path[i].x - at.x) ** 2 + (path[i].y - at.y) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    }
  };
  scan(hint - 20, hint + 60);
  // Far off the hinted stretch (a new route, or a long way off it): scan the whole path.
  if (best < 0 || bestD > (40 * pxPerM) ** 2) scan(0, n);
  // Off the route altogether: no bend to frame.
  if (bestD > (40 * pxPerM) ** 2) return { distanceM: Infinity, index: Math.max(0, best) };
  // Resample ahead at `stepM`, then compare each sample's heading with the first.
  const step = stepM * pxPerM;
  const samples: Pt[] = [path[best]];
  let carried = 0;
  let travelled = 0;
  for (let i = best; i < n - 1 && travelled < lookM * pxPerM + step; i++) {
    const a = path[i], b = path[i + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len <= 0) continue;
    let s = step - carried;
    while (s <= len) {
      samples.push({ x: a.x + (b.x - a.x) * (s / len), y: a.y + (b.y - a.y) * (s / len) });
      s += step;
    }
    carried = len - (s - step);
    travelled += len;
  }
  if (samples.length < 3) return { distanceM: Infinity, index: best };
  const heading = (p: Pt, q: Pt) => Math.atan2(q.y - p.y, q.x - p.x);
  const first = heading(samples[0], samples[1]);
  for (let k = 1; k < samples.length - 1; k++) {
    const h = heading(samples[k], samples[k + 1]);
    const turn = Math.abs(Math.atan2(Math.sin(h - first), Math.cos(h - first))) * 180 / Math.PI;
    if (turn > BEND_DEG) return { distanceM: k * stepM, index: best };
  }
  return { distanceM: Infinity, index: best };
}

/** `?chaseClose=0` keeps today's fixed chase framing. */
export function chaseCloseEnabled(search: string): boolean {
  try { return new URLSearchParams(search).get('chaseClose') !== '0'; } catch { return true; }
}
