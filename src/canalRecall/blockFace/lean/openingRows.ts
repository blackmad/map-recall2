/**
 * Lean faces, window rows from the strip foot (David 2026-12-01 on koninginneweg-5-13: "doesn't look great"). Each house
 * there shows four rows of windows: a half-height souterrain at the foot, a raised ground floor (bel-etage) reached by a
 * stone stoop, and two upper floors. The old counter (typeDraft.ts storeyProfile) reads window rows only from 3.7 m up,
 * on measureFacade's opening mask, and returned null on all five plots, so the self-check's `opening-rows` said "strip
 * unread" and a missing souterrain never counted against the face; the author drew a 1 m plinth with slits and doors at
 * the street.
 *
 * This reader counts every row of openings from the strip foot to the eaves, on the same colour-cluster grid the window
 * size lane reads (windowSize.ts `spanGrid` with white frames: any cell not in the wall's clusters is opening):
 *
 *  1. window columns: runs of columns whose opening share over the upper body (`upperFromM` to under the eaves) is high
 *     (windowSize.ts stripWindows' rule). Windows stack, so a row of openings is read only inside these columns: a door, a
 *     parked bike or a shop sign between them does not make a row;
 *  2. the row profile: per cell row, the MEDIAN over the column runs of each run's opening share (a door in one axis of
 *     three does not bridge the wall between the souterrain and the bel-etage);
 *  3. rows: runs of the profile over max(`minRowShare`, the p10..p90 midpoint), gaps under `mergeM` bridged (a transom),
 *     runs under `minRowM` dropped, the foot row from `minFootRowM` (a souterrain light is often half hidden);
 *  4. the souterrain: the foot row (sill under `footSillM`) with its head between `souterrainMinHeadM` and `souterrainHeadM`, a clear wall gap of at
 *     least `gapM` over it, and a bel-etage row over the gap whose sill is at least `belSillM` and whose head is at least
 *     `belHeadM` over the street, its sill under `belSillMaxM` (a raised ground floor: its windows end near 4 m; a street-level ground storey's at 3).
 *
 * `designRows` settles a design's plots by consensus (a tree or a parked van moves one plot). Pure: no I/O; the reading
 * I/O is scripts/block-face/lean/openingRows.ts.
 */

export const OPENING_ROWS = {
  /** Window columns are read over the body from here (m over the street) to `topMarginM` under the eaves. */
  upperFromM: 4.5,
  topMarginM: 0.5,
  /** Column runs: a column over max(this, the p10..p90 midpoint) of opening share; runs closer than `colMergeM` joined. */
  minColumnShare: 0.35,
  colMergeM: 0.15,
  minColM: 0.4,
  /** A column run needs this share of its rows usable to vote on a row. */
  usableRun: 0.5,
  /** Rows: a profile row over max(this, the p10..p90 midpoint) is opening. */
  minRowShare: 0.35,
  mergeM: 0.3,
  minRowM: 0.7,
  /** A row run needs this share of its cells read as opening (the rest may be unknown, bridged). */
  minRunKnown: 0.5,
  /** The foot row may be this short (a souterrain light half hidden behind railings, bikes or a parked car). */
  minFootRowM: 0.5,
  /** Rows are read from this height (the strip's lowest decimetre is pavement). */
  footM: 0.1,
  /** The souterrain: the foot row starts under `footSillM`, ends under `souterrainHeadM`, a wall gap of `gapM` over it. */
  footSillM: 0.7,
  souterrainHeadM: 2.0,
  /** ... and its head at least this high (a 0.6 m run at the foot is parked bikes or a low railing). */
  souterrainMinHeadM: 0.9,
  gapM: 0.25,
  /** The bel-etage row over a souterrain: sill at least `belSillM`, head at least `belHeadM` over the street. */
  belSillM: 1.6,
  belSillMaxM: 3.2,
  belHeadM: 3.6,
  /** A bel-etage window sill stands about this far over its floor (the souterrain's top). */
  belSillOverFloorM: 0.85,
  /** The kit's souterrain window head is 0.88 of the souterrain storey (fit.ts: sill 0.3, height 0.58). */
  kitSouterrainHead: 0.88,
  /**
   * The souterrain wall between its lights against the upper wall between the windows (median luma): over this ratio it
   * is stone or white paint (the kit's default full-height stone plinth), else brick (`plinth: low`, a 0.45 m stone foot
   * under a brick souterrain wall; koninginneweg-5-13 d2/d3).
   */
  paleWallRatio: 1.35,
  /** Consensus: a design's plots agree when this share of the voting plots does, and the yes votes are at least
   *  `minReadShare` of the plots read at all. */
  consensus: 0.6,
  minReadShare: 0.4,
} as const;

export type Grid = {open: ArrayLike<number>; cols: number; rows: number; cell: number; topM: number};
export interface RowRun { sillM: number; headM: number }
export interface OpeningRows {
  /** Every row of openings, bottom to top (m over the street). */
  rows: RowRun[];
  /** The souterrain row and the bel-etage floor it implies: the mean of its window head over the kit's head share and the
   *  bel-etage sill less `belSillOverFloorM` (koninginneweg-5-13 163144: 1.93 and 1.15 m; the photo's floor reads ~1.5 m). */
  souterrain: (RowRun & {floorM: number}) | null;
  /** Window rows over the ground row (the bel-etage when there is a souterrain): comparable with the model's upper storeys. */
  upper: number;
  /** The souterrain wall's luma over the upper wall's (between the window columns), when measured (`wallLuma`). */
  souterrainWall?: number;
  /** Window column runs (m along the span) the rows were read in. */
  columnsM: [number, number][];
  /**
   * The plot's souterrain vote: `yes`; `no` when the foot reads a clear street-level ground (a tall foot row, no wall over
   * it, or no raised floor over it); `abstain` when the foot is unread (occluded, or a foot row too low for a light).
   */
  vote: 'yes' | 'no' | 'abstain';
  /** Why the souterrain was not read (for the receipt), when it was not. */
  why?: string;
}

const r2 = (v: number) => +v.toFixed(2);
const q = (s: number[], p: number) => s[Math.min(s.length - 1, Math.max(0, Math.floor(s.length * p)))];
const median = (v: number[]) => { const s = v.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };

/**
 * Runs of `on` indices, gaps of fewer than `merge` OFF cells bridged. `on` is true, false, or null for unknown (an
 * occluded row: railings, a bike, foliage): unknown cells neither start a run nor count toward a gap.
 */
function runsOf(on: (boolean | null)[], merge: number): [number, number][] {
  const out: [number, number][] = [];
  let off = 0;
  for (let i = 0; i < on.length; i++) {
    if (on[i] === true) { const l = out.at(-1); if (l && off < merge) l[1] = i + 1; else out.push([i, i + 1]); off = 0; }
    else if (on[i] === false) off++;
  }
  return out;
}

/** Window column runs over the upper body (cell indices). */
export function windowColumns(g: Grid, eavesM: number, r = OPENING_ROWS): [number, number][] {
  const rowOf = (v: number) => Math.floor((g.topM - v) / g.cell);
  const j0 = Math.max(0, rowOf(eavesM - r.topMarginM)), j1 = Math.min(g.rows - 1, rowOf(r.upperFromM));
  if (j1 - j0 < 10) return [];
  const share: number[] = [];
  for (let i = 0; i < g.cols; i++) {
    let o = 0, u = 0;
    for (let j = j0; j <= j1; j++) { const v = g.open[j * g.cols + i]; if (Number.isNaN(v)) continue; u++; o += v; }
    share.push(u >= (j1 - j0 + 1) * 0.3 ? o / u : NaN);
  }
  const ok = share.filter(v => !Number.isNaN(v)).sort((a, b) => a - b);
  if (ok.length < 4) return [];
  const thr = Math.max(r.minColumnShare, (q(ok, 0.1) + q(ok, 0.9)) / 2);
  return runsOf(share.map(v => Number.isNaN(v) ? null : v > thr), Math.round(r.colMergeM / g.cell)).filter(x => (x[1] - x[0]) * g.cell >= r.minColM);
}

/** The row profile from the foot to under the eaves: per cell row (bottom up), the median over column runs of their opening share. */
export function rowProfile(g: Grid, cols: [number, number][], eavesM: number, r = OPENING_ROWS): {vM: number[]; share: number[]} {
  const vM: number[] = [], share: number[] = [];
  for (let j = g.rows - 1; j >= 0; j--) {
    const v = g.topM - (j + 0.5) * g.cell;
    if (v < r.footM || v > eavesM - r.topMarginM) continue;
    const per: number[] = [];
    for (const [c0, c1] of cols) {
      let o = 0, u = 0;
      for (let i = c0; i < c1; i++) { const x = g.open[j * g.cols + i]; if (Number.isNaN(x)) continue; u++; o += x; }
      if (u >= (c1 - c0) * r.usableRun) per.push(o / u);
    }
    vM.push(v); share.push(per.length * 2 >= cols.length ? median(per) : NaN);
  }
  return {vM, share};
}

/** Read the rows of openings of one plot front (grid row 0 at `topM`; `eavesM` the front's eaves over the street). */
export function readOpeningRows(g: Grid, eavesM: number, r = OPENING_ROWS): OpeningRows | null {
  const cols = windowColumns(g, eavesM, r);
  if (!cols.length) return null;
  const {vM, share} = rowProfile(g, cols, eavesM, r);
  const ok = share.filter(v => !Number.isNaN(v)).sort((a, b) => a - b);
  if (ok.length < 20) return null;
  const thr = Math.max(r.minRowShare, (q(ok, 0.1) + q(ok, 0.9)) / 2);
  const runs = runsOf(share.map(v => Number.isNaN(v) ? null : v > thr), Math.round(r.mergeM / g.cell));
  // A run bridged mostly over unknown rows is no reading (koninginneweg-5-13 162397: six open cells over a 2.9 m foot run).
  const onShare = ([a, b]: [number, number]) => share.slice(a, b).filter(v => !Number.isNaN(v) && v > thr).length / (b - a);
  const rows: RowRun[] = runs.filter(x => onShare(x) >= r.minRunKnown).map(([a, b]) => ({sillM: r2(vM[a] - g.cell / 2), headM: r2(vM[b - 1] + g.cell / 2)}))
    .filter(x => x.headM - x.sillM >= (x.sillM < r.footSillM ? r.minFootRowM : r.minRowM));
  if (rows.length < 2) return null;
  const columnsM = cols.map(([a, b]) => [r2(a * g.cell), r2(b * g.cell)] as [number, number]);
  const foot = rows[0], bel = rows[1];
  let why: string | undefined, souterrain: OpeningRows['souterrain'] = null, vote: OpeningRows['vote'] = 'no';
  if (foot.sillM >= r.footSillM) { why = `foot row sill ${foot.sillM} m (the foot unread)`; vote = 'abstain'; }
  else if (foot.headM > r.souterrainHeadM) why = `foot row head ${foot.headM} m (a street-level ground storey)`;
  else if (foot.headM < r.souterrainMinHeadM) { why = `foot row head ${foot.headM} m (too low for a souterrain light)`; vote = 'abstain'; }
  else if (bel.sillM - foot.headM < r.gapM) why = `no wall over the foot row (${r2(bel.sillM - foot.headM)} m)`;
  else if (bel.sillM < r.belSillM || bel.sillM > r.belSillMaxM || bel.headM < r.belHeadM) why = `the row over it (${bel.sillM}-${bel.headM} m) is no raised ground floor`;
  else { vote = 'yes'; souterrain = {...foot, floorM: r2((foot.headM / r.kitSouterrainHead + bel.sillM - r.belSillOverFloorM) / 2)}; }
  return {rows, souterrain, vote, upper: rows.length - (souterrain ? 2 : 1), columnsM, ...(why ? {why} : {})};
}

/**
 * Median sRGB luma of the strip between the window columns (`columnsM`, span metres) over [v0, v1] m, row 0 at `topM`;
 * `skip(rgb)` leaves pixels out (sky, leaves). NaN when under 50 pixels read.
 */
export function wallLuma(img: {rgb: ArrayLike<number>; width: number; height: number; ppm: number; topM: number; x0: number; x1: number}, columnsM: [number, number][], v0: number, v1: number, skip: (r: number, g: number, b: number) => boolean): number {
  const out: number[] = [];
  const y0 = Math.max(0, Math.round((img.topM - v1) * img.ppm)), y1 = Math.min(img.height, Math.round((img.topM - v0) * img.ppm));
  for (let y = y0; y < y1; y++) for (let x = img.x0; x < img.x1; x++) {
    const u = (x - img.x0) / img.ppm;
    if (columnsM.some(([a, b]) => u >= a - 0.1 && u < b + 0.1)) continue;
    const i = (y * img.width + x) * 3, r = img.rgb[i], g = img.rgb[i + 1], b = img.rgb[i + 2];
    if (skip(r, g, b)) continue;
    out.push(0.2126 * r + 0.7152 * g + 0.0722 * b);
  }
  return out.length >= 50 ? median(out) : NaN;
}

export interface DesignRows {
  design: string;
  /** Plots read, of them voting (not abstaining), and of them with a souterrain. */
  read: number; voters: number; souterrainPlots: number;
  /** The consensus: a souterrain (with the median bel-etage floor and souterrain head) or none; null = no consensus or unread. */
  souterrain: {floorM: number; headM: number; sillM: number; /** Median souterrain-over-upper wall luma, when read. */ wallRatio?: number} | false | null;
  /** The consensus count of window rows over the ground row; null without one. */
  upper: number | null;
}

/** Per design, the plots' readings settled by consensus. */
export function designRows(design: string, plots: (OpeningRows | null)[], r = OPENING_ROWS): DesignRows {
  const read = plots.filter((p): p is OpeningRows => !!p), sp = read.filter(p => p.souterrain), voters = read.filter(p => p.vote !== 'abstain');
  const share = voters.length ? sp.length / voters.length : 0;
  // A minority of the read plots never decides (hals-69-79 d1: one plot of seven reads a souterrain, one votes no).
  const souterrain = !voters.length ? null : share >= r.consensus && sp.length >= r.minReadShare * read.length
    ? {floorM: r2(median(sp.map(p => p.souterrain!.floorM))), headM: r2(median(sp.map(p => p.souterrain!.headM))), sillM: r2(median(sp.map(p => p.souterrain!.sillM))),
      ...(sp.some(p => Number.isFinite(p.souterrainWall)) ? {wallRatio: r2(median(sp.map(p => p.souterrainWall ?? NaN)))} : {})}
    : 1 - share >= r.consensus ? false as const : null;
  const ups = read.map(p => p.upper), c = new Map<number, number>();
  for (const u of ups) c.set(u, (c.get(u) ?? 0) + 1);
  const top = [...c].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
  return {design, read: read.length, voters: voters.length, souterrainPlots: sp.length, souterrain, upper: top && top[1] / read.length >= r.consensus ? top[0] : null};
}
