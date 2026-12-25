// Gates across alleys (pure, DOM-free). Between two houses the game left a passage open to the yards behind, where the
// real street has a wall with a door in it (feedback 0019fa3d "is there really an alley here?", Lauriergracht). The
// city's base map records those walls: a BGT `scheiding` line (muur or hek) from the corner of one house to the next.
// `scripts/own-ground/build-alley-gates.ts` picks those lines and stores them as `gate` / `bars` lines in ground-extras.
//
// Known: where the wall stands and how wide it is. Not known: its height and its door, so those are plain defaults read
// off the street photos of 20 of them (2026-12-25): head-high or more, a door in every one that could be read.

import type { MeshArrays } from './drape.js';
import { beam } from './parks.js';
import type { HeightFn, Vec2 } from './surface.js';

/** `gate`: a wall with a door (BGT muur); `bars`: an iron gate (BGT hek). */
export type AlleyGateKind = 'gate' | 'bars';

/** The widths a closed alley mouth has, metres: narrower is a seam between houses, wider is a yard. */
export const ALLEY_GATE_WIDTH = { min: 0.6, max: 5 } as const;
export const ALLEY_GATE_H = { gate: 2.5, bars: 2.1 } as const;
/** The wall runs on this far into the house at each end: the survey and the drawn house differ by up to this, metres. */
const BURY_M = 0.3;
/** A mouth up to this wide is all door; a wider one is a wall with a door in the middle; from the second on, two leaves. */
const ALL_DOOR_M = 1.7, TWO_LEAVES_M = 3.2;

type RGB = [number, number, number];
/** Vertex colours are linear light: a brick of 0.42 on screen is 0.15 here. */
const BRICK: RGB = [0.15, 0.066, 0.043], CAP: RGB = [0.37, 0.34, 0.29], IRON: RGB = [0.014, 0.017, 0.017];
/** Door paint of the old city: green, blue, near-black, brown. */
const PAINT: readonly RGB[] = [[0.01, 0.042, 0.025], [0.014, 0.028, 0.07], [0.017, 0.017, 0.017], [0.09, 0.034, 0.015]];

/** The same gate gets the same paint on every machine. */
const pick = (id: string, n: number): number => { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % n; };

/** Draw one closed alley mouth from `a` to `b` (its two house corners); returns its width. */
export function alleyGate(m: MeshArrays, a: Vec2, b: Vec2, kind: AlleyGateKind, id: string, height: HeightFn): number {
  const w = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (w < 0.1) return 0;
  const ux = (b[0] - a[0]) / w, uy = (b[1] - a[1]) / w;
  const z = Math.min(height(a[0], a[1]), height(b[0], b[1])), h = ALLEY_GATE_H[kind];
  // A box between two distances along the mouth and two heights, `t` thick.
  const box = (s0: number, s1: number, z0: number, z1: number, t: number, c: RGB) => {
    const zm = z + (z0 + z1) / 2;
    beam(m, [a[0] + ux * s0, a[1] + uy * s0, zm], [a[0] + ux * s1, a[1] + uy * s1, zm], t, z1 - z0, c);
  };
  if (kind === 'bars') {
    for (const at of [0.15, h - 0.2]) box(-BURY_M, w + BURY_M, at, at + 0.05, 0.05, IRON);
    const n = Math.max(2, Math.round(w / 0.14));
    for (let k = 0; k <= n; k++) box(w * k / n - 0.0125, w * k / n + 0.0125, 0.05, h, 0.025, IRON);
    return w;
  }
  const paint = PAINT[pick(id, PAINT.length)], frame: RGB = [paint[0] * 0.7, paint[1] * 0.7, paint[2] * 0.7];
  const allDoor = w <= ALL_DOOR_M, leaves = allDoor ? (w > 1.2 ? 2 : 1) : w >= TWO_LEAVES_M ? 2 : 1;
  const doorW = allDoor ? w - 0.12 : leaves === 2 ? 2 : 1, d0 = (w - doorW) / 2, d1 = d0 + doorW, doorH = allDoor ? h - 0.25 : 2.1;
  // The wall round the door, its cap, then the door a hand's width back from both faces.
  if (d0 > 0) { box(-BURY_M, d0, -0.3, h, 0.24, allDoor ? frame : BRICK); box(d1, w + BURY_M, -0.3, h, 0.24, allDoor ? frame : BRICK); }
  box(d0, d1, doorH, h, 0.24, allDoor ? frame : BRICK);
  box(-BURY_M, w + BURY_M, h, h + 0.07, 0.32, CAP);
  for (let k = 0; k < leaves; k++) {
    const s0 = d0 + doorW * k / leaves + 0.004, s1 = d0 + doorW * (k + 1) / leaves - 0.004;
    box(s0, s1, 0.03, doorH, 0.08, paint);
    for (const [y0, y1] of [[0.2, 0.95], [1.1, doorH - 0.15]]) box(s0 + 0.12, s1 - 0.12, y0, y1, 0.11, frame);
  }
  return w;
}
