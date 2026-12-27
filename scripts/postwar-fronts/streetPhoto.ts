/** From what the readers found on a street front's straight photos to a front the game can draw (street-reads.ts). */
import type { EndOpening } from '../../src/canalRecall/postwarKit/endWalls.ts';
import type { GarageDoor, ReadBalcony, ReadStreet, StairStrip } from '../../src/canalRecall/postwarKit/readStreet.ts';
import { cleanOpenings, type FoundBox } from './endReads.ts';

/** A photo of (a part of) a front: metres along the front at its left and right edge, its height (m), pixels a metre. */
export type StreetCut = { key: string; s0: number; s1: number; front: number; top: number; px: number };
/** The ruler under each photo (pixels): the balcony reader counts heights from the bottom of the picture file, ruler included. */
const RULER_PX = 34;
const heightAt = (cut: StreetCut, y: number) => Math.max(0, (y / 100 * (cut.top * cut.px + RULER_PX) - RULER_PX) / cut.px);
/** What the balcony reader says of one photo: places in hundredths of its width and height. */
export type CutAnswer = { key: string; balconies: { kind: 'out' | 'in' | 'both' | 'gallery' | 'rail'; x: [number, number]; y: [number, number]; front: string; colour: string; sure: number }[]; stairs: { x: [number, number]; y: [number, number] }[]; storeys: number; hidden: string | null;
  /** Read from the second batch of photos on: what the wall is, its street doors, and its garage and storage doors. */
  side?: 'front' | 'back' | 'end' | 'covered'; doors?: { x: [number, number]; y: [number, number] }[]; garages?: { x: [number, number]; y: [number, number]; colour: string }[] };

const median = (v: number[]) => { const s = [...v].sort((p, q) => p - q); return s[s.length >> 1]; };
const overlap = (p: { a0: number; a1: number }, q: { a0: number; a1: number }) => Math.min(p.a1, q.a1) - Math.max(p.a0, q.a0);

/** The windows and doors of all photos of a front, in its own metres; a reason when they do not settle it. */
export function streetOpenings(cuts: readonly StreetCut[], boxesOf: (key: string) => readonly FoundBox[] | undefined): EndOpening[] | string {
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
  return cleanOpenings({ id: cuts[0].key, lenM: front, topM: cuts[0].top, ppm: px, w: front * px + 4, h: cuts[0].top * px, foliage: 0, distM: 10 }, boxes);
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
    const reach = (q: ReadBalcony) => { const w = openings.find(p => p === o || (Math.abs(p.a0 - o.a0) < 0.5 && Math.abs(p.a1 - o.a1) < 0.5 && Math.abs(p.sillM - q.deckM) < 1.6)); return w ? Math.sign(q.a1 - w.a1 - (w.a0 - q.a0)) : 0; };
    const right = balconies.filter(q => Math.abs(q.a0 - b.a0) < 0.7 && Math.abs(q.a1 - b.a1) < 0.7).reduce((n, q) => n + reach(q), 0) > 0, door = right ? { a0: o.a1 - DOOR_M, a1: o.a1 } : { a0: o.a0, a1: o.a0 + DOOR_M };
    const row = openings.filter(q => q !== o && !q.door && Math.abs(q.headM - o.headM) < 0.4 && q.sillM > b.deckM + 0.4).map(q => q.sillM);
    left[i] = { ...o, a0: right ? o.a0 : o.a0 + DOOR_M, a1: right ? o.a1 - DOOR_M : o.a1, sillM: o.sillM > b.deckM + 0.4 ? o.sillM : row.length ? median(row) : b.deckM + 0.8 };
    return { ...b, door: { ...door, headM } };
  });
  return { openings: left, balconies: done };
}

/** `JOIN_M`: a lamp post in front splits one balcony in two this far apart. */
const SLAB_M = 0.18, SURE = 40, JOIN_M = 0.35;
/** Looked at by eye and no balcony: a canopy over the entrance, fences on a landing, a low rail, corner balconies called a gallery, flower boxes. */
const NO_BALCONY = new Set(['0363100012176624', '0363100012113962-2', '0363100012109844', '0363100012116076-1', '0363100012116076-2', '0363100012140949-2']);
/** No stair window but a balcony behind a tree. */
const NO_STAIR = '0363100012091595';
/** The balconies of all photos of a front: neighbours that touch are one, those of a column and a row line up. */
export function streetBalconies(cuts: readonly StreetCut[], answers: ReadonlyMap<string, CutAnswer>): ReadBalcony[] {
  const front = cuts[0].front, found: ReadBalcony[] = [];
  for (const cut of cuts) for (const b of answers.get(cut.key)?.balconies ?? []) {
    if (b.kind === 'rail' || b.sure < SURE || NO_BALCONY.has(cut.key)) continue;
    const at = (x: number) => Math.max(0.06, Math.min(front - 0.06, cut.s0 + x / 100 * (cut.s1 - cut.s0)));
    const hex = /^#[0-9a-f]{6}$/i.test(b.colour) ? b.colour.toLowerCase() : '#e4e2da';
    const made: ReadBalcony = { a0: at(b.x[0]), a1: at(b.x[1]), deckM: heightAt(cut, b.y[0]) + SLAB_M, ...(b.kind === 'in' || b.kind === 'both' ? { framed: true as const } : {}), front: b.front === 'panel' || b.front === 'brick' || b.front === 'glass' ? 'panel' : 'bars', hex };
    // Mostly past the end of the front: the neighbour's.
    if (made.a1 - made.a0 < Math.max(0.8, 0.5 * (b.x[1] - b.x[0]) / 100 * (cut.s1 - cut.s0))) continue;
    const same = found.find(q => Math.abs(q.deckM - made.deckM) < 0.7 && overlap(q, made) > -JOIN_M);
    if (same) { same.a0 = Math.min(same.a0, made.a0); same.a1 = Math.max(same.a1, made.a1); } else found.push(made);
  }
  return found.map(b => {
    const column = found.filter(q => Math.abs(q.a0 - b.a0) < 0.6 && Math.abs(q.a1 - b.a1) < 0.6), row = found.filter(q => Math.abs(q.deckM - b.deckM) < 0.5);
    return { ...b, a0: median(column.map(q => q.a0)), a1: median(column.map(q => q.a1)), deckM: median(row.map(q => q.deckM)) };
  });
}

/** A canopy's slab hangs this close over the door's head (m), and is this much wider than the balconies over it. */
const CANOPY = { overM: 1.1, wider: 1.4 } as const;
/** Without the slab over the entrance that the reader took for the lowest balcony; one with no balcony over it is a balcony. */
export function withoutCanopies(balconies: readonly ReadBalcony[], openings: readonly EndOpening[]): ReadBalcony[] {
  return balconies.filter(b => {
    if (!openings.some(o => o.door && o.sillM < 0.3 && overlap(o, b) > 0.4 && b.deckM > o.headM - 0.3 && b.deckM < o.headM + CANOPY.overM)) return true;
    const above = balconies.filter(q => q.deckM > b.deckM + 1.5 && overlap(q, b) > 0.3);
    return !above.length || b.a1 - b.a0 < CANOPY.wider * Math.max(...above.map(q => q.a1 - q.a0));
  });
}

/** A strip of stair glass is this wide and at least this high (m). */
const STRIP = { minM: 0.4, maxM: 3.2, highM: 2.2 } as const;
export function streetStairs(cuts: readonly StreetCut[], answers: ReadonlyMap<string, CutAnswer>): StairStrip[] {
  const out: StairStrip[] = [];
  for (const cut of cuts) for (const s of cut.key.startsWith(NO_STAIR) ? [] : answers.get(cut.key)?.stairs ?? []) {
    const strip = { a0: cut.s0 + s.x[0] / 100 * (cut.s1 - cut.s0), a1: cut.s0 + s.x[1] / 100 * (cut.s1 - cut.s0), footM: heightAt(cut, s.y[0]), headM: heightAt(cut, s.y[1]) }, wide = strip.a1 - strip.a0;
    if (wide < STRIP.minM || wide > STRIP.maxM || strip.headM - strip.footM < STRIP.highM 
      // A glass front door.
      || (strip.footM < 0.5 && strip.headM < 3.4) || strip.a0 < 0.05 || strip.a1 > cut.front - 0.05 || out.some(q => overlap(q, strip) > -0.3)) continue;
    out.push(strip);
  }
  return out;
}

/** The wide low openings of a front as looked at by eye (street-ground.json), by their left side (m). */
export type GroundRead = { garages: readonly { at: number; hex: string }[]; entrances: readonly { at: number }[] };
/** Garage doors, which the window reader takes for windows, apart; an entrance of several leaves as a door and the glass beside it. */
export function groundParts(openings: readonly EndOpening[], read: GroundRead): { openings: EndOpening[]; garages: GarageDoor[] } {
  const out: EndOpening[] = [], garages: GarageDoor[] = [];
  for (const o of openings) {
    const is = (q: { at: number }) => o.sillM < 0.7 && Math.abs(o.a0 - q.at) < 0.25, garage = read.garages.find(is);
    if (garage) garages.push({ a0: o.a0, a1: o.a1, headM: o.headM, hex: garage.hex });
    else if (read.entrances.some(is)) out.push({ a0: o.a1 - 1, a1: o.a1, sillM: 0, headM: Math.min(2.5, o.headM), door: true }, { ...o, a1: o.a1 - 1 });
    else out.push(o);
  }
  return { openings: out, garages };
}

/** Is something standing before the street storey, as the balcony reader put it? */
export const footHidden = (hidden: readonly string[]) => hidden.some(h => /ground|lower|bottom|fence|hedge|bush/i.test(h));
/** Narrower solid doors are storage doors: a door, not a garage (m). Doors are drawn this wide and high at most. */
const GARAGE_MIN_M = 1.5, DOOR_WIDE_M = 1.3, DOOR_HIGH_M = 2.6, DOOR_SEEN_M = 3.3, GARAGE_HIGH_M = 3.2;
/** The street storey as the second reader saw it: its doors and garages take the place of the windows found there; null when no photo was read for them. */
export function readGround(openings: readonly EndOpening[], cuts: readonly StreetCut[], answers: ReadonlyMap<string, CutAnswer>): { openings: EndOpening[]; garages: GarageDoor[] } | null {
  if (!cuts.every(c => answers.get(c.key)?.doors)) return null;
  // Behind a hedge or a fence only the upper part of a door shows.
  const behind = (cut: StreetCut) => footHidden([answers.get(cut.key)?.hidden ?? []].flat());
  const front = cuts[0].front, garages: GarageDoor[] = [], doors: EndOpening[] = [];
  const spans = <T extends { x: [number, number]; y: [number, number] }>(cut: StreetCut, list: readonly T[]) => list.flatMap(o => {
    // Cut by the photo's own edge: the next photo has it whole.
    if ((o.x[0] < 1 && cut.s0 > 0) || (o.x[1] > 99 && cut.s1 < front)) return [];
    const at = (x: number) => cut.s0 + x / 100 * (cut.s1 - cut.s0), a0 = Math.max(0.06, at(o.x[0])), a1 = Math.min(front - 0.06, at(o.x[1]));
    return at((o.x[0] + o.x[1]) / 2) > 0 && at((o.x[0] + o.x[1]) / 2) < front && a1 - a0 > 0.5 && (heightAt(cut, o.y[0]) < 1.6 || (behind(cut) && heightAt(cut, o.y[1]) < DOOR_SEEN_M)) ? [{ o, a0, a1, headM: heightAt(cut, o.y[1]) }] : [];
  });
  const free = (q: { a0: number; a1: number }) => [...garages, ...doors].every(p => overlap(p, q) < 0.3 * Math.min(p.a1 - p.a0, q.a1 - q.a0));
  for (const cut of cuts) for (const { o, a0, a1, headM } of spans(cut, answers.get(cut.key)!.garages ?? [])) {
    if (a1 - a0 < GARAGE_MIN_M || headM < 1.7 || !free({ a0, a1 })) continue;
    garages.push({ a0, a1, headM: Math.min(GARAGE_HIGH_M, headM), hex: /^#[0-9a-f]{6}$/i.test(o.colour) ? o.colour.toLowerCase() : '#6b7074' });
  }
  for (const cut of cuts) for (const { a0, a1, headM } of [...spans(cut, answers.get(cut.key)!.doors!), ...spans(cut, (answers.get(cut.key)!.garages ?? []).filter(g => (g.x[1] - g.x[0]) / 100 * (cut.s1 - cut.s0) < GARAGE_MIN_M))]) {
    const at = (a0 + a1) / 2, half = Math.min(DOOR_WIDE_M, a1 - a0) / 2, door: EndOpening = { a0: at - half, a1: at + half, sillM: 0, headM: Math.min(DOOR_HIGH_M, Math.max(2, headM)), door: true };
    if (headM > 1.6 && free(door)) doors.push(door);
  }
  const parts = [...garages, ...doors];
  // What is left of a window beside a door: the side light of an entrance.
  const left = openings.filter(o => !(o.door && o.sillM < 0.3)).flatMap(o => {
    let rest: EndOpening[] = [o];
    for (const p of parts) if (o.sillM < p.headM - 0.3) rest = rest.flatMap(r => overlap(p, r) <= 0.05 ? [r] : [{ ...r, a1: p.a0 - 0.05 }, { ...r, a0: p.a1 + 0.05 }].filter(q => q.a1 - q.a0 > 0.35));
    return rest;
  });
  return { openings: [...left, ...doors], garages };
}

/** One front from its windows, balconies and stair strips: nothing stands behind the glass of a stair. */
export function streetFront(lenM: number, openings: readonly EndOpening[], balconies: readonly ReadBalcony[], stairs: readonly StairStrip[], garages: GarageDoor[] = []): ReadStreet {
  const clear = openings.filter(o => !stairs.some(s => overlap(s, o) > 0.35 * (o.a1 - o.a0) && o.headM > s.footM + 0.4 && !(o.door && o.sillM < 0.3)));
  const strips = stairs.map(s => { const under = clear.filter(o => o.door && overlap(s, o) > 0).map(o => o.headM + 0.25); return { ...s, footM: Math.max(s.footM, ...under) }; });
  const doors = balconyDoors(clear, balconies);
  return { lenM, bearingDeg: 0, openings: doors.openings, stairs: strips, balconies: doors.balconies, garages };
}

const middle = (o: { a0: number; a1: number }) => (o.a0 + o.a1) / 2;
/** Windows whose heads are this close (m) stand on one storey. */
const ROW_M = 0.9;
/** The windows over the street storey, by storey, lowest first. */
export function windowRows(openings: readonly EndOpening[]): EndOpening[][] {
  const rows: EndOpening[][] = [];
  for (const o of openings.filter(o => o.headM > 3.4).sort((p, q) => middleM(p) - middleM(q))) {
    const last = rows.at(-1);
    if (last && middleM(o) - median(last.map(middleM)) < ROW_M) last.push(o); else rows.push([o]);
  }
  return rows;
}
const middleM = (o: EndOpening) => (o.sillM + o.headM) / 2;

/** Part of a column's storeys that must show its window before the others get one too. */
const COLUMN_SHARE = 0.6;
/** A window that most storeys have in one place is there on the others, behind the leaves or missed by the reader. */
export function fillRows(openings: readonly EndOpening[]): EndOpening[] {
  const rows = windowRows(openings), out = [...openings];
  if (rows.length < 3) return out;
  const alike = (p: EndOpening, q: EndOpening) => Math.abs(middle(p) - middle(q)) < 0.4 && Math.abs((p.a1 - p.a0) - (q.a1 - q.a0)) < 0.7;
  const seen: EndOpening[] = [];
  for (const o of rows.flat()) {
    if (seen.some(q => alike(q, o))) continue;
    seen.push(o);
    const has = rows.map(row => row.find(q => alike(q, o)));
    if (has.filter(Boolean).length < Math.max(2, COLUMN_SHARE * rows.length)) continue;
    rows.forEach((row, i) => {
      // A gable or a dormer: the top storey has fewer windows than those under it.
      if (has[i] || (i === rows.length - 1 && row.length < 0.5 * median(rows.slice(0, -1).map(r => r.length)))) return;
      const lift = median(row.map(q => q.headM)), from = has.find(Boolean)!, high = from.headM - from.sillM, own = rows[has.indexOf(from)];
      // As far under the storey's usual window head as on the storey it was seen on.
      const headM = lift - (median(own.map(q => q.headM)) - from.headM);
      if (out.some(q => overlap(q, from) > -0.1 && Math.min(q.headM, headM) > Math.max(q.sillM, headM - high) - 0.1)) return;
      out.push({ a0: from.a0, a1: from.a1, sillM: headM - high, headM });
    });
  }
  return out;
}

/** Why a front cannot be drawn from its photos, or null. `hidden`: what the balcony reader could not see. */
export function doubt(openings: readonly EndOpening[], topM: number, hidden: readonly string[]): string | null {
  if (hidden.some(h => /scaffold/i.test(h))) return 'scaffolding';
  const rows = windowRows(openings), counts = rows.map(r => r.length), storeys = Math.max(1, Math.round((topM - 2.8) / 2.9));
  if (!rows.length) return 'no windows';
  // A hedge before the street storey says nothing of those over it.
  const above = hidden.filter(h => !(footHidden([h]) && !/upper|top|middle|first|second|third|floors|storeys|most|left|right|half|side/i.test(h)));
  if (above.some(h => /tree|foliage|leaves|branch|bush|glare/i.test(h)) && !(rows.length >= storeys - 1 && Math.min(...counts) >= 0.7 * Math.max(...counts))) return 'behind trees';
  if (rows.length < storeys - 1) return 'storeys missing';
  return null;
}

/** An end wall that faces the street: no balconies, and less than this share of each storey's length is window. */
const END_GLASS = 0.25;
export function isEndWall(openings: readonly EndOpening[], balconies: readonly ReadBalcony[], lenM: number): boolean {
  const upper = openings.filter(o => !o.door && o.sillM >= 2.3), rows = windowRows(upper).length;
  return !balconies.length && upper.reduce((s, o) => s + o.a1 - o.a0, 0) < END_GLASS * lenM * Math.max(1, rows);
}

/** The game's wall ends this far (m) over its highest window at least, and heights off by up to this share are squeezed to fit. */
const OVER_M = 0.25, SQUEEZE = 0.85;
/** How much lower than on the photo everything must stand to fit under the wall's top (1: it fits); null when a storey is missing in the game. */
export function squeeze(openings: readonly EndOpening[], topM: number): number | null {
  const k = Math.min(1, (topM - OVER_M) / Math.max(...openings.map(o => o.headM), 1));
  return k < SQUEEZE ? null : k;
}
export function squeezed(read: ReadStreet, k: number): ReadStreet {
  const low = <T extends { headM: number; sillM?: number; footM?: number }>(o: T): T => ({ ...o, headM: o.headM * k, ...(o.sillM === undefined ? {} : { sillM: o.sillM * k }), ...(o.footM === undefined ? {} : { footM: o.footM * k }) });
  return { ...read, openings: read.openings.map(low), stairs: read.stairs.map(low), garages: read.garages.map(low), balconies: read.balconies.map(b => ({ ...b, deckM: b.deckM * k, ...(b.door ? { door: low(b.door) } : {}) })) };
}

/** A wide low opening right under the stair glass is the entrance: a door below the stair with the glass beside it. */
export function stairEntrance(openings: readonly EndOpening[], stairs: readonly StairStrip[]): EndOpening[] {
  return openings.flatMap(o => {
    const stair = o.door || o.sillM > 0.9 ? undefined : stairs.find(s => s.footM > o.headM - 0.6 && middle(s) > o.a0 && middle(s) < o.a1);
    if (!stair) return [o];
    const wide = o.a1 - o.a0, half = Math.min(0.5, wide / 2), at = Math.min(o.a1 - half, Math.max(o.a0 + half, middle(stair)));
    const door: EndOpening = { a0: at - half, a1: at + half, sillM: 0, headM: Math.min(2.5, Math.max(2, o.headM)), door: true };
    return [door, { ...o, a1: door.a0 - 0.05 }, { ...o, a0: door.a1 + 0.05 }].filter(p => p.a1 - p.a0 > 0.35);
  });
}

/** A front of flats has a street door: where the photo shows none, in the widest free place, nearest the stair or the middle. */
export function withStreetDoor(openings: readonly EndOpening[], stairs: readonly StairStrip[], lenM: number, garages: readonly GarageDoor[] = []): EndOpening[] {
  const half = 0.5, low = [...openings.filter(o => o.sillM < 2.3), ...garages], aim = stairs.length ? middle(stairs[0]) : lenM / 2;
  // An entrance of several leaves is read as one large window down to the pavement.
  if (openings.some(o => o.sillM < 0.45 && (o.door || (o.a0 < aim && o.a1 > aim)))) return [...openings];
  let best: number | null = null;
  for (let x = 0.8; x <= lenM - 0.8; x += 0.1) if (low.every(o => o.a1 < x - half - 0.15 || o.a0 > x + half + 0.15) && (best === null || Math.abs(x - aim) < Math.abs(best - aim))) best = x;
  return best === null || (!stairs.length && Math.abs(best - aim) > lenM / 3) ? [...openings] : [...openings, { a0: best - half, a1: best + half, sillM: 0, headM: 2.2, door: true }];
}
