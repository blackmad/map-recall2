// Sliver seams (lane faces-20261217; feedback 2026-12-17 db01db2e Kinkerstraat "gaps", 5f6f820c Prinsengracht "is
// there really an alley here?", and the party-wall gap audit scripts/feedback/party-wall-gaps.ts). BAG footprints of
// neighbours that share a party wall are often digitised a few centimetres to a few decimetres apart. The mesher draws
// each footprint as it is, so the two side walls stand apart and the slit between them shows sky from the street, or
// reads as an alley that is not there. Measured over tile 8414/5384: 893 of 1,079 run ends over 5 cm are such slivers.
//
// The fix closes the slit's mouths: where an outer edge of one building runs back along an outer edge of a neighbour
// (directions within SLIVER_DEG of opposite), up to SLIVER_MAX_M outside it, over at least SLIVER_RUN_M, a
// plain wall strip spans the gap at each end of the shared run, flush with the two fronts. Footprints are not moved
// (bay layouts, roofs, surveyed envelopes and house rows key on them). Only one building of a pair draws its strips (the lower
// id, else the other when that one has no plain wall), so two chunks never both draw one. No sliver, no strip: every other buffer is byte-identical.
//
// Wider gaps are left alone: an alley or a gang (0.8 m and up) is real. SLIVER_MAX_M was 0.4 until 2026-12-22: street
// photographs of the 40-60 cm gaps on the centre's tile show the fronts meeting in every one that can be seen. `?sliverSeams=0` (SLIVER_SEAMS=0) turns it off.

type G = { location?: { search?: string }; process?: { env?: Record<string, string | undefined> } } & Record<string, unknown>;
let cached: boolean | undefined;
/** On by default; `?sliverSeams=0` / SLIVER_SEAMS=0 off; a test sets `globalThis.__canalRecallSliverSeams`. */
export function sliverSeamsOn(): boolean {
  const g = globalThis as G;
  if (typeof g.__canalRecallSliverSeams === 'boolean') return g.__canalRecallSliverSeams as boolean;
  return (cached ??= !(/[?&]sliverSeams=0\b/.test(g.location?.search ?? '') || g.process?.env?.SLIVER_SEAMS === '0'));
}

export const SLIVER_MIN_M = 0.02;
export const SLIVER_MAX_M = 0.6;
export const SLIVER_RUN_M = 1.5;
/** How far the two outlines may run over each other at the far end of a tapering slit. */
export const SLIVER_LAP_M = 0.3;
const SLIVER_DEG = 5;
const COS = Math.cos(SLIVER_DEG * Math.PI / 180);

/** An outer footprint edge in chunk metres, outward normal on the right of travel (threeBuildingMesh.ts ringEdges). */
export type SeamEdge = { x0: number; y0: number; x1: number; y1: number; len: number; nx: number; ny: number; hole: boolean };
/** `draws`: whether this owner can draw a strip (a plain wall layer, no surveyed envelope); absent: yes. */
export type SeamOwner = { id: string; edges: readonly SeamEdge[]; base: number; top: number; draws?: boolean };
/** A strip across a sliver's mouth: an edge (outward normal on the right) and its vertical extent. */
export type SeamStrip = { e: SeamEdge; z0: number; z1: number; other: string; gapM: number };

/** Every outer edge of every owner, bucketed on a grid, for the neighbour search. */
export class SeamIndex {
  private readonly cells = new Map<string, Array<{ o: SeamOwner; e: SeamEdge }>>();
  constructor(owners: readonly SeamOwner[], private readonly size = 12) {
    for (const o of owners) for (const e of o.edges) {
      if (e.hole || e.len < SLIVER_RUN_M) continue;
      const x0 = Math.floor((Math.min(e.x0, e.x1) - SLIVER_MAX_M) / size), x1 = Math.floor((Math.max(e.x0, e.x1) + SLIVER_MAX_M) / size);
      const y0 = Math.floor((Math.min(e.y0, e.y1) - SLIVER_MAX_M) / size), y1 = Math.floor((Math.max(e.y0, e.y1) + SLIVER_MAX_M) / size);
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { const k = `${x},${y}`; (this.cells.get(k) ?? this.cells.set(k, []).get(k)!).push({ o, e }); }
    }
  }
  near(e: SeamEdge): Array<{ o: SeamOwner; e: SeamEdge }> {
    const out = new Set<{ o: SeamOwner; e: SeamEdge }>();
    const x0 = Math.floor(Math.min(e.x0, e.x1) / this.size), x1 = Math.floor(Math.max(e.x0, e.x1) / this.size);
    const y0 = Math.floor(Math.min(e.y0, e.y1) / this.size), y1 = Math.floor(Math.max(e.y0, e.y1) / this.size);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (const c of this.cells.get(`${x},${y}`) ?? []) out.add(c);
    return [...out];
  }
  private readonly strips = new Map<string, SeamStrip[]>();
  /** The strips a building would draw for its own slits, remembered: neighbours ask for them. */
  stripsOf(o: SeamOwner): SeamStrip[] {
    let s = this.strips.get(o.id);
    if (!s) this.strips.set(o.id, s = stripsBeside(o, this));
    return s;
  }
  /** The buildings with an edge near this one that can draw. */
  owners(e: SeamEdge): SeamOwner[] {
    return [...new Set(this.near(e).map(c => c.o))].filter(o => o.draws !== false);
  }
}

/** The part (0-1) of an edge that another building at least `topM` tall stands against, its wall running back along it. */
export function partyShare(e: SeamEdge, own: string, index: SeamIndex, topM: number): number {
  const ux = (e.x1 - e.x0) / e.len, uy = (e.y1 - e.y0) / e.len, spans: Array<[number, number]> = [];
  for (const { o, e: q } of index.near(e)) {
    if (o.id === own || o.top < topM || e.nx * q.nx + e.ny * q.ny > -0.98) continue;
    const off = (x: number, y: number) => Math.abs((x - e.x0) * e.nx + (y - e.y0) * e.ny), at = (x: number, y: number) => Math.min(e.len, Math.max(0, (x - e.x0) * ux + (y - e.y0) * uy));
    const a = at(q.x1, q.y1), b = at(q.x0, q.y0);
    if (b - a < 0.01) continue;
    // The gap where they overlap, not at the far end of a longer wall a degree or two off.
    const t = (d: number) => ((e.x0 + ux * d - q.x1) * (q.x0 - q.x1) + (e.y0 + uy * d - q.y1) * (q.y0 - q.y1)) / (q.len * q.len);
    if ([a, b].every(d => off(q.x1 + (q.x0 - q.x1) * t(d), q.y1 + (q.y0 - q.y1) * t(d)) < SLIVER_MAX_M)) spans.push([a, b]);
  }
  let covered = 0, end = 0;
  for (const [a, b] of spans.sort((p, q) => p[0] - q[0])) { covered += Math.max(0, b - Math.max(a, end)); end = Math.max(end, b); }
  return covered / e.len;
}

/**
 * One strip per mouth (coplanar-surfaces gate, tiles 8412/5382, 8415/5383, 8413/5383). A slit can face several
 * neighbours stacked on one footprint (BAG pands and an OSM relation over the same ground) or several collinear edges
 * of one, and each would push the same strip; coplanar copies z-fight, so strips on the same line (to the centimetre)
 * merge into one over the union of their heights. Two strips back to back on one line (opposite facings) stand where
 * one neighbour's run hands over to the next along the slit: that is no mouth, the slit goes on, and both are dropped.
 */
function mergeStrips(strips: SeamStrip[]): SeamStrip[] {
  const r = (v: number) => Math.round(v * 100);
  const lineKey = (e: SeamEdge) => { const a = `${r(e.x0)},${r(e.y0)}`, b = `${r(e.x1)},${r(e.y1)}`; return a < b ? `${a}|${b}` : `${b}|${a}`; };
  const byKey = new Map<string, SeamStrip[]>();
  for (const s of strips) { const k = lineKey(s.e); (byKey.get(k) ?? byKey.set(k, []).get(k)!).push(s); }
  const out: SeamStrip[] = [];
  for (const group of byKey.values()) {
    const first = group[0];
    if (group.some(s => s.e.nx * first.e.nx + s.e.ny * first.e.ny < 0)) continue;
    out.push(group.length === 1 ? first : { ...first, z0: Math.min(...group.map(s => s.z0)), z1: Math.max(...group.map(s => s.z1)) });
  }
  // Neighbours stacked on one footprint, their outlines a few centimetres apart: the strips lie on one line but end apart
  // (pand 0363100012099406, tile 8413/5383). The tallest stays, a lower one inside its span would only repeat it.
  out.sort((a, b) => b.z1 - a.z1 || b.gapM - a.gapM);
  return out.filter((s, i) => !out.slice(0, i).some(t => t.z0 <= s.z0 + 0.01 && t.gapM > s.gapM - 0.06 && s.e.nx * t.e.nx + s.e.ny * t.e.ny > COS && onLine(s.e, t.e)));
}
/** Whether both ends of `a` lie on `b`, to 6 cm. */
function onLine(a: SeamEdge, b: SeamEdge, tol = 0.06): boolean {
  const on = (x: number, y: number) => {
    const ux = (b.x1 - b.x0) / (b.len || 1), uy = (b.y1 - b.y0) / (b.len || 1), t = (x - b.x0) * ux + (y - b.y0) * uy;
    return t > -0.06 && t < b.len + 0.06 && Math.abs((x - b.x0) * b.nx + (y - b.y0) * b.ny) < tol;
  };
  return on(a.x0, a.y0) && on(a.x1, a.y1);
}

/**
 * The strips `own` draws: for each of its outer edges and each neighbour edge (another id: a higher one, or a lower one that cannot draw) running back
 * along it SLIVER_MIN_M..SLIVER_MAX_M outside, a strip at each end of their shared run, from the higher base to the
 * lower top. Each strip faces away from the run (the street or the yard the slit opens on).
 */
export function sliverSeams(own: SeamOwner, index: SeamIndex): SeamStrip[] {
  // A slit can hand over from one pair of buildings to the next, each strip drawn by another building: no mouth there
  // either (tile 8412/5382, pands 0363100012103706, ...071986 and ...135719), so the strips of both go.
  // Where one pair is taller, its strip stays above the other's.
  return index.stripsOf(own).flatMap(s => {
    // Another building's wall already stands across the mouth (OSM buildings drawn over register ones, tile 8415/5383).
    if (index.near(s.e).some(({ o, e }) => o.id !== own.id && o.id !== s.other && o.base <= s.z0 + 0.1 && o.top >= s.z1 - 0.1 && e.nx * s.e.nx + e.ny * s.e.ny > COS && onLine(s.e, e, 0.35))) return [];
    let z0 = s.z0;
    for (const o of index.owners(s.e)) if (o.id !== own.id) for (const t of index.stripsOf(o)) {
      const clash = sameLine(s.e, t.e) && (t.e.nx * s.e.nx + t.e.ny * s.e.ny < 0 || o.id < own.id);
      if (clash && t.z0 <= z0 + 0.5 && t.z1 > z0) z0 = t.z1;
    }
    return s.z1 - z0 < 0.5 ? [] : [z0 === s.z0 ? s : { ...s, z0 }];
  });
}
/** Two strips over the same line, to 3 cm at each end, whichever way they face. */
function sameLine(a: SeamEdge, b: SeamEdge): boolean {
  const near = (x: number, y: number, u: number, v: number) => Math.hypot(x - u, y - v) < 0.03;
  return (near(a.x0, a.y0, b.x0, b.y0) && near(a.x1, a.y1, b.x1, b.y1)) || (near(a.x0, a.y0, b.x1, b.y1) && near(a.x1, a.y1, b.x0, b.y0));
}
function stripsBeside(own: SeamOwner, index: SeamIndex): SeamStrip[] {
  const out: SeamStrip[] = [];
  for (const e of own.edges) {
    if (e.hole || e.len < SLIVER_RUN_M) continue;
    const ux = (e.x1 - e.x0) / e.len, uy = (e.y1 - e.y0) / e.len;
    for (const { o, e: f } of index.near(e)) {
      // One of the pair draws: the lower id, or the other when the lower one cannot.
      if (o.id === own.id || (o.id < own.id && o.draws !== false)) continue;
      const vx = (f.x1 - f.x0) / f.len, vy = (f.y1 - f.y0) / f.len;
      if (ux * vx + uy * vy > -COS) continue;
      // f's ends in e's frame: along (t) and outward (d)
      const t0 = (f.x0 - e.x0) * ux + (f.y0 - e.y0) * uy, t1 = (f.x1 - e.x0) * ux + (f.y1 - e.y0) * uy;
      const d0 = (f.x0 - e.x0) * e.nx + (f.y0 - e.y0) * e.ny, d1 = (f.x1 - e.x0) * e.nx + (f.y1 - e.y0) * e.ny;
      // Two outlines are seldom parallel to the centimetre: the slit tapers, and at one end they may touch or run over each
      // other. Each mouth is judged by its own width below (two slits in three were left open for their narrow end).
      if (Math.min(d0, d1) < -SLIVER_LAP_M || Math.max(d0, d1) > SLIVER_MAX_M) continue;
      // and e must lie outside f too (the neighbour's outward side faces back at e)
      const back = (e.x0 - f.x0) * f.nx + (e.y0 - f.y0) * f.ny;
      if (back < -SLIVER_LAP_M) continue;
      const lo = Math.max(0, Math.min(t0, t1)), hi = Math.min(e.len, Math.max(t0, t1));
      if (hi - lo < SLIVER_RUN_M) continue;
      const z0 = Math.max(own.base, o.base), z1 = Math.min(own.top, o.top);
      if (z1 - z0 < 0.5) continue;
      const dAt = (t: number) => d0 + (d1 - d0) * (t - t0) / (t1 - t0 || 1);
      for (const [t, facing] of [[lo, -1], [hi, 1]] as const) {
        const d = dAt(t);
        if (d < SLIVER_MIN_M) continue;
        const px = e.x0 + ux * t, py = e.y0 + uy * t, qx = px + e.nx * d, qy = py + e.ny * d;
        // outward normal (mx, my) = facing * u; travel = left of it: (-my, mx)
        const mx = facing * ux, my = facing * uy, dx = -my, dy = mx;
        // from p to q or q to p, whichever runs along (dx, dy)
        const along = (qx - px) * dx + (qy - py) * dy;
        const [ax, ay, bx, by] = along >= 0 ? [px, py, qx, qy] : [qx, qy, px, py];
        out.push({ e: { x0: ax, y0: ay, x1: bx, y1: by, len: Math.hypot(bx - ax, by - ay), nx: mx, ny: my, hole: false }, z0, z1, other: o.id, gapM: d });
      }
    }
  }
  return mergeStrips(out);
}