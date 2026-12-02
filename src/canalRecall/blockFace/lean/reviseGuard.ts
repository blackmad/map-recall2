/**
 * Lean faces, the revise guard (face round 10, 2026-12-02). A revise pass is the author's patches from the render beside
 * the photo; on bree-151-195 (round 9) it grew d6's red tile band into a full red roof over plots 12-15 and the
 * self-checks did not move (they read rows, columns, eaves and wall colour, not the roof). A revise patch is now kept
 * only where the measured per-plot score of the plots it touched does not get worse; on a design that gets worse the
 * patches the worse measurement speaks to are dropped (skyline patches for a skyline loss, all for a self-check loss)
 * and the rest re-applied to the pre-revise design. No model call: three measurements against the same strip.
 *  - failing self-checks attributed to the plot (by design or by pand id in the detail, as `flaggedPlots`);
 *  - silhouette: per column of the plot, the skyline of the strip (first run of non-sky pixels from the top) against the
 *    render's (first pixel off its flat background), median absolute difference in metres;
 *  - roof zone: the mean colour above the plot's eaves line, strip (non-sky) against render (non-background), as the
 *    chroma distance in Lab (a*, b* only: the strip's exposure is not the roof's colour).
 * Trees and clipped sky make the strip readings noisy, but before and after are read against the same strip, so the
 * comparison is a difference of two errors. A reading that cannot be made (too few pixels) does not vote.
 * Pure (pixels in, numbers out).
 */
import {rgbToLab} from '../../look/brickTone.ts';

export const REVISE_GUARD = {
  /** Strip sky: luma above this and channel spread below `skySpread` (white or pale sky), or clearly blue. */
  skyLuma: 205, skySpread: 45,
  /** A column's skyline is the first run of this many non-sky rows (twigs and wires are thinner). */
  skylineRun: 4,
  /** The render's background: within this of the column's top pixel, per channel. */
  bgTol: 10,
  /** Worse by more than this: silhouette (m), roof chroma distance (Lab a*b*). Roof: bree-151-195 d6's red roof grew
   *  by +5.5 (round 9) and +6.1 (round 10) on the median; on the round 9 faces it otherwise only fell or moved < 1. */
  silhouetteM: 0.3, roofChroma: 4,
  /** A roof zone is read when at least this share of its pixels are building in both images. */
  roofMinShare: 0.15,
  /** The roof zone spans this many metres above the eaves line. */
  roofZoneM: 5,
} as const;

export interface Raw { rgb: Uint8Array; width: number; height: number }
export interface PlotScore { pandId: string; design: string; failing: number; silhouetteM: number | null; roofChroma: number | null }

const at = (r: Raw, x: number, y: number) => { const i = (y * r.width + x) * 3; return [r.rgb[i], r.rgb[i + 1], r.rgb[i + 2]] as const; };
export function isSky([r, g, b]: readonly number[], c = REVISE_GUARD): boolean {
  const luma = 0.299 * r + 0.587 * g + 0.114 * b, spread = Math.max(r, g, b) - Math.min(r, g, b);
  return (luma > c.skyLuma && spread < c.skySpread) || (b > 150 && b > r + 25 && b > g + 5);
}
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN; };

/** Skyline row of one strip column: the first row starting a run of `skylineRun` non-sky pixels; null when all sky. */
export function stripSkyline(r: Raw, x: number, c = REVISE_GUARD): number | null {
  let run = 0;
  for (let y = 0; y < r.height; y++) { if (isSky(at(r, x, y), c)) run = 0; else if (++run >= c.skylineRun) return y - run + 1; }
  return null;
}
/** Skyline row of one render column: the first pixel that differs from the column's top pixel (the flat background). */
export function renderSkyline(r: Raw, x: number, c = REVISE_GUARD): number | null {
  const bg = at(r, x, 0);
  for (let y = 1; y < r.height; y++) { const p = at(r, x, y); if (Math.abs(p[0] - bg[0]) > c.bgTol || Math.abs(p[1] - bg[1]) > c.bgTol || Math.abs(p[2] - bg[2]) > c.bgTol) return y; }
  return null;
}

/** The two image readings of one plot: px is its span, eavesRow the eaves line's row, ppm pixels a metre. */
export function plotShape(strip: Raw, render: Raw, px: readonly [number, number], eavesRow: number, ppm: number, c = REVISE_GUARD): {silhouetteM: number | null; roofChroma: number | null} {
  const diffs: number[] = [];
  const x0 = Math.max(0, Math.round(px[0])), x1 = Math.min(strip.width, render.width, Math.round(px[1]));
  for (let x = x0; x < x1; x++) { const s = stripSkyline(strip, x, c), m = renderSkyline(render, x, c); if (s !== null && m !== null) diffs.push(Math.abs(s - m) / ppm); }
  const y1 = Math.max(0, Math.min(strip.height, Math.round(eavesRow))), y0 = Math.max(0, Math.round(eavesRow - c.roofZoneM * ppm));
  let ns = 0, nm = 0, n = 0; const ss = [0, 0, 0], sm = [0, 0, 0];
  for (let x = x0; x < x1; x++) {
    const bg = at(render, x, 0);
    for (let y = y0; y < y1; y++) {
      n++;
      const s = at(strip, x, y), m = at(render, x, y);
      if (!isSky(s, c)) { ns++; ss[0] += s[0]; ss[1] += s[1]; ss[2] += s[2]; }
      if (Math.abs(m[0] - bg[0]) > c.bgTol || Math.abs(m[1] - bg[1]) > c.bgTol || Math.abs(m[2] - bg[2]) > c.bgTol) { nm++; sm[0] += m[0]; sm[1] += m[1]; sm[2] += m[2]; }
    }
  }
  let roofChroma: number | null = null;
  if (n && ns / n >= c.roofMinShare && nm / n >= c.roofMinShare) {
    const a = rgbToLab(ss.map(v => v / ns)), b = rgbToLab(sm.map(v => v / nm));
    roofChroma = +Math.hypot(a[1] - b[1], a[2] - b[2]).toFixed(2);
  }
  return {silhouetteM: diffs.length >= (x1 - x0) * 0.3 ? +median(diffs).toFixed(2) : null, roofChroma};
}

/** Failing self-checks attributed to each plot (by design, or by the pand id's last six digits in the detail). */
export function failingPerPlot(checks: readonly {pass: boolean; design?: string; detail?: string}[], plots: readonly {pandId: string; design: string}[]): number[] {
  return plots.map(p => checks.filter(c => !c.pass && ((c.design && c.design === p.design) || (c.detail && c.detail.includes(p.pandId.slice(-6))))).length);
}

export interface DesignVerdict { design: string; /** fails more self-checks */ checks: boolean; /** silhouette or roof colour got worse */ shape: boolean; why: string }

/**
 * Per design the revise touched: worse when its plots fail more self-checks (`checks`), or its median silhouette error
 * grew by more than `silhouetteM` or its median roof chroma distance by more than `roofChroma` (`shape`; each only where
 * both sides read). Designs not worse are kept.
 */
export function judgeRevise(before: readonly PlotScore[], after: readonly PlotScore[], touched: readonly string[], c = REVISE_GUARD): {keep: string[]; worse: DesignVerdict[]} {
  const keep: string[] = [], worse: DesignVerdict[] = [];
  const med = (s: readonly PlotScore[], k: 'silhouetteM' | 'roofChroma') => { const v = s.map(x => x[k]).filter((x): x is number => x !== null); return v.length ? +median(v).toFixed(2) : null; };
  for (const d of touched) {
    const b = before.filter(p => p.design === d), a = after.filter(p => p.design === d), why: string[] = [];
    if (!b.length || !a.length) { keep.push(d); continue; }
    const fb = b.reduce((s, p) => s + p.failing, 0), fa = a.reduce((s, p) => s + p.failing, 0), checks = fa > fb;
    if (checks) why.push(`failing self-checks ${fb} -> ${fa}`);
    const sb = med(b, 'silhouetteM'), sa = med(a, 'silhouetteM'), rb = med(b, 'roofChroma'), ra = med(a, 'roofChroma');
    const sil = sb !== null && sa !== null && sa - sb > c.silhouetteM, roof = rb !== null && ra !== null && ra - rb > c.roofChroma;
    if (sil) why.push(`silhouette ${sb} -> ${sa} m`);
    if (roof) why.push(`roof colour ${rb} -> ${ra} (Lab a*b*)`);
    if (why.length) worse.push({design: d, checks, shape: sil || roof, why: why.join('; ')}); else keep.push(d);
  }
  return {keep, worse};
}

/** A patch that shapes the skyline or the roof: the roof scope, or a crown, gable, dormer or parapet field. */
export const SKYLINE_FIELD = /^(crowns?\b|roof\b)|gable|dormer|parapet|crownStep|tower|attic/i;
export interface GuardPatch { op: string; plot?: number | null; design?: string | null; scope?: string; field?: string }

/**
 * Which applied patches stay. A design worse on its self-checks loses all its patches; a design worse only in shape
 * loses its skyline patches (ruysdaelkade-15-55 plot 8, round 9: the flat window heads were right, the pointed dormer
 * pediments were not), or all of them when it had none. `designOf` maps a 1-based plot to its design.
 */
export function guardPatches<P extends GuardPatch>(applied: readonly P[], worse: readonly DesignVerdict[], designOf: (plot: number) => string | undefined): {kept: P[]; dropped: {patch: P; why: string}[]} {
  const kept: P[] = [], dropped: {patch: P; why: string}[] = [];
  const dOf = (p: P) => p.design ?? (p.plot ? designOf(p.plot) : undefined);
  const skyline = (p: P) => p.op === 'set' && (p.scope === 'roof' || SKYLINE_FIELD.test(p.field ?? ''));
  for (const p of applied) {
    const w = worse.find(x => x.design === dOf(p));
    if (!w) { kept.push(p); continue; }
    const anySkyline = applied.some(q => dOf(q) === w.design && skyline(q));
    if (w.checks || !anySkyline || skyline(p)) dropped.push({patch: p, why: w.why}); else kept.push(p);
  }
  return {kept, dropped};
}
