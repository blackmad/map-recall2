/**
 * Lean faces Round D 2: the number of gables per house from the strip's skyline peaks (Round C pilot, mieris-24-30: the
 * twin neck gables over plots 3 and 4, one on each side of their party wall with a notch between them, came out as one
 * gable over the wall: the two crowns were made the halves of one, `crownHalf`).
 *
 * Peaks: the face's strip skyline (plots side by side) smoothed over three columns; a local top is a gable peak when it
 * stands `minApexM` over its plot's eaves, has a prominence (the drop down each side to its notch or the eaves, the
 * higher of the two) of at least `notchM` and is at least `minWidthM` wide at half that prominence. Twins are two neighbouring peaks of about one height
 * (within `twinM`) with such a notch between them: one gable each, never one.
 *
 *  - Two plots drawing the halves of one gable over their party wall (`crownHalf` left | right), where the strip shows a
 *    twin on each side of that wall: each plot takes back a whole gable of its own, from the peak's foot to the wall
 *    (crownHalf dropped, rise kept).
 *  - One plot drawing one gabled crown where the strip shows twins within the plot: the front takes `crownGroups`, one
 *    group per peak (the bay axes under its foot), when the front has an even axis grid (one `bays` number); else read,
 *    not drawn.
 *
 * Pure: mutates `fd`, returns receipts. Byte-identical where the strip shows no twins or the draw has as many gables.
 */
import type {FaceDesigns} from './designs.ts';
import {CROWN_ANCHOR, patchPlotCrown, plotCrown, type PlotSkylines} from './crownAnchor.ts';

export const GABLE_COUNT = {
  /** A peak stands this far (m) over its plot's eaves. */
  minApexM: 0.8,
  /** Its prominence: the drop (m) on each side before a higher top (twin gables: mieris-24-30's notch is 0.8 m). */
  notchM: 0.5,
  /** Its width (m) at half its prominence: a branch or a chimney pot is narrower. */
  minWidthM: 0.8,
  /** Twins stand within this (m) of each other's height. */
  twinM: 0.6,
  /** A peak's foot (its crown span): where the skyline falls under this share of its rise over the eaves (the share at
   *  which Round A's authored crownAt met mieris-24-30's neck gables: 0.54-1 | 0-0.38). */
  footShare: 0.5,
  /** Rises (m) forgiven on the way down a gable's side (brick ornament, the column median's noise). */
  noiseM: 0.1,
  /** Round D sweep (miereveld-1-13 079958): a peak whose top stands within this (m) of its plot's edge while its side
   *  falls on past that edge is a roof rising to the party wall (a side roof or the neighbour's), not one of the plot's
   *  own twin gables. */
  wallTopM: 0.5,
} as const;

type Obj = Record<string, any>;
export interface Peak { /** Plot index (into the skylines given). */ plot: number; /** Column of the top, and foot columns, face-wide. */ at: number; from: number; to: number;
  /** The base: as far as each side keeps falling (to its notch or the eaves), face-wide columns. */ baseFrom: number; baseTo: number; topM: number; prominenceM: number }

/** Gable peaks on a run of plot skylines laid side by side (in the order given). */
export function skylinePeaks(sky: readonly PlotSkylines[], r = GABLE_COUNT): Peak[] {
  const col: {plot: number; v: number | null}[] = sky.flatMap((s, plot) => s.strip.tops.map(v => ({plot, v})));
  const n = col.length, step = sky[0]?.strip.stepM ?? 0.1;
  const sm = col.map((_, k) => { const w = [col[k - 1]?.v, col[k].v, col[k + 1]?.v].filter((v): v is number => typeof v === 'number').sort((a, b) => a - b); return col[k].v === null || !w.length ? null : w[w.length >> 1]; });
  const out: Peak[] = [];
  for (let k = 0; k < n;) {
    const v = sm[k];
    if (v === null) { k++; continue; }
    let e = k; while (e + 1 < n && sm[e + 1] === v) e++; // a plateau is one top
    const before = k > 0 ? sm[k - 1] : null, after = e + 1 < n ? sm[e + 1] : null;
    if ((before !== null && before > v) || (after !== null && after > v) || (before === null && after === null)) { k = e + 1; continue; }
    // Each side: walk down from the top while the skyline keeps falling (rises of `noiseM` forgiven): the side's lowest
    // point is its notch (or the eaves), the prominence the top over the higher of the two notches.
    const walk = (dir: -1 | 1) => { let j = dir < 0 ? k : e, lo = v; while (true) { const nx = j + dir; if (nx < 0 || nx >= n || sm[nx] === null || sm[nx]! > sm[j]! + r.noiseM || sm[nx]! > v) break; j = nx; lo = Math.min(lo, sm[j]!); } return {j, lo}; };
    const L = walk(-1), R = walk(1), prom = v - Math.max(L.lo, R.lo), mid = Math.floor((k + e) / 2), plot = col[mid].plot, eaves = sky[plot].eavesM;
    // Width at half the prominence; the foot (the crown's span) where the side falls under half the rise over the eaves.
    const half = v - prom / 2, foot = eaves + r.footShare * (v - eaves);
    let a = k, b = e; while (a > L.j && sm[a - 1]! >= half) a--; while (b < R.j && sm[b + 1]! >= half) b++;
    let fa = k, fb = e; while (fa > L.j && sm[fa - 1]! >= foot) fa--; while (fb < R.j && sm[fb + 1]! >= foot) fb++;
    if (v - eaves >= r.minApexM && prom >= r.notchM && (b - a + 1) * step >= r.minWidthM) out.push({plot, at: mid, from: fa, to: fb + 1, baseFrom: L.j, baseTo: R.j + 1, topM: +v.toFixed(2), prominenceM: +prom.toFixed(2)});
    k = e + 1;
  }
  return out;
}

/**
 * Twin peaks: neighbours of about one height with a notch of `notchM` between them, each corroborated as an apex is
 * (crownAnchor.ts settleGableApex): under the strip's top by `clipM` (a strip clipped at its top edge reads a ragged
 * plateau of equal "peaks": maes-106-114 at 20.05 m) and against its plot's 3DBAG roof max.
 */
function twins(peaks: Peak[], sky: readonly PlotSkylines[], r = GABLE_COUNT, a = CROWN_ANCHOR): [Peak, Peak][] {
  const tops = sky.flatMap(s => s.strip.tops), out: [Peak, Peak][] = [];
  // 3DBAG's max is an upper bound (a chimney or a rear wing stands over the gable: mieris-24-30's 075211 at 19.03 m over a
  // 17.6 m apex): each twin stays under it, and one of them agrees with it.
  const under = (p: Peak) => { const s = sky[p.plot]; return (s.stripTopM === undefined || p.topM < s.stripTopM - a.clipM) && typeof s.roofMaxM === 'number' && p.topM <= s.roofMaxM + a.roofMaxTolM; };
  const agrees = (p: Peak) => Math.abs(p.topM - (sky[p.plot].roofMaxM as number)) <= a.roofMaxTolM;
  for (let k = 0; k + 1 < peaks.length; k++) {
    const x = peaks[k], y = peaks[k + 1];
    if (Math.abs(x.topM - y.topM) > r.twinM || !under(x) || !under(y) || !(agrees(x) || agrees(y))) continue;
    const between = tops.slice(x.at, y.at + 1).filter((v): v is number => v !== null);
    if (between.length && Math.min(...between) <= Math.min(x.topM, y.topM) - r.notchM) out.push([x, y]);
  }
  return out;
}

export interface GableCountSettled { pands: string[]; receipt: string; drawn: boolean }

export function settleGableCount(fd: FaceDesigns, sky: readonly PlotSkylines[], r = GABLE_COUNT, a = CROWN_ANCHOR): GableCountSettled[] {
  // Only plots in face order with a skyline each: a gap breaks the run (peaks across it are not neighbours).
  const out: GableCountSettled[] = [], idx = fd.plots.map(p => sky.findIndex(s => s.pandId === p.pandId));
  const runs: number[][] = [];
  idx.forEach((s, i) => { if (s < 0) return; if (runs.length && idx[i - 1] >= 0 && runs.at(-1)!.at(-1) === i - 1) runs.at(-1)!.push(i); else runs.push([i]); });
  for (const run of runs) {
    const ss = run.map(i => sky[idx[i]]), peaks = skylinePeaks(ss, r), pairs = twins(peaks, ss, r, a), seen = new Set<number>();
    const startCol = ss.map((_, k) => ss.slice(0, k).reduce((n, s) => n + s.strip.tops.length, 0));
    const share = (p: number, c: number) => +Math.max(0, Math.min(1, (c - startCol[p]) / ss[p].strip.tops.length)).toFixed(2);
    for (const [x, y] of pairs) {
      const i = run[x.plot], j = run[y.plot];
      if (seen.has(i) || seen.has(j)) continue; // one settle per plot: three peaks are no twins of one crown
      seen.add(i); seen.add(j);
      if (x.plot + 1 === y.plot) {
        // One on each side of a party wall: the draw must not make them one gable.
        const ci = plotCrown(fd, i), cj = plotCrown(fd, j);
        if (!ci || !cj || ci.c.crownHalf !== 'left' || cj.c.crownHalf !== 'right' || !a.gables.includes(ci.c.gable)) continue;
        const pands = [fd.plots[i].pandId, fd.plots[j].pandId], say = `lean gable count (gableCount.ts): ${pands.map(p => p.slice(-6)).join(' | ')} drew one ${ci.c.gable} gable over their party wall (crownHalf); the strip shows two, apex ${x.topM.toFixed(2)} | ${y.topM.toFixed(2)} m with a ${Math.min(x.prominenceM, y.prominenceM).toFixed(2)} m notch between`;
        const ai = {from: Math.min(share(x.plot, x.from), 0.9), to: 1}, aj = {from: 0, to: Math.max(share(y.plot, y.to), 0.1)};
        // Both or neither: check both before writing (patchPlotCrown refuses a shared own design and a mirrored type plot).
        const why = [i, j].map(k => blocked(fd, k)).find(Boolean) ?? patchPlotCrown(fd, i, {crownAt: ai}, 'gables', ['crownHalf']) ?? patchPlotCrown(fd, j, {crownAt: aj}, 'gables', ['crownHalf']);
        if (why) { out.push({pands, drawn: false, receipt: `${say}; read, not drawn: ${why}`}); continue; }
        const receipt = `${say}: one gable each, crownAt ${ai.from}-${ai.to} | ${aj.from}-${aj.to}`;
        for (const k of [i, j]) note(fd, k, receipt);
        out.push({pands, drawn: true, receipt});
      } else if (x.plot === y.plot) {
        // Twins within one plot drawn as one crown: crownGroups over the bay axes under each peak.
        const pc = plotCrown(fd, i);
        if (!pc || !a.gables.includes(pc.c.gable) || pc.c.crownGroups || pc.c.crownHalf) continue;
        const pand = fd.plots[i].pandId, say = `lean gable count (gableCount.ts): ${pand.slice(-6)} drew one ${pc.c.gable} gable; the strip shows two, apex ${x.topM.toFixed(2)} | ${y.topM.toFixed(2)} m`;
        const wall = [x, y].find(p => atWall(p, startCol[p.plot], ss[p.plot].strip.tops.length, ss[p.plot].strip.stepM, r));
        if (wall) { out.push({pands: [pand], drawn: false, receipt: `${say}; read, not drawn: the ${wall.topM.toFixed(2)} m peak tops out at the plot's edge with its side falling on past the party wall (a roof rising to the wall, not a gable of its own)`}); continue; }
        const bays = bayGrid(fd, i);
        if (!bays) { out.push({pands: [pand], drawn: false, receipt: `${say}; read, not drawn: the front has no even axis grid to place two groups on`}); continue; }
        const group = (p: Peak) => { const f = share(p.plot, p.baseFrom), t = share(p.plot, p.baseTo), ax = Array.from({length: bays}, (_, k) => k).filter(k => (k + 0.5) / bays >= f && (k + 0.5) / bays <= t); return ax.length ? {from: ax[0], to: ax.at(-1)!} : null; };
        const g = [group(x), group(y)];
        if (!g[0] || !g[1] || g[0].to >= g[1].from) { out.push({pands: [pand], drawn: false, receipt: `${say}; read, not drawn: the peaks do not stand over separate bay axes of ${bays}`}); continue; }
        const why = patchPlotCrown(fd, i, {crownGroups: g}, 'gables', ['crownAt', 'crownBays', 'crownHalf']);
        if (why) { out.push({pands: [pand], drawn: false, receipt: `${say}; read, not drawn: ${why}`}); continue; }
        const receipt = `${say}: crownGroups axes ${g.map(z => `${z!.from}-${z!.to}`).join(', ')}`;
        note(fd, i, receipt);
        out.push({pands: [pand], drawn: true, receipt});
      }
    }
  }
  return out;
}

/** A peak at its plot's party wall: its top within `wallTopM` of an edge of columns [s0, s0 + n), its base past it. */
export function atWall(p: Peak, s0: number, n: number, stepM: number, r = GABLE_COUNT): boolean {
  const k = Math.round(r.wallTopM / stepM);
  return (p.baseFrom < s0 && p.at - s0 < k) || (p.baseTo > s0 + n && s0 + n - 1 - p.at < k);
}

/** Why patchPlotCrown would refuse plot `i`, or null. */
function blocked(fd: FaceDesigns, i: number): string | null {
  const pc = plotCrown(fd, i), p = fd.plots[i];
  if (!pc) return `${p.pandId.slice(-6)}: no crown`;
  if (pc.own && pc.shared) return `${p.pandId.slice(-6)}: its own design is drawn on other plots or several fronts`;
  if (!pc.own && ((p.placement ?? {}) as Obj).mirror) return `${p.pandId.slice(-6)}: a mirrored type plot`;
  return null;
}

/** The plot's even axis grid (one `bays` number, no bay widths), or null. */
function bayGrid(fd: FaceDesigns, i: number): number | null {
  const d = fd.designs.find(x => x.id === fd.plots[i].design);
  const f = (d?.design ? (d.design.fronts as unknown as Obj[])[0] : (d?.type?.body as Obj | undefined)) ?? {};
  const o = ((fd.plots[i].placement ?? {}) as Obj).overrides ?? {};
  const bays = o.bays ?? f.bays;
  return typeof bays === 'number' && bays >= 2 && !f.bayWidths && !o.bayWidths && !f.axisGrid ? bays : null;
}

function note(fd: FaceDesigns, i: number, receipt: string) {
  const d = fd.designs.find(x => x.id === fd.plots[i].design)!, h = (d.design ?? d.type) as {notes?: string[]};
  h.notes = [...(h.notes ?? []).filter(n => !(n.startsWith('lean gable count') && n.includes(fd.plots[i].pandId.slice(-6)))), receipt];
}
