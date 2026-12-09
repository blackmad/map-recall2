/**
 * One footprint for a housing complex drawn over many BAG panden (lane blocks-spaarndam-20261206): the union of the
 * members' outlines, so the brief and the wall lines see the complex's street fronts as whole walls and the party walls
 * between members disappear. Members are left out of the neighbours by `withoutMembers`.
 *
 * Only the outer ring of the largest piece is kept: a court inside a perimeter block has no panorama, and a member that
 * does not touch the rest (a stray of the centroid join) is reported in `pieces` rather than silently merged.
 */
import polygonClipping, {type Polygon} from 'polygon-clipping';
import type {Footprint, Rd} from './core.ts';

export type UnionFootprint = {fp: Footprint; pieces: number; holes: number; members: Set<string>;
  /** The outer ring of every piece, largest first (lane blocks-gratama-apollo-20261209: a villa park of detached rows, where
   * the largest piece alone left most fronts out of the brief; landmark-brief.ts --all-pieces). */
  all: Footprint[]};

const area = (r: [number, number][]) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

/** Union of footprints (RD metres). Coordinates are snapped to 1 cm first so touching BAG outlines weld. */
export function unionFootprint(id: string, parts: Footprint[]): UnionFootprint {
  if (!parts.length) throw new Error('unionFootprint: no parts');
  const snap = (v: number) => Math.round(v * 100) / 100;
  const polys: Polygon[] = parts.map(p => [p.ring.map(q => [snap(q.x), snap(q.y)] as [number, number])]);
  const mp = polygonClipping.union(polys[0], ...polys.slice(1));
  const ranked = mp.map(poly => ({poly, a: Math.abs(area(poly[0] as [number, number][]))})).sort((x, y) => y.a - x.a), best = ranked[0].poly;
  const height = Math.max(...parts.map(p => p.height));
  const all = ranked.map(({poly}) => ({id, ring: (poly[0] as [number, number][]).map(([x, y]): Rd => ({x, y})), height}));
  return {fp: all[0], pieces: mp.length, holes: best.length - 1, members: new Set(parts.map(p => p.id)), all};
}

/** The neighbourhood without the complex's own members (they are not obstacles to its walls). */
export const withoutMembers = <T extends {id: string}>(others: T[], members: Set<string>): T[] => others.filter(o => !members.has(o.id));

export type ShellSurface = {type: string; rings: number[][][]};
/**
 * Merge quad walls (3DBAG WallSurface rings, [x, y, z] with y up) of neighbouring complex members that share a vertical edge
 * and stand in one plane: within 3 cm of the line through their far edges, the shared edge's foot and top within 25 cm of
 * each other and of that line (block-complex-prepare.ts --merge-coplanar; De Bazel's woonblok C runs its party lines through
 * the staircases, so a staircase window straddled two walls). Other surfaces pass through unchanged.
 */
export function mergeCoplanar(surfs: ShellSurface[]): {surfaces: ShellSurface[]; merged: number} {
  type E = {i: number[]; x: number; z: number; yb: number; yt: number};
  const edges = (r: number[][]): E[] | null => {
    if (r.length !== 4) return null;
    const out: E[] = [];
    for (let a = 0; a < 4; a++) for (let c = a + 1; c < 4; c++) {
      if (Math.hypot(r[a][0] - r[c][0], r[a][2] - r[c][2]) > 0.01) continue;
      const [lo, hi] = r[a][1] < r[c][1] ? [a, c] : [c, a];
      out.push({i: [lo, hi], x: r[a][0], z: r[a][2], yb: r[lo][1], yt: r[hi][1]});
    }
    return out.length === 2 ? out : null;
  };
  const list = surfs.slice();
  let merged = 0, again = true;
  while (again) {
    again = false;
    outer: for (let p = 0; p < list.length; p++) {
      if (list[p].type !== 'WallSurface') continue;
      const A = list[p].rings[0], eA = edges(A);
      if (!eA) continue;
      for (let q = 0; q < list.length; q++) {
        if (q === p || list[q].type !== 'WallSurface') continue;
        const B = list[q].rings[0], eB = edges(B);
        if (!eB) continue;
        for (const [ka, ea] of eA.entries()) for (const [kb, eb] of eB.entries()) {
          if (Math.hypot(ea.x - eb.x, ea.z - eb.z) > 0.05 || Math.abs(ea.yb - eb.yb) > 0.25 || Math.abs(ea.yt - eb.yt) > 0.25) continue;
          const fa = eA[1 - ka], fb = eB[1 - kb], L = Math.hypot(fb.x - fa.x, fb.z - fa.z);
          if (L < 0.5) continue;
          const u = ((ea.x - fa.x) * (fb.x - fa.x) + (ea.z - fa.z) * (fb.z - fa.z)) / (L * L);
          const off = Math.abs((ea.x - fa.x) * (fb.z - fa.z) - (ea.z - fa.z) * (fb.x - fa.x)) / L;
          if (u <= 0.02 || u >= 0.98 || off > 0.03) continue;
          if (Math.abs(fa.yt + u * (fb.yt - fa.yt) - ea.yt) > 0.25 || Math.abs(fa.yb + u * (fb.yb - fa.yb) - ea.yb) > 0.25) continue;
          const ring = A.map(pt => pt.slice());
          ring[ea.i[0]] = B[fb.i[0]].slice(); ring[ea.i[1]] = B[fb.i[1]].slice();
          list[p] = {type: 'WallSurface', rings: [ring]};
          list.splice(q, 1);
          merged++; again = true;
          break outer;
        }
      }
    }
  }
  return {surfaces: list, merged};
}
