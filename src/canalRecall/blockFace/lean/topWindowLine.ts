/**
 * Lean faces Round E 3, the window head lines per storey (David on heije-40-56, hasebroek-105-115: "gables squat"; the
 * outline and the apex were right, the top windows stood 0.5-0.9 m over the photo's, so the visible gable body over
 * them looked short). The series window cell (seriesWindow.ts) settles one height and one head for all upper storeys
 * and only when the height is off: bellamy-127-141 reads its windows 0.56-0.74 of the storey against 0.62-0.63 drawn
 * (no trigger) with the heads 0.62-0.73 against 0.86-0.87 drawn, 0.5-0.75 m too high.
 *
 * Here each upper storey of a series takes its own head line: the series median of the strip's head share on that
 * storey (plausible reads only, an outlier plot dropped) where it stands at least `tolM` off the line drawn now (the
 * front's stated `headLines`, the kit's default otherwise), and the strip's window height under it. Heads down to 0.45 of the storey count: a gabled front's top
 * storey runs up to the eaves (hasebroek-105-115: heads 12.3-12.4 m read at 0.47-0.51 of the storey, drawn at 13.15). The window takes the strip's height share, shortened to
 * stand `minSill` under the new head. Faces without the trigger are untouched (byte-identical). Pure; mutates `fd`.
 */
import type {FaceDesigns} from './designs.ts';
import {defaultWindowLine, type FrontWindowReading, type WindowFields} from './windowSize.ts';
import {seriesKey} from './seriesWindow.ts';

export const WINDOW_LINE = {minPlots: 2, readShare: 0.6, plausible: [0.4, 0.95] as const, head: [0.45, 0.95] as const, outlier: 0.1, tolM: 0.25, minSill: 0.05, misfit: 0.08, height: [0.3, 0.88] as const} as const;

type Obj = Record<string, any>;
const r2 = (v: number) => Math.round(v * 100) / 100;
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b), n = s.length; return n ? (n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; };
const clamp = (v: number, [a, b]: readonly [number, number]) => Math.max(a, Math.min(b, v));

/** The series' head share on storey `s` from its plots' strip reads (front 0) and the storey height (m), or null. */
export function storeyHead(rs: FrontWindowReading[], plots: string[], s: number, r = WINDOW_LINE): {head: number; height: number; heightM: number; read: string[]} | null {
  const per: {pand: string; head: number; h: number; H: number}[] = [];
  for (const pand of plots) {
    const st = rs.find(q => q.pandId === pand && q.front === 0)?.strip?.storeys.find(x => x?.storey === s);
    if (!st || st.heightShare < r.plausible[0] || st.heightShare > r.plausible[1] || st.headShare < r.head[0] || st.headShare > r.head[1]) continue;
    per.push({pand, head: st.headShare, h: st.heightShare, H: st.heightM});
  }
  if (per.length < Math.max(r.minPlots, Math.ceil(r.readShare * plots.length))) return null;
  const m0 = median(per.map(p => p.head)), keep = per.filter(p => Math.abs(p.head - m0) <= r.outlier);
  if (keep.length < r.minPlots) return null;
  return {head: r2(median(keep.map(p => p.head))), height: r2(median(keep.map(p => p.h))), heightM: median(keep.map(p => p.H)), read: keep.map(p => p.pand)};
}

export interface WindowLineSettle { key: string; storey: number; plots: string[]; head: number; was: number; receipt: string }
/** Storeys read but not moved (the strip's window does not fit under its head), as receipts. */
export const skippedLines = (out: WindowLineSettle[] & {skipped?: string[]}) => out.skipped ?? [];

/**
 * Settle the head line of every upper storey of every series. `resolved` is the compiled intent's houses in plot order,
 * `rs` the window readings of that compile (windowSize.ts frontReadings). Run after settleSeriesWindows: the line drawn
 * now is the front's in `fd`.
 */
export function settleWindowLines(fd: FaceDesigns, resolved: {fronts: unknown[]}[], rs: FrontWindowReading[], r = WINDOW_LINE): WindowLineSettle[] {
  const groups = new Map<string, number[]>();
  fd.plots.forEach((_, i) => { const k = seriesKey(resolved[i]?.fronts?.[0] as Obj | undefined); if (k) groups.set(k, [...(groups.get(k) ?? []), i]); });
  const out: WindowLineSettle[] & {skipped?: string[]} = [], skipped: string[] = (out.skipped = []);
  for (const [key, idx] of groups) {
    if (idx.length < r.minPlots) continue;
    const plots = idx.map(i => fd.plots[i].pandId), storeys = (resolved[idx[0]].fronts[0] as WindowFields).storeys;
    const frontOf = (i: number) => { const d = fd.designs.find(x => x.id === fd.plots[i].design); return {d, fr: (d?.design ? d.design.fronts[0] : d?.type?.body) as Obj | undefined}; };
    for (let s = 1; s < storeys; s++) {
      const c = storeyHead(rs, plots, s, r);
      if (!c) continue;
      // The line drawn now: the first design front's stated line (after the series cell), the kit's default otherwise.
      const {fr: f0} = frontOf(idx[0]), cur = {...(resolved[idx[0]].fronts[0] as WindowFields), ...(f0?.headLines ? {headLines: f0.headLines} : {}), ...(f0?.windowHeights ? {windowHeights: f0.windowHeights} : {})};
      const was = defaultWindowLine(cur, s);
      if (Math.abs(c.head - was.head) * c.heightM < r.tolM) continue;
      // The strip's own window does not fit under its head in the drawn storey: the storey lines are off, not the heads
      // (hasebroek-105-115 storey 3: heads 0.49, windows 0.53 of the storey). Moving the head would draw a squat window.
      if (c.head - r.minSill < c.height - r.misfit) { skipped.push(`lean window line: storey ${s} of ${plots.map(p => p.slice(-6)).join(', ')} not moved: the strip's windows (${c.height} of the storey) do not fit under its heads (${c.head}); the storey lines are off`); continue; }
      const receipt = `lean window line (topWindowLine.ts): storey ${s} of ${idx.length} plots of one series (${plots.map(p => p.slice(-6)).join(', ')}), ${c.read.length} read; the strip's heads ${c.head} of the storey against ${was.head} drawn (${r2((c.head - was.head) * c.heightM)} m)`;
      const done = new Set<string>();
      for (const i of idx) {
        const {d, fr} = frontOf(i);
        if (!d || !fr || done.has(d.id)) continue;
        done.add(d.id);
        const now = {...(resolved[i].fronts[0] as WindowFields), ...(fr.headLines ? {headLines: fr.headLines} : {}), ...(fr.windowHeights ? {windowHeights: fr.windowHeights} : {})};
        const lines = Array.from({length: storeys}, (_, k) => defaultWindowLine(now, k));
        fr.headLines = lines.map((l, k) => k === s ? c.head : r2(l.head));
        fr.windowHeights = lines.map((l, k) => r2(k === s ? clamp(Math.min(c.height, c.head - r.minSill), r.height) : l.height));
        const notes = d.design ? (d.design.notes ??= []) : (d.type!.notes ??= []);
        notes.splice(0, notes.length, ...notes.filter((n: string) => !n.startsWith(`lean window line (topWindowLine.ts): storey ${s} `)), receipt);
      }
      for (const i of idx) { const ov = fd.plots[i].placement?.overrides as Obj | undefined; if (ov) { delete ov.windowHeights; delete ov.headLines; } }
      out.push({key, storey: s, plots, head: c.head, was: was.head, receipt});
    }
  }
  return out;
}
