/**
 * Wall-run openings: windows laid out per straight WALL, not per footprint edge, and set back in a reveal.
 *
 * Why (Stopera, 2026-12-05): builders that place `count = floor(edge / bay)` panes centred on every OSM polygon edge give a
 * straight wall split into several collinear edges one grid per edge, so the bay width wanders and the columns jump at
 * every vertex; and their panes are thin boxes standing proud of the wall, so they read as stickers.
 *
 * This module (pure geometry, no three.js) does three things:
 *  1. `wallRuns` merges consecutive collinear edges of a ring into runs (angle AND sagitta tolerance, so a run never
 *     strays from the source polygon by more than `maxSagitta`); `mergedRing` is the ring of run end points.
 *  2. `layoutColumns` lays ONE column grid on each run: a fixed bay, centred, keeping `endClear` from the run ends and
 *     skipping a column that would straddle a remaining kink.
 *  3. `wallRunOpenings` builds a skin of depth `reveal` on every run, from the ring line inward, with real openings:
 *     piers and spandrels whose sides are the jambs, head soffits and sills; the glass sits at the back of the reveal,
 *     just in front of the building mass. The caller extrudes the mass from `insetRing(mergedRing, reveal)`, so the
 *     footprint line stays where it was measured.
 *
 * Output is triangle soup (xyz triplets, outward-facing winding) per material, in the ring's frame: x, z from the ring,
 * y up. Builders that do not call this module are unchanged.
 */
export type XZ = [number, number];

export interface WallRun {
  a: XZ; b: XZ;
  length: number;
  /** Unit direction a -> b and outward normal. */
  dir: XZ; normal: XZ;
  /** Distances along the run of merged interior vertices that are real kinks (further than `kinkTol` off the chord). */
  kinks: number[];
}

export interface RunOptions {
  /** Edges whose directions differ by less than this (degrees) may merge. */
  tolDeg: number;
  /** A merged run never strays further than this (m) from a source vertex. Keep it small: roofs, copings and neighbours
   *  built on the source ring must meet the skin (0.15 m left a 66 m open loop on the Stopera, 2026-12-05). */
  maxSagitta: number;
  /** Interior vertices further than this (m) from the chord are kinks that columns avoid. */
  kinkTol: number;
  /** Edges shorter than this (m) are dropped (duplicate points). */
  minEdge: number;
}
export const RUN_OPTIONS: RunOptions = {tolDeg: 2, maxSagitta: 0.02, kinkTol: 0.01, minEdge: 0.06};

const sub = (p: XZ, q: XZ): XZ => [p[0] - q[0], p[1] - q[1]];
const len = (v: XZ) => Math.hypot(v[0], v[1]);

function pointInRing(x: number, z: number, r: XZ[]): boolean {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const p = r[i], q = r[j];
    if ((p[1] > z) !== (q[1] > z) && x < (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1]) + p[0]) c = !c;
  }
  return c;
}

/** Open ring (no repeated closing point), short edges removed. */
export function openRing(ring: XZ[], minEdge = RUN_OPTIONS.minEdge): XZ[] {
  const r = ring.slice();
  if (r.length > 1 && len(sub(r[0], r[r.length - 1])) < 1e-9) r.pop();
  const out: XZ[] = [];
  for (const p of r) if (!out.length || len(sub(p, out[out.length - 1])) >= minEdge) out.push(p);
  while (out.length > 2 && len(sub(out[0], out[out.length - 1])) < minEdge) out.pop();
  return out;
}

const signedArea = (r: XZ[]) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

/** Merge collinear edges of a ring into straight runs. Returns the runs in ring order (closed: the last run ends at the first's start). */
export function wallRuns(ring: XZ[], options: Partial<RunOptions> = {}): WallRun[] {
  const o = {...RUN_OPTIONS, ...options};
  const r = openRing(ring, o.minEdge);
  const n = r.length;
  if (n < 3) return [];
  const cosTol = Math.cos(o.tolDeg * Math.PI / 180);
  // Can vertex i (between edge i-1 and edge i) be dropped from a run spanning r[s] .. r[e]?
  const fits = (s: number, e: number) => {
    const a = r[s % n], b = r[e % n], d = sub(b, a), L = len(d);
    if (L < 1e-9) return false;
    for (let k = s + 1; k < e; k++) {
      const p = r[k % n], q = sub(p, a);
      if (Math.abs(q[0] * d[1] - q[1] * d[0]) / L > o.maxSagitta) return false;
      const e0 = sub(r[k % n], r[(k - 1) % n]), e1 = sub(r[(k + 1) % n], r[k % n]);
      if ((e0[0] * e1[0] + e0[1] * e1[1]) / (len(e0) * len(e1)) < cosTol) return false;
    }
    return true;
  };
  // start at a vertex that is a real corner, so a run never wraps across the ring start
  let start = -1;
  for (let i = 0; i < n && start < 0; i++) {
    const e0 = sub(r[i], r[(i - 1 + n) % n]), e1 = sub(r[(i + 1) % n], r[i]);
    if ((e0[0] * e1[0] + e0[1] * e1[1]) / (len(e0) * len(e1)) < cosTol) start = i;
  }
  if (start < 0) start = 0;
  const ccw = signedArea(r) > 0;
  const runs: WallRun[] = [];
  let s = start;
  while (s < start + n) {
    let e = s + 1;
    while (e < start + n && fits(s, e + 1)) e++;
    const a = r[s % n], b = r[e % n], d = sub(b, a), L = len(d), dir: XZ = [d[0] / L, d[1] / L];
    // outward normal: the side of the run that is outside the ring
    let normal: XZ = ccw ? [dir[1], -dir[0]] : [-dir[1], dir[0]];
    const mid: XZ = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (pointInRing(mid[0] + normal[0] * 0.01, mid[1] + normal[1] * 0.01, r) && !pointInRing(mid[0] - normal[0] * 0.01, mid[1] - normal[1] * 0.01, r)) normal = [-normal[0], -normal[1]];
    const kinks: number[] = [];
    for (let k = s + 1; k < e; k++) {
      const q = sub(r[k % n], a);
      if (Math.abs(q[0] * dir[1] - q[1] * dir[0]) > o.kinkTol) kinks.push(q[0] * dir[0] + q[1] * dir[1]);
    }
    runs.push({a, b, length: L, dir, normal, kinks});
    s = e;
  }
  return runs;
}

/** The ring of run end points (open). */
export const mergedRing = (runs: WallRun[]): XZ[] => runs.map(r => r.a);

/** Offset a ring inward by `d` (m) with mitred corners (miter capped at 4 d). Works on either winding. */
export function insetRing(ring: XZ[], d: number): XZ[] {
  const r = openRing(ring), n = r.length;
  if (n < 3 || d === 0) return r;
  const ccw = signedArea(r) > 0;
  const outN = (p: XZ, q: XZ): XZ => { const v = sub(q, p), L = len(v); return ccw ? [v[1] / L, -v[0] / L] : [-v[1] / L, v[0] / L]; };
  return r.map((p, i) => {
    const n1 = outN(r[(i - 1 + n) % n], p), n2 = outN(p, r[(i + 1) % n]);
    const dot = n1[0] * n2[0] + n1[1] * n2[1];
    let m: XZ = [(n1[0] + n2[0]) / (1 + dot), (n1[1] + n2[1]) / (1 + dot)];
    const ml = len(m);
    if (!(ml <= 4)) m = ml > 0 && Number.isFinite(ml) ? [m[0] / ml * 4, m[1] / ml * 4] : [n1[0], n1[1]];
    return [p[0] - m[0] * d, p[1] - m[1] * d];
  });
}

export interface OpeningRow {
  /** Sill and head heights (m, absolute). */
  sill: number; head: number;
  /** Column pitch and opening width (m). */
  bay: number; width: number;
  /** Vertical glazing bars dividing the opening into equal lights (0: none). */
  mullions?: number;
  /** A horizontal transom bar at this fraction of the opening height from the sill. */
  transom?: number;
  /** This row's bar faces (overrides the spec's `bars`). */
  bars?: 'box' | 'open' | 'wedge';
}

export interface WallRunOpeningsSpec {
  rows: OpeningRow[];
  /** Skin (reveal) depth (m): the glass sits this far behind the facade plane. */
  reveal: number;
  /** Least distance (m) from an opening to a run end. */
  endClear: number;
  /** Least distance (m) from an opening to a kink. */
  kinkClear: number;
  /** Runs shorter than this (m) get no openings. */
  minRun: number;
  /** Projecting sill: depth past the facade and height (m); omit for none. */
  sill?: {project: number; height: number};
  /** Glazing bar size (m). */
  bar?: {width: number; depth: number};
  /** Glass offset in front of the mass (m), so the glass never kisses it. */
  glassGap?: number;
  /** 'box' (default): every bar a closed box (12 triangles). 'open': only its faces that can be seen (front and the two
   *  sides along its length, 6 triangles); its back lies on the glass and its ends on the soffit and sill. 'wedge': two
   *  faces meeting in a ridge `depth` proud of the glass, their outer edges on the glass (4 triangles, still closed against
   *  the glass, soffit and sill, so no open boundary; a lone front quad 5 cm proud left 300 open loops in audit:glb). */
  bars?: 'box' | 'open' | 'wedge';
  /** Head soffits and sill surfaces drawn as one strip per row per run (first opening to last) instead of one quad per
   *  opening; the strip crosses the piers inside their closed volume, where it is never seen. Default false. */
  revealStrips?: boolean;
  /**
   * 'reveal' (default): skin with real openings. 'flat': the distant-LOD form, no skin, no bars, no sills: the mass stands
   * on the merged ring itself and each opening is one glass quad `flatOffset` in front of it (2 triangles), so a
   * simplifier has nothing to keep but the grid.
   */
  mode?: 'reveal' | 'flat';
  /** Glass offset in front of the wall in 'flat' mode (m; default 0.04, clear of distant z-fighting). */
  flatOffset?: number;
  /** 'flat' mode: neighbouring openings of a row drawn as one quad per this many (default 1). At lod1 distance a bay is a
   *  pixel or two, so pairs read as the same grid at half the triangles. */
  flatGroup?: number;
}

export interface Soup { wall: number[]; glass: number[]; frame: number[]; sill: number[] }
export interface WallRunOpeningsResult extends Soup {
  runs: WallRun[];
  /** Footprint of the mass to extrude (the merged ring inset by the reveal). */
  massRing: XZ[];
  openings: number;
  /** Columns dropped at run ends or kinks, or by `skip`. */
  skipped: number;
}

/** Column centres (distance along the run) of one row: a single centred grid of `bay`, clear of the ends and of kinks. */
export function layoutColumns(length: number, row: Pick<OpeningRow, 'bay' | 'width'>, endClear: number, kinks: number[] = [], kinkClear = 0.3): {centres: number[]; dropped: number} {
  const usable = length - 2 * endClear - row.width;
  if (usable < -1e-9 || row.bay <= 0) return {centres: [], dropped: 0};
  const count = Math.floor(usable / row.bay + 1e-9) + 1;
  const all = Array.from({length: count}, (_, k) => length / 2 + (k - (count - 1) / 2) * row.bay);
  const centres = all.filter(t => !kinks.some(v => Math.abs(v - t) < row.width / 2 + kinkClear));
  return {centres, dropped: all.length - centres.length};
}

/** An opening on the facade line: its two jamb points, sill and head, and the outward normal. */
export interface OpeningRect { p0: XZ; p1: XZ; sill: number; head: number; normal: XZ }

/** Sampling of `openingBlocked`: outward depths (m) in front of the facade (5 cm: a wall on this line; 0.6 m: a slot up to 0.6 m wide, like the 0.5 m one beside the Stopera foyer, is not a facade), grid size, and the inset from the opening edges. */
export const BLOCK_SAMPLES = {depths: [0.05, 0.6], nu: 5, ny: 3, margin: 0.05};

/**
 * Is the opening covered by something else's solid? Samples the whole opening rectangle (inset by `margin`) at small
 * outward depths: a neighbouring part whose wall face lies on this facade line (within the first depth) or whose volume
 * stands in front of any part of the opening blocks it. What lies BEHIND the facade (another part overlapping this one in
 * plan) never blocks: the wall face is still exposed.
 */
export function openingBlocked(o: OpeningRect, solidAt: (x: number, z: number, y: number) => boolean, samples = BLOCK_SAMPLES): boolean {
  const {depths, nu, ny, margin} = samples;
  const L = Math.hypot(o.p1[0] - o.p0[0], o.p1[1] - o.p0[1]), H = o.head - o.sill;
  for (const s of depths) for (let i = 0; i < nu; i++) for (let j = 0; j < ny; j++) {
    const f = (margin + (L - 2 * margin) * i / (nu - 1)) / L, y = o.sill + margin + (H - 2 * margin) * j / (ny - 1);
    const x = o.p0[0] + (o.p1[0] - o.p0[0]) * f + o.normal[0] * s, z = o.p0[1] + (o.p1[1] - o.p0[1]) * f + o.normal[1] * s;
    if (solidAt(x, z, y)) return true;
  }
  return false;
}

type V3 = [number, number, number];
/** Push a planar quad p0..p3 as two triangles whose winding faces `out`. */
function quad(dst: number[], p0: V3, p1: V3, p2: V3, p3: V3, out: V3) {
  const u = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], v = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
  const c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const flip = c[0] * out[0] + c[1] * out[1] + c[2] * out[2] < 0;
  const q = flip ? [p0, p3, p2, p1] : [p0, p1, p2, p3];
  dst.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]);
}
/** Axis box in run space (t along, y up, s outward) mapped by `at`. */
/** Faces of `runBox`: front, back, left, right, top, bottom. */
const ALL_FACES = [true, true, true, true, true, true];
function runBox(dst: number[], at: (t: number, y: number, s: number) => V3, t0: number, t1: number, y0: number, y1: number, s0: number, s1: number, n: XZ, dir: XZ, faces = ALL_FACES) {
  const N: V3 = [n[0], 0, n[1]], D: V3 = [dir[0], 0, dir[1]];
  if (faces[0]) quad(dst, at(t0, y0, s1), at(t1, y0, s1), at(t1, y1, s1), at(t0, y1, s1), N);
  if (faces[1]) quad(dst, at(t0, y0, s0), at(t1, y0, s0), at(t1, y1, s0), at(t0, y1, s0), [-N[0], 0, -N[2]]);
  if (faces[2]) quad(dst, at(t0, y0, s0), at(t0, y0, s1), at(t0, y1, s1), at(t0, y1, s0), [-D[0], 0, -D[2]]);
  if (faces[3]) quad(dst, at(t1, y0, s0), at(t1, y0, s1), at(t1, y1, s1), at(t1, y1, s0), D);
  if (faces[4]) quad(dst, at(t0, y1, s0), at(t1, y1, s0), at(t1, y1, s1), at(t0, y1, s1), [0, 1, 0]);
  if (faces[5]) quad(dst, at(t0, y0, s0), at(t1, y0, s0), at(t1, y0, s1), at(t0, y0, s1), [0, -1, 0]);
}
const MULLION_OPEN = [true, false, true, true, false, false], TRANSOM_OPEN = [true, false, false, false, true, true];

/**
 * Skin, openings, glass, bars and sills for every run of `ring` between `base` and `top`.
 * `skip(opening)` drops an opening (e.g. `openingBlocked` against the other building parts); its wall stays closed.
 */
export function wallRunOpenings(ring: XZ[], base: number, top: number, spec: WallRunOpeningsSpec,
  options: {skip?: (opening: OpeningRect) => boolean; run?: Partial<RunOptions>} = {}): WallRunOpeningsResult {
  const runs = wallRuns(ring, options.run);
  const r = spec.reveal, gg = spec.glassGap ?? 0.02;
  const merged = mergedRing(runs), flat = spec.mode === 'flat', back = flat ? merged : insetRing(merged, r);
  const out: WallRunOpeningsResult = {wall: [], glass: [], frame: [], sill: [], runs, massRing: back, openings: 0, skipped: 0};
  const rows = spec.rows.filter(w => w.sill >= base - 1e-9 && w.head <= top + 1e-9 && w.head > w.sill).sort((a, b) => a.sill - b.sill);
  runs.forEach((run, i) => {
    const L = run.length, n = run.normal, d = run.dir;
    const aBack = back[i], bBack = back[(i + 1) % back.length];
    // run space -> world; at the run ends the back face follows the mitred mass corner
    const at = (t: number, y: number, s: number): V3 => {
      if (s < 0 && (t <= 1e-9 || t >= L - 1e-9)) {
        const f = -s / r, e = t <= 1e-9 ? aBack : bBack, p = t <= 1e-9 ? run.a : run.b;
        return [p[0] + (e[0] - p[0]) * f, y, p[1] + (e[1] - p[1]) * f];
      }
      return [run.a[0] + d[0] * t + n[0] * s, y, run.a[1] + d[1] * t + n[1] * s];
    };
    const N: V3 = [n[0], 0, n[1]], D: V3 = [d[0], 0, d[1]];
    // openings per row
    const holes = rows.map(row => {
      if (L < spec.minRun) return [] as [number, number][];
      const {centres, dropped} = layoutColumns(L, row, spec.endClear, run.kinks, spec.kinkClear);
      out.skipped += dropped;
      const keep = centres.filter(t => {
        const q0 = at(t - row.width / 2, 0, 0), q1 = at(t + row.width / 2, 0, 0);
        const drop = options.skip?.({p0: [q0[0], q0[2]], p1: [q1[0], q1[2]], sill: row.sill, head: row.head, normal: n}) ?? false;
        if (drop) out.skipped++;
        return !drop;
      });
      return keep.map(t => [t - row.width / 2, t + row.width / 2] as [number, number]);
    });
    // horizontal bands: [base, sill0], [sill0, head0], [head0, sill1], ...
    const cuts: {y0: number; y1: number; row: number}[] = [];
    let y = base;
    rows.forEach((row, k) => {
      if (row.sill > y + 1e-6) cuts.push({y0: y, y1: row.sill, row: -1});
      cuts.push({y0: row.sill, y1: row.head, row: k});
      y = row.head;
    });
    if (top > y + 1e-6) cuts.push({y0: y, y1: top, row: -1});
    if (flat) {
      const so = spec.flatOffset ?? 0.04;
      const g = Math.max(1, Math.round(spec.flatGroup ?? 1));
      rows.forEach((row, k) => {
        const hs = holes[k];
        out.openings += hs.length;
        for (let i = 0; i < hs.length; i += g) {
          // a group never spans a gap wider than one bay (a dropped column stays wall)
          let j = i;
          while (j + 1 < Math.min(hs.length, i + g) && hs[j + 1][0] - hs[j][1] <= row.bay - row.width + 1e-6) j++;
          const h0 = hs[i][0], h1 = hs[j][1];
          quad(out.glass, at(h0, row.sill, so), at(h1, row.sill, so), at(h1, row.head, so), at(h0, row.head, so), N);
          i = j + 1 - g; // the next group starts right after this one (after a gap, too)
        }
      });
      return;
    }
    const W = out.wall;
    cuts.forEach((band, bi) => {
      const hs = band.row >= 0 ? holes[band.row] : [];
      // solid spans of the band
      const spans: [number, number][] = [];
      let t = 0;
      for (const [h0, h1] of hs) { if (h0 > t + 1e-6) spans.push([t, h0]); t = h1; }
      if (L > t + 1e-6) spans.push([t, L]);
      for (const [t0, t1] of spans) {
        quad(W, at(t0, band.y0, 0), at(t1, band.y0, 0), at(t1, band.y1, 0), at(t0, band.y1, 0), N);
        // jambs facing into an opening
        if (t0 > 1e-6) quad(W, at(t0, band.y0, -r), at(t0, band.y0, 0), at(t0, band.y1, 0), at(t0, band.y1, -r), D);
        if (t1 < L - 1e-6) quad(W, at(t1, band.y0, -r), at(t1, band.y0, 0), at(t1, band.y1, 0), at(t1, band.y1, -r), [-D[0], 0, -D[2]]);
      }
      // soffits (band above an opening row) and sill surfaces (band below one, unless a sill block covers it)
      const below = bi > 0 ? cuts[bi - 1] : undefined, above = cuts[bi + 1];
      const strips = (hs: [number, number][]) => spec.revealStrips && hs.length ? [[hs[0][0], hs[hs.length - 1][1]] as [number, number]] : hs;
      if (below && below.row >= 0 && band.row < 0) for (const [h0, h1] of strips(holes[below.row])) quad(W, at(h0, band.y0, -r), at(h1, band.y0, -r), at(h1, band.y0, 0), at(h0, band.y0, 0), [0, -1, 0]);
      if (above && above.row >= 0 && band.row < 0 && !spec.sill) for (const [h0, h1] of strips(holes[above.row])) quad(W, at(h0, band.y1, -r), at(h1, band.y1, -r), at(h1, band.y1, 0), at(h0, band.y1, 0), [0, 1, 0]);
      // opening rows touching another opening row directly: head and sill faces on the shared line are not drawn (no wall)
    });
    // caps on top and underneath
    quad(W, at(0, top, -r), at(L, top, -r), at(L, top, 0), at(0, top, 0), [0, 1, 0]);
    // closed underneath on a raised part (no open loop at the foot); on the ground the cap is never seen
    if (base > 0.01) quad(W, at(0, base, -r), at(L, base, -r), at(L, base, 0), at(0, base, 0), [0, -1, 0]);
    // glass, bars, sills
    rows.forEach((row, k) => {
      for (const [h0, h1] of holes[k]) {
        out.openings++;
        const sg = -r + gg;
        quad(out.glass, at(h0, row.sill, sg), at(h1, row.sill, sg), at(h1, row.head, sg), at(h0, row.head, sg), N);
        const bar = spec.bar ?? {width: 0.07, depth: 0.05};
        const m = row.mullions ?? 0, bars = row.bars ?? spec.bars;
        for (let j = 1; j <= m; j++) {
          const tc = h0 + (h1 - h0) * j / (m + 1);
          const t0 = tc - bar.width / 2, t1 = tc + bar.width / 2, sr = sg + bar.depth;
          if (bars === 'wedge') {
            quad(out.frame, at(t0, row.sill, sg), at(tc, row.sill, sr), at(tc, row.head, sr), at(t0, row.head, sg), [N[0] - D[0], 0, N[2] - D[2]]);
            quad(out.frame, at(tc, row.sill, sr), at(t1, row.sill, sg), at(t1, row.head, sg), at(tc, row.head, sr), [N[0] + D[0], 0, N[2] + D[2]]);
          } else runBox(out.frame, at, t0, t1, row.sill, row.head, sg, sr, n, d, bars === 'open' ? MULLION_OPEN : ALL_FACES);
        }
        if (row.transom !== undefined) {
          const yc = row.sill + (row.head - row.sill) * row.transom;
          const y0 = yc - bar.width / 2, y1 = yc + bar.width / 2, sr = sg + bar.depth;
          if (bars === 'wedge') {
            quad(out.frame, at(h0, y1, sg), at(h1, y1, sg), at(h1, yc, sr), at(h0, yc, sr), [N[0], 1, N[2]]);
            quad(out.frame, at(h0, yc, sr), at(h1, yc, sr), at(h1, y0, sg), at(h0, y0, sg), [N[0], -1, N[2]]);
          } else runBox(out.frame, at, h0, h1, y0, y1, sg, sr, n, d, bars === 'open' ? TRANSOM_OPEN : ALL_FACES);
        }
        if (spec.sill) runBox(out.sill, at, h0, h1, row.sill - spec.sill.height, row.sill, -r, spec.sill.project, n, d);
      }
    });
  });
  return out;
}
