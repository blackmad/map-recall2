// A post never stands where the bike rides: from inside a ridden surface it steps over the nearest edge. Pure.
type P2 = readonly [number, number];
const inside = (x: number, y: number, rings: readonly (readonly P2[])[]): boolean => { let odd = false; for (const g of rings) for (let i = 0, j = g.length - 1; i < g.length; j = i++) if (g[i][1] > y !== g[j][1] > y && x < (g[j][0] - g[i][0]) * (y - g[i][1]) / (g[j][1] - g[i][1]) + g[i][0]) odd = !odd; return odd; };
/** Where a post at `at` may stand: `at` itself, up to `most` metres away and `clear` off the edge, or null when it is too far in. */
export function stepOut(at: P2, ridden: readonly (readonly (readonly P2[])[])[], most: number, clear: number): P2 | null {
  const free = (p: P2) => !ridden.some(r => inside(p[0], p[1], r));
  if (free(at)) return at;
  let best: { p: P2; m: number } | null = null;
  for (const r of ridden) for (const g of r) for (let i = 0, j = g.length - 1; i < g.length; j = i++) {
    const ex = g[i][0] - g[j][0], ey = g[i][1] - g[j][1], l = ex * ex + ey * ey; if (l < 1e-6) continue;
    const t = Math.max(0, Math.min(1, ((at[0] - g[j][0]) * ex + (at[1] - g[j][1]) * ey) / l)), qx = g[j][0] + ex * t, qy = g[j][1] + ey * t, m = Math.hypot(qx - at[0], qy - at[1]);
    if (m > most || (best && best.m <= m)) continue;
    const k = m > 1e-6 ? (m + clear) / m : 1, p: P2 = [at[0] + (qx - at[0]) * k, at[1] + (qy - at[1]) * k];
    if (free(p)) best = { p, m };
  }
  return best?.p ?? null;
}
