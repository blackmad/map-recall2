// Short dips under streets filled (lane street-leftovers-20261211 round 2; feedback 6aefafbb, Cornelis Lelylaan by
// BRU0386: "road should probably be a bridge of some sort rather than dipping up and down?").
//
// The relief is AHN's ground model, which filters a road off a culvert or a short overpass the way it filters a bridge
// deck: the ground under it is interpolated from the banks or the water, so a street with no bridge tag over a culvert
// dips 1–2 m and climbs out again (Lelylaan: −2 m beside BRU0386 under ordinary road). The survey's street polygons
// drape on that hollow. Here each street way's centreline profile is sampled every DIP_STEP_M; a depression in it (the
// profile below the line between its two rims, the 1-D "filled" profile of trapping-rain-water) whose length is at most
// at most DIP_DRY_MAX_M and DIP_DRY_DEPTH_M deep, or at most DIP_MAX_M with water across the street from its deepest
// station but not from its rims (a culvert: the water runs on under it, DIP_WATER_REACH_M), and at least DIP_MIN_M deep,
// is a dip. Its fill is the straight line between the rims, carried over the
// way's half-width plus DIP_PAD_M and blended to the relief over DIP_BLEND_M beside it; GroundSurface.ground takes the
// higher of the relief and the fill, so the street, its pavements and the rider run level across. Not filled: a dip a
// bridge way crosses over (an underpass the street dives into), a dip deeper than DIP_DEPTH_MAX_M, a dip whose rims
// differ by more than DIP_RIM_GRADE of its length (a slope, not a hollow), tunnels and bridges themselves.
//
// `?streetDips=1` (groundFixes.ts GROUND_TRIALS); off, no fill is planned and the relief is unchanged.
import type { HeightFn, Vec2 } from './surface.js';

export const DIP_STEP_M = 1;
/**
 * Longest dip filled over a culvert, metres: AHN interpolates the filtered street from the banks, so the hollow runs well
 * past the water's width (the Lelylaan cycle path: 0.8 m down to −2.2 m and up to 1.9 m over about 48 m).
 */
export const DIP_MAX_M = 60;
/** A dip with no water evidence is filled only up to this long and this deep (AHN's noise and small filtered spans). */
export const DIP_DRY_MAX_M = 20, DIP_DRY_DEPTH_M = 1;
/** Culvert evidence: water within this distance across the street from the dip's deepest station, none from its rims. */
export const DIP_WATER_REACH_M = 25;
/** Shallowest dip filled, metres (under it AHN's noise and the camber). */
export const DIP_MIN_M = 0.3;
/** Deepest dip filled, metres. */
export const DIP_DEPTH_MAX_M = 4;
/** Rims may differ by at most this grade over the dip's length. */
export const DIP_RIM_GRADE = 0.06;
/** The fill reaches this far past the way's half-width, then blends to the relief over DIP_BLEND_M. */
export const DIP_PAD_M = 1, DIP_BLEND_M = 2;
/** Street classes whose dips are filled. */
export const DIP_HIGHWAYS = new Set(['motorway', 'motorway_link', 'trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link', 'unclassified', 'residential', 'living_street', 'service', 'pedestrian', 'cycleway', 'footway', 'path', 'busway', 'bus_guideway']);

export interface DipWay { id: number; points: readonly Vec2[]; half: number; tags: Record<string, string> }
export interface Fill {
  id: string;
  /** Stations along the centreline over the dip and its rims, local metres. */
  pts: Vec2[];
  /** The fill's level at each station (scene z). */
  z: number[];
  /** Half-width of the full fill. */
  half: number;
  bbox: [number, number, number, number];
  /** Deepest point under the chord, metres. */
  depth: number;
  /** The OSM ways under its stations. */
  ways: number[];
  /** Water beside the deepest station, not the rims: a culvert. */
  culvert: boolean;
  /** A footway's fill (or the verge's, id ending ':verge') lifted with culvert fill `of` (planFootways). */
  of?: string;
  /** A verge's cross-fall per station: the level rises by `tilt` at `tiltW` metres left of the stations' direction (and falls as much right), linearly, and holds past it. */
  tilt?: number[];
  tiltW?: number[];
  /** Water beside the street under the fill (past the street's own half-width) on a DIP_WET_RES_M grid over `bbox` (1: wet), row-major from (bbox[0], bbox[1]): the fill never lifts the ground over water beside the street (a culvert's open light wells stay open). */
  wet?: Uint8Array;
  wetW?: number;
}
/** The fill's water mask resolution, metres. */
export const DIP_WET_RES_M = 0.5;

const isBridge = (t: Record<string, string>) => !!t.bridge && t.bridge !== 'no';
const isTunnel = (t: Record<string, string>) => !!t.tunnel && t.tunnel !== 'no';
/** A way under something by its tags: covered, a negative layer or level, underground. */
const below = (t: Record<string, string>) => (!!t.covered && t.covered !== 'no') || Number(t.layer) < 0 || Number(t.level) < 0 || t.location === 'underground';
const cross = (a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean => {
  const o = (p: Vec2, q: Vec2, r: Vec2) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
};

/** Stations every `step` along a polyline. */
function sample(points: readonly Vec2[], step: number): Vec2[] {
  const out: Vec2[] = [points[0]];
  let carry = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i], b = points[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let s = step - carry;
    while (s <= L) { out.push([a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L]); s += step; }
    carry = L - (s - step);
  }
  const last = points[points.length - 1], p = out[out.length - 1];
  if (Math.hypot(last[0] - p[0], last[1] - p[1]) > 0.2) out.push(last);
  return out;
}

export interface DipStats { ways: number; dips: number; metres: number; /** Fills over a culvert (water beside the deepest station). */ culverts: number; /** Footways lifted beside a culvert fill (planFootways), and those beside one not lifted, by reason. */ footways: number; footSkipped: { filled: number; across: number; level: number; long: number; deep: number; slope: number; underpass: number; descends: number }; skipped: { long: number; deep: number; slope: number; underpass: number; dry: number } }
export const emptyDipStats = (): DipStats => ({ ways: 0, dips: 0, metres: 0, culverts: 0, footways: 0, footSkipped: { filled: 0, across: 0, level: 0, long: 0, deep: 0, slope: 0, underpass: 0, descends: 0 }, skipped: { long: 0, deep: 0, slope: 0, underpass: 0, dry: 0 } });

/**
 * The fills of `ways` (only those `owns` takes; every bridge way in `ways` is an underpass test). `relief`: the measured
 * relief alone (no fills), scene z. `context`: the ways searched for footways beside a culvert fill (planFootways;
 * default `ways`, null: none). `over`: other structures over the ground (railway bridges and viaducts, which the street
 * extract does not hold): a dip one crosses is an underpass (round 5: the footway 1390556472 under the metro viaduct at
 * the Gooiseweg, crossing:rail:subway:39416,-43309, was lifted 3 m into the ballast).
 */
export function planStreetDips(ways: readonly DipWay[], relief: HeightFn, wet: (x: number, y: number) => boolean = () => false, context?: readonly DipWay[] | null, over: readonly (readonly Vec2[])[] = []): { fills: Fill[]; stats: DipStats } {
  const fills: Fill[] = [], stats = emptyDipStats();
  const bridges: (readonly Vec2[])[] = [...ways.filter(w => isBridge(w.tags)).map(w => w.points), ...over];
  for (const chain of dipChains(ways)) {
    // The chain's stations, each way sampled from its own first point; the half-width of the way under each station.
    const S: Vec2[] = [], H: number[] = [], I: number[] = [];
    for (const w of chain) { const pts = sample(w.points, DIP_STEP_M); for (let i = S.length ? 1 : 0; i < pts.length; i++) { S.push(pts[i]); H.push(w.half); I.push(w.id); } }
    const w = chain[0], n = S.length;
    if (n < 3) continue;
    const r = S.map(p => relief(p[0], p[1]));
    // The filled profile: min(max prefix, max suffix).
    const pre = new Float64Array(n), suf = new Float64Array(n);
    for (let i = 0; i < n; i++) pre[i] = Math.max(i ? pre[i - 1] : -Infinity, r[i]);
    for (let i = n - 1; i >= 0; i--) suf[i] = Math.max(i < n - 1 ? suf[i + 1] : -Infinity, r[i]);
    let found = false;
    for (let i = 1; i < n - 1;) {
      if (Math.min(pre[i], suf[i]) - r[i] <= 0.02) { i++; continue; }
      let j = i; while (j + 1 < n - 1 && Math.min(pre[j + 1], suf[j + 1]) - r[j + 1] > 0.02) j++;
      const a = i - 1, b = j + 1; i = j + 1;
      // Depth under the chord between the rims.
      let depth = 0, low = a;
      for (let k = a + 1; k < b; k++) { const d = r[a] + (r[b] - r[a]) * (k - a) / (b - a) - r[k]; if (d > depth) { depth = d; low = k; } }
      if (depth < DIP_MIN_M) continue;
      const len = (b - a) * DIP_STEP_M;
      if (len > DIP_MAX_M) { stats.skipped.long++; continue; }
      if (depth > DIP_DEPTH_MAX_M) { stats.skipped.deep++; continue; }
      // A culvert: water across the street from its deepest station, on a side where the rims have none (the water runs
      // under the street there; a path sunk along a quay has the water beside its rims too).
      const dx = S[Math.min(n - 1, low + 1)][0] - S[Math.max(0, low - 1)][0], dy = S[Math.min(n - 1, low + 1)][1] - S[Math.max(0, low - 1)][1], dl = Math.hypot(dx, dy) || 1;
      const ray = (k: number, sgn: number) => { for (let t = 2; t <= DIP_WATER_REACH_M; t += 1) if (wet(S[k][0] - sgn * dy / dl * t, S[k][1] + sgn * dx / dl * t)) return true; return false; };
      const culvert = [1, -1].some(sgn => ray(low, sgn) && !ray(a, sgn) && !ray(b, sgn));
      if (!culvert && (len > DIP_DRY_MAX_M || depth > DIP_DRY_DEPTH_M)) { stats.skipped.dry++; continue; }
      if (Math.abs(r[b] - r[a]) > DIP_RIM_GRADE * len + DIP_MIN_M) { stats.skipped.slope++; continue; }
      let under = false;
      for (const br of bridges) for (let q = 0; q + 1 < br.length && !under; q++) for (let k = a; k < b && !under; k++) if (cross(S[k], S[k + 1], br[q], br[q + 1])) under = true;
      if (under) { stats.skipped.underpass++; continue; }
      let hw = 0; for (let k = a; k <= b; k++) hw = Math.max(hw, H[k]);
      const pts = S.slice(a, b + 1), z = pts.map((_, k) => r[a] + (r[b] - r[a]) * k / (b - a));
      fills.push(shapeFill(`${w.id}:${Math.round(S[a][0] * 10)}:${Math.round(S[a][1] * 10)}`, pts, z, hw, depth, [...new Set(I.slice(a, b + 1))], culvert, wet));
      stats.dips++; stats.metres += len; found = true; if (culvert) stats.culverts++;
    }
    if (found) stats.ways += chain.length;
  }
  if (context !== null) planFootways(fills, context ?? ways, relief, wet, stats, over);
  return { fills, stats };
}

/** A fill over stations `pts` at levels `z`, full to `hw` + DIP_PAD_M, never over water beside the street (past `hw`). */
function shapeFill(id: string, pts: Vec2[], z: number[], hw: number, depth: number, ways: number[], culvert: boolean, wet: (x: number, y: number) => boolean, of?: string): Fill {
  const half = hw + DIP_PAD_M, pad = half + DIP_BLEND_M;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of pts) { x0 = Math.min(x0, p[0] - pad); y0 = Math.min(y0, p[1] - pad); x1 = Math.max(x1, p[0] + pad); y1 = Math.max(y1, p[1] + pad); }
  const W = Math.ceil((x1 - x0) / DIP_WET_RES_M), Hh = Math.ceil((y1 - y0) / DIP_WET_RES_M), mask = new Uint8Array(W * Hh);
  let anyWet = false;
  // Water beside the street (past its own half-width): under the street itself the fill holds (the street is drawn there).
  for (let gy = 0; gy < Hh; gy++) for (let gx = 0; gx < W; gx++) {
    const x = x0 + (gx + 0.5) * DIP_WET_RES_M, y = y0 + (gy + 0.5) * DIP_WET_RES_M;
    if (wet(x, y) && project(pts, x, y).d > hw) { mask[gy * W + gx] = 1; anyWet = true; }
  }
  return { ...(anyWet ? { wet: mask, wetW: W } : {}), id, pts, z, half, bbox: [x0, y0, x1, y1], depth, ways, culvert, ...(of ? { of } : {}) };
}

/** Nearest point of polyline `pts` to (x, y): distance, station (segment index + t), side (+1 left of the direction). */
function project(pts: readonly Vec2[], x: number, y: number): { d: number; s: number; side: number } {
  let best = { d: Infinity, s: 0, side: 0 };
  for (let k = 0; k + 1 < pts.length; k++) {
    const A = pts[k], B = pts[k + 1], ex = B[0] - A[0], ey = B[1] - A[1], L = ex * ex + ey * ey || 1, t = Math.max(0, Math.min(1, ((x - A[0]) * ex + (y - A[1]) * ey) / L));
    const qx = x - A[0] - t * ex, qy = y - A[1] - t * ey, d = Math.hypot(qx, qy);
    if (d < best.d) best = { d, s: k + t, side: ex * qy - ey * qx >= 0 ? 1 : -1 };
  }
  return best;
}

/** Foot classes lifted with a culvert fill beside them. */
export const DIP_FOOT_HIGHWAYS = new Set(['footway', 'path', 'pedestrian']);
/** A footway is beside a culvert fill within this distance of its centreline, running within DIP_CHAIN_TURN_DEG of it. */
export const DIP_FOOT_REACH_M = 15;
/** A footway's own dip may be this much deeper than the culvert fill's beside it (AHN's hollow deepens off the street). */
export const DIP_FOOT_EXTRA_DEPTH_M = 2;
/** The verge between a lifted footway and the fill is lifted too when its full-fill edges are at most this far apart. */
export const DIP_FOOT_GAP_MAX_M = 8;
/** Tags of a way that truly descends (a stair or ramp down, an underpass): never lifted. */
export function descends(t: Record<string, string>): boolean {
  const yes = (v?: string) => !!v && v !== 'no';
  return t.highway === 'steps' || yes(t.tunnel) || yes(t.covered) || yes(t.incline) || yes(t.ramp) || t.footway === 'underpass' || t.location === 'underground' || Number(t.layer) < 0 || Number(t.level) < 0;
}

/**
 * Round 5 (coordinator: "an adjacent footway in the same culvert dip should come up with it"): a culvert fill that lifts a
 * cycle path or carriageway leaves the footway beside it in AHN's hollow, a step down off the lifted street (Lelylaan
 * footway 1143061883, 10 m south of the cycle path: 1.5 m down to −2.5 m and up again). Each foot chain
 * (DIP_FOOT_HIGHWAYS, chained as dipChains does) beside a culvert fill over its deepest station gets its own fill: the
 * chord between the rims of its own measured profile's hollow (trapping-rain-water, as the streets), so it comes up to
 * the level it holds either side of the culvert, not the street's. The verge between the two full fills is lifted to their
 * mean (DIP_FOOT_GAP_MAX_M). Not lifted: a chain already filled, a way that descends (descends()), a bridge crossing over
 * its hollow (an underpass), rims differing by more than DIP_RIM_GRADE, a hollow longer than the fill plus twice
 * DIP_FOOT_REACH_M or deeper than the fill plus DIP_FOOT_EXTRA_DEPTH_M.
 */
function planFootways(fills: Fill[], context: readonly DipWay[], relief: HeightFn, wet: (x: number, y: number) => boolean, stats: DipStats, over: readonly (readonly Vec2[])[]): void {
  const tags = new Map(context.map(w => [w.id, w.tags]));
  const primaries = fills.filter(f => f.culvert && !f.of && f.ways.some(id => { const h = tags.get(id)?.highway; return !!h && !DIP_FOOT_HIGHWAYS.has(h); }));
  if (!primaries.length) return;
  const filledWays = new Set(fills.flatMap(f => f.ways)), bridges: (readonly Vec2[])[] = [...context.filter(w => isBridge(w.tags)).map(w => w.points), ...over];
  const chains = dipChains(context.filter(w => DIP_FOOT_HIGHWAYS.has(w.tags.highway)));
  const cos = Math.cos(DIP_CHAIN_TURN_DEG * Math.PI / 180), seen = new Set<string>();
  for (const P of primaries) {
    const pr = P.pts.map(p => relief(p[0], p[1]));
    let low = 0; for (let k = 1; k < P.pts.length; k++) if (P.z[k] - pr[k] > P.z[low] - pr[low]) low = k;
    const [px0, py0, px1, py1] = P.bbox, R = DIP_FOOT_REACH_M;
    for (const chain of chains) {
      if (!chain.some(w => w.points.some((p, i) => i > 0 && Math.max(p[0], w.points[i - 1][0]) > px0 - R && Math.min(p[0], w.points[i - 1][0]) < px1 + R && Math.max(p[1], w.points[i - 1][1]) > py0 - R && Math.min(p[1], w.points[i - 1][1]) < py1 + R))) continue;
      if (chain.some(w => filledWays.has(w.id))) { if (chain.some(w => !P.ways.includes(w.id))) stats.footSkipped.filled++; continue; }
      const S0: Vec2[] = [], H0: number[] = [], I0: number[] = [];
      for (const w of chain) { const pts = sample(w.points, DIP_STEP_M); for (let i = S0.length ? 1 : 0; i < pts.length; i++) { S0.push(pts[i]); H0.push(w.half); I0.push(w.id); } }
      if (S0.length < 3) continue;
      // Only the chain's stations near the fill (the relief is ensured there; a hollow longer than this is 'long').
      const M = Math.ceil(((P.pts.length - 1) * DIP_STEP_M + 2 * R) / DIP_STEP_M) + 2;
      let c0 = -1; for (let k = 0; k < S0.length && c0 < 0; k++) if (project(P.pts, S0[k][0], S0[k][1]).d <= R) c0 = k;
      if (c0 < 0) continue;
      const lo = Math.max(0, c0 - M), hi = Math.min(S0.length, c0 + 2 * M + 1);
      const S = S0.slice(lo, hi), H = H0.slice(lo, hi), I = I0.slice(lo, hi), n = S.length;
      if (n < 3) continue;
      // The chain station beside the fill's deepest station: within reach, over the fill (not past its ends), parallel.
      let k0 = -1, kd = Infinity;
      for (let k = 1; k < n - 1; k++) {
        const q = project(P.pts, S[k][0], S[k][1]);
        if (q.d > R || q.d <= P.half || q.s <= 0 || q.s >= P.pts.length - 1) continue;
        const j = Math.min(P.pts.length - 2, Math.floor(q.s)), ex = P.pts[j + 1][0] - P.pts[j][0], ey = P.pts[j + 1][1] - P.pts[j][1];
        const fx = S[k + 1][0] - S[k - 1][0], fy = S[k + 1][1] - S[k - 1][1];
        if (Math.abs(ex * fx + ey * fy) < cos * Math.hypot(ex, ey) * Math.hypot(fx, fy)) continue;
        if (Math.abs(q.s - low) < kd) { kd = Math.abs(q.s - low); k0 = k; }
      }
      // Not beside its deepest station: a footway crossing the street, meeting it or running off before the culvert.
      if (k0 < 0 || kd > 3 / DIP_STEP_M) { stats.footSkipped.across++; continue; }
      const r = S.map(p => relief(p[0], p[1]));
      const pre = new Float64Array(n), suf = new Float64Array(n);
      for (let i = 0; i < n; i++) pre[i] = Math.max(i ? pre[i - 1] : -Infinity, r[i]);
      for (let i = n - 1; i >= 0; i--) suf[i] = Math.max(i < n - 1 ? suf[i + 1] : -Infinity, r[i]);
      const sunk = (i: number) => Math.min(pre[i], suf[i]) - r[i] > 0.02;
      if (!sunk(k0)) { stats.footSkipped.level++; continue; }
      let a = k0, b = k0;
      while (a > 0 && sunk(a)) a--;
      while (b < n - 1 && sunk(b)) b++;
      if (sunk(a) || sunk(b)) { stats.footSkipped.long++; continue; }
      const id = `${I[a]}:${Math.round(S[a][0] * 10)}:${Math.round(S[a][1] * 10)}`;
      if (seen.has(id)) continue;
      seen.add(id);
      let depth = 0;
      for (let k = a + 1; k < b; k++) depth = Math.max(depth, r[a] + (r[b] - r[a]) * (k - a) / (b - a) - r[k]);
      if (depth < DIP_MIN_M) { stats.footSkipped.level++; continue; }
      const len = (b - a) * DIP_STEP_M, ways = [...new Set(I.slice(a, b + 1))];
      const skip = (why: keyof DipStats['footSkipped']) => { stats.footSkipped[why]++; };
      if (ways.some(id => descends(tags.get(id) ?? {}))) { skip('descends'); continue; }
      if (len > (P.pts.length - 1) * DIP_STEP_M + 2 * R) { skip('long'); continue; }
      if (depth > P.depth + DIP_FOOT_EXTRA_DEPTH_M) { skip('deep'); continue; }
      if (Math.abs(r[b] - r[a]) > DIP_RIM_GRADE * len + DIP_MIN_M) { skip('slope'); continue; }
      let under = false;
      for (const br of bridges) for (let q = 0; q + 1 < br.length && !under; q++) for (let k = a; k < b && !under; k++) if (cross(S[k], S[k + 1], br[q], br[q + 1])) under = true;
      if (under) { skip('underpass'); continue; }
      let hw = 0; for (let k = a; k <= b; k++) hw = Math.max(hw, H[k]);
      const pts = S.slice(a, b + 1), z = pts.map((_, k) => r[a] + (r[b] - r[a]) * k / (b - a));
      fills.push(shapeFill(id, pts, z, hw, depth, ways, true, wet, P.id));
      stats.footways++;
      // The verge between the two full fills, at their mean level, where they are near and both run.
      const mid: Vec2[] = [], mz: number[] = [], tilt: number[] = [], tiltW: number[] = [], foot: Vec2[] = [];
      let gap = 0;
      for (let k = 0; k < pts.length; k++) {
        const q = project(P.pts, pts[k][0], pts[k][1]);
        if (q.s <= 0 || q.s >= P.pts.length - 1) continue;
        const j = Math.min(P.pts.length - 2, Math.floor(q.s)), t = q.s - j, A = P.pts[j], B = P.pts[j + 1];
        const fx = A[0] + (B[0] - A[0]) * t, fy = A[1] + (B[1] - A[1]) * t, pz = P.z[j] + (P.z[j + 1] - P.z[j]) * t;
        const g = q.d - P.half - (hw + DIP_PAD_M);
        if (g <= 0 || g > DIP_FOOT_GAP_MAX_M) continue;
        gap = Math.max(gap, g);
        const near = P.half / q.d, far = 1 - (hw + DIP_PAD_M) / q.d, m = (near + far) / 2;
        mid.push([fx + (pts[k][0] - fx) * m, fy + (pts[k][1] - fy) * m]); mz.push((z[k] + pz) / 2);
        tilt.push((z[k] - pz) / 2); tiltW.push(g / 2); foot.push(pts[k]);
      }
      // Rising from the fill's full edge to the footway's: signed by the footway's side of the verge's own direction.
      for (let k = 0; k < mid.length; k++) {
        const A = mid[Math.max(0, k - 1)], B = mid[Math.min(mid.length - 1, k + 1)];
        tilt[k] *= (B[0] - A[0]) * (foot[k][1] - mid[k][1]) - (B[1] - A[1]) * (foot[k][0] - mid[k][0]) >= 0 ? 1 : -1;
      }
      // Full across the gap (the edges meet the two fills' full widths), falling from one level to the other.
      if (mid.length >= 2) fills.push({ ...shapeFill(`${id}:verge`, mid, mz, gap / 2 - DIP_PAD_M, 0, [], true, wet, P.id), tilt, tiltW });
    }
  }
}

const pkey = (p: Vec2) => `${Math.round(p[0] * 10)}:${Math.round(p[1] * 10)}`;
/** Largest turn where two street ways join into one profile. */
export const DIP_CHAIN_TURN_DEG = 35;

/**
 * Street ways (DIP_HIGHWAYS, not bridges or tunnels) joined end to end where one runs straight on from the other within
 * DIP_CHAIN_TURN_DEG, each way in one chain, in id order: a dip at the node two ways share is one dip (the Lelylaan
 * cycle path's culvert lies at the node between OSM 122528707 and 37115622).
 */
export function dipChains(ways: readonly DipWay[]): DipWay[][] {
  const list = ways.filter(w => DIP_HIGHWAYS.has(w.tags.highway) && !isBridge(w.tags) && !isTunnel(w.tags) && !below(w.tags) && w.points.length >= 2).sort((a, b) => a.id - b.id);
  const ends = new Map<string, DipWay[]>();
  for (const w of list) for (const p of [w.points[0], w.points[w.points.length - 1]]) (ends.get(pkey(p)) ?? ends.set(pkey(p), []).get(pkey(p))!).push(w);
  const used = new Set<number>(), cos = Math.cos(DIP_CHAIN_TURN_DEG * Math.PI / 180), out: DipWay[][] = [];
  const unit = (a: Vec2, b: Vec2): Vec2 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const next = (p: Vec2, dir: Vec2): DipWay | null => {
    let best: DipWay | null = null, bestC = cos;
    for (const o of ends.get(pkey(p)) ?? []) {
      if (used.has(o.id)) continue;
      const pts = pkey(o.points[0]) === pkey(p) ? o.points : [...o.points].reverse(), d = unit(pts[0], pts[1]), c = d[0] * dir[0] + d[1] * dir[1];
      if (c >= bestC) { bestC = c; best = o; }
    }
    return best;
  };
  const from = (w: DipWay, p: Vec2): DipWay => (pkey(w.points[0]) === pkey(p) ? w : { ...w, points: [...w.points].reverse() });
  for (const w of list) {
    if (used.has(w.id)) continue;
    used.add(w.id);
    const chain = [w];
    for (;;) { const l = chain[chain.length - 1], m = l.points.length, o = next(l.points[m - 1], unit(l.points[m - 2], l.points[m - 1])); if (!o) break; used.add(o.id); chain.push(from(o, l.points[m - 1])); }
    for (;;) { const f = chain[0], o = next(f.points[0], unit(f.points[1], f.points[0])); if (!o) break; used.add(o.id); const r = from(o, f.points[0]); chain.unshift({ ...r, points: [...r.points].reverse() }); }
    out.push(chain);
  }
  return out;
}

const smooth01 = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** The fill's level at (x, y) blended toward `r` (the relief there), or NaN off the fill. */
export function fillAt(f: Fill, x: number, y: number, r: number): number {
  if (x < f.bbox[0] || x > f.bbox[2] || y < f.bbox[1] || y > f.bbox[3]) return NaN;
  if (f.wet && f.wetW && f.wet[Math.floor((y - f.bbox[1]) / DIP_WET_RES_M) * f.wetW + Math.floor((x - f.bbox[0]) / DIP_WET_RES_M)]) return NaN;
  let best = Infinity, z = NaN, endW = 1;
  const n = f.pts.length;
  for (let i = 0; i + 1 < n; i++) {
    const a = f.pts[i], b = f.pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1;
    const t = ((x - a[0]) * dx + (y - a[1]) * dy) / L, tc = Math.max(0, Math.min(1, t));
    const d = Math.hypot(x - a[0] - tc * dx, y - a[1] - tc * dy);
    if (d < best) {
      best = d; z = f.z[i] + (f.z[i + 1] - f.z[i]) * tc;
      if (f.tilt && f.tiltW) {
        const tw = f.tiltW[i] + (f.tiltW[i + 1] - f.tiltW[i]) * tc, u = Math.min(1, d / (tw || 1)) * (dx * (y - a[1]) - dy * (x - a[0]) >= 0 ? 1 : -1);
        z += (f.tilt[i] + (f.tilt[i + 1] - f.tilt[i]) * tc) * u;
      }
      // Past the fill's first or last station the level falls back to the relief (the rims are on it already).
      const over = (i === 0 && t < 0 ? -t : i === n - 2 && t > 1 ? t - 1 : 0) * Math.sqrt(L);
      endW = 1 - smooth01(over / DIP_BLEND_M);
    }
  }
  const w = (1 - smooth01((best - f.half) / DIP_BLEND_M)) * endW;
  return w <= 0 ? NaN : r + w * (z - r);
}

/**
 * street-dips-v1 (scripts/own-ground/stage-street-dips.ts): the fills planned offline, one file per cell holding the
 * fills whose first station lies in it, so no store plans at runtime (round 4: planning cost a worker cell ~110 ms and
 * ran on the main thread too). `cells.json` lists the cells with any.
 */
export const STREET_DIPS_EXTRACT = 'street-dips-v1';
export interface DipCellsManifest { version: 1; source: string; cells: string[] }
/** A fill as stored: coordinates at 1 cm, levels at 1 mm, the water mask run-length coded (zeros first). */
export interface StoredFill { id: string; pts: number[]; z: number[]; half: number; bbox: [number, number, number, number]; depth: number; ways: number[]; culvert: boolean; of?: string; tilt?: number[]; tiltW?: number[]; wet?: { w: number; runs: number[] } }
export interface DipCellFile { version: 1; fills: StoredFill[] }

const r2 = (v: number) => Math.round(v * 100) / 100, r3 = (v: number) => Math.round(v * 1000) / 1000;
export function storeFill(f: Fill): StoredFill {
  let wet: StoredFill['wet'];
  if (f.wet && f.wetW) {
    const runs: number[] = [];
    let cur = 0, n = 0;
    for (const v of f.wet) { if (v === cur) n++; else { runs.push(n); cur = v; n = 1; } }
    runs.push(n);
    wet = { w: f.wetW, runs };
  }
  return { id: f.id, pts: f.pts.flatMap(p => [r2(p[0]), r2(p[1])]), z: f.z.map(r3), half: r3(f.half), bbox: f.bbox.map(r2) as StoredFill['bbox'], depth: r3(f.depth), ways: f.ways, culvert: f.culvert, ...(f.of ? { of: f.of } : {}), ...(f.tilt && f.tiltW ? { tilt: f.tilt.map(r3), tiltW: f.tiltW.map(r3) } : {}), ...(wet ? { wet } : {}) };
}
export function loadFill(s: StoredFill): Fill {
  const pts: Vec2[] = [];
  for (let i = 0; i + 1 < s.pts.length; i += 2) pts.push([s.pts[i], s.pts[i + 1]]);
  let wet: Uint8Array | undefined;
  if (s.wet) {
    wet = new Uint8Array(s.wet.runs.reduce((a, b) => a + b, 0));
    let at = 0;
    s.wet.runs.forEach((n, k) => { if (k % 2) wet!.fill(1, at, at + n); at += n; });
  }
  return { id: s.id, pts, z: s.z, half: s.half, bbox: s.bbox, depth: s.depth, ways: s.ways, culvert: s.culvert, ...(s.of ? { of: s.of } : {}), ...(s.tilt && s.tiltW ? { tilt: s.tilt, tiltW: s.tiltW } : {}), ...(wet ? { wet, wetW: s.wet!.w } : {}) };
}
