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
