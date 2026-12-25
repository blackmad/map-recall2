// Retaining walls (weird ground, 2026-12-25: the Tussen de Bogen pavement heaped against the Haarlemmer Houttuinen ramp).
//
// The height scan (AHN, resampled to 2 m, drawn on a 5 m grid) has no walls: where a wall holds the higher ground up, the
// field runs from one level to the other over 2 to 6 m, so the pavement at its foot climbed the wall as a slope. The city's
// survey has the walls themselves (BGT `scheiding`, type `muur`). scripts/own-ground/build-ground-walls.ts keeps the ones
// that stand between two levels beside paving (ground-walls-v1); this file levels the ground on either side of them:
//
//   levelAtWalls   the drawn ground: triangles are cut along the wall, those before it take the level at its foot, those
//                  behind it the level at its top;
//   wallFaces      the wall between the two;
//   rideHeight     the same for whoever rides or stands there.
//
// Pure, Node or worker. Default on, off: `?groundWalls=0`.
import { emptyMesh, onHeap, vertex, type MeshArrays } from './drape.js';
import type { HeightFn } from './surface.js';
import type { GroundLayer } from './groundCell.js';

/** One straight stretch of wall in the game frame, metres; the lower ground lies left of a→b. `low`, `high`: how far from the wall each side's own level starts. */
export interface GroundWall { ax: number; ay: number; bx: number; by: number; low: number; high: number }
/** ground-walls-v1/walls.json.gz: per wall ax, ay, bx − ax, by − ay in centimetres, then low and high in decimetres. */
export interface GroundWallsExtract { version: 1; source: string; walls: number[] }
export const GROUND_WALLS_FILE = 'ground-walls-v1/walls.json.gz';

/** Past a wall's end the step runs out over this, metres. */
export const WALL_END_M = 0.6;
/** Past the smeared strip the drawn ground returns to the land grid's own surface over this, metres. */
export const WALL_FADE_M = 3;
/** Only what lies on the ground: a triangle further off it is a deck, a roof or a stair. */
const ON_GROUND_M = 0.4;
/** A bollard, bench or hedge on the ground reaches no higher over it. */
const STANDS_M = 3;
/** A wall lower than this at a point needs no face there. */
const FACE_MIN_M = 0.12;
/** Half the drawn wall's thickness, how far its foot goes into the ground, and how far its top stands over the higher ground, metres. */
const HALF_M = 0.12, FOOT_M = 0.4, TOP_M = 0.06;
const FACE: [number, number, number] = [0.60, 0.56, 0.52], CAP: [number, number, number] = [0.70, 0.68, 0.64];

export function readGroundWalls(e: GroundWallsExtract): GroundWall[] {
  const out: GroundWall[] = [];
  for (let i = 0; i + 5 < e.walls.length; i += 6) {
    const [ax, ay, dx, dy, low, high] = e.walls.slice(i, i + 6);
    out.push({ ax: ax / 100, ay: ay / 100, bx: (ax + dx) / 100, by: (ay + dy) / 100, low: low / 10, high: high / 10 });
  }
  return out;
}

const BUCKET = 32, bucketKey = (i: number, j: number) => (i + 4096) * 8192 + (j + 4096);
/** Where a point lies by a wall: metres along it, off it (positive on the low side), and how much of the step is left past its ends. */
interface At { t: number; d: number; end: number }

export class WallIndex {
  private readonly buckets = new Map<number, GroundWall[]>();
  constructor(readonly walls: readonly GroundWall[]) {
    for (const w of walls) {
      const pad = Math.max(w.low, w.high) + WALL_FADE_M;
      for (let i = Math.floor((Math.min(w.ax, w.bx) - pad) / BUCKET); i <= Math.floor((Math.max(w.ax, w.bx) + pad) / BUCKET); i++)
        for (let j = Math.floor((Math.min(w.ay, w.by) - pad) / BUCKET); j <= Math.floor((Math.max(w.ay, w.by) + pad) / BUCKET); j++) {
          const k = bucketKey(i, j), list = this.buckets.get(k);
          if (list) list.push(w); else this.buckets.set(k, [w]);
        }
    }
  }

  near(x: number, y: number): readonly GroundWall[] | undefined { return this.buckets.get(bucketKey(Math.floor(x / BUCKET), Math.floor(y / BUCKET))); }

  static at(w: GroundWall, x: number, y: number): At {
    const dx = w.bx - w.ax, dy = w.by - w.ay, l = Math.hypot(dx, dy) || 1, t = ((x - w.ax) * dx + (y - w.ay) * dy) / l;
    return { t, d: (dx * (y - w.ay) - dy * (x - w.ax)) / l, end: Math.max(0, 1 - Math.max(0, -t, t - l) / WALL_END_M) };
  }

  /** The ground's own height `reach` metres off the wall on one side, beside station `t`. */
  static level(w: GroundWall, t: number, side: 1 | -1, off: number, ground: HeightFn): number {
    const dx = w.bx - w.ax, dy = w.by - w.ay, l = Math.hypot(dx, dy) || 1, s = Math.max(0, Math.min(l, t)), d = side * off;
    return ground(w.ax + (dx * s - dy * d) / l, w.ay + (dy * s + dx * d) / l);
  }

  /**
   * How far the ground at a point moves: down before a wall, up behind it. `drawn` is what lies there now (the land grid's
   * surface, or the relief for a rider), `sideOf` which side a point counts as (a vertex on the wall itself belongs to its
   * triangle's side).
   */
  shift(x: number, y: number, ground: HeightFn, drawn: () => number, sideOf: (w: GroundWall, d: number) => 1 | -1 = (_, d) => (d >= 0 ? 1 : -1)): number {
    let best = 0, rank = 0;
    for (const w of this.near(x, y) ?? []) {
      const p = WallIndex.at(w, x, y);
      if (p.end <= 0) continue;
      const side = sideOf(w, p.d), d = Math.max(0, p.d * side), reach = side > 0 ? w.low : w.high;
      if (d >= reach + WALL_FADE_M) continue;
      // The nearest wall rules; one the point only lies past the end of comes after one it lies beside.
      const r = p.end / (0.2 + d);
      if (r <= rank) continue;
      const z = drawn(), to = WallIndex.level(w, p.t, side, Math.max(d, reach), ground), k = p.end * (d <= reach ? 1 : 1 - (d - reach) / WALL_FADE_M);
      const move = side > 0 ? Math.min(0, to - z) : Math.max(0, to - z);
      rank = r; best = move * k;
    }
    return best;
  }

  /** The ground a rider stands on. */
  ride(x: number, y: number, ground: HeightFn): number {
    const z = ground(x, y);
    return this.near(x, y) ? z + this.shift(x, y, ground, () => z) : z;
  }
}

/** The layers that lie on the ground; the land itself with them. Decks, quays, water and rails keep their own height. */
const LEVELLED: ReadonlySet<GroundLayer> = new Set<GroundLayer>(['land', 'park', 'wood', 'square', 'parking', 'lawn', 'bed', 'shrub', 'bark', 'sand', 'parkGravel', 'parkPath', 'asphalt', 'klinker', 'klinkerRun', 'brick', 'cycle', 'paving', 'gravel', 'kerb', 'paint', 'garden', 'bare', 'turf', 'clay']);
/** What stands on it: moved with the ground under it, never cut. */
const STANDING: readonly GroundLayer[] = ['bollard', 'furniture', 'hedge'];

export interface WallLevelling {
  walls: WallIndex;
  /** The relief. */ ground: HeightFn;
  /** The surface the pieces were draped on. */ drawn: HeightFn;
  /** Places the walls leave alone (tunnel cuts, decks). */ off?: (x: number, y: number) => boolean;
}

type V = { x: number; y: number; z: number; u: number; v: number; c?: [number, number, number] };
const mix = (a: V, b: V, t: number): V => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, u: a.u + (b.u - a.u) * t, v: a.v + (b.v - a.v) * t, ...(a.c && b.c ? { c: [0, 1, 2].map(i => a.c![i] + (b.c![i] - a.c![i]) * t) as [number, number, number] } : {}) });

/** Cut a convex polygon along the wall's line, where the wall (with its ends' run-out) crosses it. */
function cutAlong(poly: V[], w: GroundWall): V[][] {
  const at = poly.map(p => WallIndex.at(w, p.x, p.y)), d = at.map(a => (Math.abs(a.d) < 1e-4 ? 0 : a.d));
  if (!d.some(v => v > 0) || !d.some(v => v < 0)) return [poly];
  const sides: [V[], V[]] = [[], []], l = Math.hypot(w.bx - w.ax, w.by - w.ay);
  let t0 = Infinity, t1 = -Infinity;
  const note = (p: V) => { const t = WallIndex.at(w, p.x, p.y).t; t0 = Math.min(t0, t); t1 = Math.max(t1, t); };
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length;
    if (d[i] >= 0) sides[0].push(poly[i]);
    if (d[i] <= 0) sides[1].push(poly[i]);
    if (d[i] === 0) note(poly[i]);
    if (d[i] * d[j] < 0) { const p = mix(poly[i], poly[j], d[i] / (d[i] - d[j])); sides[0].push(p); sides[1].push(p); note(p); }
  }
  if (t1 < -WALL_END_M || t0 > l + WALL_END_M) return [poly];
  return sides.filter(s => s.length >= 3);
}

/** Level the drawn ground on both sides of the walls. Changes `built` in place; says how many triangles moved. */
export function levelAtWalls(built: Partial<Record<GroundLayer, MeshArrays>>, o: WallLevelling): number {
  let moved = 0;
  if (!o.walls.walls.length) return moved;
  for (const layer of LEVELLED) {
    const m = built[layer];
    if (!m?.indices.length) continue;
    const P = m.positions, hit: number[] = [], lists: GroundWall[][] = [];
    for (let t = 0; t < m.indices.length; t += 3) {
      const a = m.indices[t] * 3, b = m.indices[t + 1] * 3, c = m.indices[t + 2] * 3;
      const near = new Set<GroundWall>();
      for (const k of [a, b, c]) for (const w of o.walls.near(P[k], P[k + 1]) ?? []) near.add(w);
      if (!near.size) continue;
      const x0 = Math.min(P[a], P[b], P[c]), x1 = Math.max(P[a], P[b], P[c]), y0 = Math.min(P[a + 1], P[b + 1], P[c + 1]), y1 = Math.max(P[a + 1], P[b + 1], P[c + 1]);
      const list = [...near].filter(w => { const r = Math.max(w.low, w.high) + WALL_FADE_M; return Math.min(w.ax, w.bx) - r < x1 && Math.max(w.ax, w.bx) + r > x0 && Math.min(w.ay, w.by) - r < y1 && Math.max(w.ay, w.by) + r > y0; });
      if (list.length) { hit.push(t); lists.push(list); }
    }
    if (!hit.length) continue;
    const src = onHeap(m), indices: number[] = [], out: MeshArrays = { positions: src.positions, uvs: src.uvs, indices, ...(src.colors ? { colors: src.colors } : {}) };
    const read = (i: number): V => ({ x: src.positions[i * 3], y: src.positions[i * 3 + 1], z: src.positions[i * 3 + 2], u: src.uvs[i * 2], v: src.uvs[i * 2 + 1], ...(src.colors ? { c: [src.colors[i * 3], src.colors[i * 3 + 1], src.colors[i * 3 + 2]] as [number, number, number] } : {}) });
    let h = 0;
    for (let t = 0; t < src.indices.length; t += 3) {
      const tri = [src.indices[t], src.indices[t + 1], src.indices[t + 2]];
      if (hit[h] !== t) { indices.push(...tri); continue; }
      const walls = lists[h++], corners = tri.map(read);
      const cx = (corners[0].x + corners[1].x + corners[2].x) / 3, cy = (corners[0].y + corners[1].y + corners[2].y) / 3, cz = (corners[0].z + corners[1].z + corners[2].z) / 3;
      if (Math.abs(cz - o.drawn(cx, cy)) > ON_GROUND_M || o.off?.(cx, cy)) { indices.push(...tri); continue; }
      let pieces: V[][] = [corners];
      for (const w of walls) pieces = pieces.flatMap(p => cutAlong(p, w));
      let any = pieces.length > 1;
      const placed = pieces.map(p => {
        const mx = p.reduce((s, q) => s + q.x, 0) / p.length, my = p.reduce((s, q) => s + q.y, 0) / p.length;
        const side = (w: GroundWall, d: number): 1 | -1 => (Math.abs(d) > 0.02 ? (d > 0 ? 1 : -1) : WallIndex.at(w, mx, my).d >= 0 ? 1 : -1);
        return p.map(q => { const dz = o.walls.shift(q.x, q.y, o.ground, () => o.drawn(q.x, q.y), side); if (Math.abs(dz) > 0.005) any = true; return { ...q, z: q.z + dz }; });
      });
      if (!any) { indices.push(...tri); continue; }
      moved++;
      for (const p of placed) {
        const id = p.map(q => { const i = vertex(out, q.x, q.y, q.z, q.c); out.uvs[i * 2] = q.u; out.uvs[i * 2 + 1] = q.v; return i; });
        for (let i = 1; i + 1 < id.length; i++) indices.push(id[0], id[i], id[i + 1]);
      }
    }
    built[layer] = out;
  }
  for (const layer of STANDING) {
    const m = built[layer], P = m?.positions;
    if (!m || !P) continue;
    let own: number[] | null = null;
    for (let i = 0; i < P.length; i += 3) {
      if (!o.walls.near(P[i], P[i + 1]) || o.off?.(P[i], P[i + 1])) continue;
      const z = o.drawn(P[i], P[i + 1]);
      if (P[i + 2] < z - ON_GROUND_M || P[i + 2] > z + STANDS_M) continue;
      const dz = o.walls.shift(P[i], P[i + 1], o.ground, () => z);
      if (Math.abs(dz) > 0.005) (own ??= Array.from(P))[i + 2] += dz;
    }
    if (own) built[layer] = { ...onHeap(m), positions: own };
  }
  return moved;
}

/** The walls this cell owns, each from under the lower ground to just over the higher. */
export function wallFaces(owns: (x: number, y: number) => boolean, o: WallLevelling): MeshArrays {
  const m = emptyMesh(true);
  type P3 = [number, number, number];
  const quad = (a: P3, b: P3, c: P3, d: P3, col: P3) => { const v = [a, b, c, d].map(p => vertex(m, p[0], p[1], p[2], col)); m.indices.push(v[0], v[1], v[2], v[0], v[2], v[3]); };
  for (const w of o.walls.walls) {
    const dx = w.bx - w.ax, dy = w.by - w.ay, l = Math.hypot(dx, dy);
    if (!(l > 0) || !owns((w.ax + w.bx) / 2, (w.ay + w.by) / 2)) continue;
    const ux = dx / l, uy = dy / l, n = Math.max(1, Math.ceil(l / 2)), side = (p: Station, s: number, z: number): P3 => [p.x - uy * s, p.y + ux * s, z];
    interface Station { x: number; y: number; lo: number; hi: number; off: boolean }
    const st: Station[] = Array.from({ length: n + 1 }, (_, i) => {
      const t = l * i / n, x = w.ax + ux * t, y = w.ay + uy * t, z = o.drawn(x, y);
      return { x, y, lo: Math.min(z, WallIndex.level(w, t, 1, w.low, o.ground)), hi: Math.max(z, WallIndex.level(w, t, -1, w.high, o.ground)), off: !!o.off?.(x, y) };
    });
    const drawn = (i: number) => i >= 0 && i < n && !st[i].off && !st[i + 1].off && Math.max(st[i].hi - st[i].lo, st[i + 1].hi - st[i + 1].lo) >= FACE_MIN_M;
    for (let i = 0; i < n; i++) {
      if (!drawn(i)) continue;
      const a = st[i], b = st[i + 1], A = a.hi + TOP_M, B = b.hi + TOP_M;
      quad(side(b, HALF_M, b.lo - FOOT_M), side(a, HALF_M, a.lo - FOOT_M), side(a, HALF_M, A), side(b, HALF_M, B), FACE);
      quad(side(a, -HALF_M, a.lo - FOOT_M), side(b, -HALF_M, b.lo - FOOT_M), side(b, -HALF_M, B), side(a, -HALF_M, A), FACE);
      quad(side(a, -HALF_M, A), side(b, -HALF_M, B), side(b, HALF_M, B), side(a, HALF_M, A), CAP);
      if (!drawn(i - 1)) quad(side(a, HALF_M, a.lo - FOOT_M), side(a, -HALF_M, a.lo - FOOT_M), side(a, -HALF_M, A), side(a, HALF_M, A), FACE);
      if (!drawn(i + 1)) quad(side(b, -HALF_M, b.lo - FOOT_M), side(b, HALF_M, b.lo - FOOT_M), side(b, HALF_M, B), side(b, -HALF_M, B), FACE);
    }
  }
  return m;
}
