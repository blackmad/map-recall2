/** Counts for check.ts: the homes' street doors the data asks for against the ones the mesher drew (frontProbe `home`). */
export interface ProbedFront { id: string; tile: string; L: number; s0: number; s1: number; line: { x0: number; y0: number; ux: number; uy: number }; home?: { want: number; here: number; bays: Array<[number, number]>; wall: Array<[number, number]>; /** Drawn in a wall without a front. */ alone?: number } }
export interface DoorCount { wanted: number; drawn: number; missing: string[]; covered: string[]; narrow: string[]; unseen: string[] }

/** Metres. A drawn door narrower than this is a sliver. */
export const NARROW_M = 0.7;

/**
 * `doors`: pand id -> the doors the data holds. A pand may be probed in more than one tile or tier: each wall counts once.
 * `covered`: a door in the wall that the shop front, or another door, stands over. `unseen`: no front was built for the pand.
 */
export function countDoors(fronts: readonly ProbedFront[], doors: Readonly<Record<string, readonly unknown[]>>): DoorCount {
  const by = new Map<string, Map<string, ProbedFront>>();
  for (const f of fronts) {
    const walls = by.get(f.id) ?? new Map<string, ProbedFront>();
    walls.set([f.line.x0, f.line.y0, f.line.ux, f.line.uy, f.s0].map(v => v.toFixed(1)).join(), f);
    by.set(f.id, walls);
  }
  const out: DoorCount = { wanted: 0, drawn: 0, missing: [], covered: [], narrow: [], unseen: [] };
  for (const [id, want] of Object.entries(doors)) {
    if (!want.length) continue;
    const walls = by.get(id);
    if (!walls) { out.unseen.push(id); continue; }
    let drawn = 0, covered = false, narrow = false;
    for (const f of walls.values()) {
      const all = [...f.home?.bays ?? [], ...f.home?.wall ?? []].sort((p, q) => p[0] - q[0]);
      drawn += all.length + (f.home?.alone ?? 0);
      if (all.some(([a, b]) => b - a < NARROW_M)) narrow = true;
      if (all.some(([a], i) => i > 0 && a < all[i - 1][1] - 1e-6) || (f.home?.wall ?? []).some(([a, b]) => b > f.s0 + 1e-6 && a < f.s1 - 1e-6)) covered = true;
    }
    out.wanted += want.length; out.drawn += Math.min(drawn, want.length);
    for (let i = drawn; i < want.length; i++) out.missing.push(id);
    if (covered) out.covered.push(id);
    if (narrow) out.narrow.push(id);
  }
  return out;
}
