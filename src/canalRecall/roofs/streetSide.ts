// Which long side of a one-ridge house faces its street. The kit draws both sides of a saddle alike, so a house with a long
// and a short roof side gets the wall its street sees (laser-saddles.ts writes the answer beside the slopes).
export type Pt = readonly [number, number];
/** The outline's middle, the ridge angle (degrees counter-clockwise from east) and the half span across it. */
export interface SaddleBox { mid: Pt; deg: number; halfM: number }

const REACH_M = 35, CLEARER_M = 3;

/** -1: the side with the smaller v (left in LaserRow), 1: the other, 0: neither side has a street clearly nearer. */
export function streetSideOf(box: SaddleBox, ways: Iterable<readonly [Pt, Pt]>): -1 | 0 | 1 {
  const a = (box.deg * Math.PI) / 180, n: Pt = [-Math.sin(a), Math.cos(a)], best = { [-1]: Infinity, [1]: Infinity } as Record<-1 | 1, number>;
  const walls = ([-1, 1] as const).map(s => ({ s, x: box.mid[0] + s * n[0] * box.halfM, y: box.mid[1] + s * n[1] * box.halfM }));
  for (const [p, q] of ways) for (const { s, x, y } of walls) {
    const dx = q[0] - p[0], dy = q[1] - p[1], len2 = dx * dx + dy * dy;
    const t = len2 ? Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / len2)) : 0;
    const ox = p[0] + t * dx - x, oy = p[1] + t * dy - y, d = Math.hypot(ox, oy);
    // In front of the wall, within 60 degrees of straight ahead: not the street past the gable end.
    if (d <= REACH_M && s * (ox * n[0] + oy * n[1]) >= d * 0.5) best[s] = Math.min(best[s], d);
  }
  return best[-1] + CLEARER_M < best[1] ? -1 : best[1] + CLEARER_M < best[-1] ? 1 : 0;
}
