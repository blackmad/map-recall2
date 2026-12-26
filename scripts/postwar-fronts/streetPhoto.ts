/** From what the readers found on a street front's straight photos to a front the game can draw (street-reads.ts). */
import type { EndOpening } from '../../src/canalRecall/postwarKit/endWalls.ts';
import type { ReadBalcony, ReadStreet, StairStrip } from '../../src/canalRecall/postwarKit/readStreet.ts';
import { cleanOpenings, type FoundBox } from './endReads.ts';

/** A photo of (a part of) a front: metres along the front at its left and right edge, its height (m), pixels a metre. */
export type StreetCut = { key: string; s0: number; s1: number; front: number; top: number; px: number };
/** What the balcony reader says of one photo: places in hundredths of its width and height. */
export type CutAnswer = { key: string; balconies: { kind: 'out' | 'in' | 'both' | 'gallery' | 'rail'; x: [number, number]; y: [number, number]; front: string; colour: string; sure: number }[]; stairs: { x: [number, number]; y: [number, number] }[]; storeys: number; hidden: string | null };

const median = (v: number[]) => { const s = [...v].sort((p, q) => p - q); return s[s.length >> 1]; };
const overlap = (p: { a0: number; a1: number }, q: { a0: number; a1: number }) => Math.min(p.a1, q.a1) - Math.max(p.a0, q.a0);

/** The windows and doors of all photos of a front, in its own metres; a reason when they do not settle it. */
export function streetOpenings(cuts: readonly StreetCut[], boxesOf: (key: string) => readonly FoundBox[] | undefined, topM: number): EndOpening[] | string {
  const front = cuts[0].front, px = 60, boxes: FoundBox[] = [];
  for (const cut of cuts) {
    const found = boxesOf(cut.key), width = (cut.s1 - cut.s0) * cut.px, high = cut.top * cut.px;
    if (!found) return 'a photo is not read';
    for (const [kind, sure, x0, y0, x1, y1] of found) {
      // Cut by the photo's own edge: the next photo has it whole.
      if (x0 <= 2 || x1 >= width - 2) continue;
      const a0 = cut.s0 + x0 / cut.px, a1 = cut.s0 + x1 / cut.px, mid = (a0 + a1) / 2;
      if (mid < 0.2 || mid > front - 0.2) continue;
      boxes.push([kind, sure, Math.max(0.06, a0) * px, y0 / cut.px * px, Math.min(front - 0.06, a1) * px, Math.min(high, y1) / cut.px * px]);
    }
  }
  return cleanOpenings({ id: cuts[0].key, lenM: front, topM, ppm: px, w: front * px + 4, h: cuts[0].top * px, foliage: 0, distM: 10 }, boxes);
}

/** A balcony door's width, and the least window left beside it (m). */
const DOOR_M = 0.9, BESIDE_M = 0.7;
/** The balcony door behind a balcony, cut out of the window found there; the window keeps the rest. */
export function balconyDoors(openings: readonly EndOpening[], balconies: readonly ReadBalcony[]): { openings: EndOpening[]; balconies: ReadBalcony[] } {
  const left = [...openings];
  const done = balconies.map(b => {
    // The window most of whose width stands over this balcony, or that covers most of the balcony.
    const at = left.map((o, i) => ({ o, i, share: o.sillM > b.deckM - 0.3 && o.sillM < b.deckM + 1.6 && !(o.door && o.sillM < 0.3 && b.deckM > 1) ? overlap(o, b) : 0 })).filter(c => c.share > 0.4).sort((p, q) => q.share - p.share)[0];
    if (!at) return b;
    const { o, i } = at, headM = o.headM, wide = o.a1 - o.a0;
    if (wide < DOOR_M + BESIDE_M) { left.splice(i, 1); return { ...b, door: { a0: o.a0, a1: o.a1, headM } }; }
    // At the end of the window that the balcony reaches past; with both ends inside, the one further in.
    const right = b.a1 - o.a1 > o.a0 - b.a0, door = right ? { a0: o.a1 - DOOR_M, a1: o.a1 } : { a0: o.a0, a1: o.a0 + DOOR_M };
    const row = openings.filter(q => q !== o && !q.door && Math.abs(q.headM - o.headM) < 0.4 && q.sillM > b.deckM + 0.4).map(q => q.sillM);
    left[i] = { ...o, a0: right ? o.a0 : o.a0 + DOOR_M, a1: right ? o.a1 - DOOR_M : o.a1, sillM: o.sillM > b.deckM + 0.4 ? o.sillM : row.length ? median(row) : b.deckM + 0.8 };
    return { ...b, door: { ...door, headM } };
  });
  return { openings: left, balconies: done };
}

const SLAB_M = 0.18, SURE = 40;
/** The balconies of all photos of a front: neighbours that touch are one, those of a column and a row line up. */
export function streetBalconies(cuts: readonly StreetCut[], answers: ReadonlyMap<string, CutAnswer>): ReadBalcony[] {
  const front = cuts[0].front, found: ReadBalcony[] = [];
  for (const cut of cuts) for (const b of answers.get(cut.key)?.balconies ?? []) {
    if (b.kind === 'rail' || b.sure < SURE) continue;
    const at = (x: number) => Math.max(0.06, Math.min(front - 0.06, cut.s0 + x / 100 * (cut.s1 - cut.s0)));
    const hex = /^#[0-9a-f]{6}$/i.test(b.colour) ? b.colour.toLowerCase() : '#e4e2da';
    const made: ReadBalcony = { a0: at(b.x[0]), a1: at(b.x[1]), deckM: b.y[0] / 100 * cut.top + SLAB_M, ...(b.kind === 'in' || b.kind === 'both' ? { framed: true as const } : {}), front: b.front === 'panel' || b.front === 'brick' || b.front === 'glass' ? 'panel' : 'bars', hex };
    if (made.a1 - made.a0 < 0.8) continue;
    const same = found.find(q => Math.abs(q.deckM - made.deckM) < 0.7 && overlap(q, made) > -0.15);
    if (same) { same.a0 = Math.min(same.a0, made.a0); same.a1 = Math.max(same.a1, made.a1); } else found.push(made);
  }
  return found.map(b => {
    const column = found.filter(q => Math.abs(q.a0 - b.a0) < 0.6 && Math.abs(q.a1 - b.a1) < 0.6), row = found.filter(q => Math.abs(q.deckM - b.deckM) < 0.5);
    return { ...b, a0: median(column.map(q => q.a0)), a1: median(column.map(q => q.a1)), deckM: median(row.map(q => q.deckM)) };
  });
}

/** A strip of stair glass is this wide and at least this high (m). */
const STRIP = { minM: 0.4, maxM: 3.2, highM: 2.2 } as const;
export function streetStairs(cuts: readonly StreetCut[], answers: ReadonlyMap<string, CutAnswer>): StairStrip[] {
  const out: StairStrip[] = [];
  for (const cut of cuts) for (const s of answers.get(cut.key)?.stairs ?? []) {
    const strip = { a0: cut.s0 + s.x[0] / 100 * (cut.s1 - cut.s0), a1: cut.s0 + s.x[1] / 100 * (cut.s1 - cut.s0), footM: s.y[0] / 100 * cut.top, headM: s.y[1] / 100 * cut.top }, wide = strip.a1 - strip.a0;
    if (wide < STRIP.minM || wide > STRIP.maxM || strip.headM - strip.footM < STRIP.highM || strip.a0 < 0.05 || strip.a1 > cut.front - 0.05 || out.some(q => overlap(q, strip) > -0.3)) continue;
    out.push(strip);
  }
  return out;
}

/** One front from its windows, balconies and stair strips: nothing stands behind the glass of a stair. */
export function streetFront(lenM: number, openings: readonly EndOpening[], balconies: readonly ReadBalcony[], stairs: readonly StairStrip[]): ReadStreet {
  const clear = openings.filter(o => !stairs.some(s => overlap(s, o) > 0.35 * (o.a1 - o.a0) && o.headM > s.footM + 0.4 && !(o.door && o.sillM < 0.3)));
  const strips = stairs.map(s => { const under = clear.filter(o => o.door && overlap(s, o) > 0).map(o => o.headM + 0.25); return { ...s, footM: Math.max(s.footM, ...under) }; });
  const doors = balconyDoors(clear, balconies);
  return { lenM, bearingDeg: 0, openings: doors.openings, stairs: strips, balconies: doors.balconies };
}
