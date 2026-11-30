/**
 * Lean faces round 5: no face ends unjudged. Round 4's blasius-74-110 spent its cap in the compare loop (250,570 of 250,000)
 * and the last word on it was the judge from before the compare. The final re-judge costs about 21-25k tokens on the pilot
 * faces, so the compare loop keeps JUDGE_RESERVE of the cap free: a round starts only when its expected cost (the last
 * round's, else COMPARE_ROUND_GUESS) still leaves the reserve. Pure.
 */
export const JUDGE_RESERVE = 25_000;
/** A compare round on the pilot faces: 48-58k tokens (round 4 ledger). */
export const COMPARE_ROUND_GUESS = 55_000;

export function compareRoundFits(a: {spent: number; cap: number; lastRound?: number; reserve?: number}): {ok: boolean; why: string} {
  const reserve = a.reserve ?? JUDGE_RESERVE, expect = a.lastRound && a.lastRound > 0 ? a.lastRound : COMPARE_ROUND_GUESS;
  const left = a.cap - a.spent - reserve;
  return left >= expect
    ? {ok: true, why: `${left} tokens over the ${reserve} judge reserve, round expected ${expect}`}
    : {ok: false, why: `stopped to keep the judge reserve: ${Math.max(0, a.cap - a.spent)} left of the cap, round expected ${expect} + reserve ${reserve}`};
}

/** The final judge runs whenever the face is under its cap (the reserve exists so that it is). */
export const judgeMayRun = (spent: number, cap: number) => spent < cap;
