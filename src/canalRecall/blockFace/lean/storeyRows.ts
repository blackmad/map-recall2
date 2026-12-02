/**
 * Lean faces Round C 1: the storey count from the strip's window rows (Round B pilot: mieris-24-30 and maes-106-114 each
 * gained a storey from the plot facts, BAG's 5 storeys counting the attic; hasebroek-90-98 draws 3 upper storeys where
 * the strip shows 2). The author reads storeys off the photo, but the measured draft hands it BAG's or a noisy strip count,
 * and at the 130k cap the compare round that used to correct it does not run. So the count is settled in code.
 *
 * Reading (pure; the pixel I/O is scripts/block-face/lean/storeyRows.ts): per plot, a vertical profile of the strip from
 * the foot to the drawn cornice line, each 0.1 m row's share of "opening" pixels (white frames, or far off the wall's
 * luma: glass, either dark or reflecting sky; foliage and no-data pixels unread). A comb is fitted for each storey count
 * `n` (ground storey included): a ground storey `g` high (a souterrain with its bel-etage is one tall ground here: it is
 * no facade row of its own, souterrain.ts draws it as a basement under `storeys`), then `n - 1` equal upper storeys to
 * the cornice line. The comb's score is the mean opening share in the upper storeys' window bands less that in the
 * spandrels around their floor lines. The best `n` (best `g` each) wins when it beats every other count by `margin`
 * and reads at least `minScore`. An attic in the roof is over the cornice line and never read.
 *
 * Settling (`settleStoreyRows`): per design, the plots' reads by consensus (`consensus` of the read plots, at least
 * `minPlots`); a design whose drawn storey count differs from the strip's takes the strip's count, its storey heights
 * dropped (the kit spreads the storeys under the cornice; the window settle re-reads them on the next round) and any
 * per-storey lists trimmed. Printed with the evidence. Byte-identical when nothing reads or everything agrees.
 */
import type {FaceDesigns} from './designs.ts';

export const STOREY_ROWS = {
  /** Profile cell (m). */
  cell: 0.1,
  /** Ground storey heights tried (m): a street-level ground 2.8 to 5 m; over a souterrain (the design draws one) the
   *  souterrain and its bel-etage together up to 6.2 m. Left open, a tall ground swallowed a storey (heije-40-56 read 3). */
  ground: [2.8, 5.0] as const,
  groundOverSouterrain: 6.2,
  /** A street-level ground storey stands at most this much taller than the upper storeys (pre-war 3.5-4.2 m under
   *  2.9-3.4 m storeys): a taller one is a ground storey swallowing the first upper storey (bast-18-30 plots 4-6 read 4). */
  groundOverUpperM: 1.3,
  /** Upper storey heights a comb may use (m). */
  upper: [2.6, 4.6] as const,
  pitchStep: 0.05,
  /** The top storey stands this much (shares of `h`) taller than the others (a cornice frieze), or shorter. */
  topExtra: [-0.1, 0.3] as const,
  /** Over this share of `h` the frieze is read as wall. Off (1): with `topExtra` up to 0.7 it lowered the agreement with
   *  the Round A counts from 250 to 221 of 293 plots. */
  friezeFrom: 1,
  /** Storey counts tried (ground included). */
  counts: [2, 7] as const,
  /** Within an upper storey (shares of its height over its floor): the window band and the spandrel around the floor. */
  windowBand: [0.2, 0.75] as const,
  spandrel: [-0.07, 0.07] as const,
  /** The window band reads its `quantiles[0]`, the spandrel its `quantiles[1]` (heije-40-56: on means a ground storey
   *  swallowing the first upper storey still read windows in shifted bands). */
  quantiles: [0.5, 0.5] as const,
  /** The cornice frieze under the line is never read (m). */
  topMarginM: 0.3,
  /** A count wins by this score margin over every other count, and reads at least `minScore`. */
  margin: 0.04,
  /** The best comb's spandrels may read at most this (normalised profile): a coarse brick bond reads busy everywhere and
   *  read no row at all (cronj-1-17: 2 storeys where the strip shows 3). */
  maxWall: 0.4,
  minScore: 0.08,
  /** A comb needs this share of its band cells usable. */
  minUsable: 0.5,
  /** Design consensus: this share of the read plots, and at least this many. */
  consensus: 0.6,
  minPlots: 1,
  /** A design read on one plot only: the count must beat the runner-up by this. */
  soloMargin: 0.08,
  /** A roof volume over the eaves (3DBAG roof max, m) that holds an attic BAG counts as a storey. */
  atticM: 1.5,
} as const;

export interface StoreyProfile { /** Per cell from the foot up: opening share, NaN when unread. */ share: number[]; cell: number }
export interface StoreyComb { storeys: number; groundM: number; storeyM: number; score: number; /** Mean profile over the spandrels. */ wall: number }
export interface StoreyRead { storeys: number | null; best: StoreyComb | null; runnerUp: StoreyComb | null; why?: string }

const mean = (v: number[]) => v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN;

/** A band's quantile `q` of the profile (a window band straddling a wall run reads its low end, a spandrel over a window row its high end). */
function bandMean(p: StoreyProfile, a: number, b: number, q: number): {m: number; n: number; of: number} {
  const i0 = Math.max(0, Math.round(a / p.cell)), i1 = Math.min(p.share.length, Math.round(b / p.cell));
  const v: number[] = [];
  for (let i = i0; i < i1; i++) if (Number.isFinite(p.share[i])) v.push(p.share[i]);
  v.sort((x, y) => x - y);
  return {m: v.length ? v[Math.min(v.length - 1, Math.floor(q * v.length))] : NaN, n: v.length, of: Math.max(0, i1 - i0)};
}

/**
 * The comb score of one hypothesis (`n` storeys, a ground storey `g` and upper storeys `h` high), null when the top
 * storey it leaves under the cornice line is out of range or too little of it is readable. The top storey may be taller
 * than the others by a cornice frieze (`topExtra` of `h`), or a little shorter.
 */
export function combScore(p: StoreyProfile, eavesM: number, n: number, g: number, h: number, souterrain = false, r = STOREY_ROWS): StoreyComb | null {
  const top = eavesM - r.topMarginM;
  if (n < 2 || h < r.upper[0] || h > r.upper[1]) return null;
  const extra = eavesM - g - (n - 1) * h;
  if (extra < r.topExtra[0] * h || extra > r.topExtra[1] * h) return null;
  if (!souterrain && g - h > r.groundOverUpperM) return null;
  const win: number[] = [], wall: number[] = [];
  let used = 0, of = 0;
  for (let k = 0; k < n - 1; k++) {
    const f = g + k * h;
    const w = bandMean(p, f + r.windowBand[0] * h, Math.min(top, f + r.windowBand[1] * h), r.quantiles[0]);
    const s = bandMean(p, f + r.spandrel[0] * h, f + r.spandrel[1] * h, r.quantiles[1]);
    used += w.n + s.n; of += w.of + s.of;
    if (w.n) win.push(w.m);
    if (s.n) wall.push(s.m);
  }
  // A deep frieze over the top storey's windows is wall: a window row there is a storey the hypothesis left out.
  if (extra > r.friezeFrom * h) {
    const z = bandMean(p, g + (n - 1) * h + r.friezeFrom * h, top, r.quantiles[1]);
    used += z.n; of += z.of;
    if (z.n) wall.push(z.m);
  }
  if (!of || used / of < r.minUsable || !win.length || !wall.length) return null;
  return {storeys: n, groundM: +g.toFixed(2), storeyM: +h.toFixed(2), score: +(mean(win) - mean(wall)).toFixed(3), wall: +mean(wall).toFixed(3)};
}

/** The storey count a plot's profile reads under its cornice line. */
export function readStoreys(p: StoreyProfile, eavesM: number, souterrain = false, r = STOREY_ROWS): StoreyRead {
  const best = new Map<number, StoreyComb>(), gMax = souterrain ? r.groundOverSouterrain : r.ground[1];
  for (let n = r.counts[0]; n <= r.counts[1]; n++) for (let g = r.ground[0]; g <= gMax + 1e-9; g += r.cell) for (let h = r.upper[0]; h <= r.upper[1] + 1e-9; h += r.pitchStep) {
    const c = combScore(p, eavesM, n, g, h, souterrain, r);
    if (c && (!best.has(n) || c.score > best.get(n)!.score)) best.set(n, c);
  }
  const ranked = [...best.values()].sort((a, b) => b.score - a.score);
  const [a, b] = ranked;
  if (!a) return {storeys: null, best: null, runnerUp: null, why: 'no comb readable'};
  if (a.wall > r.maxWall) return {storeys: null, best: a, runnerUp: b ?? null, why: `the spandrels read ${a.wall} of the busiest rows (> ${r.maxWall}): a busy brick, no quiet wall between rows`};
  if (a.score < r.minScore) return {storeys: null, best: a, runnerUp: b ?? null, why: `best comb reads ${a.score} (< ${r.minScore})`};
  if (b && a.score - b.score < r.margin) return {storeys: null, best: a, runnerUp: b, why: `${a.storeys} storeys (${a.score}) against ${b.storeys} (${b.score}): no margin`};
  return {storeys: a.storeys, best: a, runnerUp: b ?? null};
}

/** A design's drawn storey count (its body's `storeys`), with a setter that keeps its lists consistent. */
function storeyHost(fd: FaceDesigns, design: string): {n: number | undefined; set: (n: number) => string[]} | null {
  const d = fd.designs.find(x => x.id === design);
  if (!d) return null;
  const fronts = (d.design ? d.design.fronts : d.type ? [d.type.body] : []) as unknown as Record<string, unknown>[];
  if (!fronts.length) return null;
  return {n: fronts[0].storeys as number | undefined, set: n => {
    const changed: string[] = [];
    for (const f of fronts) {
      const was = f.storeys as number | undefined;
      f.storeys = n; changed.push(`storeys ${was ?? 'default'} -> ${n}`);
      // Per-storey lists of the old count no longer fit: dropped (heights) or trimmed (storey-indexed lists).
      // storeyHeights has one per storey; windowHeights / headLines one per storey or per upper storey (a per-upper list of
      // the old count is dropped even when its length matches the new count's storeys).
      if (Array.isArray(f.storeyHeights) && f.storeyHeights.length !== n) { delete f.storeyHeights; changed.push('storeyHeights dropped'); }
      for (const k of ['windowHeights', 'headLines'] as const) { const l = (f[k] as unknown[] | undefined)?.length; if (l !== undefined && (l !== n && l !== n - 1 || l === (was ?? 0) - 1 && l !== n - 1)) { delete f[k]; changed.push(`${k} dropped`); } }
      trimStoreyLists(f, n, changed);
    }
    return changed;
  }};
}

/** Components that name storeys (`storeys: [..]`) lose the ones the new count does not have. */
function trimStoreyLists(o: Record<string, unknown>, n: number, changed: string[], at = '') {
  for (const [k, v] of Object.entries(o)) {
    if (!v || typeof v !== 'object') continue;
    if (Array.isArray(v)) { v.forEach((x, i) => { if (x && typeof x === 'object' && !Array.isArray(x)) trimStoreyLists(x as Record<string, unknown>, n, changed, `${at}${k}[${i}].`); }); continue; }
    const r = v as Record<string, unknown>;
    if (Array.isArray(r.storeys) && r.storeys.every(s => typeof s === 'number')) {
      const keep = (r.storeys as number[]).filter(s => s < n);
      if (keep.length !== r.storeys.length) { changed.push(`${at}${k}.storeys ${JSON.stringify(r.storeys)} -> ${JSON.stringify(keep)}`); r.storeys = keep; }
    }
    trimStoreyLists(r, n, changed, `${at}${k}.`);
  }
}

/** A plot's facts the settle weighs: BAG's storeys, the facts' strip count, 3DBAG's roof max over the eaves (m). */
export interface StoreyFacts { bag: number | null; strip: number | null; roofOverEavesM: number | null }

export interface StoreyRowsSettled { design: string; plots: string[]; from: number | undefined; to: number; receipt: string; changes: string[] }

/**
 * Per design: the strip's storey count by consensus over its plots' reads; where it differs from the drawn count, the
 * design takes it. `reads` by pandId. Pure: mutates `fd`, returns the receipts (empty: nothing to say).
 */
export function settleStoreyRows(fd: FaceDesigns, reads: ReadonlyMap<string, StoreyRead>, facts: ReadonlyMap<string, StoreyFacts>, r = STOREY_ROWS): StoreyRowsSettled[] {
  const out: StoreyRowsSettled[] = [];
  for (const d of fd.designs) {
    const ps = fd.plots.filter(p => p.design === d.id);
    // A plot that states its own storeys (placement) is the author's per-plot reading; left alone.
    if (!ps.length || ps.some(p => (p.placement as {storeys?: number} | undefined)?.storeys !== undefined)) continue;
    const got = ps.map(p => ({p, s: reads.get(p.pandId)})).filter(x => x.s?.storeys);
    // Most of the design's plots must read (cronj-1-17 d2: one busy plot of two read 2 storeys where the strip shows 3).
    if (got.length < r.minPlots || got.length * 2 <= ps.length) continue;
    // One read plot decides alone only on a clear margin.
    if (got.length === 1 && got[0].s!.runnerUp && got[0].s!.best!.score - got[0].s!.runnerUp.score < r.soloMargin) continue;
    const c = new Map<number, number>();
    for (const x of got) c.set(x.s!.storeys!, (c.get(x.s!.storeys!) ?? 0) + 1);
    const [n, votes] = [...c].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
    if (votes / got.length < r.consensus) continue;
    const host = storeyHost(fd, d.id);
    if (!host || host.n === undefined || host.n === n) continue;
    // Only a count taken from the plot facts is overridden, one storey either way; a count the author read against the
    // facts (an earlier compare round's) is left alone (on the 46 Round A faces the reader disagrees with such hand-checked
    // counts on 17 of 297 read plots: cronj-1-17's frieze lights, evertsen-145-155's tower over a low cornice line).
    //  - attic: the drawn count is BAG's on most of the design's plots, which stand under a roof volume (3DBAG's roof
    //    max at least `atticM` over the eaves), and the strip reads one storey fewer: BAG counted the attic
    //    (mieris-24-30, maes-106-114);
    //  - strip facts: the drawn count is the facts' own strip count (not BAG's) and the strip's rows read one more or
    //    one fewer (the facts' count reads windows from 3.7 m up and misses rows behind trees), read on two plots at least
    //    and never over BAG's count (less its attic): ruysdaelkade-61-71's bracketed 2 m frieze read as a fifth storey.
    if (Math.abs(n - host.n) !== 1) continue;
    const isBag = ps.filter(p => facts.get(p.pandId)?.bag === host.n).length, attic = ps.filter(p => (facts.get(p.pandId)?.roofOverEavesM ?? 0) >= r.atticM).length;
    const isStrip = ps.filter(p => facts.get(p.pandId)?.strip === host.n && facts.get(p.pandId)?.bag !== host.n).length;
    // BAG bounds the facade from above: no more storeys than BAG's, one fewer under a roof volume (its attic).
    const overBag = ps.filter(p => { const f = facts.get(p.pandId); return f?.bag != null && n > f.bag - ((f.roofOverEavesM ?? 0) >= r.atticM ? 1 : 0); }).length;
    const why = isBag * 2 > ps.length && n === host.n - 1 && attic * 2 > ps.length ? `BAG's count on ${isBag} of ${ps.length} plot(s), under a roof volume on ${attic}: BAG counted the attic`
      : isStrip * 2 > ps.length && got.length >= 2 && overBag === 0 ? `the plot facts' strip count on ${isStrip} of ${ps.length} plot(s)` : null;
    if (!why) continue;
    const ev = got.map(x => `${x.p.pandId.slice(-6)} ${x.s!.storeys} (ground ${x.s!.best!.groundM} m, ${x.s!.best!.storeyM} m storeys, score ${x.s!.best!.score}${x.s!.runnerUp ? ` vs ${x.s!.runnerUp.storeys}: ${x.s!.runnerUp.score}` : ''})`).join('; ');
    const from = host.n, changes = host.set(n);
    const receipt = `lean storey rows (storeyRows.ts): ${d.id} draws ${from} storeys, ${why}; the strip's window rows read ${n} on ${votes} of ${got.length} read plot(s) (${ev}): ${n} storeys`;
    const h = (d.design ?? d.type) as {notes?: string[]};
    h.notes = [...(h.notes ?? []).filter(x => !x.startsWith('lean storey rows')), receipt];
    out.push({design: d.id, plots: ps.map(p => p.pandId), from, to: n, receipt, changes});
  }
  return out;
}
