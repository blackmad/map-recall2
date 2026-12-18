// What the AHN DSM says about one houseboat outline, and the levels that follows (G7).
// Pure: storeys.ts feeds it RD rings and a DSM sampler; check-houseboats.ts pins the verdicts.

/** Amsterdam's boezem (canals, Amstel, IJ, Noordzeekanaal) is held at NAP -0.40 m. The IJmeer
 *  at IJburg runs -0.20 to -0.40 and Rijnland's boezem (Nieuwe Meer, Ringvaart) -0.61; both are
 *  within 0.25 m of this, well inside the storey bands below, so one reference serves the city. */
export const WATER_NAP = -0.4;
/** Cells this far in from the outline only: the outline is drawn on the hull, the cabin sits inside it. */
export const INSET_M = 0.75;
/** A plateau is every cell within this of its centre, and the cabin top must cover TOP_SHARE of the inset. */
export const PLATEAU_M = 0.4, TOP_SHARE = 0.2;

export type StoreyFeatures = {
  /** Inset cells, and those with a DSM return. */
  cells: number; valid: number;
  /** Highest plateau covering TOP_SHARE of the inset, metres above WATER_NAP; null when none. */
  top: number | null; topShare: number;
  /** Median and 90th percentile above water. */
  p50: number; p90: number;
  /** Share of the inset above top + 1.5 m (a tree or a crane over the boat). */
  over: number;
  /** Inset cells per 0.5 m height bin above water, from HIST_FROM up (the last bin holds everything above). */
  hist: number[];
};
export const HIST_FROM = -1, HIST_BINS = 30;
/** Share of the inset at or above `h` m (a multiple of 0.5) above water. */
export const shareAbove = (f: StoreyFeatures, h: number) => f.hist.slice(Math.max(0, Math.round((h - HIST_FROM) / 0.5))).reduce((a, b) => a + b, 0) / Math.max(1, f.cells);

const inRing = (x: number, y: number, r: readonly [number, number][]) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; }
  return c;
};
const edgeDistance = (x: number, y: number, r: readonly [number, number][]) => {
  let d = Infinity;
  for (let i = 0; i < r.length; i++) {
    const [ax, ay] = r[i], [bx, by] = r[(i + 1) % r.length], dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    d = Math.min(d, Math.hypot(ax + t * dx - x, ay + t * dy - y));
  }
  return d;
};
const r2 = (v: number) => Math.round(v * 100) / 100;

/** Heights (m above WATER_NAP) of the DSM cells INSET_M inside an RD ring. */
export function insetHeights(rd: readonly [number, number][], dsm: (x: number, y: number) => number): { cells: number; heights: number[] } {
  const xs = rd.map(p => p[0]), ys = rd.map(p => p[1]);
  const heights: number[] = []; let cells = 0;
  // Cell centres of the 0.5 m AHN grid (its origin is on whole metres).
  for (let x = Math.floor(Math.min(...xs)) + 0.25; x < Math.max(...xs); x += 0.5)
    for (let y = Math.floor(Math.min(...ys)) + 0.25; y < Math.max(...ys); y += 0.5) {
      if (!inRing(x, y, rd) || edgeDistance(x, y, rd) < INSET_M) continue;
      cells++;
      const v = dsm(x, y);
      if (Number.isFinite(v)) heights.push(v - WATER_NAP);
    }
  return { cells, heights };
}

/** The features of a set of inset heights. */
export function storeyFeatures(cells: number, heights: number[]): StoreyFeatures {
  const s = [...heights].sort((a, b) => a - b), n = s.length;
  const q = (p: number) => n ? r2(s[Math.min(n - 1, Math.floor(p * n))]) : NaN;
  // Sliding window over the sorted heights: the highest centre whose ±PLATEAU_M window holds TOP_SHARE of the cells.
  let top: number | null = null, topShare = 0;
  for (let i = 0, lo = 0, hi = 0; i < n; i++) {
    while (s[lo] < s[i] - PLATEAU_M) lo++;
    while (hi < n && s[hi] <= s[i] + PLATEAU_M) hi++;
    const share = (hi - lo) / Math.max(1, cells);
    if (share >= TOP_SHARE && (top === null || s[i] >= top)) { top = s[i]; topShare = share; }
  }
  const over = top === null ? 0 : s.filter(h => h > top! + 1.5).length / Math.max(1, cells);
  const hist = new Array(HIST_BINS).fill(0);
  for (const h of s) hist[Math.max(0, Math.min(HIST_BINS - 1, Math.floor((h - HIST_FROM) / 0.5)))]++;
  return { cells, valid: n, top: top === null ? null : r2(top), topShare: r2(topShare), p50: q(0.5), p90: q(0.9), over: r2(over), hist };
}

export function measureStoreys(rd: readonly [number, number][], dsm: (x: number, y: number) => number): StoreyFeatures {
  const { cells, heights } = insetHeights(rd, dsm);
  return storeyFeatures(cells, heights);
}

/** Storey bands, metres above the water to the cabin top (measured on the OSM-tagged boats,
 *  storeys.ts --truth). A hull stands 0.4-1 m out of the water and a storey adds 2.4-3 m. Each gap
 *  between bands is a margin where no level is emitted. */
export const STOREY_BANDS: readonly { levels: 1 | 2 | 3; min: number; max: number }[] = [
  { levels: 1, min: 1.8, max: 4.0 },
  { levels: 2, min: 5.0, max: 7.2 },
  { levels: 3, min: 8.0, max: 10.5 },
];
/** At least this many inset cells with a return (3 m² of cabin), and this share of the inset seen. */
export const MIN_VALID = 12, MIN_SEEN = 0.8;
/** Over this share of the inset above the cabin top: a tree or crane hides the roof. */
export const MAX_OVER = 0.15;
/** An upper storey must cover this share of the inset, both as the plateau and as cells at or above
 *  its band's floor. Below it the plateau is a gable ridge, a barge's wheelhouse or a roof light;
 *  a tall one-storey roof just under the floor with a ridge or skylight poking over it has the
 *  plateau but not the cells (storeySheet.ts low2 and mid2, 2026-12-18): no level is emitted. */
export const MIN_UPPER_SHARE = 0.35;

export type StoreyVerdict = { levels: 1 | 2 | 3 | null; why: string };
export function storeyLevels(f: StoreyFeatures): StoreyVerdict {
  if (f.valid < MIN_VALID) return { levels: null, why: 'too few cells' };
  if (f.valid / f.cells < MIN_SEEN) return { levels: null, why: 'outline mostly water in 2020' };
  if (f.top === null) return { levels: null, why: 'no roof plateau' };
  if (f.over > MAX_OVER) return { levels: null, why: 'canopy over the roof' };
  const band = STOREY_BANDS.find(b => f.top! >= b.min && f.top! <= b.max);
  if (!band) return { levels: null, why: `top ${f.top} m between bands` };
  if (band.levels > 1 && f.topShare < MIN_UPPER_SHARE) return { levels: null, why: `top ${f.top} m over ${f.topShare} of the outline only` };
  if (band.levels > 1 && shareAbove(f, band.min) < MIN_UPPER_SHARE) return { levels: null, why: `top ${f.top} m, ${r2(shareAbove(f, band.min))} of the outline over ${band.min} m` };
  return { levels: band.levels, why: `top ${f.top} m` };
}
