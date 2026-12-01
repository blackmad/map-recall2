/**
 * Lean faces round 5: no face ends unjudged. Round 4's blasius-74-110 spent its cap in the compare loop (250,570 of 250,000)
 * and the last word on it was the judge from before the compare. The final re-judge costs about 21-25k tokens on the pilot
 * faces, so the compare loop keeps JUDGE_RESERVE of the cap free: a round starts only when its expected cost (the last
 * round's, else COMPARE_ROUND_GUESS) still leaves the reserve. Pure.
 */
export const JUDGE_RESERVE = 25_000;
/**
 * A compare round on the pilot faces: 48-58k tokens (round 4 ledger). Face round 8 (revise with the compact digest and
 * the flagged-plot crops): 37.8-51.9k on seven ring faces, median 48.1k (one 124k outlier, hooch-30-48, read its images
 * over several turns), so the guess is 50k.
 */
export const COMPARE_ROUND_GUESS = 50_000;

export function compareRoundFits(a: {spent: number; cap: number; lastRound?: number; reserve?: number}): {ok: boolean; why: string} {
  const reserve = a.reserve ?? JUDGE_RESERVE, expect = a.lastRound && a.lastRound > 0 ? a.lastRound : COMPARE_ROUND_GUESS;
  const left = a.cap - a.spent - reserve;
  return left >= expect
    ? {ok: true, why: `${left} tokens over the ${reserve} judge reserve, round expected ${expect}`}
    : {ok: false, why: `stopped to keep the judge reserve: ${Math.max(0, a.cap - a.spent)} left of the cap, round expected ${expect} + reserve ${reserve}`};
}

/** The final judge runs whenever the face is under its cap (the reserve exists so that it is). */
export const judgeMayRun = (spent: number, cap: number) => spent < cap;

/**
 * The plots a revise pass looks at up close (face round 7 budget, 2026-12-02): a revise sent photo | render | overlay
 * crops of every plot two to an image (4-5 images on a 9-plot face, about 1.6k tokens each and counted twice on the Read
 * turn). The failing self-check checks name their plots: a check with a design flags that design's plots, a 6-digit pand
 * suffix in the detail flags that plot. At most `maxPlots` (two crop images); none flagged returns [] (the overview only).
 * Pure.
 */
export const REVISE_FOCUS = {maxPlots: 4} as const;
export function flaggedPlots(checks: readonly {pass: boolean; design?: string; detail?: string}[], plots: readonly {pandId: string; design: string}[], r = REVISE_FOCUS): number[] {
  const out = new Set<number>();
  for (const c of checks) {
    if (c.pass) continue;
    plots.forEach((p, i) => { if ((c.design && p.design === c.design) || (c.detail && c.detail.includes(p.pandId.slice(-6)))) out.add(i + 1); });
  }
  return [...out].sort((a, b) => a - b).slice(0, r.maxPlots);
}
