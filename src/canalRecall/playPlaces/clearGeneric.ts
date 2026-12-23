// The park extract (parks-v1) draws generic play pieces at mapped points, and its survey fence round the same place. Where a
// place is built from photos those would stand inside the real thing, so they are taken out of the extract. Pure; run by
// scripts/own-ground/clear-play-places.ts over the published cells and by the fetch before it writes one.
import { decodeLine, encodeLine, type ParksCell } from '../ownGround/parks';
import { toLocal } from '../ownGround/gameFrame';
import { offsetFrom } from '../streetIcons/soup';
import { PLAY_PLACES } from './index';

const PLAY = new Set<string>(['swing', 'slide', 'sandpit', 'climb', 'seesaw', 'springy', 'playhouse', 'structure']);
type P = readonly [number, number];
const inside = (p: P, ring: readonly P[]): boolean => {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if ((ring[i][1] > p[1]) !== (ring[j][1] > p[1]) && p[0] < (ring[j][0] - ring[i][0]) * (p[1] - ring[i][1]) / (ring[j][1] - ring[i][1]) + ring[i][0]) c = !c;
  return c;
};
const edgeDistance = (p: P, ring: readonly P[]): number => Math.min(...ring.map((a, i) => {
  const b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t);
}));
/** A ring of a place in the ground's own metres. */
const local = (place: (typeof PLAY_PLACES)[number], ring: readonly P[]): P[] => ring.map(q => toLocal(...offsetFrom(place.origin[0], place.origin[1], ...q)) as P);

/** The wall lines of an extract cell without the stretches inside a place's `noWall` ring. */
export function clearWalls<L extends { k: string; g: number[] }>(all: L[]): { lines: L[]; removed: number } {
  const bare = PLAY_PLACES.flatMap(p => p.noWall ? [local(p, p.noWall)] : []);
  let removed = 0;
  const lines = all.flatMap(l => {
    if (l.k !== 'wall') return [l];
    const g = decodeLine(l.g), out = g.map(q => !bare.some(b => inside(q as unknown as P, b)));
    if (out.every(Boolean)) return [l];
    removed++;
    // what is left of an open wall is the longest stretch outside; a closed outline just loses its corners inside
    const closed = Math.hypot(g[0][0] - g[g.length - 1][0], g[0][1] - g[g.length - 1][1]) < 0.15;
    let kept = g.filter((_, i) => out[i]);
    if (closed) { if (kept.length < 3) return []; kept = [...kept.filter((q, i) => !i || q !== kept[0]), kept[0]]; }
    else { let best: typeof g = [], run: typeof g = []; g.forEach((q, i) => { run = out[i] ? [...run, q] : []; if (run.length > best.length) best = run; }); if (best.length < 2) return []; kept = best; }
    return [{ ...l, g: encodeLine(kept) }];
  });
  return { lines, removed };
}

export function clearGeneric(cell: ParksCell): { cell: ParksCell; points: number; lines: number; hedge: number } {
  const rings = PLAY_PLACES.map(p => local(p, p.outline));
  const seats = PLAY_PLACES.flatMap(p => p.noBench ? [local(p, p.noBench)] : []);
  const points = cell.points.filter(q => !(PLAY.has(q.k) ? rings : q.k === 'bench' ? seats : []).some(r => inside([q.p[0] / 10, q.p[1] / 10], r)));
  const walls = clearWalls(cell.lines), lines = walls.lines.filter(l => l.k !== 'fence' || !rings.some(r => { const g = decodeLine(l.g); return g.length > 0 && g.every(q => edgeDistance(q as unknown as P, r) < 0.8); }));
  const bare = PLAY_PLACES.flatMap(p => p.noHedge ? [local(p, p.noHedge)] : []);
  let hedge = 0;
  const hedges = cell.hedges.map(h => h.map(r => {
    const g = decodeLine(r), kept = g.filter(q => !bare.some(b => inside(q as unknown as P, b)));
    if (kept.length === g.length || kept.length < 4) return r;
    hedge += g.length - kept.length; return encodeLine(kept);
  }));
  return { cell: !hedge && !walls.removed && points.length === cell.points.length && lines.length === cell.lines.length ? cell : { ...cell, points, lines, hedges }, points: cell.points.length - points.length, lines: walls.removed + walls.lines.length - lines.length, hedge };
}
