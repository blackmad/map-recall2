/**
 * Lean faces, window size (David 2026-12-01 on the first recalibrated batch: hals-69-79 "failing to understand the BIG
 * windows", schuyt-18-34 "these big windows also look a little small"). The body vocabulary already says window size
 * (`windowShare`, `windowHeights`, `headLines`; `bayFill` with `bayWidths`) and pand-fit / typeDraft set it from measured
 * openings, but the lean intents never did, so every lean face drew the kit's default cell (58 % of an equal-pier bay,
 * 0.6 of the storey).
 *
 * Three parts, all pure (the I/O is scripts/block-face/lean/windowSize.ts):
 *  1. reading: per plot front and drawn upper storey, the strip's windows (measureFacade's colour-cluster mask on the
 *     front's span: not-wall cells are opening; window columns from every upper storey's core rows together, window rows
 *     inside them, each row given to the drawn storey band holding its middle) and the drawn windows (facade-compare's
 *     glazed openings of the compiled chunk, per-window medians);
 *  2. `settleWindows`: per design front, the measured window width and the per-storey height and head line written into
 *     `windowShare` (or `bayFill` on unequal bays), `windowHeights` and `headLines`, with a receipt, when the design's
 *     plots agree the drawn windows are off;
 *  3. `windowSizeCheck`: the self-check that holds a design whose drawn windows are much narrower or shorter than the
 *     strip's (or much bigger), so this cannot silently regress.
 */
import type {CheckResult} from './selfCheck.ts';
import type {FaceDesigns} from './designs.ts';

export const WINDOW_SIZE = {
  /** Core rows of a storey band (shares of its height) the column profile reads: sills and heads vary, the core is glass. */
  coreRows: [0.2, 0.8] as const,
  /** Columns with an opening share over this (and over the p10..p90 midpoint) are window columns. */
  minColumnShare: 0.5,
  /** Window-column runs closer than this (m) are one window (a mullion). */
  mergeM: 0.15,
  /** Runs narrower than this (m) are no window (a downpipe, a frame edge). */
  minRunM: 0.3,
  /** A run against the span's edge is kept when at least this share of the median interior run wide (else it is the
   *  neighbour's window bleeding into a span that is a few decimetres off). */
  edgeKeep: 0.6,
  /** Rows inside the window columns with an opening share over this (and the p10..p90 midpoint) are window rows; gaps
   *  under `mergeRowM` (a transom, a dark lower sash) are bridged; runs under `minWindowM` are no window storey. */
  minRowShare: 0.35,
  mergeRowM: 0.35,
  minWindowM: 0.7,
  /** A front is read only when this share of its core cells is usable (not foliage, sky or missing). */
  minUsable: 0.5,
  /**
   * The strip's window rows include the stone sill ledge under the frame (hals-69-79: 0.08-0.12 m of white stone), the
   * drawn openings do not: taken off the strip height before it is compared or written.
   */
  sillLedgeM: 0.1,
  /** The kit's window frame on each side of the glass facade-compare measures (m), when the caller does not say the
   *  front's own (`frameOf` in the I/O: `windowFrames.frame`, else the kit's pre-1940 0.115 m, else 0.07). */
  drawnFrameM: 0.06,
} as const;

/** Settlement and check thresholds (calibrated on the eight faces of David's 2026-12-01 review, see HISTORY). */
export const WINDOW_RULES = {
  /** Width: strip window over drawn window; inside 1 +- this the width is left alone. Round B (2026-12-02, Fable
   *  critique item 3): 0.12 let bast-18-30 d1 keep 0.92 m windows against the photo's 1.0-1.1 m (ratio 1.09). */
  widthTol: 0.06,
  /** Height: strip height share minus drawn; inside +- this the storey is left alone (round B: was 0.08). */
  heightTol: 0.04,
  /**
   * Round B: a storey reading under this share of the storey's upper median (the median of the readings at or over the
   * median) is a window split by a dark lower sash, a curtain or a reflection read as wall (heije-40-56 storey 2: 0.41,
   * 0.44, 0.41 beside 0.66-0.75 on plots of one design), not a short window; it is left out of the storey's settle.
   */
  shortOutlier: 0.8,
  /** Round B: one settle makes a storey's windows shorter by at most this share of the storey. */
  maxShrink: 0.15,
  /** Round B (heije-40-56 d2 storey 2 read 0.44 on six plots against 0.67-0.76 on the storeys over and under it, the photo's
   *  rows all one size: the drawn storey lines sat off the photo's): a storey that would shrink to under this share of the
   *  other upper storeys' median read keeps its drawn windows, when at least two other storeys read. */
  storeyOutlier: 0.75,
  /**
   * Round B: the pre-1940 default cell, written when the strip reads nothing on a front that states no window size
   * (the receipt says so). Measured on the 46 faces of the 2026-12-02 critique: 0.63-0.68 of the bay, 0.67-0.74 of the
   * storey; the kit's own default is 0.58 of the bay and 0.6 - 0.02 per storey.
   */
  preWarCell: {share: 0.65, height: 0.7, head: 0.86},
  /** A design changes (or fails the check) only when this share of its read plots agree on the direction. */
  consensus: 0.6,
  /**
   * Windows are made narrower or shorter (and the check holds them as too big) only when this many plots read it: one
   * plot's strip under-reads too easily (lennepkade-1-17 d3: a single plot read 0.69x and narrowed windows the photo
   * shows wide). Bigger windows, David's complaint, settle on one plot.
   */
  shrinkPlots: 2,
  /** The check fails a design whose drawn windows are this far off (width ratio, height share difference). */
  checkWidth: 0.25,
  checkHeight: 0.14,
  /** Readings outside these are misreads (readingDeltas): width ratio, strip window height share, strip head share. */
  plausibleWidth: [0.6, 1.8] as const,
  plausibleHeight: [0.35, 0.95] as const,
  plausibleHead: 0.62,
  /** A single plot's windows this unequal (widest over narrowest) are settled per cell (`bayWidths` + `bayFill`). */
  unequalRatio: 1.6,
  /**
   * The window runs a per-cell settlement accepts (m). hofmeyr-2-14 077463 (round 14): a tree in front of the right block
   * merged its windows into runs of 3.5 m and 5.8 m beside a 0.4 m fragment, and the cells drew wide horizontal windows
   * the photo does not have. A run outside this range is a merge or a fragment, not a window; the plot then settles by
   * the median share like any other. schuyt 237370's 2.5 m French window and 0.8 m sash stay inside it.
   */
  unequalRunM: [0.5, 3.2] as const,
  /** Unread upper storeys follow the settled ones when at least this many storeys settled taller (round 20). */
  unreadFollow: 2,
  /** ... and the storeys over the highest settled one when at least this many settled (round 20). */
  unreadTop: 3,
  /** The sill share under a settled window whose head share is lower than its height (round 20). */
  minSill: 0.08,
  /** Median strip-minus-drawn height share over which taller windows settle on half the plots (round 20). */
  tallMedian: 0.16,
  /** The kit's limits: `windowShare` 0.3..0.8 of the front; `bayFill` 0.3..1; heights 0.15..0.9; heads 0.4..0.98 (0.9 here). */
  share: [0.3, 0.8] as const,
  fill: [0.3, 0.92] as const,
  height: [0.15, 0.9] as const,
  /** The kit takes heads to 0.98; a strip head over 0.9 is a frieze or band over the window read as glass (schuyt-18-34
   *  d3: 0.98 pushed the window into the band course and the balcony), so it is capped there. */
  head: [0.4, 0.9] as const,
} as const;

const r2 = (v: number) => +v.toFixed(2);
const q = (s: number[], p: number) => s[Math.min(s.length - 1, Math.max(0, Math.floor(s.length * p)))];
const median = (v: number[]) => { const s = v.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };
const clamp = (v: number, [a, b]: readonly [number, number]) => Math.max(a, Math.min(b, v));

export interface StoreyBand { /** Kit storey index from the ground storey (0 = ground). */ storey: number; band: [number, number] }
export interface StoreyReading { storey: number; heightM: number; sillM: number; headM: number; heightShare: number; headShare: number }
export interface WindowsReading { windowM: number | null; count: number; runsM: [number, number][]; storeys: (StoreyReading | null)[] }

/**
 * The upper storey bands of a compiled front (facade-compare `fronts[k]`: its storey heights from the ground, a basement
 * first when it has one; `groundStoreys` = basement + ground storeys). `kitStoreys` is the front's `storeys`: the entries
 * over it are a basement, so the kit index of entry k is k - (length - kitStoreys).
 */
export function storeyBands(storeyHeightsM: number[], groundStoreys: number, kitStoreys?: number): StoreyBand[] {
  const lines = [0];
  for (const h of storeyHeightsM) lines.push(lines.at(-1)! + h);
  const basement = kitStoreys !== undefined ? Math.max(0, storeyHeightsM.length - kitStoreys) : Math.max(0, groundStoreys - 1);
  const out: StoreyBand[] = [];
  for (let k = groundStoreys; k < storeyHeightsM.length; k++) out.push({storey: k - basement, band: [lines[k], lines[k + 1]]});
  return out;
}

/**
 * Opening share per cell from measureFacade's colour-cluster mask (`clusterMask`, before its opening pass): any cell not in
 * the wall's clusters (dark glass, light frames, curtains, sills) is opening, an unusable cell (leaves, sky, void) NaN. The
 * opening pass turns a black-painted pier into a frame (hals-69-79 159685: both windows and the pier between them one
 * 2.9 m run); the cluster mask keeps it wall.
 */
export function clusterOpen(clusterMask: ArrayLike<number>): Float32Array {
  const out = new Float32Array(clusterMask.length);
  for (let k = 0; k < clusterMask.length; k++) out[k] = clusterMask[k] === 255 ? NaN : clusterMask[k] === 0 ? 0 : 1;
  return out;
}

/**
 * The strip's windows of a front on an opening-share grid (row 0 at `topM`, cells of `cell` m, `cols` across the span).
 * Window columns come from the core rows of every upper storey band together (windows stack, so one storey's glass that
 * happens to read as wall, a curtain or a reflection, does not lose its column); window rows from the opening share per
 * row inside those columns over the whole upper front (the drawn storey lines can sit off the photo's), each row run
 * given to the drawn storey band holding its middle. `windowM` is the median width of the interior runs (a run touching
 * the span edge is often cut by a span a few decimetres off). Null when too occluded or no window columns show.
 */
export function stripWindows(a: {open: ArrayLike<number>; cols: number; rows: number; cell: number; topM: number; bands: StoreyBand[];
  /** Join window runs closer than this (m) into one window group (a French pair with its narrow pier; default `mergeM`). */
  groupM?: number;
  /** Window columns over this opening share, fixed (default: `minColumnShare` or the p10..p90 midpoint, the higher). */
  minColumnShare?: number}): WindowsReading | null {
  const {cols, rows, cell} = a, W = WINDOW_SIZE;
  if (!a.bands.length) return null;
  const rowOf = (v: number) => Math.floor((a.topM - v) / cell);
  const core = new Set<number>();
  for (const {band: [lo, hi]} of a.bands) {
    const H = hi - lo;
    if (H < 1.2) continue;
    for (let j = Math.max(0, rowOf(lo + H * W.coreRows[1])); j <= Math.min(rows - 1, rowOf(lo + H * W.coreRows[0])); j++) core.add(j);
  }
  const share: number[] = [];
  let usable = 0, total = 0;
  for (let i = 0; i < cols; i++) {
    let o = 0, u = 0;
    for (const j of core) { total++; const v = a.open[j * cols + i]; if (Number.isNaN(v)) continue; u++; usable++; o += v; }
    share.push(u >= 3 ? o / u : NaN);
  }
  if (!total || usable / total < W.minUsable) return null;
  const ok = share.filter(v => !Number.isNaN(v)).sort((x, y) => x - y);
  if (ok.length < 4) return null;
  // A reading with the frames counted (stated `minColumnShare`) takes that threshold as is: its wall columns read near 0.
  const thr = a.minColumnShare ?? Math.max(W.minColumnShare, (q(ok, 0.1) + q(ok, 0.9)) / 2);
  const runs: [number, number][] = [];
  let s = -1;
  for (let i = 0; i <= cols; i++) {
    const on = i < cols && share[i] > thr;
    if (on && s < 0) s = i;
    if (!on && s >= 0) { const l = runs.at(-1); if (l && (s - l[1]) * cell < (a.groupM ?? W.mergeM)) l[1] = i; else runs.push([s, i]); s = -1; }
  }
  const wide = runs.filter(r => (r[1] - r[0]) * cell >= W.minRunM);
  const edge = (r: [number, number]) => r[0] <= 1 || r[1] >= cols - 1;
  const inner = wide.filter(r => !edge(r)).map(r => r[1] - r[0]);
  const w0 = median(inner);
  const real = wide.filter(r => !edge(r) || !Number.isFinite(w0) || r[1] - r[0] >= W.edgeKeep * w0);
  if (!real.length) return null;
  const runsM = real.map(r => [r2(r[0] * cell), r2(r[1] * cell)] as [number, number]);
  const windowM = r2(median((inner.length ? inner : real.map(r => r[1] - r[0])).map(w => w * cell)));
  const inRun = (i: number) => real.some(r => i >= r[0] && i < r[1]);
  const lo0 = a.bands[0].band[0], hi0 = a.bands.at(-1)!.band[1];
  const rTop = Math.max(0, rowOf(hi0) + 1), rBot = Math.min(rows - 1, rowOf(lo0));
  const rs: number[] = [];
  for (let j = rTop; j <= rBot; j++) {
    let o = 0, u = 0;
    for (let i = 0; i < cols; i++) { if (!inRun(i)) continue; const v = a.open[j * cols + i]; if (Number.isNaN(v)) continue; u++; o += v; }
    rs.push(u ? o / u : NaN);
  }
  const rok = rs.filter(v => !Number.isNaN(v)).sort((x, y) => x - y);
  const rthr = rok.length ? Math.max(W.minRowShare, (q(rok, 0.1) + q(rok, 0.9)) / 2) : 1;
  const vruns: [number, number][] = [];
  let t = -1;
  for (let k = 0; k <= rs.length; k++) {
    const x = k < rs.length && rs[k] > rthr;
    if (x && t < 0) t = k;
    if (!x && t >= 0) { const l = vruns.at(-1); if (l && (t - l[1]) * cell < W.mergeRowM) l[1] = k; else vruns.push([t, k]); t = -1; }
  }
  const wins = vruns.filter(r => (r[1] - r[0]) * cell >= W.minWindowM).map(r => ({headM: a.topM - (rTop + r[0]) * cell, sillM: a.topM - (rTop + r[1]) * cell + W.sillLedgeM}));
  const storeys = a.bands.map(({storey, band: [lo, hi]}): StoreyReading | null => {
    const H = hi - lo, mine = wins.filter(w => (w.headM + w.sillM) / 2 >= lo && (w.headM + w.sillM) / 2 < hi);
    if (H < 1.2 || mine.length !== 1) return null;
    const {headM, sillM} = mine[0];
    return {storey, heightM: r2(H), sillM: r2(sillM), headM: r2(headM), heightShare: r2((headM - sillM) / H), headShare: r2((headM - lo) / H)};
  });
  return {windowM, count: real.length, runsM, storeys};
}

/**
 * Round B (Fable critique item 3, "compare frame-inclusive openings"): the strip read on measureFacade's clusters alone
 * leaves white sash frames in the wall's clusters on some fronts (bast-18-30 d1: 1.0 m windows the photo shows 1.2 m
 * wide; top storey 0.38 of the storey where the frames run 0.63-0.7), so it under-reads width and height. The read with
 * white frames counted (`frames`) reads the outer frame but merges a front's windows into one run where white bands join
 * them (bast 163221: one 4.1 m run). Combined: the frames read's width when it finds as many windows as the plain read;
 * per storey the taller plausible height of the two (a misread shortens a window far more often than it lengthens one).
 */
export function frameInclusive(plain: WindowsReading | null, frames: WindowsReading | null, maxShare = 0.95, maxGrow = 1.3): WindowsReading | null {
  if (!plain || !frames) return plain ?? (frames && frames.count > 1 ? frames : null);
  // ... and no more than `maxGrow` wider (heije-40-56 162489: white stone bands joined each 1.0 m window to its dressings, 1.8 m).
  const sameCount = frames.count === plain.count && !!frames.windowM && !!plain.windowM && frames.windowM <= maxGrow * plain.windowM;
  const storeys = plain.storeys.map((p, i) => {
    const f = frames.storeys[i];
    const ok = [p, f].filter((x): x is StoreyReading => !!x && x.heightShare <= maxShare);
    return ok.length ? ok.reduce((a, b) => b.heightShare > a.heightShare ? b : a) : p;
  });
  return {windowM: sameCount ? frames.windowM : plain.windowM, count: plain.count, runsM: sameCount ? frames.runsM : plain.runsM, storeys};
}

/**
 * The drawn windows of a front from the chunk's glazed openings (facade-compare: t along the span from its start, y over
 * the ground), restricted to [t0, t1): per storey the median sill and head of its windows (a French door to a balcony
 * among sash windows does not move the storey's sill), the median window width over the upper storeys.
 */
export function drawnWindows(openings: {t0: number; t1: number; y0: number; y1: number}[], bands: StoreyBand[], span: [number, number] = [-Infinity, Infinity], frameM: number = WINDOW_SIZE.drawnFrameM): WindowsReading | null {
  // facade-compare's glazed openings are the glass; the strip reads the window to its outer frame (white or dark, not
  // wall): the kit's frame (blasius-74-110: a 0.73 m window, 0.6 m of glass; hals-69-79 1.0 m, 0.9 m) is added back.
  // Round B: the front's own frame (a pre-1940 front draws 0.115 m, not 0.06), so both sides compare frame-inclusive openings.
  const F = frameM;
  const inSpan = openings.filter(o => (o.t0 + o.t1) / 2 >= span[0] && (o.t0 + o.t1) / 2 < span[1] && o.y1 - o.y0 >= 0.4);
  let widths: number[] = [], runs: [number, number][] = [];
  const storeys = bands.map(({storey, band: [lo, hi]}): StoreyReading | null => {
    const H = hi - lo, mine = inSpan.filter(o => (o.y0 + o.y1) / 2 > lo && (o.y0 + o.y1) / 2 < hi);
    if (!mine.length || H < 1.2) return null;
    widths = widths.concat(mine.map(o => o.t1 - o.t0 + 2 * F));
    if (!runs.length) runs = mine.map(o => [r2(o.t0), r2(o.t1)] as [number, number]).sort((x, y) => x[0] - y[0]);
    const sillM = median(mine.map(o => o.y0)) - F, headM = median(mine.map(o => o.y1)) + F;
    return {storey, heightM: r2(H), sillM: r2(sillM), headM: r2(headM), heightShare: r2((headM - sillM) / H), headShare: r2((headM - lo) / H)};
  });
  if (!widths.length) return null;
  return {windowM: r2(median(widths)), count: runs.length, runsM: runs, storeys};
}

/** One plot front read on the strip and as drawn. */
export interface FrontWindowReading { pandId: string; design: string; front: number; widthM: number; strip: WindowsReading | null; drawn: WindowsReading | null;
  /** Why the strip was not read on this front (a multi-front design's front split is not measured). */
  unread?: string }

/** Width ratio (strip over drawn) and per storey height difference of one reading; null where either side is unread. */
export function readingDeltas(r: FrontWindowReading): {width: number | null; heights: Map<number, {strip: StoreyReading; drawn: StoreyReading; d: number; headOk: boolean}>} {
  // A width counts only when the strip finds as many window columns as the model draws: a run of two windows merged
  // (blasius 165397: 2.4x) or a window split by a tree or a balcony rail (nassau 157426: 0.33x) is no window width.
  // The storey heights do not depend on the column count (face round 7, heije-40-56 147904: sash bars and white frames
  // split three windows into six runs, and the strip's 0.44-of-the-storey windows never reached the settle): a row run is
  // read inside whatever window columns the strip found, and the plausibility bounds below still apply.
  if (!r.strip || !r.drawn) return {width: null, heights: new Map()};
  const sameCount = r.strip.count === r.drawn.count;
  // Plausibility (bilder-236022-167243 162572: 0.33x from a balcony rail's posts; 236022 heads at 0.57 of the storey from a
  // frieze row): a ratio outside `plausibleWidth`, a window under `plausibleHeight[0]` of its storey or a head under
  // `plausibleHead` is a misread, not a window size.
  const P = WINDOW_RULES;
  const w0 = r.strip.windowM && r.drawn.windowM ? r2(r.strip.windowM / r.drawn.windowM) : null;
  const width = sameCount && w0 !== null && w0 >= P.plausibleWidth[0] && w0 <= P.plausibleWidth[1] ? w0 : null;
  const heights = new Map<number, {strip: StoreyReading; drawn: StoreyReading; d: number; headOk: boolean}>();
  for (const s of r.strip.storeys) {
    const d = s && r.drawn.storeys.find(x => x?.storey === s.storey);
    if (s && (s.heightShare < P.plausibleHeight[0] || s.heightShare > P.plausibleHeight[1])) continue;
    // Round B (ruysdaelkade-61-71 d3 storeys 2-3: heads at 0.52-0.58 of drawn storeys that sit a third of a storey off the
    // photo's): a head under `plausibleHead` says the drawn storey line is off, not the window's height; the height is
    // kept and the head is not read.
    if (s && d) heights.set(s.storey, {strip: s, drawn: d, d: r2(s.heightShare - d.heightShare), headOk: s.headShare >= P.plausibleHead});
  }
  return {width, heights};
}

/** The fields a design front draws its windows with, before settlement (`storeys` and `bays` decide the defaults). */
export interface WindowFields { storeys: number; bays: number | number[]; axisGrid?: number; windowShare?: number; windowHeights?: 'diminishing' | number[]; headLines?: number[];
  bayWidths?: number[]; bayFill?: number[]; piers?: string; windowProportion?: string; gridAt?: {from: number; to: number} }

/** The kit's window height and head line per storey when a front states none (buildingRecipe/fit.ts `winH`, `sill`). */
export function defaultWindowLine(f: Pick<WindowFields, 'windowProportion' | 'windowHeights' | 'headLines'>, s: number): {height: number; head: number} {
  const DIM = [0.73, 0.76, 0.72, 0.72, 0.7, 0.68];
  if (f.windowHeights === 'diminishing') { const h = DIM[Math.min(s, DIM.length - 1)]; return {height: h, head: f.headLines?.[s] ?? 0.86}; }
  if (Array.isArray(f.windowHeights)) return {height: f.windowHeights[s], head: f.headLines?.[s] ?? 0.86};
  const tall = f.windowProportion === 'tall';
  const h = tall ? 0.72 - 0.015 * s : s === 0 ? 0.62 : 0.6 - 0.02 * s, sill = tall ? 0.16 : s === 0 ? 0.2 : 0.22;
  return {height: r2(h), head: r2(sill + h)};
}

export interface WindowSettlement {
  /** Fields to set on the design front (absent = unchanged). */
  changes: Partial<Pick<WindowFields, 'windowShare' | 'windowHeights' | 'headLines' | 'bayFill' | 'bayWidths'>>;
  /** The receipt: what was measured on which plots, and why a field was or was not written. */
  receipt: string;
  /** What the vocabulary or the reading could not settle. */
  unsettled: string[];
  /** Round B: where the settle fell back to a default (the pre-1940 cell or the kit's), said so the run can print it. */
  fallback: string[];
}

/**
 * Settle one design front's window size from its plots' readings: width when the read plots agree the drawn windows are
 * more than `widthTol` off the strip's (`windowShare` = drawn window count x the median strip window over the front),
 * each storey's height and head when they agree it is more than `heightTol` off. Equal-pier fronts take `windowShare`;
 * fronts with `bayWidths` scale `bayFill` (the vocabulary's per-axis window share) by the median ratio; `piers: margin`
 * fronts are left alone (no field). Storeys the strip does not settle keep the kit's current line (`defaultWindowLine`),
 * written out so the list is complete.
 */
export function settleWindows(rs: FrontWindowReading[], f: WindowFields, rules = WINDOW_RULES, o: {preWar?: boolean} = {}): WindowSettlement {
  const changes: WindowSettlement['changes'] = {}, notes: string[] = [], unsettled: string[] = [], fallback: string[] = [];
  const deltas = rs.map(r => ({r, ...readingDeltas(r)}));
  const agree = (v: number[], tol: number) => {
    const up = v.filter(x => x > tol).length, down = v.filter(x => x < -tol).length;
    return v.length && up / v.length >= rules.consensus ? 1 : v.length >= rules.shrinkPlots && down / v.length >= rules.consensus ? -1 : 0;
  };
  const plots = (xs: typeof deltas) => xs.map(x => x.r.pandId.slice(-6)).join(', ');
  // Width. One plot whose windows differ in width (schuyt-18-34 237370 h3: a 2.5 m French window and a 0.8 m sash in one
  // front) cannot be said with one share: its cells (`bayWidths`, split at the middle of the wall between the windows)
  // each take their window's share (`bayFill`), when the widest of them is wider than the drawn windows.
  const uneq = rs.length === 1 && !f.bayWidths && f.piers !== 'margin' && rs[0].strip && rs[0].drawn && rs[0].strip.count === rs[0].drawn.count && rs[0].strip.count >= 2 ? rs[0] : null;
  const uw = uneq ? uneq.strip!.runsM.map(r => r[1] - r[0]) : [];
  const wr = deltas.filter(d => d.width !== null);
  const runsPlausible = uw.every(w => w >= rules.unequalRunM[0] && w <= rules.unequalRunM[1]);
  if (uneq && !runsPlausible && Math.max(...uw) / Math.min(...uw) >= rules.unequalRatio) notes.push(`unequal windows not settled per cell: the strip's runs ${uw.map(r2).join(' m, ')} m on ${uneq.pandId.slice(-6)} include a merge or fragment outside ${rules.unequalRunM.join('-')} m`);
  if (uneq && runsPlausible && Math.max(...uw) / Math.min(...uw) >= rules.unequalRatio && Math.max(...uw) > (1 + rules.widthTol) * uneq.drawn!.windowM!) {
    const runs = uneq.strip!.runsM, edges = [0, ...runs.slice(1).map((r, k) => (runs[k][1] + r[0]) / 2), uneq.widthM];
    const cells = edges.slice(1).map((e, k) => e - edges[k]);
    changes.bayWidths = cells.map(r2);
    changes.bayFill = uw.map((w, k) => r2(clamp(w / cells[k], rules.fill)));
    notes.push(`bayWidths ${changes.bayWidths.join('/')} with bayFill ${changes.bayFill.join('/')}: the strip's windows ${uw.map(r2).join(' m, ')} m on one plot (${uneq.pandId.slice(-6)}) vs drawn ${uneq.drawn!.windowM} m each`);
  } else if (!wr.length) {
    // Round B: a pre-1940 front the strip does not read and that states no width takes the measured pre-1940 cell.
    const stated = f.windowShare !== undefined || f.bayFill !== undefined || f.windowProportion !== undefined || f.piers === 'margin' || !!f.gridAt;
    if (o.preWar && !stated) {
      const c = rules.preWarCell.share;
      if (f.bayWidths) changes.bayFill = f.bayWidths.map(() => c); else changes.windowShare = c;
      notes.push(`width: no plot read; the pre-1940 default cell ${c} of the bay`);
      fallback.push(`width unread: pre-1940 default cell ${c}`);
    } else { notes.push('width: no plot read'); fallback.push(`width unread: ${stated ? 'the stated width' : 'the kit default 0.58 of the bay'} kept`); }
  }
  else {
    const ratio = median(wr.map(d => d.width!)), dir = agree(wr.map(d => d.width! - 1), rules.widthTol);
    const stripW = median(wr.map(d => d.r.strip!.windowM!)), drawnW = median(wr.map(d => d.r.drawn!.windowM!));
    const say = `strip window ${stripW} m vs drawn ${drawnW} m (median over ${wr.length} plot(s): ${plots(wr)})`;
    if (!dir) notes.push(`width: ${say}, within ${Math.round(rules.widthTol * 100)} % or no consensus; kept`);
    else if (f.piers === 'margin') { notes.push(`width: ${say}`); unsettled.push('window width on a `piers: margin` front: no width field applies (windowShare and bayFill need equal piers or bayWidths)'); }
    else if (f.bayWidths) {
      const total = f.bayWidths.reduce((x, y) => x + y, 0), gw = median(wr.map(d => d.r.widthM)) * (f.gridAt ? f.gridAt.to - f.gridAt.from : 1);
      const cur = f.bayWidths.map((w, a) => f.bayFill?.[a] ?? (() => { const cell = gw * w / total; return Math.min(Math.max(0.5, Math.min(2.8, 0.58 * cell)), 0.82 * cell) / cell; })());
      changes.bayFill = cur.map(x => r2(clamp(x * ratio, rules.fill)));
      notes.push(`bayFill ${changes.bayFill.join('/')} (was ${cur.map(r2).join('/')}): ${say}, x${ratio}`);
    } else {
      // Each plot's own window count (strip and model agree on it, readingDeltas): a plot of the design that overrides its
      // bays (blasius-74-110 159767: 2 of the type's 3) does not set the share of the others.
      const share = r2(clamp(median(wr.map(d => d.r.strip!.windowM! * d.r.drawn!.count / (d.r.widthM * (f.gridAt ? f.gridAt.to - f.gridAt.from : 1)))), rules.share));
      changes.windowShare = share;
      notes.push(`windowShare ${share} (each plot's windows of ${stripW} m over its front): ${say}`);
    }
  }
  // Heights and heads per storey.
  const storeyIds = [...new Set(deltas.flatMap(d => [...d.heights.keys()]))].sort((a, b) => a - b);
  const set = new Map<number, {height: number; head: number}>(), readSh = new Map<number, number>(), shrunk = new Set<number>();
  for (const s of storeyIds) {
    if (s <= 0 || s >= f.storeys) continue;
    const all = deltas.map(d => ({d, h: d.heights.get(s)})).filter((x): x is {d: typeof deltas[number]; h: NonNullable<typeof x.h>} => !!x.h);
    // Round B: short outliers (a window split by a dark sash or a curtain) are left out of the storey.
    const vals = all.map(x => x.h.strip.heightShare), mid = median(vals), upper = median(vals.filter(v => v >= mid));
    const hs = all.filter(x => !(x.h.strip.heightShare < rules.shortOutlier * upper));
    const dropped = all.filter(x => !hs.includes(x));
    if (!hs.length) continue;
    let dir = agree(hs.map(x => x.h.d), rules.heightTol);
    const heads = hs.filter(x => x.h.headOk);
    const sh = median(hs.map(x => x.h.strip.heightShare)), dh = median(hs.map(x => x.h.drawn.heightShare)), head = heads.length ? median(heads.map(x => x.h.strip.headShare)) : median(hs.map(x => x.h.drawn.headShare));
    readSh.set(s, sh);
    // Round 20 (bilder-52-58 d3: storey 1 read 0.86 vs drawn 0.57 on two plots, one of them under a balcony rail): taller
    // windows settle on half the plots when the median is twice the tolerance off, so one misread plot cannot keep them small.
    if (!dir && hs.length >= 2 && sh - dh > rules.tallMedian && hs.filter(x => x.h.d > rules.heightTol).length * 2 >= hs.length) dir = 1;
    const say = `storey ${s}: strip window ${sh} of the storey (head ${head}${heads.length ? '' : ', the drawn head: the strip heads sit off the drawn storey lines'}) vs drawn ${dh} (${hs.length} plot(s): ${plots(hs.map(x => x.d))})${dropped.length ? `; short reads left out (${dropped.map(x => `${x.d.r.pandId.slice(-6)} ${x.h.strip.heightShare}`).join(', ')}: under ${rules.shortOutlier} x the storey's ${r2(upper)})` : ''}`;
    if (!dir) { notes.push(`${say}; kept`); continue; }
    // Round 20 (bilder-52-58): a window taller than its head share allows (the drawn storey lines sit half a metre off the
    // photo's) keeps its measured height; the head rises to fit it (to the head cap) instead of the window being cut short.
    // Round B: one settle shrinks a storey's windows by at most `maxShrink` of the storey (bast-18-30 d1 storey 3 read 0.38
    // against 0.7 on both plots: a dark transom band read as wall), said in the receipt.
    const shShrunk = dir < 0 && dh - sh > rules.maxShrink ? r2(dh - rules.maxShrink) : sh;
    const hd = r2(clamp(Math.max(head, clamp(shShrunk, rules.height) + rules.minSill), rules.head)), height = r2(Math.min(clamp(shShrunk, rules.height), hd - 0.05));
    set.set(s, {height, head: hd});
    if (dir < 0) shrunk.add(s);
    notes.push(shShrunk !== sh ? `${say}; shrink capped at ${rules.maxShrink} of the storey (${shShrunk})` : say);
  }
  for (const s of shrunk) {
    const others = [...readSh.entries()].filter(([k]) => k !== s).map(([, v]) => v);
    if (others.length < 2 || readSh.get(s)! >= rules.storeyOutlier * median(others)) continue;
    set.delete(s);
    notes.push(`storey ${s}: its read ${readSh.get(s)} is under ${rules.storeyOutlier} x the other storeys' ${r2(median(others))}; the drawn windows kept (the storey lines sit off the photo's)`);
  }
  // Round 20 (bilder-52-58, David "windows are off here"): upper storeys no plot reads (a balcony rail, a tree) keep the
  // kit's default only when the read storeys say nothing; when at least `unreadFollow` storeys settled taller, an unread
  // upper storey takes their median line (the front's own value, not the kit's 0.5 for a 3 m storey).
  const up = [...set.entries()].filter(([s, v]) => v.height > defaultWindowLine(f, s).height);
  if (up.length >= rules.unreadFollow && up.length === set.size) {
    const mh = r2(median(up.map(([, v]) => v.height))), mhead = r2(median(up.map(([, v]) => v.head)));
    // Gaps between settled storeys always; storeys over the highest settled one only when `unreadTop` storeys settled
    // (a canal house's attic windows are often smaller, hals-69-79).
    const top = Math.max(...up.map(([s]) => s));
    const unread = Array.from({length: f.storeys - 1}, (_, k) => k + 1).filter(s => !storeyIds.includes(s) && (s < top || up.length >= rules.unreadTop));
    for (const s of unread) set.set(s, {height: mh, head: mhead});
    if (unread.length) notes.push(`storeys ${unread.join(', ')} unread: the settled storeys' median ${mh} (head ${mhead})`);
  }
  // Round B: upper storeys still unread on a pre-1940 front that states no window heights take the pre-1940 cell;
  // otherwise they keep the kit's (or the stated) line, said in the receipt.
  const unreadNow = Array.from({length: Math.max(0, f.storeys - 1)}, (_, k) => k + 1).filter(s => !storeyIds.includes(s) && !set.has(s));
  if (unreadNow.length) {
    if (o.preWar && f.windowHeights === undefined) {
      const c = rules.preWarCell;
      for (const s of unreadNow) set.set(s, {height: c.height, head: c.head});
      notes.push(`storeys ${unreadNow.join(', ')} unread: the pre-1940 default cell ${c.height} of the storey (head ${c.head})`);
      fallback.push(`storeys ${unreadNow.join(', ')} unread: pre-1940 default ${c.height}`);
    } else fallback.push(`storeys ${unreadNow.join(', ')} unread: ${f.windowHeights === undefined ? 'the kit default' : 'the stated heights'} kept`);
  }
  if (set.size) {
    const line = (s: number) => set.get(s) ?? defaultWindowLine(f, s);
    changes.windowHeights = Array.from({length: f.storeys}, (_, s) => line(s).height);
    changes.headLines = Array.from({length: f.storeys}, (_, s) => line(s).head);
  }
  return {changes, receipt: `lean window size (strip openings, windowSize.ts): ${notes.join('; ')}`, unsettled, fallback};
}

/**
 * The self-check: per design front, the drawn windows against the strip's. Fails when the read plots agree the drawn
 * windows are narrower (or wider) than the strip's by more than `checkWidth`, or a storey's window is shorter (or taller)
 * by more than `checkHeight` of the storey. Unread designs are not gated.
 */
export function windowSizeCheck(rs: FrontWindowReading[], rules = WINDOW_RULES): CheckResult[] {
  const out: CheckResult[] = [];
  const keys = [...new Set(rs.map(r => `${r.design}#${r.front}`))];
  for (const k of keys) {
    const m = rs.filter(r => `${r.design}#${r.front}` === k), d = m.map(r => ({r, ...readingDeltas(r)}));
    const design = m[0].design + (m[0].front ? ` front ${m[0].front}` : '');
    const wr = d.filter(x => x.width !== null).map(x => x.width! - 1);
    const hs = d.flatMap(x => [...x.heights.values()].map(h => h.d));
    const bad = (v: number[], tol: number, plots: number) => v.length > 0 && (v.filter(x => x > tol).length / v.length >= rules.consensus || (plots >= rules.shrinkPlots && v.filter(x => x < -tol).length / v.length >= rules.consensus));
    const wBad = bad(wr, rules.checkWidth, wr.length), hBad = bad(hs, rules.checkHeight, new Set(d.filter(x => x.heights.size).map(x => x.r.pandId)).size);
    const say = `width strip/drawn ${wr.length ? r2(1 + median(wr)) : 'unread'} (${wr.length} plot(s)), height share strip-drawn ${hs.length ? r2(median(hs)) : 'unread'} (${hs.length} storey reading(s))`;
    out.push({id: 'window-size', design, pass: !wBad && !hBad, pands: m.map(r => r.pandId),
      detail: !wr.length && !hs.length ? `${design}: windows not read on the strip${m.find(r => r.unread)?.unread ? ` (${m.find(r => r.unread)!.unread})` : ''}; not gated` : `${design}: ${say}${wBad ? `; drawn windows ${median(wr) > 0 ? 'narrower' : 'wider'} than the photo's` : ''}${hBad ? `; drawn windows ${median(hs) > 0 ? 'shorter' : 'taller'} than the photo's` : ''}`});
  }
  return out;
}

/** One design front's settlement as applied to the face's designs. */
export interface AppliedWindows { design: string; front: number; where: string; changes: WindowSettlement['changes']; receipt: string; unsettled: string[]; fallback?: string[] }

/**
 * Round 20 (bilder-52-58): the fronts of one plot cut from one block (twin gables over one storey grid) share their window
 * lines; read front by front, a balcony rail or a reflection settles one storey on one front only and the twin fronts
 * draw different windows. Per plot, every storey the fronts read takes the median over its fronts (sill, head and
 * shares), when those fronts draw the same storey bands; widths stay each front's own.
 */
export function poolPlotStoreys(rs: FrontWindowReading[]): FrontWindowReading[] {
  const byPlot = new Map<string, FrontWindowReading[]>();
  for (const r of rs) byPlot.set(r.pandId, [...(byPlot.get(r.pandId) ?? []), r]);
  return rs.map(r => {
    const mates = byPlot.get(r.pandId)!.filter(m => m.strip && m.drawn);
    if (mates.length < 2 || !r.strip) return r;
    const bandsOf = (m: FrontWindowReading) => m.drawn!.storeys.map(s => s ? `${s.storey}:${s.heightM}` : '-').join('|');
    if (new Set(mates.map(bandsOf)).size > 1) return r;
    const n = Math.max(...mates.map(m => m.strip!.storeys.length));
    const storeys = Array.from({length: n}, (_, k) => {
      const got = mates.map(m => m.strip!.storeys[k]).filter((s): s is StoreyReading => !!s);
      if (!got.length) return null;
      const md = (f: (s: StoreyReading) => number) => r2(median(got.map(f)));
      return {storey: got[0].storey, heightM: got[0].heightM, sillM: md(s => s.sillM), headM: md(s => s.headM), heightShare: md(s => s.heightShare), headShare: md(s => s.headShare)};
    });
    return {...r, strip: {...r.strip, storeys}};
  });
}

/**
 * Settle every design front of a face and write the result into its designs (mutates `fd`): an own design's front
 * `fronts[k]`, a shared design's `body` (front 0; a type's body has one front). A type whose plots draw different storey
 * counts takes its width in the body and each plot's heights as placement `overrides` (the lists are per storey). The
 * receipt goes to the design's `notes`. `resolved` is the compiled intent's houses in plot order (blockFace/intent.ts
 * `houseIntents`), whose fronts give each design's current fields and storeys.
 */
export function settleFaceWindows(fd: FaceDesigns, resolved: {fronts: unknown[]}[], rs: FrontWindowReading[], rules = WINDOW_RULES, preWarOf: (design: string) => boolean = () => false): AppliedWindows[] {
  const out: AppliedWindows[] = [], cleared = new Set<string>();
  const keys = [...new Set(rs.map(r => `${r.design}#${r.front}`))];
  for (const key of keys) {
    const group = rs.filter(r => `${r.design}#${r.front}` === key), {design, front} = group[0];
    const d = fd.designs.find(x => x.id === design);
    const plots = fd.plots.map((p, i) => ({p, i})).filter(x => x.p.design === design);
    if (!d || !plots.length) continue;
    const fieldsOf = (i: number) => resolved[i]?.fronts?.[front] as WindowFields | undefined;
    const f = fieldsOf(plots[0].i);
    if (!f) continue;
    const st = settleWindows(group, f, rules, {preWar: preWarOf(design)});
    const {windowHeights, headLines, ...width} = st.changes;
    if (!Object.keys(st.changes).length) { if (st.unsettled.length || st.fallback.length) out.push({design, front, where: 'none', changes: {}, receipt: st.receipt, unsettled: st.unsettled, fallback: st.fallback}); continue; }
    if (d.design) {
      const fr = d.design.fronts[front] as unknown as Record<string, unknown>;
      Object.assign(fr, st.changes);
      // A multi-front design takes one receipt per front: earlier receipts of this call stay.
      d.design.notes = [...(d.design.notes ?? []).filter(n => !n.startsWith('lean window size') || cleared.has(design)), front ? `lean window size, front ${front}${st.receipt.slice('lean window size'.length)}` : st.receipt];
      cleared.add(design);
      out.push({design, front, where: `design front ${front}`, changes: st.changes, receipt: st.receipt, unsettled: st.unsettled, fallback: st.fallback});
      continue;
    }
    if (!d.type || front !== 0) continue;
    const body = d.type.body as Record<string, unknown>;
    Object.assign(body, width);
    const storeys = new Set(plots.map(x => fieldsOf(x.i)?.storeys));
    let where = 'type body';
    if (windowHeights && storeys.size === 1) Object.assign(body, {windowHeights, headLines});
    else if (windowHeights) {
      // Per plot: the same settled storeys, each plot's other storeys at its kit default, as a placement override.
      where = 'type body (width) and plot overrides (heights)';
      for (const {p, i} of plots) {
        const pf = fieldsOf(i);
        if (!pf) continue;
        const mine = settleWindows(group, pf, rules, {preWar: preWarOf(design)}).changes;
        if (!mine.windowHeights) continue;
        p.placement = {...(p.placement ?? {}), overrides: {...(p.placement?.overrides ?? {}), windowHeights: mine.windowHeights, headLines: mine.headLines}} as typeof p.placement;
      }
    }
    d.type.notes = [...(d.type.notes ?? []).filter(n => !n.startsWith('lean window size')), st.receipt];
    out.push({design, front, where, changes: st.changes, receipt: st.receipt, unsettled: st.unsettled, fallback: st.fallback});
  }
  return out;
}

/**
 * Front split of a multi-front own design, measured (schuyt-18-34 237370, integrator 2026-12-01: four fronts at the
 * author's equal shares put the tower edge at 4.2 m and the French windows across two fronts). The design's fronts are
 * kept (their bays, crowns and balconies are the author's read); only the edges move: each edge goes to a candidate (a
 * vertex of the BAG front chain, where the facade steps or turns, or the middle of a wall gap between two window groups
 * on the strip) so that each front holds as many window groups as it draws bays, the edges staying as near the author's
 * as that allows. Returns the author's split marked `confirmed` when it already fits, null when no candidate split fits
 * the bays better than the author's.
 */
export const FRONT_SPLIT = {
  /** Window runs closer than this are one group (a French pair with its pier, a window cut by a balcony rail). */
  groupM: 0.5,
  /** The second try's grouping (windows close together read one by one). */
  fineGroupM: 0.15,
  /** Wall gaps at least this wide between groups are edge candidates; chain vertices within this of each other are one. */
  minGapM: 0.4,
  /** A front is at least this wide. */
  minFrontM: 1.5,
  /** Score: a bay-count miss costs this many metres of edge movement. */
  missM: 10,
  /** At most this many candidates are tried (nearest the author's edges first). */
  maxCandidates: 14,
} as const;

/** Edge candidates: chain vertices (merged when close, not at the span ends) and wall-gap middles between groups. */
export function splitCandidates(groupsM: [number, number][], chainM: number[], widthM: number, r = FRONT_SPLIT): number[] {
  const out: number[] = [];
  const inner = chainM.filter(v => v > r.minFrontM * 0.5 && v < widthM - r.minFrontM * 0.5).sort((x, y) => x - y);
  for (let k = 0; k < inner.length; k++) {
    let j = k;
    while (j + 1 < inner.length && inner[j + 1] - inner[j] < r.minGapM) j++;
    out.push(r2((inner[k] + inner[j]) / 2));
    k = j;
  }
  for (let k = 0; k + 1 < groupsM.length; k++) if (groupsM[k + 1][0] - groupsM[k][1] >= r.minGapM) out.push(r2((groupsM[k][1] + groupsM[k + 1][0]) / 2));
  return [...new Set(out)].sort((x, y) => x - y);
}

export interface FrontSplit { edgesM: number[]; shares: number[]; counts: number[]; authorCounts: number[]; score: number; /** The author's split, confirmed by the strip (shares unchanged). */ confirmed?: true }

/** Window groups per front for the edges (a group belongs to the front holding its centre). */
const countsFor = (groupsM: [number, number][], edges: number[]) => {
  const c = Array.from({length: edges.length + 1}, () => 0);
  for (const g of groupsM) { const m = (g[0] + g[1]) / 2; c[edges.filter(e => e <= m).length]++; }
  return c;
};

export function fitFrontSplit(a: {groupsM: [number, number][]; candidatesM: number[]; widthM: number; bays: number[]; authorEdgesM: number[]}, r = FRONT_SPLIT): FrontSplit | null {
  const n = a.bays.length, miss = (c: number[]) => c.reduce((s, x, k) => s + Math.abs(x - a.bays[k]), 0);
  const authorCounts = countsFor(a.groupsM, a.authorEdgesM), authorMiss = miss(authorCounts);
  if (n < 2) return null;
  // The author's split already holds each front's bays (bilder-236022-167243 236022: 9 groups over 3/3/3): confirmed, kept.
  if (!authorMiss) { const all = [0, ...a.authorEdgesM, a.widthM]; return {edgesM: a.authorEdgesM.map(r2), shares: all.slice(1).map((v, k) => +((v - all[k]) / a.widthM).toFixed(3)), counts: authorCounts, authorCounts, score: 0, confirmed: true}; }
  const near = (x: number) => Math.min(...a.authorEdgesM.map(e => Math.abs(e - x)));
  const cands = [...a.candidatesM].sort((x, y) => near(x) - near(y)).slice(0, r.maxCandidates).sort((x, y) => x - y);
  let best: {edges: number[]; counts: number[]; score: number} | null = null;
  const pick = (from: number, edges: number[]) => {
    if (edges.length === n - 1) {
      const all = [0, ...edges, a.widthM];
      if (all.some((v, k) => k && v - all[k - 1] < r.minFrontM)) return;
      const counts = countsFor(a.groupsM, edges), score = r.missM * miss(counts) + edges.reduce((s, e, k) => s + Math.abs(e - a.authorEdgesM[k]), 0);
      if (!best || score < best.score) best = {edges: [...edges], counts, score};
      return;
    }
    for (let k = from; k < cands.length; k++) pick(k + 1, [...edges, cands[k]]);
  };
  pick(0, []);
  const b = best as {edges: number[]; counts: number[]; score: number} | null;
  if (!b || miss(b.counts) >= authorMiss) return null;
  const all = [0, ...b.edges, a.widthM];
  return {edgesM: b.edges.map(r2), shares: all.slice(1).map((v, k) => +((v - all[k]) / a.widthM).toFixed(3)), counts: b.counts, authorCounts, score: r2(b.score)};
}

/** What `settleBaysFromRead` changed: one own design's drawn bays, set to the front read's sure count. */
export interface AppliedBays { design: string; pandId: string; from: number; to: number; receipt: string }

/**
 * Bays from the front read. An own design (one plot, one front, a plain bay count) whose plot the self-check's
 * `opening-cols` reads surely (`<pand6> read <n> vs model <m>`: one value, not a range, not strip-wide) at another count
 * takes the read's count, whether or not the check failed (a shared design's check passes on consensus over its plots):
 * blasius-74-110 163439 (Blasiusstraat 102E) draws the author's 3 bays where the photo shows 2 window columns on every
 * upper storey (checked by eye on the strip, 2026-12-01). `doorBay` is kept inside the new count. Types and shared
 * designs are left alone (their count is the series', read over plots), as are ranges and strip-only reads.
 */
export function settleBaysFromRead(fd: FaceDesigns, checks: {id: string; design?: string; pass: boolean; detail: string}[]): AppliedBays[] {
  const out: AppliedBays[] = [];
  for (const c of checks) {
    if (c.id !== 'opening-cols') continue;
    for (const m of c.detail.matchAll(/(\d{6}) (read|strip-wide|strip) (\d+)(?:-(\d+))? vs model (\d+(?:\.\d+)?)/g)) {
      if (m[2] !== 'read' || m[4] !== undefined) continue;
      const plot = fd.plots.find(p => p.pandId.endsWith(m[1]));
      const d = plot && fd.designs.find(x => x.id === plot.design);
      if (!plot || !d?.design || d.design.fronts.length !== 1 || fd.plots.filter(p => p.design === d.id).length !== 1) continue;
      const fr = d.design.fronts[0] as unknown as Record<string, unknown>, to = Number(m[3]);
      if (typeof fr.bays !== 'number' || to < 1 || to === fr.bays || out.some(o => o.design === d.id)) continue;
      const from = fr.bays;
      fr.bays = to;
      if (typeof fr.doorBay === 'number' && fr.doorBay >= to) fr.doorBay = to - 1;
      const receipt = `lean bays from the front read: ${to} (was the author's ${from}); the front read sees ${to} window columns on ${m[1]} (self-check opening-cols: ${m[0]})`;
      d.design.notes = [...(d.design.notes ?? []).filter(n => !n.startsWith('lean bays from the front read')), receipt];
      out.push({design: d.id, pandId: plot.pandId, from, to, receipt});
    }
  }
  return out;
}
