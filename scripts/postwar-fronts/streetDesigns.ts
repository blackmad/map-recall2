/** Which flats to photograph so that every design is read once per place (street-photos.ts). */
import type { StreetWall } from './street-walls-list.ts';

type Point = { x: number; y: number };
const far = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y), middle = (w: { left: Point; right: Point }): Point => ({ x: (w.left.x + w.right.x) / 2, y: (w.left.y + w.right.y) / 2 });
/** Flats of one design are a year apart at most, as long and as high within these, and this close (m): tighter than a twin (streetTwins.ts). */
const YEARS = 1, LEN_M = 0.7, TOP_M = 1.2, REACH_M = 150;
/** An end wall of the list and a wall are one when their middles are this close (m). */
const SAME_M = 1.5;
/** Longer walls are no front of one building but a block of galleries (m). */
const LONGEST_M = 72;

/** `walls`: the flat to photograph first, then others of the design; `covers`: how many flats it stands for. */
export type Design = { walls: StreetWall[]; covers: number };
/** The flats without a front, by design, the most common first. A flat that was photographed before is not tried again. */
export function designs(pands: ReadonlyMap<string, readonly StreetWall[]>, known: { has: (id: string) => boolean; shot: (id: string) => boolean; ends: readonly { id: string; left: Point; right: Point }[] }): Design[] {
  const ends = new Map<string, Point[]>();
  for (const e of known.ends) { const id = e.id.slice(-16); ends.set(id, [...(ends.get(id) ?? []), middle(e)]); }
  const fronts: StreetWall[] = [], cells = new Map<string, StreetWall[]>(), cell = (p: Point) => [Math.floor(p.x / REACH_M), Math.floor(p.y / REACH_M)];
  for (const [id, walls] of pands) {
    if (known.has(id)) continue;
    const front = walls.filter(w => w.streetM !== null && w.lenM <= LONGEST_M && !ends.get(id)?.some(e => far(e, middle(w)) < SAME_M)).sort((p, q) => p.streetM! - q.streetM!)[0];
    if (!front) continue;
    fronts.push(front);
    const key = cell(front.left).join(); cells.set(key, [...(cells.get(key) ?? []), front]);
  }
  const like = (w: StreetWall) => {
    const [x, y] = cell(w.left), out: StreetWall[] = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const v of cells.get(`${x + i},${y + j}`) ?? [])
      if (Math.abs(v.year - w.year) <= YEARS && Math.abs(v.lenM - w.lenM) <= LEN_M && Math.abs(v.topM - w.topM) <= TOP_M && far(v.left, w.left) <= REACH_M) out.push(v);
    return out;
  };
  const near = new Map(fronts.map(w => [w, like(w)])), covered = new Set<StreetWall>(), out: Design[] = [];
  for (const w of [...fronts].sort((p, q) => near.get(q)!.length - near.get(p)!.length || (p.id < q.id ? -1 : 1))) {
    if (covered.has(w)) continue;
    const fresh = near.get(w)!.filter(v => !covered.has(v));
    for (const v of fresh) covered.add(v);
    // The typical one first: the nearest to its street is often the odd one, with a shop or a shed before it.
    const usual = fresh.map(v => v.streetM!).sort((p, q) => p - q)[fresh.length >> 1];
    const tries = fresh.filter(v => !known.shot(v.id)).sort((p, q) => Math.abs(p.streetM! - usual) - Math.abs(q.streetM! - usual) || (p.id < q.id ? -1 : 1));
    if (tries.length) out.push({ walls: tries, covers: fresh.length });
  }
  return out.sort((p, q) => q.covers - p.covers);
}
/** A design that stands for many flats is read twice, so that one odd flat does not speak for all. */
export const readTimes = (d: Design): number => (d.covers >= 12 ? 2 : 1);

/** A front in photos of at most about 14 m of wall, a margin (m) beyond either side of each part. */
export function pieces(lenM: number, marginM: number): [number, number][] {
  const n = Math.max(1, Math.ceil(lenM / 14));
  return Array.from({ length: n }, (_, k) => [k * lenM / n - marginM, (k + 1) * lenM / n + marginM]);
}
