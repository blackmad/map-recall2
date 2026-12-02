/**
 * Lean faces round 13: never worse than the last staged (obrecht-12-20: round 12's rerun overwrote round 11's draw in
 * artifacts/lean-faces/<face>/, so the better plot 5 could not be kept; the cache could not replay it either, the front
 * read's key had moved). A rerun now snapshots the face's judged result before it starts (run-face.ts, into
 * `LAST_STAGED_DIR`), and the restage puts it back when the new draw judges worse (restage.ts).
 * Order: a staged verdict beats a held one; between two holds, fewer holding plots (then fewer holds) wins; a tie keeps
 * the new draw. Pure.
 */
export const LAST_STAGED_DIR = '_last-judged';

export interface JudgedVerdict { verdict: 'stage' | 'hold' | string; holds?: {id: string; plots?: number[]}[] }

const holdingPlots = (v: JudgedVerdict) => new Set((v.holds ?? []).flatMap(h => h.plots ?? [])).size;

/** Which judged result the face keeps: the previous (`prev`, null when none) or the new one. */
export function keepJudged(prev: JudgedVerdict | null, next: JudgedVerdict): {keep: 'prev' | 'next'; why: string} {
  if (!prev) return {keep: 'next', why: 'no previous judged result'};
  if (next.verdict === 'stage') return {keep: 'next', why: 'the new draw stages'};
  if (prev.verdict === 'stage') return {keep: 'prev', why: 'the previous draw staged and the new one holds'};
  const p = holdingPlots(prev), n = holdingPlots(next);
  if (p !== n) return p < n ? {keep: 'prev', why: `both hold; the previous on ${p} plot(s), the new on ${n}`} : {keep: 'next', why: `both hold; the new on ${n} plot(s), the previous on ${p}`};
  const ph = prev.holds?.length ?? 0, nh = next.holds?.length ?? 0;
  return ph < nh ? {keep: 'prev', why: `both hold on ${n} plot(s); the previous with ${ph} hold(s), the new with ${nh}`} : {keep: 'next', why: 'both hold alike: the new draw'};
}
