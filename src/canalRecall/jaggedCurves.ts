// Rounded corners the register files as a jagged chain (pure).
//
// BAG draws some round corner towers and bow fronts as short edges that zigzag (0.1 to 1.4 m, joints turning -58, -39, 0,
// +15 degrees ...). Every joint past RUN_TURN_DEG ends the wall run (threeBuildingMesh wallRuns) and a chain that turns
// both ways is no curve to curvedFacets, so each piece is too narrow for a window and the round corner drew as a blank
// drum (feedback ef179f82, Jan van Galenstraat, pand 0363100012070659). Here such a chain is replaced by the arc it
// approximates, in facets that turn less than the run limit: the walls, the roof and the baked shell all read the same
// ring, and the existing curve rule keeps the run's windows across it.

type P = readonly [number, number];

/** An edge of a jagged chain is shorter than this. */
export const JAG_EDGE_M = 1.5;
/** At least this many edges, one of them under JAG_SHORT_M, over at least JAG_MIN_LENGTH_M. */
export const JAG_MIN_EDGES = 5;
export const JAG_SHORT_M = 0.6;
export const JAG_MIN_LENGTH_M = 3;
/** The arc turns at least this much in all, on a radius within these. */
export const JAG_MIN_TURN_DEG = 45;
export const JAG_RADIUS_M: readonly [number, number] = [1.2, 25];
/** No vertex of the chain lies further than this from the arc: the outline moves by no more. */
export const JAG_MAX_OFF_M = 0.45;
/** ... nor further than this share of the radius: a canted bay or a notched corner of a metre or two is no arc. */
export const JAG_MAX_OFF_SHARE = 0.14;
/** One joint of the chain turns at least this much: gentler ones never break the wall run (threeBuildingMesh RUN_TURN_DEG). */
export const JAG_BREAK_DEG = 25;
/** Turn per facet: under RUN_TURN_DEG (25), so the arc is one wall run with its neighbours. */
export const JAG_FACET_TURN_DEG = 15;

const DEG = 180 / Math.PI;

/** Least-squares circle (Kasa) through the points; null when they are collinear. */
export function fitCircle(pts: readonly P[]): { x: number; y: number; r: number } | null {
  const n = pts.length, mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n;
  let uu = 0, vv = 0, uv = 0, uz = 0, vz = 0, zz = 0;
  for (const p of pts) { const u = p[0] - mx, v = p[1] - my, z = u * u + v * v; uu += u * u; vv += v * v; uv += u * v; uz += u * z; vz += v * z; zz += z; }
  const det = uu * vv - uv * uv;
  if (Math.abs(det) < 1e-6) return null;
  const a = (uz * vv - vz * uv) / det / 2, b = (vz * uu - uz * uv) / det / 2;
  return { x: mx + a, y: my + b, r: Math.sqrt(a * a + b * b + zz / n) };
}

/** The arc in place of chain `pts` (its two ends stay where they are), or null when the chain is no jagged curve. */
export function arcForChain(pts: readonly P[]): P[] | null {
  if (pts.length - 1 < JAG_MIN_EDGES) return null;
  let length = 0, short = false, left = false, right = false, breaks = false;
  for (let i = 0; i + 1 < pts.length; i++) {
    const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], len = Math.hypot(dx, dy);
    length += len; short ||= len < JAG_SHORT_M;
    if (i + 2 < pts.length) {
      const ex = pts[i + 2][0] - pts[i + 1][0], ey = pts[i + 2][1] - pts[i + 1][1], turn = Math.atan2(dx * ey - dy * ex, dx * ex + dy * ey) * DEG;
      if (turn > 5) left = true; else if (turn < -5) right = true;
      breaks ||= Math.abs(turn) >= JAG_BREAK_DEG;
    }
  }
  // Turning one way only is a clean polygon of a curve: curvedFacets reads that already.
  if (!short || !left || !right || !breaks || length < JAG_MIN_LENGTH_M) return null;
  const c = fitCircle(pts);
  if (!c || c.r < JAG_RADIUS_M[0] || c.r > JAG_RADIUS_M[1]) return null;
  if (pts.some(p => Math.abs(Math.hypot(p[0] - c.x, p[1] - c.y) - c.r) > Math.min(JAG_MAX_OFF_M, c.r * JAG_MAX_OFF_SHARE))) return null;
  const angle = (p: P) => Math.atan2(p[1] - c.y, p[0] - c.x);
  // The swept angle, summed along the chain so an arc past half a circle keeps its way round.
  let sweep = 0, back = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    let d = angle(pts[i + 1]) - angle(pts[i]);
    if (d > Math.PI) d -= 2 * Math.PI; else if (d < -Math.PI) d += 2 * Math.PI;
    sweep += d; back += Math.abs(d);
  }
  if (Math.abs(sweep) * DEG < JAG_MIN_TURN_DEG || Math.abs(sweep) < back * 0.8) return null;
  const n = Math.max(3, Math.ceil(Math.abs(sweep) * DEG / JAG_FACET_TURN_DEG)), a0 = angle(pts[0]);
  const r0 = Math.hypot(pts[0][0] - c.x, pts[0][1] - c.y), r1 = Math.hypot(pts[pts.length - 1][0] - c.x, pts[pts.length - 1][1] - c.y);
  const out: P[] = [pts[0]];
  for (let k = 1; k < n; k++) { const t = k / n, r = r0 + (r1 - r0) * t; out.push([c.x + Math.cos(a0 + sweep * t) * r, c.y + Math.sin(a0 + sweep * t) * r]); }
  out.push(pts[pts.length - 1]);
  return out;
}

const side = (a: P, b: P, c: P) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
/** Whether two edges of a closed ring cross (touching at a vertex is no crossing). */
export function ringCrossesItself(ring: readonly P[]): boolean {
  for (let i = 0; i + 1 < ring.length; i++) for (let j = i + 2; j + 1 < ring.length; j++) {
    const a = ring[i], b = ring[i + 1], c = ring[j], d = ring[j + 1];
    if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return true;
  }
  return false;
}

/**
 * A closed ring (first point repeated or not) in metres with its jagged curves as arcs; the same array when it has none.
 * `held` says a vertex may not move (a neighbour stands on it): moving it would open a gap in the party wall. A ring
 * whose arcs would make it cross itself stays as filed.
 */
export function smoothJaggedRing(ring: readonly P[], held?: (p: P) => boolean): readonly P[] {
  const closed = ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1];
  const pts = closed ? ring.slice(0, -1) : [...ring], n = pts.length;
  if (n < JAG_MIN_EDGES + 2) return ring;
  const len = pts.map((p, i) => Math.hypot(pts[(i + 1) % n][0] - p[0], pts[(i + 1) % n][1] - p[1]));
  const start = len.findIndex(l => l >= JAG_EDGE_M);
  if (start < 0) return ring; // short edges all the way round: a kiosk or a shed, not a corner
  const out: P[] = []; let changed = false;
  for (let k = 0; k < n;) {
    const i = (start + 1 + k) % n;
    let m = 0;
    while (k + m < n && len[(i + m) % n] < JAG_EDGE_M) m++;
    if (!m) { out.push(pts[i]); k++; continue; }
    const chain = Array.from({ length: m + 1 }, (_, j) => pts[(i + j) % n]);
    // The longest part of the chain that is an arc: a square return at either end stays as filed.
    let best: { a: number; b: number; arc: P[] } | null = null;
    for (let size = m; size >= JAG_MIN_EDGES && !best; size--) for (let a = 0; a + size <= m && !best; a++) {
      const arc = arcForChain(chain.slice(a, a + size + 1));
      if (arc && !(held && chain.slice(a + 1, a + size).some(held))) best = { a, b: a + size, arc };
    }
    if (best) { out.push(...chain.slice(0, best.a), ...best.arc.slice(0, -1), ...chain.slice(best.b, m)); changed = true; } else out.push(...chain.slice(0, m));
    k += m;
  }
  if (!changed) return ring;
  const loop = [...out, out[0]];
  if (ringCrossesItself(loop)) return ring;
  return closed ? loop : out;
}

const M_PER_DEG_LAT = 111_320;

/** The same over a pand's polygons in degrees: outer rings only, points the arc does not replace kept exactly (party walls match by vertex). */
export function smoothJaggedPolygons(polygons: number[][][][], neighbours: () => readonly number[][][][][] = () => []): number[][][][] {
  let changed = false;
  const out = polygons.map(polygon => {
    const ring = polygon[0];
    if (!ring || ring.length < JAG_MIN_EDGES + 2) return polygon;
    const [lng0, lat0] = ring[0], kx = M_PER_DEG_LAT * Math.cos(lat0 * Math.PI / 180), source = new Map<P, number[]>();
    const toMetres = (p: number[]): P => [(p[0] - lng0) * kx, (p[1] - lat0) * M_PER_DEG_LAT];
    const metres = ring.map(p => { const m = toMetres(p); source.set(m, p); return m; });
    // Only a ring with a jagged curve pays for its neighbours.
    if (smoothJaggedRing(metres) === metres) return polygon;
    const smooth = smoothJaggedRing(metres, nearOutlines(neighbours().flatMap(n => n.flatMap(poly => poly.map(r => r.map(toMetres))))));
    if (smooth === metres) return polygon;
    changed = true;
    return [smooth.map(m => source.get(m) ?? [lng0 + m[0] / kx, lat0 + m[1] / M_PER_DEG_LAT]), ...polygon.slice(1)];
  });
  return changed ? out : polygons;
}

/** Whether a point lies within JAG_MAX_OFF_M, the most an arc moves the outline, of any of these rings. */
function nearOutlines(rings: readonly (readonly P[])[]): (p: P) => boolean {
  return p => rings.some(ring => {
    for (let i = 0; i + 1 < ring.length; i++) {
      const [x, y] = ring[i], dx = ring[i + 1][0] - x, dy = ring[i + 1][1] - y, l2 = dx * dx + dy * dy;
      const t = l2 ? Math.max(0, Math.min(1, ((p[0] - x) * dx + (p[1] - y) * dy) / l2)) : 0;
      if (Math.hypot(p[0] - x - dx * t, p[1] - y - dy * t) < JAG_MAX_OFF_M) return true;
    }
    return false;
  });
}
