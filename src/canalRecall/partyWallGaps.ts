// Party-wall gap audit (lane faces-20261217, feedback triage 2026-12-17 class "gaps between neighbours": 3b911726
// Bilderdijkstraat, c16f5a91 Rozengracht, db01db2e Kinkerstraat). Two footprints that share an edge must meet in the
// drawn mesh: at every storey height, near each end of the shared run, the nearest drawn surface of one building lies
// within GAP_M of the other's. A larger distance is a slit of sky between houses.
//
// Pure geometry over local metres (x east, y north, z up), so a script can feed it the near tier's walls chunk
// (scripts/feedback/party-wall-gaps.ts) and a test can feed it a fixture.

export const GAP_M = 0.05;
/** Footprint edges within this many metres of each other and within SHARED_DEG of parallel count as shared. */
export const SHARED_M = 0.6;
const SHARED_DEG = 4;
/** A shared run shorter than this is a corner touch, not a party wall. */
const MIN_RUN_M = 1.5;

export type XY = readonly [number, number];
export type SharedRun = { a: number; b: number; /** run ends on a's edge */ p0: XY; p1: XY; /** footprint distance between the two edges */ sep: number };

/**
 * Pairs of rings (outer rings, local metres) with an edge each that run side by side: parallel within SHARED_DEG,
 * within SHARED_M of each other, overlapping by MIN_RUN_M or more. One run per edge pair, its ends on ring a's edge.
 * `pairs` limits the candidates (a spatial index's output); absent, every pair is tried.
 */
export function sharedRuns(rings: readonly (readonly XY[])[], pairs?: Iterable<[number, number]>): SharedRun[] {
  const out: SharedRun[] = [];
  const cosTol = Math.cos(SHARED_DEG * Math.PI / 180);
  const all = pairs ?? (function* () { for (let a = 0; a < rings.length; a++) for (let b = a + 1; b < rings.length; b++) yield [a, b] as [number, number]; })();
  for (const [a, b] of all) {
    const ra = rings[a], rb = rings[b];
    for (let i = 0; i + 1 < ra.length; i++) {
      const p = ra[i], q = ra[i + 1], ux = q[0] - p[0], uy = q[1] - p[1], la = Math.hypot(ux, uy);
      if (la < MIN_RUN_M) continue;
      const ex = ux / la, ey = uy / la;
      for (let j = 0; j + 1 < rb.length; j++) {
        const r = rb[j], s = rb[j + 1], vx = s[0] - r[0], vy = s[1] - r[1], lb = Math.hypot(vx, vy);
        if (lb < MIN_RUN_M) continue;
        if (Math.abs((ex * vx + ey * vy) / lb) < cosTol) continue;
        // b's ends, in a's edge frame: along (t) and across (d)
        const t0 = (r[0] - p[0]) * ex + (r[1] - p[1]) * ey, t1 = (s[0] - p[0]) * ex + (s[1] - p[1]) * ey;
        const d0 = (r[0] - p[0]) * -ey + (r[1] - p[1]) * ex, d1 = (s[0] - p[0]) * -ey + (s[1] - p[1]) * ex;
        if (Math.max(Math.abs(d0), Math.abs(d1)) > SHARED_M) continue;
        const lo = Math.max(0, Math.min(t0, t1)), hi = Math.min(la, Math.max(t0, t1));
        if (hi - lo < MIN_RUN_M) continue;
        out.push({ a, b, p0: [p[0] + ex * lo, p[1] + ey * lo], p1: [p[0] + ex * hi, p[1] + ey * hi], sep: (Math.abs(d0) + Math.abs(d1)) / 2 });
      }
    }
  }
  return out;
}

export type Segment = readonly [number, number, number, number];

/** The horizontal cut of a triangle soup at height z: one segment per triangle that straddles it (flat ones skipped). */
export function sliceAt(positions: ArrayLike<number>, tris: ArrayLike<number>, z: number): Segment[] {
  const out: Segment[] = [];
  for (let t = 0; t + 2 < tris.length; t += 3) {
    const pts: number[] = [];
    for (let k = 0; k < 3; k++) {
      const i = tris[t + k], j = tris[t + (k + 1) % 3];
      const zi = positions[i * 3 + 2], zj = positions[j * 3 + 2];
      if ((zi - z) * (zj - z) > 0 || zi === zj) continue;
      const f = (z - zi) / (zj - zi);
      pts.push(positions[i * 3] + (positions[j * 3] - positions[i * 3]) * f, positions[i * 3 + 1] + (positions[j * 3 + 1] - positions[i * 3 + 1]) * f);
    }
    if (pts.length >= 4) out.push([pts[0], pts[1], pts[2], pts[3]]);
  }
  return out;
}

const segPoint = (s: Segment, x: number, y: number): number => {
  const dx = s[2] - s[0], dy = s[3] - s[1], l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((x - s[0]) * dx + (y - s[1]) * dy) / l2)) : 0;
  return Math.hypot(s[0] + dx * t - x, s[1] + dy * t - y);
};
const segSeg = (a: Segment, b: Segment): number => {
  // 2D segments: 0 when they cross, else the least end-to-segment distance.
  const o = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) => Math.sign((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
  if (o(a[0], a[1], a[2], a[3], b[0], b[1]) * o(a[0], a[1], a[2], a[3], b[2], b[3]) < 0 && o(b[0], b[1], b[2], b[3], a[0], a[1]) * o(b[0], b[1], b[2], b[3], a[2], a[3]) < 0) return 0;
  return Math.min(segPoint(a, b[0], b[1]), segPoint(a, b[2], b[3]), segPoint(b, a[0], a[1]), segPoint(b, a[2], a[3]));
};

/**
 * The narrowest drawn gap between two buildings' cuts near a point: the least distance between a segment of `a` and
 * one of `b`, both passing within `reach` metres of `at`. Infinity when either has nothing there (a building lower than
 * the cut, or not drawn).
 */
export function gapNear(a: readonly Segment[], b: readonly Segment[], at: XY, reach = 1.2): number {
  const near = (list: readonly Segment[]) => list.filter(s => segPoint(s, at[0], at[1]) <= reach);
  const na = near(a), nb = near(b);
  if (!na.length || !nb.length) return Infinity;
  let best = Infinity;
  for (const s of na) for (const t of nb) { best = Math.min(best, segSeg(s, t)); if (best === 0) return 0; }
  return best;
}

export type GapFinding = { a: number; b: number; at: XY; z: number; gapM: number; sep: number };

/**
 * For every shared run and each of its ends, the drawn gap at each cut height (both buildings standing there): the
 * worst per run end. `cuts(i, z)` is building i's slice at height z; `heights(a, b)` the cut heights to try for a pair.
 */
export function partyWallGaps(runs: readonly SharedRun[], cuts: (i: number, z: number) => readonly Segment[], heights: (a: number, b: number) => readonly number[]): GapFinding[] {
  const out: GapFinding[] = [];
  for (const r of runs) for (const at of [r.p0, r.p1]) {
    let worst: GapFinding | null = null;
    for (const z of heights(r.a, r.b)) {
      const g = gapNear(cuts(r.a, z), cuts(r.b, z), at);
      if (!Number.isFinite(g)) continue;
      if (!worst || g > worst.gapM) worst = { a: r.a, b: r.b, at, z, gapM: g, sep: r.sep };
    }
    if (worst) out.push(worst);
  }
  return out;
}

/** A slit you can look into: rays this far apart (m), started this far in front of the walls, followed this far in. */
const RAY_STEP_M = 0.02, RAY_FRONT_M = 1, RAY_DEPTH_M = 3;
/** Neighbouring rays that must all pass for a slit: under this it is a hairline no rider sees. */
export const SLIT_M = 0.05;

const crosses = (ax: number, ay: number, bx: number, by: number, s: Segment): boolean => {
  const o = (x0: number, y0: number, x1: number, y1: number, x: number, y: number) => (x1 - x0) * (y - y0) - (y1 - y0) * (x - x0);
  return o(ax, ay, bx, by, s[0], s[1]) * o(ax, ay, bx, by, s[2], s[3]) <= 0 && o(s[0], s[1], s[2], s[3], ax, ay) * o(s[0], s[1], s[2], s[3], bx, by) <= 0;
};
export const inRing = (x: number, y: number, ring: readonly XY[]): boolean => {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if ((ring[i][1] > y) !== (ring[j][1] > y) && x < (ring[j][0] - ring[i][0]) * (y - ring[i][1]) / (ring[j][1] - ring[i][1]) + ring[i][0]) c = !c;
  return c;
};

/**
 * The width of the slit a passer-by sees at one end of a shared run (m, 0: closed). `gapNear` measures how far apart
 * the two buildings' walls stand, so it also counts a run end inside a block, where neither draws its party wall and
 * the nearest walls belong to another side. This looks: rays along the run from RAY_FRONT_M outside its end to
 * RAY_DEPTH_M inside; a ray counts when it starts in the open (in none of `rings`) and crosses no wall of `walls`
 * (every building's cut at this height, not the pair's alone). Only rays between the two outlines (and 10 cm
 * beside them) count: beyond is one house set back behind the other, open air in life too.
 */
export function slitAt(run: SharedRun, end: 0 | 1, walls: readonly Segment[], rings: readonly (readonly XY[])[]): number {
  const [p, q] = end ? [run.p1, run.p0] : [run.p0, run.p1], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  const ux = (q[0] - p[0]) / len, uy = (q[1] - p[1]) / len, wide = run.sep + 0.1, deep = Math.min(RAY_DEPTH_M, len * 0.9);
  const reach = RAY_FRONT_M + wide;
  const near = walls.filter(s => segPoint(s, p[0] + ux * deep / 2, p[1] + uy * deep / 2) <= deep / 2 + reach);
  // Between two houses: one on each side of the run. Two outlines over each other share a line with open air beside it.
  const mid: XY = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], side = run.sep + 0.3;
  for (const o of [side, -side]) if (!rings.some(r => inRing(mid[0] - uy * o, mid[1] + ux * o, r))) return 0;
  // The mouth, not a place deep in the slit where one run hands over to the next.
  const front: XY = [p[0] - ux * RAY_FRONT_M, p[1] - uy * RAY_FRONT_M];
  if (near.some(s => segPoint(s, front[0], front[1]) < Math.min(0.3, run.sep + 0.05))) return 0;
  let best = 0, open = 0;
  for (let k = Math.round(-wide / RAY_STEP_M); k <= wide / RAY_STEP_M; k++) {
    const ox = p[0] - uy * k * RAY_STEP_M, oy = p[1] + ux * k * RAY_STEP_M;
    const ax = ox - ux * RAY_FRONT_M, ay = oy - uy * RAY_FRONT_M, bx = ox + ux * deep, by = oy + uy * deep;
    const free = !near.some(s => crosses(ax, ay, bx, by, s)) && !rings.some(r => inRing(ax, ay, r));
    open = free ? open + RAY_STEP_M : 0;
    best = Math.max(best, open);
  }
  return best;
}

/**
 * How high a building stands at a corner (m above its ground): the lowest of its parts (roofParts.ts) whose outline passes
 * within `reach` of the point, or null when none does. Above a low wing there is open air in life too, not a slit.
 */
export function heightAtCorner(parts: readonly { heightM: number; rings: readonly (readonly XY[])[] }[], at: XY, reach = 0.6): number | null {
  const touching = parts.filter(part => part.rings.some(ring => ring.some((p, i) => {
    const q = ring[(i + 1) % ring.length];
    return segPoint([p[0], p[1], q[0], q[1]], at[0], at[1]) <= reach;
  })));
  return touching.length ? Math.min(...touching.map(part => part.heightM)) : null;
}
