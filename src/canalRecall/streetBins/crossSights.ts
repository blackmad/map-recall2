// The place of a bin from strips of several photos: where the lines of sight to it cross. Pure.
type P2 = readonly [number, number];
/** One strip: the camera, the recorded place in its middle, and how sure (0 to 100) the model is at each metre to the side. */
export interface Strip { cam: P2; at: readonly number[]; sure: readonly number[] }
const STEP = 0.1, REACH = 2.2, NEAR_M = 1.6, CROSSING = 0.35;
const sureAt = (s: Strip, side: number): number => { const { at, sure } = s, n = at.length, f = (side - at[0]) / (at[1] - at[0]), i = Math.floor(f); return i < 0 || i >= n - 1 ? 0 : sure[i] + (sure[i + 1] - sure[i]) * (f - i); };
/**
 * The best place within REACH of `record`, with how sure two crossing photos are of it together. With one photo only, or none
 * that cross, the place keeps the recorded distance and `photos` is 1.
 */
export function crossSights(record: P2, strips: readonly Strip[]): { at: P2; sure: number; photos: number } | null {
  let best: { at: P2; sure: number; photos: number } | null = null, rank = 0;
  const look = strips.map(s => { const dx = record[0] - s.cam[0], dy = record[1] - s.cam[1]; return { s, d: Math.hypot(dx, dy), a: Math.atan2(dx, dy) }; });
  for (let j = -REACH; j <= REACH; j += STEP) for (let i = -REACH; i <= REACH; i += STEP) {
    if (i * i + j * j > REACH * REACH) continue;
    const seen: { v: number; a: number }[] = [];
    for (const l of look) { const dx = record[0] + i - l.s.cam[0], dy = record[1] + j - l.s.cam[1]; if (Math.hypot(dx, dy) < NEAR_M) continue; const a = Math.atan2(dx, dy); let t = a - l.a; t -= Math.round(t / (2 * Math.PI)) * 2 * Math.PI; seen.push({ v: sureAt(l.s, t * l.d), a }); }
    if (!seen.length) continue;
    seen.sort((p, q) => q.v - p.v); const two = seen.find(q => q !== seen[0] && Math.abs(Math.sin(q.a - seen[0].a)) > CROSSING);
    const sure = two ? (seen[0].v + two.v) / 2 : seen[0].v, near = 1 - 0.06 * Math.hypot(i, j), r = (two && two.v > 35 ? 1.2 : 1) * sure * near;
    if (r > rank) { rank = r; best = { at: [record[0] + i, record[1] + j], sure, photos: two && two.v > 35 ? 2 : 1 }; }
  }
  return best;
}
