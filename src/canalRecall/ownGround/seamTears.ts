// Seam tears (lane ground-tears-20261218, David's feedback 0497d907 at the Vossiusstraat by the Vondelpark: "so many little
// tears in the ground"). Every ground polygon is drawn on its own: the green and bare fills drape on the relief
// (parks.ts drapeBisect), the road surfaces lie at street height. Where two pieces meet at different heights along a
// shared border, nothing stands between them: a vertical slit opens and the sky colour shows through it, a pale sliver
// or wedge along the seam. Two kinds: a sidewalk at street height beside a lawn draped a few centimetres to 15 cm lower
// on the relief (the wedges along the Vondelpark's edge), and a border one neighbour splits at a midpoint on the relief
// while the other draws it straight (groundAudit.ts tJunctions, the same layer or not).
//
// The measure: every boundary edge of the ground surface layers (groundAudit.ts SURFACE_LAYERS) is compared with the
// boundary edges running the other way along it within SEAM_ON_EDGE_M (its neighbours across the seam, any surface
// layer). At its ends and at every neighbour vertex on it, the edge standing SEAM_MIN_DZ_M to SEAM_MAX_DZ_M over the
// neighbour, or half-way between two of those points, opens a slit under it: its area is the integral of that height
// difference along the edge. Each slit counts once, from its higher side. A seam with a face drawn along it (kerb, quay, deck body, furniture: SEAM_FACE_LAYERS) is
// closed.
//
// The fix (`skirtSeams`, default on, off: `?seamSkirts=0`): each such edge hangs a skirt, a vertical strip of its own
// material down to the neighbour (its deepest point plus SKIRT_OVERLAP_M), facing out of the piece. A level seam gets
// none, so the cell is unchanged there. Pure, Node or worker.

import type { MeshArrays } from './drape.js';
import type { GroundLayer } from './groundCell.js';
import { SURFACE_LAYERS } from './groundAudit.js';

/** A neighbour edge or vertex this close to an edge's line (plan) is on it, metres (groundAudit.ts AUDIT.tJoinM). */
export const SEAM_ON_EDGE_M = 0.03;
/** Height differences under this are no slit (groundAudit.ts AUDIT.tJoinDzM). */
export const SEAM_MIN_DZ_M = 0.005;
/** Steps over this are another class (a deck end, a quay), never skirted. */
export const SEAM_MAX_DZ_M = 0.3;
/** A skirt reaches this far under the neighbour's edge. 2 cm until 2026-12-23: a kerb strip's side then ended 1 to 3 cm over a
 * street that lies a little lower beside its edge, a thin line of sky along 2.5 km of kerb in one kilometre square. */
export const SKIRT_OVERLAP_M = 0.06;
/** Layers whose near-vertical triangles close a seam they stand on. */
export const SEAM_FACE_LAYERS: readonly GroundLayer[] = ['kerb', 'quay', 'deckBody', 'furniture', 'hedge'];
/** Edges longer than this are not measured (a cell is 1 km). */
const MAX_EDGE_M = 2000;
/** Pavement whose edge no neighbour meets: over a car park or a yard that runs on under it, the step had no side at all. */
export const FREE_EDGE_LAYERS: ReadonlySet<GroundLayer> = new Set<GroundLayer>(['paving', 'klinker', 'brick', 'asphalt', 'cycle', 'garden', 'park', 'lawn']);
/** The least step a free edge hangs a side over, and how far outside the edge the ground is read, metres. */
export const FREE_MIN_DZ_M = 0.04, FREE_PROBE_M = 0.06;
/** And the deepest: the side of a bridge's ramp stands up to a metre over the bank beside it (52.37536, 4.84768), where a seam's own limit left it open. groundCell.ts keeps the ones over SEAM_MAX_DZ_M on ramps only: elsewhere they hung as curtains in the opening under a bridge. */
export const FREE_MAX_DZ_M = 1.5;
/** A face this close (plan) to a seam point closes it. */
const FACE_NEAR_M = 0.06;
/** Vertical tolerance (m) for a face's z span to overlap a ground seam (rejects overhead viaduct walls metres above). */
const FACE_Z_PAD_M = 0.05;

export interface SeamEdge { layer: GroundLayer; /** Mesh vertex indices, u → v with the piece on the left. */ u: number; v: number; /** The triangle (index / 3) the edge belongs to. */ tri: number; /** Deepest slit under the edge, m. */ depth: number; m2: number; x: number; y: number }
export interface SeamTears {
  /** Slit area, m² (vertical). */
  m2: number;
  /** Edges with a slit. */
  edges: number;
  byLayer: Partial<Record<GroundLayer, number>>;
  list: SeamEdge[];
}

type Layers = Partial<Record<GroundLayer, { positions: ArrayLike<number>; indices: ArrayLike<number> } | undefined>>;

/** The layers measured and skirted: the ground surfaces and the kerb (its gutter and top strips are surfaces too: a gutter strip a few
 * centimetres over the road beside it showed as the pale slivers at the Vossiusstraat lamp-post slab). */
export const SEAM_LAYERS: readonly GroundLayer[] = [...SURFACE_LAYERS, 'kerb'];

export function seamTears(layers: Layers, surface: readonly GroundLayer[] = SEAM_LAYERS): SeamTears { return seamPasses(layers, surface).first; }

/**
 * The measure, with a second pass after `skirtSeams` hung skirts on some of its edges. `after(skirted, layers)` gives the
 * tears left on the edges that can have changed, as a whole new measure of `layers` (the skirted meshes) would list them:
 * a skirt has no area in plan, so it adds no border, and the edge it hangs from is no border any more; its faces close
 * seams (the kerb's). So only a neighbour of a skirted edge can gape anew; a tear the caller left unskirted is not listed.
 */
export function seamPasses(layers: Layers, surface: readonly GroundLayer[] = SEAM_LAYERS): { first: SeamTears; after(skirted: ReadonlySet<SeamEdge>, layers: Layers): SeamEdge[]; free(layers: Layers): SeamEdge[] } {
  const out: SeamTears = { m2: 0, edges: 0, byLayer: {}, list: [] };
  const Q = 100, B = 2;
  const gkey = (gx: number, gy: number) => (gx + 32768) * 65536 + (gy + 32768);
  interface E { layer: GroundLayer; u: number; v: number; tri: number; ax: number; ay: number; az: number; bx: number; by: number; bz: number; dx: number; dy: number; len: number }
  // Columns, not an object an edge: a near cell in town has some 400,000 of them, 140 MB as objects.
  const edges = new EdgeTable<E>(surface), egrid = new Map<number, number[]>();
  // Along the segment, not its bounding box (a long diagonal edge would claim (len / B)² buckets): samples B/4 apart,
  // each claiming the buckets within B/4.
  const bucketSeg = (grid: Map<number, number[]>, ax: number, ay: number, bx: number, by: number, i: number) => {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (B / 4))), pad = B / 4;
    let px0 = NaN, px1 = NaN, py0 = NaN, py1 = NaN;
    for (let s = 0; s <= n; s++) {
      const x = ax + ((bx - ax) * s) / n, y = ay + ((by - ay) * s) / n;
      const x0 = Math.floor((x - pad) / B), x1 = Math.floor((x + pad) / B), y0 = Math.floor((y - pad) / B), y1 = Math.floor((y + pad) / B);
      if (x0 === px0 && x1 === px1 && y0 === py0 && y1 === py1) continue; // the sample before claimed these
      px0 = x0; px1 = x1; py0 = y0; py1 = y1;
      for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) {
        const k = gkey(gx, gy), list = grid.get(k) ?? grid.set(k, []).get(k)!;
        if (list[list.length - 1] !== i) list.push(i);
      }
    }
  };
  /** Edges with a side hung under them already. */
  const closed = new Set<number>();
  for (const layer of surface) {
    const m = layers[layer]; if (!m) continue;
    const p = m.positions, ix = m.indices, nv = p.length / 3;
    const ids = new PairTable(nv), canon = new Int32Array(nv);
    let nIds = 0;
    for (let v = 0; v < nv; v++) { const s = ids.slot(Math.round(p[v * 3] * Q), Math.round(p[v * 3 + 1] * Q)); if (ids.val[s] < 0) ids.val[s] = nIds++; canon[v] = ids.val[s]; }
    const count = new PairTable(ix.length);
    // A side already hung under an edge (two vertical triangles) closes that edge, so it is not measured; but it stays a
    // border, and a sliver beside it goes on finding it across (Vossiusstraat, 2026-12-22: 0.17 m2 reported on a closed seam).
    const upright = (t: number) => { const i0 = ix[t] * 3, i1 = ix[t + 1] * 3, i2 = ix[t + 2] * 3; return Math.abs((p[i1] - p[i0]) * (p[i2 + 1] - p[i0 + 1]) - (p[i1 + 1] - p[i0 + 1]) * (p[i2] - p[i0])) < 1e-9; };
    for (let t = 0; t < ix.length; t += 3) if (!upright(t)) for (let e = 0; e < 3; e++) { const a = canon[ix[t + e]], b = canon[ix[t + (e + 1) % 3]]; if (a !== b) { const s = a < b ? count.slot(a, b) : count.slot(b, a); count.val[s] = count.val[s] < 0 ? 1 : count.val[s] + 1; } }
    const hung = new Set<number>();
    for (let t = 0; t < ix.length; t += 3) if (upright(t)) for (let e = 0; e < 3; e++) { const a = canon[ix[t + e]], b = canon[ix[t + (e + 1) % 3]]; if (a !== b) hung.add(a < b ? count.slot(a, b) : count.slot(b, a)); }
    for (let t = 0; t < ix.length; t += 3) {
      const i0 = ix[t], i1 = ix[t + 1], i2 = ix[t + 2];
      const ccw = (p[i1 * 3] - p[i0 * 3]) * (p[i2 * 3 + 1] - p[i0 * 3 + 1]) - (p[i1 * 3 + 1] - p[i0 * 3 + 1]) * (p[i2 * 3] - p[i0 * 3]);
      if (Math.abs(ccw) < 1e-9) continue;
      const tri = ccw > 0 ? [i0, i1, i2] : [i0, i2, i1];
      for (let e = 0; e < 3; e++) {
        const u = tri[e], v = tri[(e + 1) % 3], a = canon[u], b = canon[v], at = a < b ? count.slot(a, b) : count.slot(b, a);
        if (a === b || count.val[at] !== 1) continue;
        const ax = p[u * 3], ay = p[u * 3 + 1], bx = p[v * 3], by = p[v * 3 + 1], dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
        // Over MAX_EDGE_M (or not finite) is no ground piece's border but a sentinel or a whole-cell quad: not measured.
        if (len < 0.05 || !(len <= MAX_EDGE_M)) continue;
        const i = edges.length;
        if (hung.has(at)) closed.add(i);
        edges.push(layer, u, v, t / 3, ax, ay, p[u * 3 + 2], bx, by, p[v * 3 + 2], dx, dy, len);
        bucketSeg(egrid, ax, ay, bx, by, i);
      }
    }
  }
  // Faces already standing on seams: near-vertical triangles of the face layers, as plan segments with their [zMin, zMax] span.
  const faces: [number, number, number, number, number, number][] = [], fgrid = new Map<number, number[]>();
  const read: Partial<Record<GroundLayer, number>> = {};
  /** The face layers' triangles not read yet (a skirted mesh appends its skirts). */
  const addFaces = (layers: Layers) => { for (const layer of SEAM_FACE_LAYERS) {
    const m = layers[layer]; if (!m) continue;
    const p = m.positions, ix = m.indices, from = read[layer] ?? 0;
    read[layer] = ix.length;
    for (let t = from; t < ix.length; t += 3) {
      const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3;
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.hypot(nx, ny, nz);
      if (!(nl > 0) || Math.abs(nz) / nl > 0.5) continue;
      const xs = [p[a], p[b], p[c]], ys = [p[a + 1], p[b + 1], p[c + 1]];
      // The face's plan footprint: the farthest pair of its corners.
      let best = [0, 1], bd = -1;
      for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) { const d = (xs[i] - xs[j]) ** 2 + (ys[i] - ys[j]) ** 2; if (d > bd) { bd = d; best = [i, j]; } }
      if (!(bd <= MAX_EDGE_M * MAX_EDGE_M)) continue;
      const zMin = Math.min(p[a + 2], p[b + 2], p[c + 2]), zMax = Math.max(p[a + 2], p[b + 2], p[c + 2]);
      const f = faces.length;
      faces.push([xs[best[0]], ys[best[0]], xs[best[1]], ys[best[1]], zMin, zMax]);
      bucketSeg(fgrid, xs[best[0]], ys[best[0]], xs[best[1]], ys[best[1]], f);
    }
  } };
  addFaces(layers);
  const segDist = (x: number, y: number, ax: number, ay: number, bx: number, by: number) => { const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy; const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0; return Math.hypot(ax + dx * t - x, ay + dy * t - y); };
  const faced = (x: number, y: number, zLo: number, zHi: number) => {
    for (const f of fgrid.get(gkey(Math.floor(x / B), Math.floor(y / B))) ?? []) {
      const s = faces[f];
      if (s[4] <= zHi + FACE_Z_PAD_M && s[5] >= zLo - FACE_Z_PAD_M && segDist(x, y, s[0], s[1], s[2], s[3]) <= FACE_NEAR_M) return true;
    }
    return false;
  };
  // The edge measured and the one across it, read out of the columns into the same two objects each time.
  const self = edges.blank(), over = edges.blank();
  // The neighbour across at a point of edge i: the highest opposite-running boundary edge through it.
  const opp: number[] = [];
  const across = (x: number, y: number): number => {
    let z = NaN;
    for (const j of opp) {
      const F = edges.at(j, over);
      const t = ((x - F.ax) * F.dx + (y - F.ay) * F.dy) / (F.len * F.len);
      if (t < -SEAM_ON_EDGE_M / F.len || t > 1 + SEAM_ON_EDGE_M / F.len) continue;
      if (Math.abs((x - F.ax) * F.dy - (y - F.ay) * F.dx) / F.len > SEAM_ON_EDGE_M) continue;
      const tc = Math.max(0, Math.min(1, t)), zf = F.az + (F.bz - F.az) * tc;
      if (!(zf <= z)) z = zf;
    }
    return z;
  };
  const seen = new Int32Array(edges.length);
  let cand: number[] = [];
  const candidates = (E: E, i: number) => {
    cand = [];
    const n = Math.max(1, Math.ceil(E.len / (B / 4)));
    let last = NaN;
    for (let s = 0; s <= n; s++) {
      const t = s / n, k = gkey(Math.floor((E.ax + E.dx * t) / B), Math.floor((E.ay + E.dy * t) / B));
      if (k === last) continue;
      last = k;
      const list = egrid.get(k);
      if (list) for (const j of list) if (j !== i && seen[j] !== i + 1) { seen[j] = i + 1; cand.push(j); }
    }
    return cand;
  };
  // Each edge's neighbours across, for the second pass: edge i's are opps[from[i] .. from[i + 1]].
  const opps: number[] = [], from = new Int32Array(edges.length + 1), listed: number[] = [];
  const gone = new Uint8Array(edges.length);
  /** Edge i's tear, or null; `again`: among its first-pass neighbours still standing. */
  const tearOf = (i: number, again: boolean): SeamEdge | null => {
    const E = edges.at(i, self);
    // Points along E: its ends and the neighbours' ends on it.
    const ts = [0, 1];
    opp.length = 0;
    for (const j of again ? opps.slice(from[i], from[i + 1]).filter(j => !gone[j]) : candidates(E, i)) {
      const F = edges.at(j, over);
      if (!again && (F.dx * E.dx + F.dy * E.dy) / (F.len * E.len) > -0.9) continue;
      // Within reach of E's line at all.
      if (!again && segDist(F.ax, F.ay, E.ax, E.ay, E.bx, E.by) > SEAM_ON_EDGE_M && segDist(F.bx, F.by, E.ax, E.ay, E.bx, E.by) > SEAM_ON_EDGE_M && segDist(E.ax, E.ay, F.ax, F.ay, F.bx, F.by) > SEAM_ON_EDGE_M && segDist(E.bx, E.by, F.ax, F.ay, F.bx, F.by) > SEAM_ON_EDGE_M) continue;
      opp.push(j);
      for (let end = 0; end < 2; end++) {
        const x = end ? F.bx : F.ax, y = end ? F.by : F.ay;
        const t = ((x - E.ax) * E.dx + (y - E.ay) * E.dy) / (E.len * E.len);
        if (t <= 0 || t >= 1) continue;
        if (Math.abs((x - E.ax) * E.dy - (y - E.ay) * E.dx) / E.len > SEAM_ON_EDGE_M) continue;
        ts.push(t);
      }
    }
    if (!again) for (const j of opp) opps.push(j);
    if (!opp.length) return null;
    ts.sort((a, b) => a - b);
    // And half-way between them: an edge that starts and ends at a kerb was read as closed though nothing stands along it
    // (Dickenslaan 52.32378, 4.94575: pavement beside a crossing strip drawn as street, 5.6 m of sky under it).
    for (let k = ts.length - 1; k > 0; k--) if ((ts[k] - ts[k - 1]) * E.len > 4 * FACE_NEAR_M) ts.push((ts[k] + ts[k - 1]) / 2);
    ts.sort((a, b) => a - b);
    let area = 0, depth = 0, prevT = -1, prevD = 0;
    for (const t of ts) {
      if (t === prevT) continue;
      const x = E.ax + E.dx * t, y = E.ay + E.dy * t, ze = E.az + (E.bz - E.az) * t, zo = across(x, y);
      let d = zo === zo ? ze - zo : 0;
      if (d < SEAM_MIN_DZ_M || d > SEAM_MAX_DZ_M || faced(x, y, zo, ze)) d = 0;
      if (prevT >= 0) area += 0.5 * (prevD + d) * (t - prevT) * E.len;
      if (d > depth) depth = d;
      prevT = t; prevD = d;
    }
    if (!(depth > 0) || area <= 0) return null;
    return { layer: E.layer, u: E.u, v: E.v, tri: E.tri, depth, m2: area, x: (E.ax + E.bx) / 2, y: (E.ay + E.by) / 2 };
  };
  for (let i = 0; i < edges.length; i++) {
    from[i] = opps.length;
    const e = tearOf(i, false);
    if (!e || closed.has(i)) continue;
    out.edges++; out.m2 += e.m2;
    out.byLayer[e.layer] = (out.byLayer[e.layer] ?? 0) + e.m2;
    out.list.push(e); listed.push(i);
  }
  from[edges.length] = opps.length;
  return {
    first: out,
    /**
     * The seams above need two borders that meet. A pavement along an OSM car park has none: the car park's fill runs on
     * under it (citywide the most common step without a side, some 9 in 10 of those in Holendrecht). So every paved
     * border edge no neighbour meets reads the surface just outside it, and where that lies lower, the step is listed.
     */
    free(now) {
      const points: number[] = [], probes: { i: number; from: number; to: number }[] = [];
      for (let i = 0; i < edges.length; i++) {
        const E = edges.at(i, self);
        if (closed.has(i) || !FREE_EDGE_LAYERS.has(E.layer) || E.len < 0.2) continue;
        opp.length = 0;
        for (let k = from[i]; k < from[i + 1]; k++) opp.push(opps[k]);
        const n = Math.max(1, Math.min(200, Math.round(E.len))), at = points.length;
        for (let s = 0; s < n; s++) {
          const t = (s + 0.5) / n, x = E.ax + E.dx * t, y = E.ay + E.dy * t, z = across(x, y);
          if (z === z) continue;
          // The piece lies left of u → v: outside is to the right.
          points.push(x + (E.dy / E.len) * FREE_PROBE_M, y - (E.dx / E.len) * FREE_PROBE_M);
        }
        if (points.length > at) probes.push({ i, from: at, to: points.length });
      }
      const below = surfaceBelow(now, surface, points), list: SeamEdge[] = [];
      for (const q of probes) {
        const E = edges.at(q.i, self);
        let depth = 0, area = 0;
        const step = E.len / Math.max(1, Math.min(200, Math.round(E.len)));
        for (let k = q.from; k < q.to; k += 2) {
          const x = points[k], y = points[k + 1], t = ((x - E.ax) * E.dx + (y - E.ay) * E.dy) / (E.len * E.len), z = E.az + (E.bz - E.az) * t, zo = below(x, y), d = z - zo;
          if (!(d >= FREE_MIN_DZ_M && d <= FREE_MAX_DZ_M) || faced(E.ax + E.dx * t, E.ay + E.dy * t, zo, z)) continue;
          if (d > depth) depth = d;
          area += d * step;
        }
        if (depth > 0) list.push({ layer: E.layer, u: E.u, v: E.v, tri: E.tri, depth, m2: area, x: (E.ax + E.bx) / 2, y: (E.ay + E.by) / 2 });
      }
      return list;
    },
    after(skirted, now) {
      out.list.forEach((e, k) => { if (skirted.has(e)) gone[listed[k]] = 1; });
      addFaces(now);
      const left: SeamEdge[] = [];
      for (let i = 0; i < edges.length; i++) {
        if (gone[i] || closed.has(i)) continue;
        let near = false;
        for (let k = from[i]; k < from[i + 1] && !near; k++) near = gone[opps[k]] === 1;
        const e = near ? tearOf(i, true) : null;
        if (e) left.push(e);
      }
      return left;
    },
  };
}

/**
 * The surface under points beside a piece's edge: a lookup over the surface triangles of only the buckets asked for (a near
 * cell has a few hundred thousand triangles; the free edges of its paving touch a small part of them).
 */
function surfaceBelow(layers: Layers, surface: readonly GroundLayer[], points: readonly number[]): (x: number, y: number) => number {
  const B = 2, key = (gx: number, gy: number) => (gx + 32768) * 65536 + (gy + 32768), grid = new Map<number, number[]>();
  for (let i = 0; i < points.length; i += 2) grid.set(key(Math.floor(points[i] / B), Math.floor(points[i + 1] / B)), []);
  const tris: number[] = [];
  for (const layer of surface) {
    const m = layers[layer]; if (!m || layer === 'kerb') continue;
    const p = m.positions, ix = m.indices;
    for (let t = 0; t < ix.length; t += 3) {
      const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3;
      if (Math.abs((p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a])) < 1e-6) continue;
      const x0 = Math.floor(Math.min(p[a], p[b], p[c]) / B), x1 = Math.floor(Math.max(p[a], p[b], p[c]) / B), y0 = Math.floor(Math.min(p[a + 1], p[b + 1], p[c + 1]) / B), y1 = Math.floor(Math.max(p[a + 1], p[b + 1], p[c + 1]) / B);
      let id = -1;
      for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) {
        const list = grid.get(key(gx, gy)); if (!list) continue;
        if (id < 0) { id = tris.length; tris.push(p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[c], p[c + 1], p[c + 2]); }
        list.push(id);
      }
    }
  }
  return (x, y) => {
    let z = NaN;
    for (const i of grid.get(key(Math.floor(x / B), Math.floor(y / B))) ?? []) {
      const ax = tris[i], ay = tris[i + 1], ux = tris[i + 3] - ax, uy = tris[i + 4] - ay, vx = tris[i + 6] - ax, vy = tris[i + 7] - ay, den = ux * vy - uy * vx;
      const s = ((x - ax) * vy - (y - ay) * vx) / den, t = (ux * (y - ay) - uy * (x - ax)) / den;
      if (s < -1e-6 || t < -1e-6 || s + t > 1 + 1e-6) continue;
      const h = tris[i + 2] + s * (tris[i + 5] - tris[i + 2]) + t * (tris[i + 8] - tris[i + 2]);
      if (!(h <= z)) z = h;
    }
    return z;
  };
}

/** The boundary edges in growing columns; `at` reads one into an object of the caller's. */
class EdgeTable<E extends { layer: GroundLayer; u: number; v: number; tri: number; ax: number; ay: number; az: number; bx: number; by: number; bz: number; dx: number; dy: number; len: number }> {
  length = 0;
  private ids = new Int32Array(4 * 4096); private xyz = new Float64Array(9 * 4096);
  constructor(private readonly layers: readonly GroundLayer[]) {}
  blank(): E { return { layer: this.layers[0], u: 0, v: 0, tri: 0, ax: 0.5, ay: 0.5, az: 0.5, bx: 0.5, by: 0.5, bz: 0.5, dx: 0.5, dy: 0.5, len: 0.5 } as E; }
  push(layer: GroundLayer, u: number, v: number, tri: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, dx: number, dy: number, len: number): void {
    const i = this.length++, a = i * 4, b = i * 9;
    if (a === this.ids.length) { const ids = new Int32Array(a * 2), xyz = new Float64Array(b * 2); ids.set(this.ids); xyz.set(this.xyz); this.ids = ids; this.xyz = xyz; }
    const n = this.ids, p = this.xyz;
    n[a] = this.layers.indexOf(layer); n[a + 1] = u; n[a + 2] = v; n[a + 3] = tri;
    p[b] = ax; p[b + 1] = ay; p[b + 2] = az; p[b + 3] = bx; p[b + 4] = by; p[b + 5] = bz; p[b + 6] = dx; p[b + 7] = dy; p[b + 8] = len;
  }
  at(i: number, e: E): E {
    const n = this.ids, p = this.xyz, a = i * 4, b = i * 9;
    e.layer = this.layers[n[a]]; e.u = n[a + 1]; e.v = n[a + 2]; e.tri = n[a + 3];
    e.ax = p[b]; e.ay = p[b + 1]; e.az = p[b + 2]; e.bx = p[b + 3]; e.by = p[b + 4]; e.bz = p[b + 5]; e.dx = p[b + 6]; e.dy = p[b + 7]; e.len = p[b + 8];
    return e;
  }
}

/** An open-addressing table keyed by an int pair; `slot` finds or claims a key's slot, `val` is -1 when unset. */
class PairTable {
  private readonly ka: Int32Array; private readonly kb: Int32Array; private readonly used: Uint8Array; readonly val: Int32Array; private readonly mask: number;
  constructor(n: number) {
    let cap = 16; while (cap < n * 2) cap *= 2;
    this.ka = new Int32Array(cap); this.kb = new Int32Array(cap); this.used = new Uint8Array(cap); this.val = new Int32Array(cap).fill(-1); this.mask = cap - 1;
  }
  slot(a: number, b: number): number {
    let h = (Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca77)) & this.mask;
    while (this.used[h]) { if (this.ka[h] === a && this.kb[h] === b) return h; h = (h + 1) & this.mask; }
    this.used[h] = 1; this.ka[h] = a; this.kb[h] = b; return h;
  }
}

/** The skirts: per seam edge of a layer, two triangles of new vertices hanging `depth + SKIRT_OVERLAP_M` under the edge. */
export function skirtSeams(m: MeshArrays, seams: readonly SeamEdge[]): MeshArrays {
  if (!seams.length) return m;
  // Arrays of the final size: pushing onto a copy would grow it by half for a handful of skirts.
  const n = seams.length, P = m.positions, grown = (a: ArrayLike<number>, by: number) => { const o = new Array<number>(a.length + n * by); for (let k = 0; k < a.length; k++) o[k] = a[k]; return o; };
  const positions = grown(P, 12), uvs = grown(m.uvs, 8), indices = grown(m.indices, 6), colors = m.colors ? grown(m.colors, 12) : undefined;
  let p = P.length, q = m.uvs.length, c = m.colors?.length ?? 0, t = m.indices.length;
  for (const s of seams) {
    const d = s.depth + SKIRT_OVERLAP_M, base = p / 3;
    for (const [w, down] of [[s.u, 0], [s.v, 0], [s.u, d], [s.v, d]] as const) {
      positions[p++] = P[w * 3]; positions[p++] = P[w * 3 + 1]; positions[p++] = P[w * 3 + 2] - down;
      uvs[q++] = m.uvs[w * 2]; uvs[q++] = m.uvs[w * 2 + 1] + (down ? 0.02 : 0);
      if (colors && m.colors) for (let k = 0; k < 3; k++) colors[c++] = m.colors[w * 3 + k];
    }
    // u, u', v and v, u', v': the normal points out of the piece (right of u → v).
    for (const k of [0, 2, 1, 1, 2, 3]) indices[t++] = base + k;
  }
  return { ...m, positions, uvs, indices, ...(colors ? { colors } : {}) };
}
