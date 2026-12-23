// How well a live shopfront's bay sits on the opening its model leaves for it (`npm run check:bay-fit`).

/** A wall triangle's cut at the measuring height: [from, to] metres along the bay, 0 at its left end. */
export type WallSpan = readonly [number, number];

/** What stands left and right of the bay's middle: the wall's distance from each end of the bay, m; positive on `left`
 *  means wall inside the bay's left end, positive on `right` an opening that runs past its right end. */
export interface BayFit { left: number; right: number }

/** A free-standing piece inside the bay up to this wide is a post between two panes, not the wall beside the opening. */
export const POST_MAX_M = 0.2;
/** The same for a pier inside a long front, where wall stands at both ends of the bay to measure against. */
export const PIER_MAX_M = 0.6;
/** The cuts joined where they touch, without the posts and piers that stand inside the bay. */
const walls = (cuts: readonly WallSpan[], lengthM: number): WallSpan[] => {
  const joined: [number, number][] = [];
  for (const [a, b] of [...cuts].sort((p, q) => p[0] - q[0])) {
    const last = joined.at(-1);
    if (last && a <= last[1] + 0.005) last[1] = Math.max(last[1], b); else joined.push([a, b]);
  }
  const near = (from: number, to: number, end: number) => from < end + 0.3 && to > end - 0.3;
  const max = joined.some(([a, b]) => near(a, b, 0)) && joined.some(([a, b]) => near(a, b, lengthM)) ? PIER_MAX_M : POST_MAX_M;
  return joined.filter(([a, b]) => b - a > max || near(a, b, 0) || near(a, b, lengthM) || b <= 0 || a >= lengthM);
};

/** null when no wall stands on one side, or when wall crosses the bay's middle (nothing to measure against). */
export function bayFit(cuts: readonly WallSpan[], lengthM: number): BayFit | null {
  const mid = lengthM / 2, spans = walls(cuts, lengthM);
  let lo = -Infinity, hi = Infinity;
  for (const [a, b] of spans) {
    if (a < mid && b > mid) return null;
    if (b <= mid) lo = Math.max(lo, b); else hi = Math.min(hi, a);
  }
  return Number.isFinite(lo) && Number.isFinite(hi) ? { left: lo, right: hi - lengthM } : null;
}

/** A front stands beside its opening when both ends are off the same way by more than `tolM`: a gap at one end, wall at the other. */
export const SLIP_TOL_M = 0.08;
export const slipped = (f: BayFit, tolM = SLIP_TOL_M): boolean => Math.min(Math.abs(f.left), Math.abs(f.right)) > tolM && f.left * f.right > 0;
