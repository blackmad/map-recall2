/** Which captures are worth storing: near a rideable street, and not a near-duplicate of one already chosen. */
import { nearestOnSeg, type Rd, type Seg } from '../../pand-reference/core.ts';

/** Distance to the nearest street, over a grid; Infinity beyond `reach`. */
export function streetDistance(segs: readonly Seg[], reach = 50): (p: Rd) => number {
  const cells = new Map<string, Seg[]>(), c = (v: number) => Math.floor(v / reach);
  for (const s of segs) {
    for (let i = c(Math.min(s.a.x, s.b.x) - reach); i <= c(Math.max(s.a.x, s.b.x) + reach); i++)
      for (let j = c(Math.min(s.a.y, s.b.y) - reach); j <= c(Math.max(s.a.y, s.b.y) + reach); j++) {
        const k = `${i},${j}`, l = cells.get(k); if (l) l.push(s); else cells.set(k, [s]);
      }
  }
  return p => {
    let d = Infinity;
    for (const s of cells.get(`${c(p.x)},${c(p.y)}`) ?? []) d = Math.min(d, nearestOnSeg(p, s).d);
    return d <= reach ? d : Infinity;
  };
}

/** Drops an item closer than `gap` m to one already kept; the input order decides who stays. */
export function thin<T extends Rd>(items: readonly T[], gap: number): T[] {
  if (gap <= 0) return [...items];
  const cells = new Map<string, T[]>(), c = (v: number) => Math.floor(v / gap), out: T[] = [];
  for (const p of items) {
    let near = false;
    for (let i = -1; i <= 1 && !near; i++) for (let j = -1; j <= 1 && !near; j++)
      near = (cells.get(`${c(p.x) + i},${c(p.y) + j}`) ?? []).some(q => Math.hypot(p.x - q.x, p.y - q.y) < gap);
    if (near) continue;
    const k = `${c(p.x)},${c(p.y)}`, l = cells.get(k); if (l) l.push(p); else cells.set(k, [p]);
    out.push(p);
  }
  return out;
}
