// T-junction seal (lane viaduct-draw 2026-12-17, David's ride at the Jan van Galenstraat: "still lots of weirdness at the
// edges", pale scratch lines along the deck sides). The park, garden, open-ground and area fills drape polygon by polygon
// (parks.ts drapeBisect: longest-edge bisection, each polygon on its own test), so where the registered decks' tapered
// floor caps bend the relief steeply beside an abutment one polygon splits its border at a midpoint (a vertex on the
// relief) while its neighbour draws the same border straight: the sliver between shows the clear colour through the
// ground. groundAudit.ts tJunctions counts them: 251 within 10 m of the Jan van Galenstraat ring-rail record's rings
// with the registered decks against 197 without, and the >= 5 cm ones 15 against 6 (garden 85 against 43).
//
// The seal, per layer after the build: every boundary edge (one triangle) with a vertex of the same layer lying on its
// interior (within SEAL_ON_EDGE_M) takes that vertex: its triangle is fanned from the opposite corner through the points
// (several edges with points: from a centroid on the triangle's plane). Both sides then share every vertex position.
// Pure: positions, uvs and colours of a MeshArrays in, a new MeshArrays out (the input untouched).

import type { MeshArrays } from './drape.js';

/** A vertex this close to a boundary edge's line lies on it, metres (groundAudit.ts AUDIT.tJoinM). */
export const SEAL_ON_EDGE_M = 0.03;
/**
 * A T-vertex moves at most this to its edge, metres: the cracks are centimetres (Jan van Galenstraat band, worst 0.12);
 * a larger gap is a step the drape meant (a kerb, a deck wall), and snapping it poked one layer through another
 * (Carrascoplein +8 m2 poke).
 */
export const SEAL_MAX_DZ_M = 0.15;
/** Points this close to an edge's ends (as a share of its length) are its ends. */
const END_T = 0.01;

export interface SealStats { edges: number; points: number }

/**
 * The seal by snapping (the default): each T-vertex (every vertex of the layer at that position) takes the height of the
 * boundary edge it lies on, so the edge and the vertex meet with no new triangles. The fan (`sealTJunctions` with `fan`)
 * closed the cracks too but its thin fan triangles counted as torn slivers in check:viaducts' edge faults (+8 % at the
 * Plesmanlaan); a snapped vertex moves at most the crack's height (groundAudit tJunctions: under 0.12 m at the Jan van
 * Galenstraat).
 */
export function sealTJunctions(m: MeshArrays, stats?: SealStats, fan = false): MeshArrays {
  if (fan) return fanSeal(m, stats);
  const P = m.positions, ix = m.indices, nv = P.length / 3;
  if (ix.length < 6) return m;
  const { canon, rep, count, ekey, onEdge } = topology(m);
  const z = new Map<number, number>();
  for (let t = 0; t < ix.length; t += 3) for (let e = 0; e < 3; e++) {
    const u = ix[t + e], v = ix[t + (e + 1) % 3], a = canon[u], b = canon[v];
    if (a === b || count.get(ekey(a, b)) !== 1) continue;
    const pts = onEdge(a, b);
    if (!pts.length) continue;
    if (stats) { stats.edges++; stats.points += pts.length; }
    for (const p of pts) {
      if (z.has(p.r)) continue;
      const q = P[u * 3 + 2] + (P[v * 3 + 2] - P[u * 3 + 2]) * p.t;
      if (Math.abs(q - P[rep[p.r] * 3 + 2]) <= SEAL_MAX_DZ_M) z.set(p.r, q);
    }
  }
  if (!z.size) return m;
  const positions = P.slice();
  for (let v = 0; v < nv; v++) { const q = z.get(canon[v]); if (q !== undefined) positions[v * 3 + 2] = q; }
  void rep;
  return { ...m, positions };
}

/** The layer's canonical vertices (1 cm), boundary edges and the points lying on an edge. */
function topology(m: MeshArrays) {
  const P = m.positions, ix = m.indices, nv = P.length / 3;
  const Q = 100, ids = new Map<string, number>(), rep: number[] = [], canon = new Int32Array(nv);
  for (let v = 0; v < nv; v++) {
    const k = `${Math.round(P[v * 3] * Q)},${Math.round(P[v * 3 + 1] * Q)}`;
    let r = ids.get(k);
    if (r === undefined) { r = rep.length; ids.set(k, r); rep.push(v); }
    canon[v] = r;
  }
  const M = rep.length + 1, ekey = (a: number, b: number) => (a < b ? a * M + b : b * M + a);
  const count = new Map<number, number>();
  for (let t = 0; t < ix.length; t += 3) for (let e = 0; e < 3; e++) { const a = canon[ix[t + e]], b = canon[ix[t + (e + 1) % 3]]; if (a !== b) { const k = ekey(a, b); count.set(k, (count.get(k) ?? 0) + 1); } }
  const B = 4, grid = new Map<string, number[]>();
  for (let r = 0; r < rep.length; r++) { const v = rep[r], k = `${Math.floor(P[v * 3] / B)},${Math.floor(P[v * 3 + 1] / B)}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push(r); }
  const onEdge = (a: number, b: number): { r: number; t: number }[] => {
    const va = rep[a], vb = rep[b], ax = P[va * 3], ay = P[va * 3 + 1], bx = P[vb * 3], by = P[vb * 3 + 1], dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
    if (len < 0.1) return [];
    const out: { r: number; t: number }[] = [];
    for (let gx = Math.floor((Math.min(ax, bx) - SEAL_ON_EDGE_M) / B); gx <= Math.floor((Math.max(ax, bx) + SEAL_ON_EDGE_M) / B); gx++)
      for (let gy = Math.floor((Math.min(ay, by) - SEAL_ON_EDGE_M) / B); gy <= Math.floor((Math.max(ay, by) + SEAL_ON_EDGE_M) / B); gy++) {
        for (const r of grid.get(`${gx},${gy}`) ?? []) {
          if (r === a || r === b) continue;
          const w = rep[r], t = ((P[w * 3] - ax) * dx + (P[w * 3 + 1] - ay) * dy) / (len * len);
          if (t <= END_T || t >= 1 - END_T) continue;
          if (Math.abs((P[w * 3] - ax) * dy - (P[w * 3 + 1] - ay) * dx) / len > SEAL_ON_EDGE_M) continue;
          out.push({ r, t });
        }
      }
    return out.sort((p, q) => p.t - q.t);
  };
  return { canon, rep, count, ekey, onEdge };
}

function fanSeal(m: MeshArrays, stats?: SealStats): MeshArrays {
  const P = m.positions, ix = m.indices, nv = P.length / 3;
  if (ix.length < 6) return m;
  // Vertices at one position (1 cm) are one.
  const Q = 100, ids = new Map<string, number>(), rep: number[] = [], canon = new Int32Array(nv);
  for (let v = 0; v < nv; v++) {
    const k = `${Math.round(P[v * 3] * Q)},${Math.round(P[v * 3 + 1] * Q)}`;
    let r = ids.get(k);
    if (r === undefined) { r = rep.length; ids.set(k, r); rep.push(v); }
    canon[v] = r;
  }
  const M = rep.length + 1, ekey = (a: number, b: number) => (a < b ? a * M + b : b * M + a);
  const count = new Map<number, number>();
  for (let t = 0; t < ix.length; t += 3) for (let e = 0; e < 3; e++) { const a = canon[ix[t + e]], b = canon[ix[t + (e + 1) % 3]]; if (a !== b) { const k = ekey(a, b); count.set(k, (count.get(k) ?? 0) + 1); } }
  // The canonical vertices in 4 m buckets.
  const B = 4, grid = new Map<string, number[]>();
  for (let r = 0; r < rep.length; r++) { const v = rep[r], k = `${Math.floor(P[v * 3] / B)},${Math.floor(P[v * 3 + 1] / B)}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push(r); }
  /** The canonical vertices on the edge's interior, by t along a → b. */
  const onEdge = (a: number, b: number): { r: number; t: number }[] => {
    const va = rep[a], vb = rep[b], ax = P[va * 3], ay = P[va * 3 + 1], bx = P[vb * 3], by = P[vb * 3 + 1], dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
    if (len < 0.1) return [];
    const out: { r: number; t: number }[] = [];
    for (let gx = Math.floor((Math.min(ax, bx) - SEAL_ON_EDGE_M) / B); gx <= Math.floor((Math.max(ax, bx) + SEAL_ON_EDGE_M) / B); gx++)
      for (let gy = Math.floor((Math.min(ay, by) - SEAL_ON_EDGE_M) / B); gy <= Math.floor((Math.max(ay, by) + SEAL_ON_EDGE_M) / B); gy++) {
        for (const r of grid.get(`${gx},${gy}`) ?? []) {
          if (r === a || r === b) continue;
          const w = rep[r], t = ((P[w * 3] - ax) * dx + (P[w * 3 + 1] - ay) * dy) / (len * len);
          if (t <= END_T || t >= 1 - END_T) continue;
          if (Math.abs((P[w * 3] - ax) * dy - (P[w * 3 + 1] - ay) * dx) / len > SEAL_ON_EDGE_M) continue;
          out.push({ r, t });
        }
      }
    return out.sort((p, q) => p.t - q.t);
  };
  const out: MeshArrays = { positions: P.slice(), uvs: m.uvs.slice(), indices: [], ...(m.colors ? { colors: m.colors.slice() } : {}) };
  /** A new vertex: the point's position, uv and colour interpolated along the triangle's edge (u → v at t). */
  const add = (x: number, y: number, z: number, u: number, v: number, t: number): number => {
    const i = out.positions.length / 3;
    out.positions.push(x, y, z);
    out.uvs.push(m.uvs[u * 2] + (m.uvs[v * 2] - m.uvs[u * 2]) * t, m.uvs[u * 2 + 1] + (m.uvs[v * 2 + 1] - m.uvs[u * 2 + 1]) * t);
    if (out.colors && m.colors) for (let c = 0; c < 3; c++) out.colors.push(m.colors[u * 3 + c] + (m.colors[v * 3 + c] - m.colors[u * 3 + c]) * t);
    return i;
  };
  for (let t = 0; t < ix.length; t += 3) {
    const tri = [ix[t], ix[t + 1], ix[t + 2]];
    // Per edge (k → k+1), the points on it when it is a boundary edge.
    const pts: number[][] = [[], [], []];
    let any = 0;
    for (let e = 0; e < 3; e++) {
      const u = tri[e], v = tri[(e + 1) % 3], a = canon[u], b = canon[v];
      if (a === b || count.get(ekey(a, b)) !== 1) continue;
      for (const p of onEdge(a, b)) { const w = rep[p.r]; pts[e].push(add(P[w * 3], P[w * 3 + 1], P[w * 3 + 2], u, v, p.t)); }
      if (pts[e].length) { any++; if (stats) { stats.edges++; stats.points += pts[e].length; } }
    }
    if (!any) { out.indices.push(tri[0], tri[1], tri[2]); continue; }
    // The triangle's outline with the points, in its own winding.
    const ring: number[] = [];
    for (let e = 0; e < 3; e++) ring.push(tri[e], ...pts[e]);
    if (any === 1) {
      // Fan from the corner opposite the edge with points.
      const e = pts.findIndex(q => q.length), apex = tri[(e + 2) % 3], start = ring.indexOf(tri[(e + 2) % 3]);
      const seq = ring.slice(start).concat(ring.slice(0, start));
      for (let k = 1; k + 1 < seq.length; k++) out.indices.push(apex, seq[k], seq[k + 1]);
    } else {
      // From a centroid on the triangle's plane.
      const [a, b, c] = tri, cx = (P[a * 3] + P[b * 3] + P[c * 3]) / 3, cy = (P[a * 3 + 1] + P[b * 3 + 1] + P[c * 3 + 1]) / 3, cz = (P[a * 3 + 2] + P[b * 3 + 2] + P[c * 3 + 2]) / 3;
      const mid = add(cx, cy, cz, a, b, 0.5);
      // Its uv: the mean of the corners'.
      out.uvs[mid * 2] = (m.uvs[a * 2] + m.uvs[b * 2] + m.uvs[c * 2]) / 3; out.uvs[mid * 2 + 1] = (m.uvs[a * 2 + 1] + m.uvs[b * 2 + 1] + m.uvs[c * 2 + 1]) / 3;
      if (out.colors && m.colors) for (let k = 0; k < 3; k++) out.colors[mid * 3 + k] = (m.colors[a * 3 + k] + m.colors[b * 3 + k] + m.colors[c * 3 + k]) / 3;
      for (let k = 0; k < ring.length; k++) out.indices.push(mid, ring[k], ring[(k + 1) % ring.length]);
    }
  }
  return out;
}
