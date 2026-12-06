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

export type UnionFootprint = {fp: Footprint; pieces: number; holes: number; members: Set<string>};

const area = (r: [number, number][]) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

/** Union of footprints (RD metres). Coordinates are snapped to 1 cm first so touching BAG outlines weld. */
export function unionFootprint(id: string, parts: Footprint[]): UnionFootprint {
  if (!parts.length) throw new Error('unionFootprint: no parts');
  const snap = (v: number) => Math.round(v * 100) / 100;
  const polys: Polygon[] = parts.map(p => [p.ring.map(q => [snap(q.x), snap(q.y)] as [number, number])]);
  const mp = polygonClipping.union(polys[0], ...polys.slice(1));
  const best = mp.map(poly => ({poly, a: Math.abs(area(poly[0] as [number, number][]))})).sort((x, y) => y.a - x.a)[0].poly;
  const ring: Rd[] = (best[0] as [number, number][]).map(([x, y]) => ({x, y}));
  return {fp: {id, ring, height: Math.max(...parts.map(p => p.height))}, pieces: mp.length, holes: best.length - 1, members: new Set(parts.map(p => p.id))};
}

/** The neighbourhood without the complex's own members (they are not obstacles to its walls). */
export const withoutMembers = <T extends {id: string}>(others: T[], members: Set<string>): T[] => others.filter(o => !members.has(o.id));
