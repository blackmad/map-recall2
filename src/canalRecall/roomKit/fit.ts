/**
 * The largest room a plot has space for behind a shop window. Amsterdam's side walls rarely stand square to the street:
 * at a slanted end the building is a hand deep behind the glass and four metres deep a step further on. A square room
 * would take the shallow end's depth for its whole width; this one keeps its depth and lets a side wall follow the slant.
 */
/** Along the glass from a0 to a1 the building leaves `d` metres behind it. */
export type DepthSpan = readonly [a0: number, a1: number, d: number];
/** `depth` behind the glass; at the back the left and right walls stand `tl` and `tr` metres in from their ends at the glass. */
export type RoomFit = { depth: number; tl: number; tr: number };

/** Shallower than this there is no room to show. Under some 1.2 m it is a lit window: a back wall, no display before it (layout.ts). */
export const MIN_DEPTH_M = 0.6;
/** A back wall narrower than this, or than this share of the glass, is a wedge no shop fits in. */
const MIN_BACK_M = 0.5, MIN_BACK_SHARE = 0.25;
/** A span this narrow is read at its shallow end (a slant is shallowest there); a wider one is as shallow all along. */
export const STEP_M = 0.15;
/** A slant is held this far off the building's own wall; a smaller slant is no slant. */
const SLANT_CLEAR_M = 0.06;

/** Fit a room into [r0, r1] of the glass line, at most `maxM` deep; null when no room of MIN_DEPTH_M fits. */
export function fitRoom(spans: readonly DepthSpan[], r0: number, r1: number, maxM: number): RoomFit | null {
  const W = r1 - r0, list = [...spans].sort((p, q) => p[0] - q[0]), shallow = Math.min(maxM, ...list.map(s => s[2]));
  let best: RoomFit | null = null, area = 0;
  const depths = [shallow]; for (let d = maxM; d >= MIN_DEPTH_M - 1e-9; d -= 0.25) if (d > shallow) depths.push(d);
  for (const depth of depths) {
    if (depth < MIN_DEPTH_M) continue;
    // The widest stretch that is deep enough; what is shallower lies to its left or its right.
    let from = 0, to = -1;
    for (let i = 0, start = 0; i <= list.length; i++) if (i === list.length || list[i][2] < depth) { if (i > start && (to < 0 || list[i - 1][1] - list[start][0] > list[to][1] - list[from][0])) { from = start; to = i - 1; } start = i + 1; }
    if (to < 0) continue;
    let tl = 0, tr = 0;
    for (let i = 0; i < from; i++) tl = Math.max(tl, Math.max(0, list[i][0] - r0, list[i][1] - r0 - STEP_M) * depth / Math.max(1e-3, list[i][2]));
    for (let i = to + 1; i < list.length; i++) tr = Math.max(tr, Math.max(0, r1 - list[i][1], r1 - list[i][0] - STEP_M) * depth / Math.max(1e-3, list[i][2]));
    tl = tl < SLANT_CLEAR_M ? 0 : tl + SLANT_CLEAR_M; tr = tr < SLANT_CLEAR_M ? 0 : tr + SLANT_CLEAR_M;
    const back = W - tl - tr, a = depth * (W + back) / 2;
    if (back < Math.max(MIN_BACK_M, W * MIN_BACK_SHARE) && (tl || tr)) continue;
    if (a > area + 1e-6) { area = a; best = { depth, tl, tr }; }
  }
  return best;
}

/** The depths behind the glass from r0 to r1, read every STEP_M: what fitRoom fits a room into. */
export function depthSpans(r0: number, r1: number, depthAt: (a0: number, a1: number) => number): DepthSpan[] {
  const n = Math.ceil((r1 - r0) / STEP_M), w = (r1 - r0) / n;
  return Array.from({ length: n }, (_, i): DepthSpan => { const a = r0 + i * w, b = a + w; return [a, b, depthAt(a, b)]; });
}
