// Water levels read from the banks (pure), for water no waterschap level covers.
//
// elevation-v1/water-levels.json takes its levels from AGV's peilgebieden. North of the IJ the waterschap is another one
// (Hollands Noorderkwartier), as it is in a strip west and south of the city, so those polders fell back on the canal
// belt's -0.40 m NAP. Their land lies at -1.5 to -4 m: the ditches hung above their own banks and the road beside them
// (Bloemendalergouw 52.40807, 5.02485: water 0.7 m over the road), and under the raised sheet the cut land showed the
// pale overview. The relief beside the water says where the surface can be at most.
//
// Rule: a polygon at the default level with more than half its bank BANK_LOW_M or more below it (the IJmeer and the Nieuwe Meer have low
// forelands and stay, so open water has no step at a cell edge) takes the
// low bank (10th percentile, 2.5 m out) less BANK_FREEBOARD_M. Polygons that touch and whose banks agree within
// BANK_AGREE_M are one water and share the level, so a ditch has no step where a cell edge cuts it; none ends up less
// than BANK_MIN_FREEBOARD_M under its own low bank.

/** Water surface under the low bank. AGV's own polders have 0.2 to 0.6 m there (deciles 1 to 5 over 5,644 polygons). */
export const BANK_FREEBOARD_M = 0.25;
export const BANK_MIN_FREEBOARD_M = 0.12;
export const BANK_LOW_M = 0.05;
export const BANK_AGREE_M = 0.4;

export interface BankedWater {
  /** Level now, NAP metres. */
  nap: number;
  /** Bank heights round the polygon, NAP metres (points with no relief left out). */
  banks: readonly number[];
}

export function percentile(values: readonly number[], f: number): number {
  const s = [...values].sort((a, b) => a - b);
  return s[Math.floor(f * (s.length - 1))];
}

/**
 * The level of every polygon, in order: unchanged where the water already lies under its banks. `touching` are index
 * pairs of polygons that meet.
 */
export function levelsFromBanks(waters: readonly BankedWater[], touching: readonly (readonly [number, number])[], defaultNap: number): number[] {
  const low = waters.map(w => w.banks.length && w.nap === defaultNap && percentile(w.banks, 0.5) < defaultNap - BANK_LOW_M ? percentile(w.banks, 0.1) : null);
  const parent = waters.map((_, i) => i);
  const root = (i: number): number => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  // The closest banks join first, and a group never spans more than BANK_AGREE_M, so a chain of ditches cannot drift.
  const lo = low.map(v => v ?? 0), hi = low.map(v => v ?? 0);
  const pairs = touching.filter(([a, b]) => low[a] !== null && low[b] !== null).sort((p, q) => Math.abs(low[p[0]]! - low[p[1]]!) - Math.abs(low[q[0]]! - low[q[1]]!));
  for (const [a, b] of pairs) {
    const ra = root(a), rb = root(b);
    if (ra === rb || Math.max(hi[ra], hi[rb]) - Math.min(lo[ra], lo[rb]) > BANK_AGREE_M) continue;
    parent[rb] = ra; lo[ra] = Math.min(lo[ra], lo[rb]); hi[ra] = Math.max(hi[ra], hi[rb]);
  }
  const groups = new Map<number, { v: number; n: number }[]>();
  waters.forEach((w, i) => { if (low[i] !== null) { const r = root(i); (groups.get(r) ?? groups.set(r, []).get(r)!).push({ v: low[i]!, n: w.banks.length }); } });
  const level = new Map<number, number>();
  for (const [r, members] of groups) {
    members.sort((a, b) => a.v - b.v);
    const total = members.reduce((s, m) => s + m.n, 0);
    let seen = 0;
    level.set(r, members.find(m => (seen += m.n) >= total / 2)!.v - BANK_FREEBOARD_M);
  }
  return waters.map((w, i) => low[i] === null ? w.nap : Math.round(Math.min(level.get(root(i))!, low[i]! - BANK_MIN_FREEBOARD_M) * 100) / 100);
}
