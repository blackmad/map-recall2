/**
 * Pure placement helpers for facade-mounted flags (`prideFlag` and `house-flag`):
 * flags must mount on solid building material (piers/masonry), never on windows
 * or above the wall's top.
 */

export type WallWindowRect = { a0: number; a1: number; z0: number; z1: number };

/**
 * Solid building-material intervals along `[minA, maxA]` at mounting height `z`,
 * excluding any window openings whose vertical band overlaps `z` (with clearance).
 * Returns `[]` when `z` is outside `[base + 0.1, top - 0.15]`.
 */
export function solidWallRunsAtZ(
  minA: number,
  maxA: number,
  z: number,
  base: number,
  top: number,
  windows: readonly WallWindowRect[],
  clearM = 0.14,
  minRunM = 0.12,
  zClearM = 0.12,
): Array<[number, number]> {
  if (maxA - minA < minRunM || z < base + 0.1 || z > top - 0.15) return [];
  let runs: Array<[number, number]> = [[minA, maxA]];
  for (const w of windows) {
    if (z < w.z0 - zClearM || z > w.z1 + zClearM) continue;
    const c0 = w.a0 - clearM, c1 = w.a1 + clearM;
    runs = runs.flatMap(([r0, r1]) => {
      if (c1 <= r0 || c0 >= r1) return [[r0, r1] as [number, number]];
      const out: Array<[number, number]> = [];
      if (c0 > r0) out.push([r0, c0]);
      if (c1 < r1) out.push([c1, r1]);
      return out;
    });
  }
  return runs.filter(([r0, r1]) => r1 - r0 >= minRunM);
}

/**
 * Pick a mounting position `x` along one of the solid-wall `runs`.
 * If `preferredX` is already inside a run (with `marginM` to its edges), keeps `preferredX`;
 * otherwise picks the center of the widest run (or `null` if no run is wide enough).
 */
export function pickSolidWallX(
  runs: ReadonlyArray<readonly [number, number]>,
  preferredX?: number,
  marginM = 0.06,
): number | null {
  if (!runs.length) return null;
  if (preferredX !== undefined) {
    for (const [r0, r1] of runs) {
      if (preferredX >= r0 + marginM && preferredX <= r1 - marginM) return preferredX;
    }
  }
  let best = runs[0], bestLen = runs[0][1] - runs[0][0];
  for (let i = 1; i < runs.length; i++) {
    const len = runs[i][1] - runs[i][0];
    if (len > bestLen) { best = runs[i]; bestLen = len; }
  }
  return (best[0] + best[1]) / 2;
}
