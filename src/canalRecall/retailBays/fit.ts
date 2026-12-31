// How well a live shopfront's bay sits on the opening its model leaves for it (`npm run check:bay-fit`).

/** A wall triangle's cut at the measuring height: [from, to] metres along the bay, 0 at its left end. */
export type WallSpan = readonly [number, number];

/** What stands left and right of the bay's middle: the wall's distance from each end of the bay, m; positive on `left`
 *  means wall inside the bay's left end, positive on `right` an opening that runs past its right end. */
export interface BayFit { left: number; right: number }

/** Thinner than this is the edge of a sheet, not a wall, m. */
const SLIVER_M = 0.03;
/** A strip up to this wide with glass on both sides of it, at least END_M to either end, is a post or column standing before
 *  the glass, not the opening's wall, m. A bay beside its opening stood up to half a metre off, so nearer strips count as wall. */
const POST_MAX_M = 0.6, END_M = 0.8;

/** The wall as it stands: a rectangle is cut as two triangles, so its pieces are joined before they are judged. */
function joined(spans: readonly WallSpan[]): [number, number][] {
  const out: [number, number][] = [];
  for (const [a, b] of [...spans].sort((p, q) => p[0] - q[0])) {
    const last = out[out.length - 1];
    if (last && a <= last[1] + 0.005) last[1] = Math.max(last[1], b); else out.push([a, b]);
  }
  return out;
}

/** null when no wall stands on one side, or when wall crosses the bay's middle (nothing to measure against). */
export function bayFit(spans: readonly WallSpan[], lengthM: number): BayFit | null {
  const mid = lengthM / 2;
  let lo = -Infinity, hi = Infinity;
  for (const [a, b] of joined(spans)) {
    if (b - a < SLIVER_M || (b - a <= POST_MAX_M && a > END_M && b < lengthM - END_M)) continue;
    if (a < mid && b > mid) return null;
    if (b <= mid) lo = Math.max(lo, b); else hi = Math.min(hi, a);
  }
  return Number.isFinite(lo) && Number.isFinite(hi) ? { left: lo, right: hi - lengthM } : null;
}

/** A front stands beside its opening when both ends are off the same way by more than `tolM`: a gap at one end, wall at the other. */
export const SLIP_TOL_M = 0.08;
export const slipped = (f: BayFit, tolM = SLIP_TOL_M): boolean => Math.min(Math.abs(f.left), Math.abs(f.right)) > tolM && f.left * f.right > 0;

/** A pier or window post inside a bay is narrower than this, m. */
export const POST_M = 0.6;
/** The walls without the posts that stand free inside the bay: a post in the middle of a wide front hides where its
 *  ends are. Anything touching an end, or wider than a post, stays. */
export function withoutPosts(spans: readonly WallSpan[], lengthM: number): WallSpan[] {
  const runs: Array<{ from: number; to: number; parts: WallSpan[] }> = [];
  for (const s of [...spans].sort((p, q) => p[0] - q[0])) {
    const last = runs.at(-1);
    if (last && s[0] <= last.to + 0.02) { last.to = Math.max(last.to, s[1]); last.parts.push(s); } else runs.push({ from: s[0], to: s[1], parts: [s] });
  }
  return runs.filter(r => !(r.from > 0.3 && r.to < lengthM - 0.3 && r.to - r.from < POST_M)).flatMap(r => r.parts);
}
