// Land under a raised deck (the level model). The survey's polygons over a fly-over are the deck's, so the land cull took
// the ground below away with them and the deck stood over a hole. groundCell.ts keeps those quads (noted here); once the
// cell's surfaces are built, the ones a lower street reaches go again: the street hides them, and their coarse
// triangles would come up through it.
import type { MeshArrays } from '../drape.js';
import { ChunkSet } from './chunks.js';

/** Surfaces that can lie under a deck and hide the land there. */
const LOW = ['park', 'wood', 'square', 'parking', 'lawn', 'bed', 'shrub', 'bark', 'sand', 'parkGravel', 'parkPath', 'garden', 'asphalt', 'klinker', 'brick', 'cycle', 'paving', 'gravel', 'tram', 'water', 'ballast', 'track'] as const;
/** Crossing records whose deck edges the kept land makes worse (check:viaducts --levels): the land stays culled there, as the default has it. */
export const LAND_CULLED: readonly { at: readonly [number, number]; r: number; why: string }[] = [
  { at: [-3425, 3389], r: 39, why: 'auto-ringweg-west-3425-3389: 89.6 m2 of deck edge faults with it, 76.7 + 5 % allowed' },
  { at: [-3585, -3624], r: 18, why: 'auto-ringweg-zuid-3585-3624: 25.6 m2 with it, 16.9 + 5 % allowed' },
];
export const keepsLandCulled = (x: number, y: number): boolean => LAND_CULLED.some(p => Math.hypot(x - p.at[0], y - p.at[1]) <= p.r);
/** Barycentric samples of a triangle: a 5-division grid (21 points). */
const SAMPLES: [number, number][] = [];
for (let i = 0; i <= 5; i++) for (let j = 0; i + j <= 5; j++) SAMPLES.push([i / 5, j / 5]);

/** The quads kept under decks, by the land grid's own index. */
export class UnderDeckQuads {
  private readonly set = new ChunkSet();
  private origin: [number, number] | null = null;
  constructor(private readonly step: number) {}
  get size(): number { return this.set.size; }
  /** A quad, by its centre. */
  add(x: number, y: number): void { const o = this.origin ??= [x, y]; this.set.add(Math.round((x - o[0]) / this.step), Math.round((y - o[1]) / this.step)); }
  has(x: number, y: number): boolean { const o = this.origin; return o !== null && this.set.has(Math.round((x - o[0]) / this.step), Math.round((y - o[1]) / this.step)); }
}

/** Drops the noted land triangles that a surface under the deck reaches. `isLow(x, y, z)`: z is under the deck there, not on it. */
export function dropCoveredLand(built: Record<string, MeshArrays | undefined>, quads: UnderDeckQuads, isLow: (x: number, y: number, z: number) => boolean): void {
  const land = built.land;
  if (!land || !quads.size) return;
  const G = 2, p = land.positions, ix = land.indices, want = new ChunkSet(), mine: number[] = [];
  for (let t = 0; t < ix.length; t += 3) {
    const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3;
    if (!quads.has((p[a] + p[b] + p[c]) / 3, (p[a + 1] + p[b + 1] + p[c + 1]) / 3)) continue;
    mine.push(t);
    for (const [u, v] of SAMPLES) want.add(Math.floor((p[a] + (p[b] - p[a]) * u + (p[c] - p[a]) * v) / G), Math.floor((p[a + 1] + (p[b + 1] - p[a + 1]) * u + (p[c + 1] - p[a + 1]) * v) / G));
  }
  if (!mine.length) return;
  const at = new Map<number, number[][]>(), key = (i: number, j: number) => (i + 1e6) * 4e6 + (j + 1e6);
  for (const l of LOW) {
    const m = built[l]; if (!m) continue;
    const q = m.positions, jx = m.indices;
    for (let t = 0; t < jx.length; t += 3) {
      const a = jx[t] * 3, b = jx[t + 1] * 3, c = jx[t + 2] * 3;
      const x0 = Math.min(q[a], q[b], q[c]), x1 = Math.max(q[a], q[b], q[c]), y0 = Math.min(q[a + 1], q[b + 1], q[c + 1]), y1 = Math.max(q[a + 1], q[b + 1], q[c + 1]);
      let tri: number[] | null | undefined;
      for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G) && tri !== null; i++) for (let j = Math.floor(y0 / G); j <= Math.floor(y1 / G); j++) {
        if (!want.has(i, j)) continue;
        if (tri === undefined) tri = isLow((q[a] + q[b] + q[c]) / 3, (q[a + 1] + q[b + 1] + q[c + 1]) / 3, (q[a + 2] + q[b + 2] + q[c + 2]) / 3) ? [q[a], q[a + 1], q[b], q[b + 1], q[c], q[c + 1]] : null;
        if (tri === null) break;
        const k = key(i, j);
        (at.get(k) ?? at.set(k, []).get(k)!).push(tri);
      }
    }
  }
  const covered = (x: number, y: number) => (at.get(key(Math.floor(x / G), Math.floor(y / G))) ?? []).some(([ax, ay, bx, by, cx, cy]) => {
    const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(d) < 1e-9) return false;
    const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d;
    return u >= 0 && v >= 0 && u + v <= 1;
  });
  // A triangle a street only partly reaches is cut in 25 and loses the pieces the street touches.
  const N = 5, gone = new Set<number>(), extra: number[] = [], ch = { positions: [] as number[], uvs: [] as number[], colors: [] as number[] };
  const base = p.length / 3;
  for (const t of mine) {
    const v = [ix[t], ix[t + 1], ix[t + 2]], at3 = (arr: ArrayLike<number>, w: number, o: number, i: number, j: number) => arr[v[0] * w + o] * (1 - (i + j) / N) + arr[v[1] * w + o] * (i / N) + arr[v[2] * w + o] * (j / N);
    const hit = (i: number, j: number) => covered(at3(p, 3, 0, i, j), at3(p, 3, 1, i, j));
    const hits = new Set<string>(); for (let i = 0; i <= N; i++) for (let j = 0; i + j <= N; j++) if (hit(i, j)) hits.add(`${i},${j}`);
    const cells: [number, number][][] = [];
    for (let i = 0; i < N; i++) for (let j = 0; i + j < N; j++) { cells.push([[i, j], [i + 1, j], [i, j + 1]]); if (i + j < N - 1) cells.push([[i + 1, j], [i + 1, j + 1], [i, j + 1]]); }
    const open = cells.filter(c => !c.some(([i, j]) => hits.has(`${i},${j}`)) && !hit((c[0][0] + c[1][0] + c[2][0]) / 3, (c[0][1] + c[1][1] + c[2][1]) / 3));
    if (open.length === cells.length) continue;
    gone.add(t);
    for (const c of open) for (const [i, j] of c) {
      extra.push(base + ch.positions.length / 3);
      for (let o = 0; o < 3; o++) ch.positions.push(at3(p, 3, o, i, j));
      for (let o = 0; o < 2; o++) ch.uvs.push(at3(land.uvs, 2, o, i, j));
      if (land.colors) for (let o = 0, w = land.colors.length / base; o < w; o++) ch.colors.push(at3(land.colors, w, o, i, j));
    }
  }
  if (!gone.size) return;
  const keep: number[] = [];
  for (let t = 0; t < ix.length; t += 3) if (!gone.has(t)) keep.push(ix[t], ix[t + 1], ix[t + 2]);
  for (const i of extra) keep.push(i);
  const join = (a: ArrayLike<number>, b: number[]) => { const r = Array.from(a); for (const n of b) r.push(n); return r; };
  built.land = { ...land, positions: join(p, ch.positions), indices: keep, uvs: join(land.uvs, ch.uvs), ...(land.colors ? { colors: join(land.colors, ch.colors) } : {}) };
}
