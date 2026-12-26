/**
 * Why a ride on a phone stalled, in one short line for its result (model.ts Figures.why). The game's hitch recorder
 * (engine/hitchRecorder.ts) is always on and classifyHitches names each slow frame; Safari has no profiler that a page can read.
 */
import { type HitchSummary, type RafRow, classifyHitches, evidenceOf } from '../engine/hitchClassify.ts';
import { HR_FLAG, hitchRecorder, snapshotDecoded } from '../engine/hitchRecorder.ts';

/** A ride's result is sent as at most 600 characters (firestore.rules); its figures take about 170. */
export const WHY_MAX = 380;
const of = (sorted: readonly number[], q: number) => (sorted.length ? Math.round(sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))]) : 0);

/**
 * `own 9/21`: our own work in half of the drawn frames and in 95 of 100, ms. Frames far longer than that wait for the
 * graphics card. Then the ms of all slow frames by class, the costliest causes (times, all ms, longest) and what arrived.
 */
export function whyText(summary: Pick<HitchSummary, 'byClass' | 'causes' | 'byKindAll'>, rows: readonly Pick<RafRow, 'cpu' | 'flags'>[]): string {
  const own = rows.filter(r => r.cpu !== undefined && ((r.flags ?? HR_FLAG.drawn) & HR_FLAG.drawn)).map(r => r.cpu!).sort((a, b) => a - b);
  const kinds = Object.entries(summary.byKindAll).sort((a, b) => b[1] - a[1]).filter(([, ms]) => ms >= 1).slice(0, 5);
  return [
    `own ${of(own, 0.5)}/${of(own, 0.95)}`,
    summary.byClass.slice(0, 5).map(c => `${c.class} ${Math.round(c.ms)}`).join(', '),
    [...summary.causes].sort((a, b) => b.totalMs - a.totalMs).slice(0, 5).map(c => `${c.cause} ${c.n}x ${Math.round(c.totalMs)} max ${Math.round(c.maxMs)}`).join(', '),
    kinds.map(([k, ms]) => `${k} ${Math.round(ms)}`).join(', '),
  ].join(' | ').slice(0, WHY_MAX);
}

/** The line for the last `seconds` of this page; undefined without the recorder or if it cannot be read. */
export function whyStalled(seconds: number): string | undefined {
  try {
    const evidence = evidenceOf(snapshotDecoded(hitchRecorder()!.snapshot(seconds)));
    return whyText(classifyHitches(evidence), evidence.rafs);
  } catch { return undefined; }
}
