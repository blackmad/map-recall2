// Ground v2 floor caps (lane G2a #372 round 2): under a reviewed deck of the crossing register (crossings.ts, lane G3)
// the baked relief is the measured street level, not the 2 m DTM. AHN has no ground under a deck; its interpolation
// across the gap drew a saddle under every ring deck (Piet Kranenbergpad under the A10, the judgement session's
// "Radarweg south abutment": relief 1.44 scene m against the record's street 0.62 NAP = −0.75 scene, a 2.2 m wedge
// rising into the soffit). The bake reads this capped relief; its relief refinement then puts the edge of the cap
// within the refinement tolerance of the ring (the step to the embankment beside the abutment is drawn as a slope
// no wider than one refinement triangle).
//
// Pure: no DOM, no THREE. Records come from crossings.ts floorCaps (reviewed, with heights.streetUnder and decks).

import { floorCaps, insideRing, type CrossingRuntime, type LngLat } from './crossings.js';
import type { Rect } from './groundStore.js';
import type { Vec2 } from './surface.js';

/**
 * `level`: one of the record's ground polygons under its decks at its own level (heights.streetsUnder): ahead of the
 * record's deck rings in the caps' order, so the first cap holding a point is its level where one lies, else the ring's.
 */
/**
 * `grad` (levels step 2, `?levels=1` only): a level polygon whose level runs along the street under the deck,
 * z + gx·(x − ox) + gy·(y − oy) (levels/levelHeights.ts: the lower section's own long profile straight across). Absent:
 * the flat `z`, as before.
 */
export interface FloorCap {
  id: string; ring: Vec2[]; box: Rect; z: number; level?: true; grad?: readonly [number, number, number, number];
  /**
   * A level the taper leaves alone (plan section 9: the lower section on its own long profile straight across): the
   * model envelopes' floors, and with `levelsHold` every sloped level. Held, 39 Muiderpoort's envelope went 61 -> 19 m2
   * but deck edges got worse at ring-noord and Gooiseweg records (check:viaducts), so the records' hold is opt-in.
   */
  held?: true;
}

/** A cap's level at (x, y): `z`, or along its `grad`. */
export const capZ = (c: Pick<FloorCap, 'z' | 'grad'>, x: number, y: number): number => (c.grad ? c.z + c.grad[2] * (x - c.grad[0]) + c.grad[3] * (y - c.grad[1]) : c.z);

/** Caps whose deck ring's box meets `rect` grown by `padM` (scene z = street NAP − datumNAP). */
export function floorCapsNear(records: readonly CrossingRuntime[], project: (p: LngLat) => Vec2, datumNAP: number, rect: Rect, padM = 0): FloorCap[] {
  const out: FloorCap[] = [];
  for (const c of floorCaps(records, project)) {
    const add = (ring: Vec2[], nap: number, level: boolean, grad?: readonly [number, number, number, number]) => {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [x, y] of ring) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      if (x1 < rect[0] - padM || x0 > rect[2] + padM || y1 < rect[1] - padM || y0 > rect[3] + padM) return;
      out.push({ id: c.id, ring, box: [x0, y0, x1, y1], z: nap - datumNAP, ...(level ? { level: true as const } : {}), ...(grad ? { grad } : {}) });
    };
    for (const l of c.levels ?? []) add(l.ring, l.nap, true, l.grad);
    for (const ring of c.rings) add(ring, c.streetNAP, false);
  }
  return out.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : +!!b.level - +!!a.level || (a.level && b.level ? a.z - b.z : 0) || a.box[0] - b.box[0] || a.box[1] - b.box[1]));
}

/**
 * The relief with every cap applied: inside a cap's ring the relief, never above the cap (the first cap containing the
 * point wins; byte-identical where none lies). A cap only lowers: under the Radarweg / Orlyplein deck the record's
 * street level (0.80 NAP, the track bed under it) lies above the relief's p50, and lifting the ground there would leave
 * the rails and building bases (which read the worker's relief) under it.
 */
export function cappedRelief(relief: (x: number, y: number) => number, caps: readonly FloorCap[]): (x: number, y: number) => number {
  if (!caps.length) return relief;
  return (x, y) => {
    for (const c of caps) if (x >= c.box[0] && x <= c.box[2] && y >= c.box[1] && y <= c.box[3] && insideRing(c.ring, x, y)) return Math.min(capZ(c, x, y), relief(x, y));
    return relief(x, y);
  };
}

/** Bucket size of `reliefCapIndex`, scene metres. */
export const CAP_BUCKET_M = 64;

/**
 * cappedRelief over many caps (the whole register, for the worker's relief: lane viaduct-decks-20261217,
 * `?dryWayDecks=registered`): the same answer point for point (the first cap in `caps`' order whose ring holds the
 * point, min of its z and the relief), with each point testing only the caps whose box meets its CAP_BUCKET_M bucket.
 * A bucket keeps its caps in `caps`' order, and every cap holding a point is in that point's bucket, so the first found
 * is the first overall.
 */
export function reliefCapIndex(relief: (x: number, y: number) => number, caps: readonly FloorCap[]): (x: number, y: number) => number {
  if (!caps.length) return relief;
  const buckets = new Map<number, FloorCap[]>(), key = (bx: number, by: number) => bx * 65536 + by;
  for (const c of caps) for (let bx = Math.floor(c.box[0] / CAP_BUCKET_M); bx <= Math.floor(c.box[2] / CAP_BUCKET_M); bx++)
    for (let by = Math.floor(c.box[1] / CAP_BUCKET_M); by <= Math.floor(c.box[3] / CAP_BUCKET_M); by++) (buckets.get(key(bx, by)) ?? buckets.set(key(bx, by), []).get(key(bx, by))!).push(c);
  return (x, y) => {
    const list = buckets.get(key(Math.floor(x / CAP_BUCKET_M), Math.floor(y / CAP_BUCKET_M)));
    if (list) for (const c of list) if (x >= c.box[0] && x <= c.box[2] && y >= c.box[1] && y <= c.box[3] && insideRing(c.ring, x, y)) return Math.min(capZ(c, x, y), relief(x, y));
    return relief(x, y);
  };
}

/** Every cap of the register (floorCapsNear over the whole plane), in the bake's order. */
export function allFloorCaps(records: readonly CrossingRuntime[], project: (p: LngLat) => Vec2, datumNAP: number): FloorCap[] {
  return floorCapsNear(records, project, datumNAP, [-Infinity, -Infinity, Infinity, Infinity]);
}

/**
 * Does any of the points lie in a cap's ring? (lane viaduct-decks-20261217: with the floor caps on, a street dip fill
 * (streetDips.ts) under a reviewed deck is the cap's dip, not a culvert's: the fill lifted the Europaboulevard 1.7 m
 * over the record's street level under the A10 deck. The record's level holds there.) `reach`: or within this of a
 * ring (a fill's footprint: its half-width, pad and blend).
 */
export function underFloorCap(points: readonly Vec2[], caps: readonly FloorCap[], reach = 0): boolean {
  for (const c of caps) for (const [x, y] of points) {
    if (x < c.box[0] - reach || x > c.box[2] + reach || y < c.box[1] - reach || y > c.box[3] + reach) continue;
    if (pointInRingCap(c.ring, x, y)) return true;
    if (reach > 0) for (let i = 0, j = c.ring.length - 1; i < c.ring.length; j = i++) {
      const [ax, ay] = c.ring[j], [bx, by] = c.ring[i], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
      if (Math.hypot(ax + dx * t - x, ay + dy * t - y) <= reach) return true;
    }
  }
  return false;
}
function pointInRingCap(ring: readonly Vec2[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const p = ring[i], q = ring[j], xi = p[0], yi = p[1], xj = q[0], yj = q[1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * The floor caps' taper (lane viaduct-decks-20261217 round 2, David's ride 2026-12-17 at the Jan van Galenstraat: "still
 * lots of weirdness at the edges"). reliefCapIndex drops the relief to the record's street level at the ring's edge in
 * one relief sample: under the ring rail's abutments the embankment stood as a 4.3 m cliff (3.53 to −0.79 scene in 1 m),
 * the grass and the paving draped up it in torn interleaved triangles; and the strips of AHN ground between two parallel
 * decks of one record (1 to 7 m wide) stood as ridges up to the deck soffit, so a deck seemed to sit on a wall.
 *
 * Here, per record:
 *   region   the record's rings and the gaps between them: a point outside every ring whose two nearest rings are within
 *            CAP_GAP_M together and lie on opposite sides of it (the gaps between parallel decks: 1 to 7 m; the next
 *            spacing in the register is 9 m and more, open sky between separate structures, measured over the register's
 *            ring edges 2026-12-17).
 *   edges    the region's boundary: the ring edges that do not face another ring of the record within CAP_GAP_M.
 *   ceiling  inside the region the relief never stands above max(street, max over the edges of relief(p) − CAP_GRADE·|x − p|):
 *            the ground outside each edge carries on down into the region at CAP_GRADE until it reaches the street level.
 *            At an edge the ceiling is the relief itself (no step); at a street's exit the relief is the street's own.
 * CAP_GRADE 2/3 (1 : 1.5): the relief rising out of the register's ring edges where the ground outside stands over 2 m
 * above the cap rises at p50 0.31, p75 0.48, p90 0.59 per metre at its steepest metre within 8 m (2,403 edge samples,
 * 2026-12-17; scratch grade.mts), AHN's 0.5 m cells smoothing the real talud's toe; so the taper is the steep end of
 * that. The Dutch 1 : 2 (0.5) was tried first: at the Jan van Galenstraat its slope ran over the end piers and buried
 * them (the cycle path lies 11 m inside the abutment's edge, 4.3 m below it); at 1 : 1.5 the slope stops behind them.
 * Same z per record (one street level). Outside every region the relief is untouched.
 */
export const CAP_GRADE = 2 / 3;
export const CAP_GAP_M = 8;
/**
 * capGroups `across`: two records' rings this close are one region, metres. Overlap or touch only: merging records 8 m
 * apart (CAP_GAP_M) let one's embankment taper into the other's ring (the Vlaardingenlaan slip's relief 0.57 m up).
 */
/**
 * capGroups `across`: a vertex of one record's ring at least this deep inside another's merges the two, metres. An
 * overlap (paired carriageway drafts drawn over each other), not a shared side or a near miss: merging rings that only
 * touch let one record's taper reach into the other (Planciusstraat +8 m2 edge faults at 0.5 m touch); 0.3 m keeps the
 * Ringweg-West and Nieuwe Leeuwarderweg pairs' saddles closed.
 */
export const CAP_ACROSS_DEPTH_M = 0.3;
/** The highest rise an edge's taper reaches in from, metres (reach = this / CAP_GRADE). */
export const CAP_TAPER_MAX_M = 10;

interface CapGroup { id: string; z: number; rings: Vec2[][]; boxes: Rect[]; box: Rect; edges: { ax: number; ay: number; bx: number; by: number; box: Rect }[]; levels: FloorCap[]; /** Per ring, its record's street level (records merged into one group: capGroups). */ ringZ: number[] }

/** The group's street level at (x, y): the level polygon holding it (heights.streetsUnder), else the ring's record's, else the lowest. */
function zAt(g: CapGroup, x: number, y: number): number {
  for (const l of g.levels) if (x >= l.box[0] && x <= l.box[2] && y >= l.box[1] && y <= l.box[3] && pointInRingCap(l.ring, x, y)) return capZ(l, x, y);
  for (let i = 0; i < g.rings.length; i++) { const b = g.boxes[i]; if (x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && pointInRingCap(g.rings[i], x, y)) return g.ringZ[i]; }
  return g.z;
}

/** Inside a held level polygon (FloorCap.held), which the taper leaves alone. */
function heldAt(g: CapGroup, x: number, y: number): boolean {
  for (const l of g.levels) if (l.held && x >= l.box[0] && x <= l.box[2] && y >= l.box[1] && y <= l.box[3] && pointInRingCap(l.ring, x, y)) return true;
  return false;
}

/** Does a point of either ring (its vertices and every metre along its sides) lie at least `depth` inside the other (an overlap, not a shared side)? */
function capsOverlap(a: FloorCap, b: FloorCap, depth: number): boolean {
  if (a.box[0] > b.box[2] || b.box[0] > a.box[2] || a.box[1] > b.box[3] || b.box[1] > a.box[3]) return false;
  const deep = (q: FloorCap, x: number, y: number) => x >= q.box[0] && x <= q.box[2] && y >= q.box[1] && y <= q.box[3] && pointInRingCap(q.ring, x, y) && nearestOnRing(q.ring, x, y).d >= depth;
  for (const [p, q] of [[a, b], [b, a]] as const) for (let i = 0, j = p.ring.length - 1; i < p.ring.length; j = i++) {
    const [ax, ay] = p.ring[j], [bx, by] = p.ring[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay)));
    for (let k = 0; k < n; k++) if (deep(q, ax + (bx - ax) * k / n, ay + (by - ay) * k / n)) return true;
  }
  return false;
}

function nearestOnRing(ring: readonly Vec2[], x: number, y: number): { d: number; px: number; py: number } {
  let d = Infinity, px = x, py = y;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[j], [bx, by] = ring[i], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-12;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)), qx = ax + dx * t, qy = ay + dy * t, e = Math.hypot(qx - x, qy - y);
    if (e < d) { d = e; px = qx; py = qy; }
  }
  return { d, px, py };
}

/**
 * The caps grouped per record, with the region's boundary edges (CAP_GAP_M; pieces of 0.5 m merged into runs).
 * `across` (lane viaduct-draw 2026-12-17): records whose rings overlap (CAP_ACROSS_DEPTH_M) form one group
 * (the two carriageways of a ring road drafted as two records): an edge of one record's ring inside or facing the other's
 * is no edge, so the taper never reads the raw relief under the other's deck (the AHN saddle, up to 5 m: every saddle
 * failure of the drafts held out of the runtime sat where two records' rings overlap), and the gap between them is capped.
 */
export function capGroups(caps: readonly FloorCap[], gapM = CAP_GAP_M, across = false): CapGroup[] {
  let byId = new Map<string, FloorCap[]>();
  const levelsOf = new Map<string, FloorCap[]>();
  // The level polygons lie inside the rings: they set the level, not the region or its edges.
  for (const c of caps) if (c.level) (levelsOf.get(c.id) ?? levelsOf.set(c.id, []).get(c.id)!).push(c); else (byId.get(c.id) ?? byId.set(c.id, []).get(c.id)!).push(c);
  if (across) {
    const ids = [...byId.keys()], root = ids.map((_, i) => i), find = (i: number): number => (root[i] === i ? i : (root[i] = find(root[i])));
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      if (find(i) === find(j)) continue;
      if (byId.get(ids[i])!.some(a => byId.get(ids[j])!.some(b => capsOverlap(a, b, CAP_ACROSS_DEPTH_M)))) root[find(j)] = find(i);
    }
    const merged = new Map<string, FloorCap[]>();
    for (let i = 0; i < ids.length; i++) { const r = ids[find(i)]; (merged.get(r) ?? merged.set(r, []).get(r)!).push(...byId.get(ids[i])!); if (r !== ids[i]) (levelsOf.get(r) ?? levelsOf.set(r, []).get(r)!).push(...(levelsOf.get(ids[i]) ?? [])); }
    byId = merged;
  }
  const out: CapGroup[] = [];
  for (const [id, cs] of byId) {
    const rings = cs.map(c => c.ring), boxes = cs.map(c => c.box), edges: CapGroup['edges'] = [];
    const inOther = (k: number, x: number, y: number) => cs.some((o, j) => j !== k && x >= o.box[0] && x <= o.box[2] && y >= o.box[1] && y <= o.box[3] && pointInRingCap(o.ring, x, y));
    cs.forEach((c, k) => {
      const r = c.ring;
      for (let i = 0; i < r.length; i++) {
        const [ax, ay] = r[i], [bx, by] = r[(i + 1) % r.length], L = Math.hypot(bx - ax, by - ay);
        if (L < 1e-6) continue;
        let nx = (by - ay) / L, ny = -(bx - ax) / L;
        const mx = (ax + bx) / 2, my = (ay + by) / 2;
        if (pointInRingCap(r, mx + nx * 0.05, my + ny * 0.05)) { nx = -nx; ny = -ny; }
        const n = Math.max(1, Math.round(L / 0.5));
        let run = -1;
        const flush = (end: number) => { if (run < 0) return; const t0 = run / n, t1 = end / n, x0 = ax + (bx - ax) * t0, y0 = ay + (by - ay) * t0, x1 = ax + (bx - ax) * t1, y1 = ay + (by - ay) * t1; edges.push({ ax: x0, ay: y0, bx: x1, by: y1, box: [Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)] }); run = -1; };
        for (let q = 0; q < n; q++) {
          const t = (q + 0.5) / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
          let facing = false;
          for (let d = 0.25; d <= gapM && !facing; d += 0.25) facing = inOther(k, x + nx * d, y + ny * d);
          if (facing) flush(q); else if (run < 0) run = q;
        }
        flush(n);
      }
    });
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const b of boxes) { x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); }
    out.push({ id, z: Math.min(...cs.map(c => c.z)), rings, boxes, box: [x0 - gapM, y0 - gapM, x1 + gapM, y1 + gapM], edges, levels: levelsOf.get(id) ?? [], ringZ: cs.map(c => c.z) });
  }
  return out;
}

/** Is (x, y) in the group's region: a ring, or a gap between two of its rings (CAP_GAP_M)? */
function inCapRegion(g: CapGroup, x: number, y: number, gapM: number): boolean {
  for (let i = 0; i < g.rings.length; i++) { const b = g.boxes[i]; if (x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && pointInRingCap(g.rings[i], x, y)) return true; }
  if (g.rings.length < 2) return false;
  let a = { d: Infinity, px: 0, py: 0 }, b = a;
  for (let i = 0; i < g.rings.length; i++) {
    const bx = g.boxes[i];
    if (x < bx[0] - gapM || x > bx[2] + gapM || y < bx[1] - gapM || y > bx[3] + gapM) continue;
    const n = nearestOnRing(g.rings[i], x, y);
    if (n.d < a.d) { b = a; a = n; } else if (n.d < b.d) b = n;
  }
  return a.d + b.d <= gapM && (a.px - x) * (b.px - x) + (a.py - y) * (b.py - y) < 0;
}

/**
 * The relief with the register's caps tapered (see CAP_GRADE above): `relief` is the uncapped relief. Byte-identical
 * outside every record's region; inside it, never above the record's street level except where an edge's taper holds it
 * up. Used with `?dryWayDecks=registered` (groundStore.ts); the ground v2 bake keeps cappedRelief.
 */
export function taperedCapIndex(relief: (x: number, y: number) => number, caps: readonly FloorCap[], grade = CAP_GRADE, gapM = CAP_GAP_M, across = false): (x: number, y: number) => number {
  if (!caps.length) return relief;
  const groups = capGroups(caps, gapM, across), reach = CAP_TAPER_MAX_M / grade;
  const buckets = new Map<number, CapGroup[]>(), key = (bx: number, by: number) => bx * 65536 + by;
  for (const g of groups) for (let bx = Math.floor(g.box[0] / CAP_BUCKET_M); bx <= Math.floor(g.box[2] / CAP_BUCKET_M); bx++)
    for (let by = Math.floor(g.box[1] / CAP_BUCKET_M); by <= Math.floor(g.box[3] / CAP_BUCKET_M); by++) (buckets.get(key(bx, by)) ?? buckets.set(key(bx, by), []).get(key(bx, by))!).push(g);
  return (x, y) => {
    const list = buckets.get(key(Math.floor(x / CAP_BUCKET_M), Math.floor(y / CAP_BUCKET_M)));
    const r = relief(x, y);
    if (list) for (const g of list) {
      if (x < g.box[0] || x > g.box[2] || y < g.box[1] || y > g.box[3] || !inCapRegion(g, x, y, gapM)) continue;
      const z = zAt(g, x, y);
      if (r <= z) return r;
      // A sloped level (the level model's lower section, `grad`) is held on its own long profile: no taper over it.
      // A held level (FloorCap.held) stays on its own long profile: no taper over it.
      if (heldAt(g, x, y)) return z;
      return Math.min(r, ceilingIn(g, relief, x, y, grade, reach, r, z));
    }
    return r;
  };
}

/** The region's ceiling at (x, y): the street level, or an edge's taper over it (stops early once it reaches `stop`). */
function ceilingIn(g: CapGroup, relief: (x: number, y: number) => number, x: number, y: number, grade: number, reach: number, stop = Infinity, z = zAt(g, x, y)): number {
  let c = z;
  for (const e of g.edges) {
    if (x < e.box[0] - reach || x > e.box[2] + reach || y < e.box[1] - reach || y > e.box[3] + reach) continue;
    const dx = e.bx - e.ax, dy = e.by - e.ay, l2 = dx * dx + dy * dy || 1e-12;
    const t = Math.max(0, Math.min(1, ((x - e.ax) * dx + (y - e.ay) * dy) / l2)), px = e.ax + dx * t, py = e.ay + dy * t, d = Math.hypot(px - x, py - y);
    if (d > reach) continue;
    const v = relief(px, py) - grade * d;
    if (v > c) { c = v; if (c >= stop) return c; }
  }
  return c;
}

/**
 * What the taper allows at (x, y) inside one record's region (check:viaducts' saddle: the relief over the street level
 * less this allowance), from `relief` at the region's edges (the same in either state: the taper leaves an edge's
 * relief as it is); undefined outside the region.
 */
export function capAllowance(caps: readonly FloorCap[], relief: (x: number, y: number) => number, grade = CAP_GRADE, gapM = CAP_GAP_M): (x: number, y: number) => number | undefined {
  const groups = capGroups(caps, gapM), reach = CAP_TAPER_MAX_M / grade;
  return (x, y) => {
    for (const g of groups) if (x >= g.box[0] && x <= g.box[2] && y >= g.box[1] && y <= g.box[3] && inCapRegion(g, x, y, gapM)) { const z = zAt(g, x, y); return ceilingIn(g, relief, x, y, grade, reach, Infinity, z) - z; }
    return undefined;
  };
}
