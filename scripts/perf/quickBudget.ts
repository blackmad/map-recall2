// The verdict over scripts/perf/quick-counts.ts: today's counts of a few pinned views against the last recorded ones
// (tests/perf/quick-counts.json). Pure.
//
// A frame got 28 % heavier between 17 and 25 December 2026 in steps nobody saw: the slow count only reported, and
// often did not finish. So growth past the slack fails, and the way past it is to record the new counts with a reason,
// which stays in the file: growth is allowed, unnoticed growth is not. Counts, not times: they read the same on any
// machine, and a few runs of one version differ by less than the slack.

export const MEASURES = ['triangles', 'draws', 'programs', 'linksInFrame', 'gpuMB', 'loadMB'] as const;
export type Measure = (typeof MEASURES)[number];
export type Counts = Record<Measure, number>;
export interface Recorded { views: Record<string, Counts>; history: { date: string; why: string; views: Record<string, Counts> }[] }

/** What a measure may grow without a word: a share of it, and at least `plus`. */
export const SLACK: Readonly<Record<Measure, { share: number; plus: number }>> = {
  triangles: { share: 0.05, plus: 0 }, draws: { share: 0.05, plus: 0 }, programs: { share: 0, plus: 2 },
  linksInFrame: { share: 0, plus: 2 }, gpuMB: { share: 0.08, plus: 0 }, loadMB: { share: 0.05, plus: 0 },
};
export const NAMES: Readonly<Record<Measure, string>> = {
  triangles: 'triangles a frame', draws: 'draw calls a frame', programs: 'shader programs', linksInFrame: 'shaders built inside a frame', gpuMB: 'graphics memory, MB', loadMB: 'files loaded, MB (unpacked)',
};

export interface Row { view: string; measure: Measure; was: number | null; now: number; over: boolean }

/** One row per view and measure. A view that did not settle, or that was never recorded, is over: it was not judged. */
export function judge(recorded: Recorded, now: Readonly<Record<string, Counts | null>>): { rows: Row[]; missing: string[]; ok: boolean } {
  const rows: Row[] = [], missing: string[] = [];
  for (const [view, counts] of Object.entries(now)) {
    if (!counts || !recorded.views[view]) { missing.push(view); continue; }
    for (const measure of MEASURES) {
      const was = recorded.views[view][measure], s = SLACK[measure];
      rows.push({ view, measure, was, now: counts[measure], over: counts[measure] > was + Math.max(was * s.share, s.plus) });
    }
  }
  return { rows, missing, ok: !missing.length && !rows.some(r => r.over) };
}

/** The recorded counts after `--record "<why>"`. The history keeps every record, so slow growth can be read back. */
export function record(before: Recorded | null, now: Readonly<Record<string, Counts>>, why: string, date: string): Recorded {
  if (why.trim().length < 12) throw new Error('say why the counts changed: --record "<what made it heavier, and why that is worth it>"');
  return { views: { ...before?.views, ...now }, history: [...(before?.history ?? []), { date, why: why.trim(), views: { ...now } }] };
}

export function table(rows: readonly Row[]): string {
  return rows.map(r => `${r.over ? 'FAIL' : 'ok  '} ${r.view.padEnd(20)} ${NAMES[r.measure].padEnd(30)} ${String(r.was).padStart(8)} -> ${String(r.now).padStart(8)}  ${r.was ? `${r.now >= r.was! ? '+' : ''}${((r.now / r.was! - 1) * 100).toFixed(1)} %` : ''}`).join('\n');
}
