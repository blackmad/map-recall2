/**
 * Lean faces Round E 3, the traced crown (Fable's gable consult, 2026-12-02; David's "gables squat" on heije-40-56 and
 * hasebroek-105-115). The read classified each gable into the kit's enums (point, shouldered, steps) and the kit drew
 * them with default-size ornaments: on mieris-24-30 0.5 m flame claws where the photo shows teeth under 0.2 m, finials
 * floating over the apex. Here the crown is the strip's own outline instead:
 *
 *  - `traceOutline`: the skyline columns over the crown span, a running median of three (a 0.3 m window: leaves and a
 *    single tooth out, a 0.3 m tread kept), the rise over the eaves; a symmetric gable (both halves measured and within
 *    `symmetricM` of each other, or one half mostly behind a tree) takes its cleaner half mirrored; Douglas-Peucker at
 *    `simplifyM`. Points are `[share of the span, rise m]` from share 0 to 1 (the kit's `crownOutline`).
 *  - `twinOutlines`: two crowns of one width whose outlines agree both take the cleaner one (mieris-24-30: the right
 *    gable stands behind a tree).
 *  - `corniceUnderCrown`: the strip round the eaves line at the crown's sides against the same rows beside it on the
 *    plot. Level brick under the crown where beside it the cornice swings light and dark = the brick runs down through
 *    the cornice line (`corniceStop`).
 *  - `settleCrownOutlines`: every gabled front with one crown span on a plot (not crownGroups, not crownHalf) becomes
 *    `gable: 'point'` with the traced `crownOutline` and a 6 cm coping; the enum fields it replaces are dropped.
 *
 * Pure: the strip comes in as columns and a luminance sampler. Mutates the intent; returns receipts.
 */
import type {BlockFaceIntent} from '../intent.ts';

type Obj = Record<string, any>;
export interface TraceCol { xM: number; top: number | null; abstain?: boolean }
export interface TracedCrown { points: [number, number][]; validShare: number; roughness: number; mirrored: 'left' | 'right' | null; receipt: string }

export const CROWN_TRACE = {
  /** Least share of the span's columns read (not abstained, not null). */
  minValid: 0.6,
  /** A half under this share read is behind a tree: the other half, mirrored. */
  occludedHalf: 0.5,
  /** Both halves read: symmetric when the median |left - mirrored right| is at most this (m). */
  symmetricM: 0.25,
  simplifyM: 0.1,
  minRiseM: 0.3,
  maxPoints: 80,
  coping: 0.06,
  /** Twins: widths within this (m) and traced outlines within `twinM` median of each other. */
  twinWidthM: 0.3,
  twinM: 0.3,
  /** Cornice under the crown: rows from eaves - [0] to eaves + [1] m; the rows' spread under the crown against beside it. */
  corniceRows: [0.6, 0.1] as const,
  stopShare: 0.5,
  stopLum: 20,
} as const;

const r2 = (v: number) => Math.round(v * 100) / 100, r3 = (v: number) => Math.round(v * 1000) / 1000;
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b), n = s.length; return n ? (n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; };

/** Douglas-Peucker on metre points. */
export function simplify(p: [number, number][], eps: number): [number, number][] {
  if (p.length < 3) return p;
  const [a, b] = [p[0], p[p.length - 1]], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
  let far = -1, at = 0;
  for (let k = 1; k < p.length - 1; k++) { const d = Math.abs(dy * (p[k][0] - a[0]) - dx * (p[k][1] - a[1])) / L; if (d > far) { far = d; at = k; } }
  if (far <= eps) return [a, b];
  return [...simplify(p.slice(0, at + 1), eps).slice(0, -1), ...simplify(p.slice(at), eps)];
}

/** Fill nulls by linear interpolation (ends: the nearest read value). */
function fill(v: (number | null)[]): number[] {
  const out = [...v], idx = out.map((x, k) => x === null ? -1 : k).filter(k => k >= 0);
  return out.map((x, k) => {
    if (x !== null) return x;
    const lo = [...idx].reverse().find(j => j < k), hi = idx.find(j => j > k);
    if (lo === undefined) return out[hi!]!; if (hi === undefined) return out[lo]!;
    return out[lo]! + (out[hi]! - out[lo]!) * (k - lo) / (hi - lo);
  }) as number[];
}

/** The crown outline over [x0M, x1M] (m along the strip) from skyline columns, `eavesM` the plot's eaves. */
export function traceOutline(cols: readonly TraceCol[], x0M: number, x1M: number, eavesM: number, r = CROWN_TRACE): TracedCrown | null {
  const inside = cols.filter(c => c.xM >= x0M && c.xM <= x1M).sort((a, b) => a.xM - b.xM);
  if (inside.length < 6) return null;
  const raw = inside.map(c => c.top === null || c.abstain ? null : Math.max(0, c.top - eavesM));
  const validShare = raw.filter(v => v !== null).length / raw.length;
  if (validShare < r.minValid) return null;
  // Running median of three over the read columns (a gap stays a gap).
  const med = raw.map((v, k) => { if (v === null) return null; const w = [raw[k - 1], v, raw[k + 1]].filter((x): x is number => x !== null && x !== undefined); return median(w); });
  const n = med.length, h = n >> 1;
  const L = med.slice(0, h), R = med.slice(n - h).reverse();
  const share = (a: (number | null)[]) => a.filter(v => v !== null).length / Math.max(1, a.length);
  const rough = (a: (number | null)[]) => { const f = fill(a); let s = 0; for (let k = 1; k + 1 < f.length; k++) s += Math.abs(f[k - 1] - 2 * f[k] + f[k + 1]); return s / Math.max(1, f.length - 2); };
  const both = L.map((v, k) => v !== null && R[k] !== null ? Math.abs(v - R[k]!) : null).filter((v): v is number => v !== null);
  const sL = share(L), sR = share(R);
  const symmetric = sL < r.occludedHalf || sR < r.occludedHalf || (both.length >= 3 && median(both) <= r.symmetricM);
  const W = x1M - x0M, step = W / n, at = (k: number) => k === 0 ? 0 : k === n - 1 ? W : (k + 0.5) * step;
  let s: [number, number][], mirrored: 'left' | 'right' | null = null;
  if (symmetric) {
    // The cleaner half (gaps from its twin half, then interpolated), simplified, then mirrored exactly about the centre.
    const score = (a: (number | null)[]) => share(a) - rough(a);
    const useL = score(L) >= score(R), half = useL ? L : R, other = useL ? R : L;
    const filled = fill(half.map((v, k) => v ?? other[k]));
    const centre = n % 2 ? (med[h] ?? filled[h - 1]) : filled[h - 1];
    const hs = simplify([...filled.map((t, k) => [at(k), t] as [number, number]), [W / 2, centre]], r.simplifyM);
    s = [...hs, ...hs.slice(0, -1).reverse().map(([x, y]) => [W - x, y] as [number, number])];
    mirrored = useL ? 'left' : 'right';
  } else s = simplify(fill(med).map((t, k) => [at(k), t] as [number, number]), r.simplifyM);
  if (s.length > r.maxPoints) s = simplify(s, r.simplifyM * 2);
  const peak = Math.max(...s.map(p => p[1]));
  if (peak < r.minRiseM || s.length < 2) return null;
  // At least three points (a level top keeps both corners and its middle).
  if (s.length === 2) s = [s[0], [W / 2, (s[0][1] + s[1][1]) / 2], s[1]];
  const points = s.map(([x, y]) => [r3(Math.min(1, Math.max(0, x / W))), r2(Math.min(8, y))] as [number, number]);
  points[0][0] = 0; points[points.length - 1][0] = 1;
  // A mirrored outline stays exactly mirrored after rounding: the right half is the left's shares from 1.
  if (mirrored) { const m = points.length >> 1; for (let k = 0; k < m; k++) points[points.length - 1 - k] = [r3(1 - points[k][0]), points[k][1]]; }
  return {points, validShare: r2(validShare), roughness: r3(rough(med)), mirrored,
    receipt: `traced ${points.length} points over ${r2(W)} m, peak ${r2(peak)} m over the eaves, ${Math.round(validShare * 100)}% read${mirrored ? `, the ${mirrored} half mirrored` : ', asymmetric: as read'}`};
}

/** Rise (m) of an outline at share t. */
export function outlineAt(points: readonly [number, number][], t: number): number {
  for (let k = 1; k < points.length; k++) if (t <= points[k][0]) { const [a, b] = [points[k - 1], points[k]]; return b[0] === a[0] ? Math.max(a[1], b[1]) : a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); }
  return points[points.length - 1][1];
}

/** Twins: crowns of one width whose outlines agree take the cleaner one's points. Returns the receipts. */
export function twinOutlines(crowns: {id: string; widthM: number; trace: TracedCrown}[], r = CROWN_TRACE): {receipts: string[]; pairs: [string, string][]} {
  const out: string[] = [], done = new Set<string>(), pairs: [string, string][] = [];
  for (const a of crowns) for (const b of crowns) {
    if (a === b || done.has(a.id) || done.has(b.id) || Math.abs(a.widthM - b.widthM) > r.twinWidthM) continue;
    const d = median(Array.from({length: 21}, (_, k) => Math.abs(outlineAt(a.trace.points, k / 20) - outlineAt(b.trace.points, k / 20))));
    if (d > r.twinM) continue;
    const score = (t: TracedCrown) => t.validShare - t.roughness;
    const [good, weak] = score(a.trace) >= score(b.trace) ? [a, b] : [b, a];
    weak.trace.points = good.trace.points.map(p => [...p] as [number, number]);
    weak.trace.receipt += `; drawn as its twin ${good.id}`;
    done.add(a.id); done.add(b.id); pairs.push([good.id, weak.id]);
    out.push(`twins ${good.id} and ${weak.id} (widths ${r2(good.widthM)}/${r2(weak.widthM)} m, outlines ${r2(d)} m apart): both draw ${good.id}'s (${Math.round(good.trace.validShare * 100)}% read against ${Math.round(weak.trace.validShare * 100)}%)`);
  }
  return {receipts: out, pairs};
}

/**
 * The cornice under the crown: the luminance row by row over [eaves - 0.6, eaves + 0.1] m at the crown's sides (shares
 * 0.08-0.25 and 0.75-0.92 of its span) and beside it on the plot. A cornice is a band of light moulding over its own
 * shadow: beside the crown the rows swing (heije-41-53: 210 on the moulding, 38 in its shadow); where the brick runs on
 * through the eaves line under the crown they stay level (94-108). The measured eaves sit at the cornice's foot on some
 * faces and its top on others, hence a window round the line, not a fixed band under it. Stops when the rows under the
 * crown swing at most `stopShare` as much as beside and `stopLum` less. `lum(xM, yM)` samples the strip (m along it, m
 * above its foot). Null when the plot has no 0.4 m beside the crown.
 */
export function corniceUnderCrown(lum: (xM: number, yM: number) => number | null, plot: {x0M: number; x1M: number}, crown: {x0M: number; x1M: number}, eavesM: number, r = CROWN_TRACE): {under: number; beside: number; stops: boolean} | null {
  const rows = (xs: [number, number][]) => {
    const out: number[] = [];
    for (let y = eavesM - r.corniceRows[0]; y <= eavesM + r.corniceRows[1] + 1e-9; y += 0.05) {
      const v: number[] = [];
      for (const [a, b] of xs) for (let x = a; x <= b; x += 0.05) { const l = lum(x, y); if (l !== null) v.push(l); }
      if (v.length) out.push(v.reduce((s, q) => s + q, 0) / v.length);
    }
    return out.length >= 8 ? out : null;
  };
  const sd = (v: number[]) => { const m = v.reduce((s, q) => s + q, 0) / v.length; return Math.sqrt(v.reduce((s, q) => s + (q - m) ** 2, 0) / v.length); };
  const w = crown.x1M - crown.x0M;
  const under = rows([[crown.x0M + 0.08 * w, crown.x0M + 0.25 * w], [crown.x0M + 0.75 * w, crown.x0M + 0.92 * w]]);
  const side: [number, number][] = [];
  if (crown.x0M - plot.x0M >= 0.4) side.push([plot.x0M + 0.1, crown.x0M - 0.2]);
  if (plot.x1M - crown.x1M >= 0.4) side.push([crown.x1M + 0.2, plot.x1M - 0.1]);
  const beside = side.length ? rows(side) : null;
  if (under === null || beside === null) return null;
  const u = sd(under), b = sd(beside);
  return {under: Math.round(u), beside: Math.round(b), stops: u <= r.stopShare * b && b - u >= r.stopLum};
}

/** The crown enum fields a traced outline replaces. */
export const TRACE_DROPS = ['crownRise', 'shouldered', 'gableOrnament', 'crownCap', 'crownCapSpan', 'crownCapRise', 'crownShoulder', 'crownNeckWidth', 'crownShoulderRise', 'crownCapCornice', 'crownCapRatio', 'crownCapWidth', 'crownEdge', 'crownSteps', 'crownStepCap', 'crownStepPointRise', 'crownStepNeck', 'crownFinial'] as const;

export interface TracePlot { pandId: string; px: [number, number]; eavesM: number }

/**
 * Trace every gabled front 0 with one crown span (mutates `intent`). `resolved` is `houseIntents(intent)` in plot
 * order, `plots` the strip spans in plot order with their eaves, `ppm` the strip's pixels per metre.
 */
export function settleCrownOutlines(intent: BlockFaceIntent, resolved: Obj[], plots: TracePlot[], ppm: number, cols: readonly TraceCol[], lum: ((xM: number, yM: number) => number | null) | null, r = CROWN_TRACE): string[] {
  const I = intent as unknown as {houses: Obj[]; types?: Obj[]};
  const out: string[] = [];
  const found: {k: number; p: TracePlot; f: Obj; x0M: number; x1M: number; trace: TracedCrown}[] = [];
  plots.forEach((p, k) => {
    const f = resolved[k]?.fronts?.[0] as Obj | undefined;
    if (!f || !f.gable || ['flat', 'cornice'].includes(f.gable) || f.crownGroups || f.crownHalf || f.crownBays || (resolved[k].fronts.length ?? 1) > 1) return;
    const ca = f.crownAt ?? {from: 0, to: 1}, w = (p.px[1] - p.px[0]) / ppm, x0M = p.px[0] / ppm + ca.from * w, x1M = p.px[0] / ppm + ca.to * w;
    const trace = traceOutline(cols, x0M, x1M, p.eavesM, r);
    if (!trace) { out.push(`crown trace ${p.pandId.slice(-6)}: not traced (under ${r.minValid * 100}% of the span read or no rise); the ${f.gable} stays`); return; }
    found.push({k, p, f, x0M, x1M, trace});
  });
  const tw = twinOutlines(found.map(x => ({id: x.p.pandId.slice(-6), widthM: x.x1M - x.x0M, trace: x.trace})), r);
  out.push(...tw.receipts.map(s => `crown trace ${s}`));
  // The cornice under each crown; twins (one build) share it: either one brick through the eaves line = both.
  const under = new Map(found.map(({p, x0M, x1M}) => { const w = (p.px[1] - p.px[0]) / ppm; return [p.pandId.slice(-6), lum ? corniceUnderCrown(lum, {x0M: p.px[0] / ppm, x1M: p.px[0] / ppm + w}, {x0M, x1M}, p.eavesM, r) : null]; }));
  const twinOf = (id: string) => tw.pairs.find(q => q.includes(id))?.find(x => x !== id);
  for (const {k, p, f, trace} of found) {
    const h = I.houses[k];
    if (!h.design) {
      const t = I.types?.find(x => x.id === h.type?.type), res = resolved[k];
      h.design = {fronts: JSON.parse(JSON.stringify(res.fronts)), ...(res.roof ? {roof: JSON.parse(JSON.stringify(res.roof))} : t?.roof ? {roof: JSON.parse(JSON.stringify(t.roof))} : {}), palette: JSON.parse(JSON.stringify(res.palette))};
      h.rhythm = {...JSON.parse(JSON.stringify(t?.rhythm ?? {})), ...(h.rhythm ?? {})};
      delete h.type;
    }
    const d = h.design.fronts[0] as Obj, was = d.gable;
    for (const key of TRACE_DROPS) delete d[key];
    d.gable = 'point';
    d.crownOutline = {points: trace.points, coping: r.coping};
    if (!d.crownAt && f.crownAt) d.crownAt = f.crownAt;
    const id = p.pandId.slice(-6), cs = under.get(id) ?? null, tid = twinOf(id), twin = tid ? under.get(tid) : null;
    let stop = '';
    if (cs && !cs.stops && twin?.stops && d.cornice && d.cornice !== 'none' && d.crownAt) { d.corniceStop = true; stop = `; cornice stops at the crown as at its twin ${tid} (row spread here ${cs.under} against ${cs.beside} beside)`; }
    else if (cs && cs.stops && d.cornice && d.cornice !== 'none' && d.crownAt) { d.corniceStop = true; stop = `; cornice stops at the crown (row spread under it ${cs.under} against ${cs.beside} beside)`; }
    else if (cs) stop = `; cornice runs under (row spread ${cs.under} against ${cs.beside} beside)`;
    else stop = '; cornice: no plot beside the crown to compare';
    if (!d.corniceStop && d.atticSize?.sill < 0) d.atticSize = {...d.atticSize, sill: 0};
    out.push(`crown trace ${p.pandId.slice(-6)}: ${was} -> traced outline, ${trace.receipt}${stop}`);
  }
  // A type no plot places any more (all its plots now own designs) leaves the face.
  if (I.types) I.types = I.types.filter(t => I.houses.some(h => h.type?.type === t.id));
  return out;
}
