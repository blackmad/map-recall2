/**
 * Tower plots against the strip's skyline (David on mieris-24-30, 2026-12-02). Frans van Mierisstraat 28-30: the two
 * left houses rise as one raised block (a flat brick parapet straddling their party wall at one height), each owning a
 * part of it (`tower` over the right axis of no. 30 and the left axis of no. 28). The render drew a narrow tall tower on
 * no. 30 beside a lower block on no. 28, for two reasons this settle corrects:
 *
 *  1. The eaves of a tower plot. The plot's skyline eaves (facts `eaves.useM`) is the median top over the whole plot,
 *     which on a plot whose tower covers half of it or more is the tower's top (no. 30: 16.4 m skyline, 3DBAG 16.7 m,
 *     the cornice beside the tower at 14.9 m), and the tower then rose another storey over that. The eaves is read over
 *     the plot's bays beside the tower, as a solid line (`eavesSolid`: a cornice, not a glazed roof box standing on it),
 *     and written as the pand's measured eaves when the current eaves stands nearer the tower top than that cornice and
 *     at least `minDropM` over it.
 *  2. Towers that meet. Two plots whose towers meet across their party wall (the left plot's over its last axis, the
 *     right's over its first) and whose strip tops differ by at most `shareM` are one raised block: both rise to the
 *     strip's top read over the party wall (`wallM` either side), one line instead of two guesses.
 *
 * Each tower's `rise` (upper-storey heights, fit.ts `towerTop = eaves + rise * upperStorey`) is then set from its top
 * and its eaves: the fitted upper storey is the front's last `storeyHeights` weight scaled to the eaves (fit.ts scales
 * the weights to the eaves). Own designs only (a type's towers are the row's, settled by towerRise.ts). Pure: the strip
 * is read through `read`; silent (byte-identical) on a face with no tower plot.
 */
import type {FaceDesigns} from './designs.ts';
import {towerSpanPx, type TowerFront} from './towerRise.ts';

export const TOWER_LINE = {eavesSolid: 0.8, towerSolid: 0.5, minDropM: 0.5, minRestM: 1.2, shareM: 0.6, wallM: 0.5, minRiseM: 0.8, settleM: 0.15} as const;

/** The strip's roof top (m over the shared ground) over a pixel span at a solid share, or null where it cannot be read. */
export type TopReader = (px: [number, number], solid: number) => number | null;
export interface TowerLinePlot { pandId: string; px: [number, number]; /** The plot's eaves as the face draws it now (measured, else the facts' use). */ eavesM: number }

interface Tower { plot: TowerLinePlot; f: TowerFront & {storeyHeights?: number[]}; span: [number, number]; eavesM: number; topM: number | null; lastBay: boolean; firstBay: boolean; shared?: boolean }

const r2 = (v: number) => Math.round(v * 100) / 100;

/** Settle tower plots: their eaves beside the tower, shared lines where two towers meet, and each tower's rise. */
export function settleTowerLine(fd: FaceDesigns, plots: TowerLinePlot[], read: TopReader, strip: {heightPx: number; ppm: number}, r = TOWER_LINE): string[] {
  const receipts: string[] = [], towers: (Tower | null)[] = [];
  for (const p of plots) {
    const lp = fd.plots.find(x => x.pandId === p.pandId), d = lp && fd.designs.find(x => x.id === lp.design);
    // An own design drawn by this plot (its first plot: a repeated own design is settled once, on the plot it was read on).
    const f = d?.design && fd.plots.find(x => x.design === d.id)?.pandId === p.pandId ? d.design.fronts?.[0] as unknown as Tower['f'] | undefined : undefined;
    const n = f?.bayWidths?.length ?? (typeof f?.bays === 'number' ? f.bays : undefined);
    const span = f?.tower?.bays && !f.tower.corner ? towerSpanPx(f, p.px) : null;
    if (!f || !span || !n || (f.tower!.bays!.from === 0 && f.tower!.bays!.to === n - 1)) { towers.push(null); continue; }
    const t: Tower = {plot: p, f, span, eavesM: p.eavesM, topM: read(span, r.towerSolid), firstBay: f.tower!.bays!.from === 0, lastBay: f.tower!.bays!.to === n - 1};
    // 1. The eaves beside the tower, where the plot's eaves was read off the tower top.
    const rest = ([[p.px[0], span[0]], [span[1], p.px[1]]] as [number, number][]).filter(s => s[1] - s[0] >= r.minRestM * strip.ppm).sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]))[0];
    const beside = rest ? read(rest, r.eavesSolid) : null;
    if (t.topM !== null && beside !== null && t.topM - t.eavesM < t.eavesM - beside && t.eavesM - beside >= r.minDropM) {
      const me = fd.continuity.measuredEaves ?? [], row = Math.round(strip.heightPx - beside * strip.ppm);
      const evidence = `lean tower line (towerLine.ts): the strip's cornice beside the tower at ${beside} m; the plot's ${r2(t.eavesM)} m eaves read the tower's ${t.topM} m top`;
      fd.continuity.measuredEaves = [...me.filter(m => m.pand !== p.pandId), {pand: p.pandId, stripRow: row, evidence}];
      receipts.push(`${evidence}: measured eaves ${p.pandId.slice(-6)} -> strip row ${row}`);
      t.eavesM = beside;
    }
    towers.push(t);
  }
  // 2. Towers meeting across a party wall at one strip line.
  for (let i = 0; i + 1 < towers.length; i++) {
    const a = towers[i], b = towers[i + 1];
    if (!a || !b || !a.lastBay || !b.firstBay || a.topM === null || b.topM === null || Math.abs(a.topM - b.topM) > r.shareM) continue;
    const wall = a.plot.px[1], line = read([wall - r.wallM * strip.ppm, wall + r.wallM * strip.ppm], r.towerSolid) ?? r2((a.topM + b.topM) / 2);
    receipts.push(`lean tower line (towerLine.ts): towers ${a.plot.pandId.slice(-6)} | ${b.plot.pandId.slice(-6)} meet on their party wall, strip tops ${a.topM} | ${b.topM} m: one raised block at the wall's ${line} m`);
    a.topM = line; b.topM = line; a.shared = b.shared = true;
  }
  // 3. Each tower's rise from its top over its eaves, in the fitted upper storey.
  for (const t of towers) {
    if (!t || t.topM === null || t.topM - t.eavesM < r.minRiseM) continue;
    const w = t.f.storeyHeights, upper = w?.length ? w.at(-1)! * t.eavesM / w.reduce((s, x) => s + x, 0) : 3;
    const rise = r2((t.topM - t.eavesM) / upper), was = t.f.tower!.rise;
    // Towers on one line always take it (two rises within settleM of their own guesses still drew a step at the wall).
    if (rise === was || (!t.shared && Math.abs(rise - was) * upper < r.settleM)) continue;
    t.f.tower!.rise = rise;
    receipts.push(`lean tower line (towerLine.ts): ${t.plot.pandId.slice(-6)} tower rise ${was} -> ${rise} storeys (top ${t.topM} m over the ${r2(t.eavesM)} m eaves, upper storey ${r2(upper)} m)`);
  }
  return receipts;
}
