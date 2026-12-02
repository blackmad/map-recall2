/**
 * Lean faces round 13: never worse than the last staged (obrecht-12-20: round 12's rerun overwrote round 11's draw in
 * artifacts/lean-faces/<face>/, so the better plot 5 could not be kept; the cache could not replay it either, the front
 * read's key had moved). A rerun now snapshots the face's judged result before it starts (run-face.ts, into
 * `LAST_STAGED_DIR`), and the restage puts it back when the new draw judges worse (restage.ts).
 * Order: a staged verdict beats a held one; between two holds, fewer holding plots (then fewer holds) wins; a tie keeps
 * the new draw. Pure.
 */
export const LAST_STAGED_DIR = '_last-judged';

export interface JudgedVerdict { verdict: 'stage' | 'hold' | string; holds?: {id: string; plots?: number[]}[]; repairs?: {id: string; plots?: number[]}[] }

const holdingPlots = (v: JudgedVerdict) => new Set((v.holds ?? []).flatMap(h => h.plots ?? [])).size;
/** Plots the judge or a gate named, held or not: a staged verdict carries its judge misses as repairs. */
const flaggedPlots = (v: JudgedVerdict) => new Set([...(v.holds ?? []), ...(v.repairs ?? []).filter(r => r.id === 'judge')].flatMap(h => h.plots ?? []));

/**
 * Which judged result the face keeps: the previous (`prev`, null when none) or the new one.
 * reij-8-24 r13 (2026-12-02): the new draw (striped ground, corner bays) held on plot 1 white detail, one judge sample;
 * round 12 staged with the same plot-1 miss as a repair. A held draw flagged only on plots the staged one was flagged on
 * too is the judge's sampling, not a regression: it keeps the new draw.
 */
export function keepJudged(prev: JudgedVerdict | null, next: JudgedVerdict): {keep: 'prev' | 'next'; why: string} {
  if (!prev) return {keep: 'next', why: 'no previous judged result'};
  if (next.verdict === 'stage') return {keep: 'next', why: 'the new draw stages'};
  if (prev.verdict === 'stage') {
    const pf = flaggedPlots(prev), extra = [...flaggedPlots(next)].filter(n => !pf.has(n));
    return extra.length ? {keep: 'prev', why: `the previous draw staged and the new one holds, flagged on plot(s) ${extra.join(', ')} the previous was not`}
      : {keep: 'next', why: 'the new draw holds only on plots the staged previous was flagged on too'};
  }
  const p = holdingPlots(prev), n = holdingPlots(next);
  if (p !== n) return p < n ? {keep: 'prev', why: `both hold; the previous on ${p} plot(s), the new on ${n}`} : {keep: 'next', why: `both hold; the new on ${n} plot(s), the previous on ${p}`};
  const ph = prev.holds?.length ?? 0, nh = next.holds?.length ?? 0;
  return ph < nh ? {keep: 'prev', why: `both hold on ${n} plot(s); the previous with ${ph} hold(s), the new with ${nh}`} : {keep: 'next', why: 'both hold alike: the new draw'};
}
