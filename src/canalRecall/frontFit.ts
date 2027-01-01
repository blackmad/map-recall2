// Lane storefront-20261217 (feedback triage 2026-12-17, lane 1, classes a and e): the fit of a drawn shop front on its
// wall, measured from the front's own triangles. Pure: the city audit (scripts/storefronts/front-fit-audit.ts) and the
// named regressions (frontFit.test.ts) share it.
//
//  - cover (class a, notes 029bcfd1, 3c966152, df2059f4, e8e48f37, 68b4fcc9, 0f9921f7): the front's face, its stretch
//    [s0, s1] of the run from the pavement to the fascia's top, must be covered by the front itself (posts, glass,
//    rooms, door recess, board) to within COVER_TOL_M; what is left uncovered shows the house's wall (brick) through it.
//  - leaves (class e, notes a9bb728f, 863e7d0a, 12562a0a, e0ecf6b0): no part of the front's body (all but what stands
//    on the pavement or overhangs it: awnings, blades, bikes) may stand beyond its own pand's footprint along the wall,
//    and no part of its room behind the glass outside the footprint.
//  - overlap (class e, notes 12562a0a, 68427cca, e0ecf6b0): two fronts on one wall line may not share a stretch.

export type P3 = readonly [number, number, number];
export type FitTri = { p: readonly P3[] };
export type FitFrame = { x0: number; y0: number; ux: number; uy: number; nx: number; ny: number };
/** `cuts`: where the house's wall is cut away behind the front (run metres); only there does what stands behind the wall
 *  line (a room, a door recess) show. */
export type FitFront = { e: FitFrame; s0: number; s1: number; z0: number; z1: number; tris: readonly FitTri[]; parts?: ReadonlyArray<{ t0: number; t1: number; backM: number }>; cuts?: ReadonlyArray<{ a0: number; a1: number; z0: number; z1: number }> };
/** A triangle with a corner further behind the wall line than this (m) stands behind the wall. */
const BEHIND_M = 0.005;

/** A gap narrower than this (m), at the face's edges or between two pieces, is a seam, not wall showing. */
export const COVER_TOL_M = 0.02;
/** The front's body: a triangle with any corner further out than this (m) overhangs the pavement (awning, blade, bike). */
export const BODY_OUT_M = 0.3;
/** Two fronts on one wall line: normals within this cosine, wall planes within this distance (m). */
const LINE_COS = 0.985, LINE_OFF_M = 0.3;

const along = (e: FitFrame, x: number, y: number) => (x - e.x0) * e.ux + (y - e.y0) * e.uy;
const out = (e: FitFrame, x: number, y: number) => (x - e.x0) * e.nx + (y - e.y0) * e.ny;

export type CoverResult = { faceM2: number; openM2: number; /** The widest uncovered run along one row (m) and its middle. */ widestM: number; at: [number, number] | null };

/**
 * How much of the front's face its own triangles leave open, sampled on a `stepM` grid inset COVER_TOL_M from the face's
 * edges. A cell counts as covered when its centre lies inside a body triangle's projection onto the wall plane, and
 * that triangle stands on or before the wall line or the wall is cut there.
 */
export function frontCover(f: FitFront, stepM = 0.02): CoverResult {
  const a0 = f.s0 + COVER_TOL_M, a1 = f.s1 - COVER_TOL_M, z0 = f.z0 + 0.06, z1 = f.z1 - COVER_TOL_M;
  if (a1 <= a0 || z1 <= z0) return { faceM2: 0, openM2: 0, widestM: 0, at: null };
  const nx = Math.max(1, Math.round((a1 - a0) / stepM)), nz = Math.max(1, Math.round((z1 - z0) / stepM));
  const da = (a1 - a0) / nx, dz = (z1 - z0) / nz;
  const hit = new Uint8Array(nx * nz), cuts = f.cuts ?? [];
  const cut = (a: number, z: number) => cuts.some(c => a >= c.a0 - 1e-6 && a <= c.a1 + 1e-6 && z >= c.z0 - 1e-6 && z <= c.z1 + 1e-6);
  for (const t of f.tris) {
    const q = t.p.map(p => [along(f.e, p[0], p[1]), p[2], out(f.e, p[0], p[1])] as const);
    if (q.some(v => v[2] > BODY_OUT_M)) continue;
    const behind = q.some(v => v[2] < -BEHIND_M);
    const [A, B, C] = q, area = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
    if (Math.abs(area) < 1e-9) continue;
    const lo = Math.max(0, Math.floor((Math.min(A[0], B[0], C[0]) - a0) / da)), hi = Math.min(nx - 1, Math.ceil((Math.max(A[0], B[0], C[0]) - a0) / da));
    const zl = Math.max(0, Math.floor((Math.min(A[1], B[1], C[1]) - z0) / dz)), zh = Math.min(nz - 1, Math.ceil((Math.max(A[1], B[1], C[1]) - z0) / dz));
    for (let k = zl; k <= zh; k++) {
      const z = z0 + (k + 0.5) * dz;
      for (let i = lo; i <= hi; i++) {
        if (hit[k * nx + i]) continue;
        const a = a0 + (i + 0.5) * da;
        const w0 = (B[0] - A[0]) * (z - A[1]) - (a - A[0]) * (B[1] - A[1]);
        const w1 = (C[0] - B[0]) * (z - B[1]) - (a - B[0]) * (C[1] - B[1]);
        const w2 = (A[0] - C[0]) * (z - C[1]) - (a - C[0]) * (A[1] - C[1]);
        const s = Math.sign(area), e = -1e-9;
        if (w0 * s >= e && w1 * s >= e && w2 * s >= e && (!behind || cut(a, z))) hit[k * nx + i] = 1;
      }
    }
  }
  let open = 0, widest = 0, at: [number, number] | null = null;
  for (let k = 0; k < nz; k++) {
    let run = 0;
    for (let i = 0; i <= nx; i++) {
      if (i < nx && !hit[k * nx + i]) { open++; run++; continue; }
      if (run * da > widest) { widest = run * da; at = [a0 + (i - run / 2) * da, z0 + (k + 0.5) * dz]; }
      run = 0;
    }
  }
  // A gap counts only when it is wider than the seam tolerance; the area is all open cells.
  return { faceM2: (a1 - a0) * (z1 - z0), openM2: open * da * dz, widestM: widest, at };
}

/** Distance (m) from a point to a polygon's boundary, negative inside (even-odd over all rings). */
export function signedDistToRings(x: number, y: number, rings: ReadonlyArray<ReadonlyArray<readonly [number, number]>>): number {
  let inside = false, d = Infinity;
  for (const r of rings) {
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [xi, yi] = r[i], [xj, yj] = r[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
      const dx = xj - xi, dy = yj - yi, L2 = dx * dx + dy * dy, t = L2 ? Math.max(0, Math.min(1, ((x - xi) * dx + (y - yi) * dy) / L2)) : 0;
      d = Math.min(d, Math.hypot(x - xi - dx * t, y - yi - dy * t));
    }
  }
  return inside ? -d : d;
}

export type LeaveResult = { /** Furthest a body corner stands past the footprint along the wall (m). */ bodyM: number; /** Furthest a room corner stands outside the footprint (m). */ roomM: number; at: [number, number] | null };

/**
 * How far the front leaves its pand: each body corner taken back to just inside the wall line (so a front standing
 * proud of its own wall is fine) must lie in the footprint; a room corner (behind the wall line) must lie in it as is.
 */
export function frontLeaves(f: FitFront, rings: ReadonlyArray<ReadonlyArray<readonly [number, number]>>): LeaveResult {
  let bodyM = 0, roomM = 0, at: [number, number] | null = null;
  const inset = 0.05;
  for (const t of f.tris) {
    const outs = t.p.map(p => out(f.e, p[0], p[1]));
    if (outs.some(o => o > BODY_OUT_M)) continue;
    for (let i = 0; i < t.p.length; i++) {
      const p = t.p[i], o = outs[i];
      if (o > -inset) {
        const x = p[0] - f.e.nx * (o + inset), y = p[1] - f.e.ny * (o + inset), d = signedDistToRings(x, y, rings);
        if (d > bodyM) { bodyM = d; at = [x, y]; }
      } else {
        const d = signedDistToRings(p[0], p[1], rings);
        if (d > roomM) { roomM = d; if (d > bodyM) at = [p[0], p[1]]; }
      }
    }
  }
  return { bodyM, roomM, at };
}

export type Placed = { key: string; f: FitFront };
export type OverlapHit = { a: string; b: string; overlapM: number; at: [number, number] };

/** Every pair of fronts on one wall line (normals agree, planes within LINE_OFF_M) whose stretches overlap by more than tolM. */
export function frontOverlaps(fronts: readonly Placed[], tolM = COVER_TOL_M): OverlapHit[] {
  const hits: OverlapHit[] = [];
  const seg = (f: FitFront) => [[f.e.x0 + f.e.ux * f.s0, f.e.y0 + f.e.uy * f.s0], [f.e.x0 + f.e.ux * f.s1, f.e.y0 + f.e.uy * f.s1]] as const;
  // A coarse grid on the stretches' midpoints keeps the pairs local.
  const cell = 40, grid = new Map<string, number[]>();
  fronts.forEach((p, i) => { const [[ax, ay], [bx, by]] = seg(p.f), k = `${Math.floor((ax + bx) / 2 / cell)},${Math.floor((ay + by) / 2 / cell)}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push(i); });
  fronts.forEach((p, i) => {
    const [[ax, ay], [bx, by]] = seg(p.f), cx = Math.floor((ax + bx) / 2 / cell), cy = Math.floor((ay + by) / 2 / cell);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const j of grid.get(`${cx + dx},${cy + dy}`) ?? []) {
      if (j <= i) continue;
      const q = fronts[j], e = p.f.e, g = q.f.e;
      if (e.nx * g.nx + e.ny * g.ny < LINE_COS) continue;
      if (Math.abs(out(e, g.x0 + g.ux * (q.f.s0 + q.f.s1) / 2, g.y0 + g.uy * (q.f.s0 + q.f.s1) / 2)) > LINE_OFF_M) continue;
      const [[qx0, qy0], [qx1, qy1]] = seg(q.f), b0 = along(e, qx0, qy0), b1 = along(e, qx1, qy1);
      const lo = Math.max(p.f.s0, Math.min(b0, b1)), hi = Math.min(p.f.s1, Math.max(b0, b1));
      if (hi - lo > tolM) hits.push({ a: p.key, b: q.key, overlapM: hi - lo, at: [e.x0 + e.ux * (lo + hi) / 2, e.y0 + e.uy * (lo + hi) / 2] });
    }
  });
  return hits;
}

/** A triangle of the pand's drawn chunk, classed: the front's own, the dark backing under it, or the house's wall. */
export type ShownTri = { p: readonly P3[]; kind: 'front' | 'dark' | 'wall' };
export type ShownResult = { /** Wall (not the front, not its dark backing) frontmost on the face (m²). */ wallM2: number; /** Nothing drawn at all: a see-through hole (m²). */ holeM2: number; /** Its widest run along a row (m) and that run's middle. */ widestM: number; at: [number, number] | null };

/**
 * What the rider sees on the front's face: a z-buffer over the face (seen from the street, the larger `out` wins) of
 * the pand's own drawn triangles. Each cell whose nearest surface is the house's wall is brick showing in the front,
 * whether the front leaves it open or the wall stands before it (a stepped run's jog, an uncut door).
 */
export function wallShown(f: FitFront, tris: readonly ShownTri[], stepM = 0.02): ShownResult {
  const a0 = f.s0 + COVER_TOL_M, a1 = f.s1 - COVER_TOL_M, z0 = f.z0 + 0.06, z1 = f.z1 - COVER_TOL_M;
  if (a1 <= a0 || z1 <= z0) return { wallM2: 0, holeM2: 0, widestM: 0, at: null };
  const nx = Math.max(1, Math.round((a1 - a0) / stepM)), nz = Math.max(1, Math.round((z1 - z0) / stepM));
  const da = (a1 - a0) / nx, dz = (z1 - z0) / nz;
  const depth = new Float32Array(nx * nz).fill(-Infinity), kind = new Uint8Array(nx * nz);
  const code = { front: 1, dark: 2, wall: 3 } as const;
  for (const t of tris) {
    const q = t.p.map(p => [along(f.e, p[0], p[1]), p[2], out(f.e, p[0], p[1])] as const);
    if (q.every(v => v[2] > 2.5) || q.every(v => v[2] < -12)) continue;
    if (t.kind === 'front' && q.some(v => v[2] > BODY_OUT_M)) continue;
    const [A, B, C] = q, area = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
    if (Math.abs(area) < 1e-9) continue;
    const lo = Math.max(0, Math.floor((Math.min(A[0], B[0], C[0]) - a0) / da)), hi = Math.min(nx - 1, Math.ceil((Math.max(A[0], B[0], C[0]) - a0) / da));
    const zl = Math.max(0, Math.floor((Math.min(A[1], B[1], C[1]) - z0) / dz)), zh = Math.min(nz - 1, Math.ceil((Math.max(A[1], B[1], C[1]) - z0) / dz));
    if (lo > hi || zl > zh) continue;
    for (let k = zl; k <= zh; k++) {
      const z = z0 + (k + 0.5) * dz;
      for (let i = lo; i <= hi; i++) {
        const a = a0 + (i + 0.5) * da;
        const l1 = ((B[1] - C[1]) * (a - C[0]) + (C[0] - B[0]) * (z - C[1])) / ((B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]));
        const l2 = ((C[1] - A[1]) * (a - C[0]) + (A[0] - C[0]) * (z - C[1])) / ((B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]));
        const l3 = 1 - l1 - l2;
        if (l1 < -1e-7 || l2 < -1e-7 || l3 < -1e-7) continue;
        // The front wins a tie with the wall it stands on (it is drawn polygon-offset over it).
        const d = l1 * A[2] + l2 * B[2] + l3 * C[2] + (t.kind === 'front' ? 0.002 : 0);
        const j = k * nx + i;
        if (d > depth[j]) { depth[j] = d; kind[j] = code[t.kind]; }
      }
    }
  }
  let wall = 0, hole = 0, widest = 0, at: [number, number] | null = null;
  for (let k = 0; k < nz; k++) {
    let run = 0;
    for (let i = 0; i <= nx; i++) {
      if (i < nx && kind[k * nx + i] === 0) hole++;
      if (i < nx && kind[k * nx + i] === code.wall) { wall++; run++; continue; }
      if (run * da > widest) { widest = run * da; at = [a0 + (i - run / 2) * da, z0 + (k + 0.5) * dz]; }
      run = 0;
    }
  }
  return { wallM2: wall * da * dz, holeM2: hole * da * dz, widestM: widest, at };
}

/**
 * The jogs of a stepped run inside the front's glass (class a, note e8e48f37 Dirk van den Broek: a brick pier through the
 * middle of the glazing): where two pieces of the run meet at different depths inside a cut, the short wall between them
 * (the jog) stands in the cut, in front of the room, and reads as a brick pier through the glass.
 */
export function jogsInCuts(parts: ReadonlyArray<{ t0: number; t1: number; backM: number }>, cuts: ReadonlyArray<{ a0: number; a1: number; z0: number; z1: number }>, minStepM = 0.01): number[] {
  const ps = [...parts].sort((p, q) => p.t0 - q.t0), out: number[] = [];
  for (let i = 1; i < ps.length; i++) {
    const at = ps[i].t0;
    if (Math.abs(ps[i].backM - ps[i - 1].backM) < minStepM) continue;
    if (cuts.some(c => at > c.a0 + 0.01 && at < c.a1 - 0.01)) out.push(at);
  }
  return out;
}

/** A run piece set back further than this (m) at the front's end is not under the front (lane storefront-20261217). */
/** Lane storefront-20261217 (feedback triage 2026-12-17, lane 1, classes a and e; scripts/storefronts/front-fit-audit.ts):
 *  the fit fixes (room and door jogs cut, a post at a span join, a set-back front on its own line, chamfer pieces on their own edge, set-back end pieces trimmed, a front clipped
 *  to its run). `?frontFit=0` (FRONT_FIT=0) draws as before. */
export function frontFitOn(): boolean {
  const g = globalThis as { __canalRecallFrontFit?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallFrontFit === 'boolean') return g.__canalRecallFrontFit;
  return !/[?&]frontFit=0\b/.test(g.location?.search ?? '') && g.process?.env?.FRONT_FIT !== '0';
}
export const FRONT_END_BACK_MAX_M = 0.3;
/**
 * How far behind its run's outermost line a front's own wall stands (m): the least set-back of the run's pieces under
 * [s0, s1] (each overlapping by more than COVER_TOL_M), 0 within COVER_TOL_M. A front whose whole stretch is set back
 * (Tailor on the Dam 0.23 m, Club 204 Overtoom 0.32 m: notes 12562a0a, e0ecf6b0) stood that far proud of its wall, in
 * front of its neighbour's at the seam; it stands on its own wall's line instead.
 */
export function frontLineBack(parts: ReadonlyArray<{ t0: number; t1: number; backM: number }>, s0: number, s1: number): number {
  const ps = parts.filter(p => Math.min(p.t1, s1) - Math.max(p.t0, s0) > COVER_TOL_M);
  if (!ps.length) return 0;
  const back = Math.min(...ps.map(p => p.backM));
  return back > COVER_TOL_M ? back : 0;
}

/**
 * The front's stretch [s0, s1] of a stepped run without the pieces at its ends set back more than `maxBackM` behind the
 * front line (class e, note a9bb728f: a front over a recessed end piece stood out on the pavement past the building's
 * corner, its side open). Pieces in the middle stay (a recessed entrance under one front). Null when nothing changes.
 */
export function trimSetBackEnds(parts: ReadonlyArray<{ t0: number; t1: number; backM: number }>, s0: number, s1: number, maxBackM = FRONT_END_BACK_MAX_M): [number, number] | null {
  const ps = parts.filter(p => p.t1 > s0 + 1e-6 && p.t0 < s1 - 1e-6).sort((p, q) => p.t0 - q.t0);
  let a = s0, z = s1, i = 0, j = ps.length - 1;
  while (i <= j && ps[i].backM > maxBackM) a = Math.max(a, ps[i++].t1);
  while (j >= i && ps[j].backM > maxBackM) z = Math.min(z, ps[j--].t0);
  // A run with a gap (no piece) at an end: the front stops where the first kept piece starts.
  if (i <= j) { a = Math.max(a, Math.min(ps[i].t0, z)); z = Math.min(z, Math.max(ps[j].t1, a)); }
  if (i > j || z - a < 1e-6) return null;
  return Math.abs(a - s0) < 1e-6 && Math.abs(z - s1) < 1e-6 ? null : [a, z];
}

/**
 * Front triangles clipped to [lo, hi] along the wall frame `e` (lane storefront-20261217, class e: a front's cap,
 * posts, door frame or board standing a few cm to 1.5 m past its own pand's end, over the neighbour's front or into the
 * street at a corner). Each triangle is cut by the two planes; a uv is interpolated with its corners.
 */
export function clipTrisAlong<T extends { p: Array<[number, number, number]>; uv?: [number, number][] }>(tris: readonly T[], e: FitFrame, lo: number, hi: number): T[] {
  const out: T[] = [];
  type V = { p: [number, number, number]; uv?: [number, number]; a: number };
  const lerp = (A: V, B: V, t: number): V => ({ p: [A.p[0] + (B.p[0] - A.p[0]) * t, A.p[1] + (B.p[1] - A.p[1]) * t, A.p[2] + (B.p[2] - A.p[2]) * t], ...(A.uv && B.uv ? { uv: [A.uv[0] + (B.uv[0] - A.uv[0]) * t, A.uv[1] + (B.uv[1] - A.uv[1]) * t] as [number, number] } : {}), a: A.a + (B.a - A.a) * t });
  const clip = (poly: V[], keep: (v: V) => number): V[] => {
    const res: V[] = [];
    for (let i = 0; i < poly.length; i++) {
      const A = poly[i], B = poly[(i + 1) % poly.length], da = keep(A), db = keep(B);
      if (da >= 0) res.push(A);
      if ((da >= 0) !== (db >= 0)) res.push(lerp(A, B, da / (da - db)));
    }
    return res;
  };
  for (const t of tris) {
    let amin = Infinity, amax = -Infinity;
    for (const p of t.p) { const a = along(e, p[0], p[1]); amin = Math.min(amin, a); amax = Math.max(amax, a); }
    if (amin >= lo - 1e-6 && amax <= hi + 1e-6) { out.push(t); continue; }
    if (amax <= lo || amin >= hi) continue;
    const vs: V[] = t.p.map((p, i) => ({ p, ...(t.uv ? { uv: t.uv[i] } : {}), a: along(e, p[0], p[1]) }));
    const poly = clip(clip(vs, v => v.a - lo), v => hi - v.a);
    for (let i = 1; i + 1 < poly.length; i++) {
      const q = [poly[0], poly[i], poly[i + 1]];
      out.push({ ...t, p: q.map(v => v.p), ...(t.uv ? { uv: q.map(v => v.uv ?? [0.5, 0.5]) } : {}) });
    }
  }
  return out;
}
