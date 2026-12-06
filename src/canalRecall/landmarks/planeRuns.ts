/**
 * Plane runs: one window grid per straight facade that a shell cuts into several wall pieces (2026-12-06, lane
 * regrid-modern-20261206).
 *
 * Why: the 3DBAG LoD2.2 shells under the hand-block, big-facade and nearbar builders split one straight street wall into
 * many wall surfaces (a roof step, a party line, a tessellation seam). Builders that lay `n = floor(len / bay)` openings
 * centred on each piece give every piece its own pitch, so along one straight wall the columns step at every seam: the
 * window-grid audit's "pitch steps" (docs/reports/window-grid-audit-20261205.md). The Stopera was fixed with
 * wallRunOpenings, which merges collinear ring edges; this module does the same for walls that are separate surfaces:
 *  1. `planeRuns` groups wall pieces that face the same way, lie on one plane and touch or overlap along it (pieces stacked
 *     over each other on one plane join too, so storeys line up) into runs with one frame;
 *  2. `runColumns` lays ONE fixed-bay column grid on a run, centred, shifted (by less than half a bay) so that as few
 *     columns as possible straddle a seam between pieces; a column still on a seam is dropped (wall stays closed);
 *  3. `wallColumns` maps the run's columns back onto one piece's own `t` (its distance along the piece), keeping those
 *     that fit inside the piece with `margin` to spare; `wallSpans` keeps a column on a seam too, as the part of it on
 *     this piece (two lights either side of a thicker bar, rather than a missing column: 3DBAG seams are often closer
 *     together than a bay allows to dodge).
 *
 * Pure geometry (x, z in metres, any frame); builders that do not call it are unchanged.
 */
import {layoutColumns} from './wallRunOpenings';

export type XZ = [number, number];

/** One wall piece: its outward normal, the foot point where its own `t` is 0, its tangent (+t) and its length. */
export interface PlaneWall { id: number; n: XZ; origin: XZ; tangent: XZ; len: number }

export interface PlaneRun {
  /** Member ids, in input order. */
  walls: number[];
  /** Run frame: run position s = (p - origin) · tangent; outward normal. */
  origin: XZ; tangent: XZ; n: XZ;
  length: number;
  /** Run positions (0 < s < length) where a piece ends inside the run. */
  seams: number[];
}

export interface PlaneRunOptions {
  /** Pieces whose normals differ by less than this (degrees) may join. */
  tolDeg: number;
  /** Pieces whose planes are closer than this (m) may join. */
  offsetTol: number;
  /** Pieces whose spans along the plane are this close (m) or overlap join. */
  gap: number;
}
export const PLANE_RUN_OPTIONS: PlaneRunOptions = {tolDeg: 3, offsetTol: 0.15, gap: 0.5};

/** Where a piece sits on its run: its own t = sign * (s - start). */
export interface RunPlace { run: number; start: number; sign: 1 | -1 }

const dot = (a: XZ, b: XZ) => a[0] * b[0] + a[1] * b[1];

export function planeRuns(walls: PlaneWall[], options: Partial<PlaneRunOptions> = {}): {runs: PlaneRun[]; place: Map<number, RunPlace>} {
  const o = {...PLANE_RUN_OPTIONS, ...options}, cosTol = Math.cos(o.tolDeg * Math.PI / 180);
  const parent = walls.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  // span of piece j on piece i's tangent
  const span = (i: number, j: number): [number, number] => {
    const a = walls[i], b = walls[j], s0 = dot([b.origin[0] - a.origin[0], b.origin[1] - a.origin[1]], a.tangent), d = dot(b.tangent, a.tangent) * b.len;
    return [Math.min(s0, s0 + d), Math.max(s0, s0 + d)];
  };
  for (let i = 0; i < walls.length; i++) for (let j = i + 1; j < walls.length; j++) {
    const a = walls[i], b = walls[j];
    if (dot(a.n, b.n) < cosTol) continue;
    if (Math.abs(dot(a.n, a.origin) - dot(a.n, b.origin)) > o.offsetTol) continue;
    const [s0, s1] = span(i, j);
    if (s0 > a.len + o.gap || s1 < -o.gap) continue;
    parent[find(i)] = find(j);
  }
  const groups = new Map<number, number[]>();
  walls.forEach((_, i) => { const r = find(i); groups.set(r, [...(groups.get(r) ?? []), i]); });
  const runs: PlaneRun[] = [], place = new Map<number, RunPlace>();
  for (const members of groups.values()) {
    const ref = members.reduce((best, i) => (walls[i].len > walls[best].len ? i : best), members[0]);
    const spans = members.map(i => span(ref, i));
    const lo = Math.min(...spans.map(s => s[0])), hi = Math.max(...spans.map(s => s[1]));
    const R = walls[ref], length = hi - lo;
    const seams: number[] = [];
    for (const [a, b] of spans) for (const s of [a - lo, b - lo]) if (s > 0.05 && s < length - 0.05 && !seams.some(q => Math.abs(q - s) < 0.05)) seams.push(s);
    seams.sort((p, q) => p - q);
    const run = runs.length;
    runs.push({walls: members.map(i => walls[i].id), origin: [R.origin[0] + R.tangent[0] * lo, R.origin[1] + R.tangent[1] * lo], tangent: R.tangent, n: R.n, length, seams});
    members.forEach((i, k) => {
      const sign = dot(walls[i].tangent, R.tangent) >= 0 ? 1 : -1;
      place.set(walls[i].id, {run, start: (sign > 0 ? spans[k][0] : spans[k][1]) - lo, sign});
    });
  }
  return {runs, place};
}

/**
 * Column centres (run positions) of one fixed-bay grid on a run: the centred grid of wallRunOpenings' `layoutColumns`,
 * shifted by less than half a bay to keep the most columns clear of the seams (`seamClear` from the opening's edge), then
 * the least shift. Columns still on a seam are dropped.
 */
export function runColumns(length: number, bay: number, width: number, endClear: number, seams: number[] = [], seamClear = 0.15): {centres: number[]; dropped: number; all: number[]} {
  const base = layoutColumns(length, {bay, width}, endClear).centres;
  if (!base.length) return {centres: [], dropped: 0, all: []};
  const lo = endClear + width / 2 - 1e-9, hi = length - endClear - width / 2 + 1e-9;
  const clear = (c: number) => !seams.some(s => Math.abs(s - c) < width / 2 + seamClear);
  let best: number[] = [], bestAll: number[] = [], bestShift = Infinity;
  const steps = 40;
  for (let k = -steps; k <= steps; k++) {
    const shift = (k / steps) * bay / 2;
    if (Math.abs(shift) >= bay / 2 - 1e-9 && k !== 0) continue;
    const all: number[] = [];
    // the shifted grid, extended by one column either side when it still fits
    for (let c = base[0] + shift - bay; c <= base[base.length - 1] + shift + bay + 1e-9; c += bay) if (c >= lo && c <= hi) all.push(c);
    const kept = all.filter(clear);
    if (kept.length > best.length || (kept.length === best.length && all.length > bestAll.length) || (kept.length === best.length && all.length === bestAll.length && Math.abs(shift) < bestShift - 1e-9)) { best = kept; bestAll = all; bestShift = Math.abs(shift); }
  }
  return {centres: best, dropped: bestAll.length - best.length, all: bestAll};
}

/** A run's column centres on one piece, in the piece's own t, keeping those whose opening (`width`) fits with `margin`. */
export function wallColumns(centres: number[], place: RunPlace, len: number, width: number, margin = 0.1): number[] {
  return centres.map(c => place.sign * (c - place.start)).filter(t => t - width / 2 >= margin - 1e-9 && t + width / 2 <= len - margin + 1e-9).sort((p, q) => p - q);
}

/**
 * Every run column (`all` of `runColumns`) that touches one piece, clipped to the piece with `margin` to spare: `t` its centre and
 * `w` its width in the piece's own t, `share` the part of the full width kept. Parts narrower than `minWidth` are left out.
 */
export function wallSpans(all: number[], place: RunPlace, len: number, width: number, margin = 0.1, minWidth = 0.45): {t: number; w: number; share: number}[] {
  const out: {t: number; w: number; share: number}[] = [];
  for (const c of all) {
    const t = place.sign * (c - place.start), a = Math.max(margin, t - width / 2), b = Math.min(len - margin, t + width / 2);
    if (b - a >= minWidth - 1e-9) out.push({t: (a + b) / 2, w: b - a, share: (b - a) / width});
  }
  return out.sort((p, q) => p.t - q.t);
}

export interface RunGridOptions {
  /** Least distance (m) from an opening to a run end (default 0.6). */
  endClear?: number;
  /** Least distance (m) from an opening to a seam, when the shift can manage it (default 0.06). */
  seamClear?: number;
  /** Least part (m) of a clipped column kept on a piece (default: 0.45 m or 60 % of the width, the smaller). */
  minWidth?: (width: number) => number;
  /** Margin (m) kept between an opening and its piece's ends (default 0.06). */
  margin?: number;
  run?: Partial<PlaneRunOptions>;
}
/**
 * The whole run grid in one call, for builders that cut openings into wall pieces: groups `walls` into plane runs once and
 * returns, per piece id, the clipped columns (`wallSpans`) of a `bay`/`width` grid on its run ([] for an unknown id).
 */
export function runGrid(walls: PlaneWall[], o: RunGridOptions = {}): (id: number, bay: number, width: number) => {t: number; w: number; share: number}[] {
  const {runs, place} = planeRuns(walls, o.run), len = new Map(walls.map(w => [w.id, w.len]));
  return (id, bay, width) => {
    const p = place.get(id);
    if (!p) return [];
    const run = runs[p.run];
    const all = runColumns(run.length, bay, width, o.endClear ?? 0.6, run.seams, o.seamClear ?? 0.06).all;
    return wallSpans(all, p, len.get(id)!, width, o.margin ?? 0.06, o.minWidth ? o.minWidth(width) : Math.min(0.45, width * 0.6));
  };
}
