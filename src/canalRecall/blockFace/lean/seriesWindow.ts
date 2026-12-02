/**
 * Lean faces Round E 2, one window cell per series (mieris-14-22 and mieris-24-30: the strip reads the upper windows at
 * 0.70-0.74 of the storey, the face draws them at 0.52-0.58). windowSize.ts settles each design front on its own plots;
 * per own design the result is ragged (0.54-0.81 along one row of one build) and pooled over the series one tall misread
 * plot sets the heads (0.81 high, heads 0.89: 0.3-0.7 m over the strip's). A series draws one window cell (the house
 * rows rule, house-line.md §16), so it takes one consensus:
 *
 *  - per plot, the median over its upper storeys of the plausible strip reads (height share in `plausible`, a head under
 *    `headMin` says the storey line is off and is not a head);
 *  - per series, the median of the plot medians after dropping plots more than `outlier` off the first median;
 *  - the head is the series' head, raised to fit the height by at most `headSlack`, and the height then shrinks to sit
 *    `minSill` under the head: the strip's heads stand where the drawn storey lines put them, and a window is never drawn
 *    with its head over the photo's by more than the slack to make it taller.
 *
 * Trigger: a series (plots whose front 0 says the same storeys, bays and window kind) of `minPlots`+ plots, `readShare`
 * of them read, and the consensus at least `tol` of the storey off the drawn windows. Every design front of the series
 * then states `windowHeights` and `headLines` (ground storey kept: the kit's or the stated line), a type's plot overrides
 * of those two fields dropped. Faces without the trigger are untouched (byte-identical). Pure; mutates `fd`.
 */
import type {FaceDesigns} from './designs.ts';
import {defaultWindowLine, type FrontWindowReading, type WindowFields} from './windowSize.ts';

export const SERIES_WINDOW = {minPlots: 3, readShare: 0.6, tol: 0.08, plausible: [0.35, 0.95] as const, headMin: 0.62, outlier: 0.12, headSlack: 0.04, minSill: 0.05, height: [0.3, 0.88] as const, head: [0.5, 0.92] as const} as const;

type Obj = Record<string, any>;
const r2 = (v: number) => Math.round(v * 100) / 100;
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b), n = s.length; return n ? (n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; };
const clamp = (v: number, [a, b]: readonly [number, number]) => Math.max(a, Math.min(b, v));

/** A front's series signature: storeys, bays and window kind (crown and ground are variants of one build). */
export function seriesKey(f: Obj | undefined): string | null {
  if (!f || typeof f.storeys !== 'number' || f.storeys < 2) return null;
  return JSON.stringify([f.storeys, f.bays, f.windows ?? null]);
}

export interface SeriesCell { key: string; plots: string[]; read: string[]; height: number; head: number; drawn: number; receipt: string }

/** The series' consensus cell from its plots' readings (front 0), or null when too few plots read. */
export function seriesCell(rs: FrontWindowReading[], plots: string[], r = SERIES_WINDOW): {height: number; head: number; drawn: number; read: string[]; dropped: string[]} | null {
  const per: {pand: string; h: number; head: number | null; drawn: number | null}[] = [];
  for (const pand of plots) {
    const x = rs.find(q => q.pandId === pand && q.front === 0);
    const st = (x?.strip?.storeys ?? []).filter(s => s && s.storey > 0 && s.heightShare >= r.plausible[0] && s.heightShare <= r.plausible[1]) as NonNullable<NonNullable<FrontWindowReading['strip']>['storeys'][number]>[];
    if (!st.length) continue;
    const heads = st.filter(s => s.headShare >= r.headMin && s.headShare <= 1).map(s => s.headShare);
    const dr = (x?.drawn?.storeys ?? []).filter(s => s && s.storey > 0).map(s => s!.heightShare);
    per.push({pand, h: median(st.map(s => s.heightShare)), head: heads.length ? median(heads) : null, drawn: dr.length ? median(dr) : null});
  }
  if (per.length < Math.max(2, Math.ceil(r.readShare * plots.length))) return null;
  const m0 = median(per.map(p => p.h)), keep = per.filter(p => Math.abs(p.h - m0) <= r.outlier);
  if (keep.length < 2) return null;
  const heads = keep.map(p => p.head).filter((v): v is number => v !== null), drawn = per.map(p => p.drawn).filter((v): v is number => v !== null);
  if (!heads.length || !drawn.length) return null;
  const h = median(keep.map(p => p.h)), hd = median(heads);
  const head = r2(clamp(Math.max(hd, Math.min(h + r.minSill, hd + r.headSlack)), r.head)), height = r2(clamp(Math.min(h, head - r.minSill), r.height));
  return {height, head, drawn: r2(median(drawn)), read: keep.map(p => p.pand), dropped: per.filter(p => !keep.includes(p)).map(p => `${p.pand.slice(-6)} ${r2(p.h)}`)};
}

/**
 * Settle every series of the face. `resolved` is the compiled intent's houses in plot order (fronts with their fields),
 * `rs` the window readings of that compile (windowSize.ts frontReadings).
 */
export function settleSeriesWindows(fd: FaceDesigns, resolved: {fronts: unknown[]}[], rs: FrontWindowReading[], r = SERIES_WINDOW): SeriesCell[] {
  const groups = new Map<string, number[]>();
  fd.plots.forEach((_, i) => { const k = seriesKey(resolved[i]?.fronts?.[0] as Obj | undefined); if (k) groups.set(k, [...(groups.get(k) ?? []), i]); });
  const out: SeriesCell[] = [];
  for (const [key, idx] of groups) {
    if (idx.length < r.minPlots) continue;
    const plots = idx.map(i => fd.plots[i].pandId), c = seriesCell(rs, plots, r);
    if (!c || Math.abs(c.height - c.drawn) < r.tol) continue;
    const f0 = resolved[idx[0]].fronts[0] as WindowFields, storeys = f0.storeys;
    const receipt = `lean series window cell (seriesWindow.ts): ${idx.length} plots of one series (${plots.map(p => p.slice(-6)).join(', ')}), ${c.read.length} read; the strip's upper windows ${c.height} of the storey, head ${c.head} (series median of the plot medians${c.dropped.length ? `; left out ${c.dropped.join(', ')}` : ''}) against ${c.drawn} drawn`;
    const done = new Set<string>();
    for (const i of idx) {
      const p = fd.plots[i], d = fd.designs.find(x => x.id === p.design);
      if (!d) continue;
      if (!done.has(d.id)) {
        done.add(d.id);
        const fr = (d.design ? d.design.fronts[0] : d.type?.body) as Obj | undefined, cur = resolved[i].fronts[0] as WindowFields;
        if (!fr) continue;
        const ground = defaultWindowLine(cur, 0);
        fr.windowHeights = Array.from({length: storeys}, (_, s) => s === 0 ? ground.height : c.height);
        fr.headLines = Array.from({length: storeys}, (_, s) => s === 0 ? ground.head : c.head);
        const notes = d.design ? (d.design.notes ??= []) : (d.type!.notes ??= []);
        notes.splice(0, notes.length, ...notes.filter(n => !n.startsWith('lean series window cell')), receipt);
      }
      const ov = p.placement?.overrides as Obj | undefined;
      if (ov && ('windowHeights' in ov || 'headLines' in ov)) { delete ov.windowHeights; delete ov.headLines; }
    }
    out.push({key, plots, read: c.read, height: c.height, head: c.head, drawn: c.drawn, receipt});
  }
  return out;
}
