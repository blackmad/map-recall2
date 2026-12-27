/**
 * What the street fronts of generated flats built 1945-2004 carry (lane post-war housing, 2026-12-22): balcony stacks with
 * panel or bar fronts, pale floor bands and coloured panels under the windows. `?postwarFronts=0` restores the earlier dice.
 *
 * Shares from the 106 fronts read on city panoramas (scripts/postwar-fronts/readings.json; seeded sample):
 *
 *                      flats 1945-64 (43)   1965-74 (11)   1975-84 (21)   low rows (31)
 *   balconies          27, 3 of them french      9, 2          14, 1           3, all french
 *   panel fronts       6 of 24                   6 of 7        7 of 12
 *   pale floor bands   4                         3             11              3
 *   panels             7                         2             10              11
 *
 * The dice before gave half the post-war walls one narrow centred stack with thin bars, one wall in five full-width access
 * decks, one in four bright flower boxes, and 40 % floor bands whatever the year. One draw per block (the seed of its
 * windows, look/postwarWindows.ts), so a development shares one front. A balcony read off a photo (`readBalconies`), the
 * 1965+ kit's read and every described front keep their own.
 */
import type { ExtraContext, ExtraSink, WallComponent } from '../facadeExtraCore.js';
import { doorSpan, drawClearBand, shadeHex, storeyZ, windowSpans } from '../facadeOrnaments.js';
import { LATE_YEARS } from '../look/housingBlocks.js';
import { hashSeed } from '../wallBays.js';
import type { StreetParts } from './readStreet.js';

type FlagGlobals = { __canalRecallPostwarFronts?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
export const POSTWAR_FRONTS_DEFAULT: boolean = true;
/** `?postwarFronts=0|1`, else globalThis `__canalRecallPostwarFronts`, else env POSTWAR_FRONTS, else the default. */
export function postwarFrontsOn(search?: string): boolean {
  try {
    const g = globalThis as FlagGlobals;
    const q = search ?? g.location?.search;
    if (q) { const v = new URLSearchParams(q).get('postwarFronts'); if (v !== null && v !== '') return v !== '0'; }
    if (search === undefined && typeof g.__canalRecallPostwarFronts === 'boolean') return g.__canalRecallPostwarFronts;
    const e = search === undefined ? g.process?.env?.POSTWAR_FRONTS : undefined;
    return e === undefined || e === '' ? POSTWAR_FRONTS_DEFAULT : e !== '0';
  } catch { return POSTWAR_FRONTS_DEFAULT; }
}

export type PostwarFront = {
  /** The stacks: standing free on their slabs, or between side walls as a loggia reads; `deck` a balustrade the length of every storey. */
  balcony?: 'slab' | 'framed' | 'deck'; front?: 'bars' | 'panel'; frontHex?: string;
  /** The block's window is a wide light beside a narrow casement (preset 4): the balcony door takes the casement's place. */
  casement?: true;
  bands?: true; panelHex?: string;
  /** 1985-2004: the wall ends in its own brick, without the diced white fascia. */
  bareTop?: true;
  /** The storey pitch a terrace's bands share (levelRunBands). */
  bandPitchM?: number;
  /** A closed ground storey (storage or garages, no homes) on the street side: what stands in its bare brick. */
  ground?: 'garages' | 'stores' | 'lights'; groundHex?: string;
  /** This wall as a photo shows it (readStreet.ts), in the wall's own metres; its windows and doors are the mesher's. */
  read?: StreetParts;
};
type Shares = { balcony: number; panelFront: number; bands: number; panels: number };
/** Shares of the read fronts; french balconies (a rail on a window) are not a stack and are left out. */
export const FRONT_SHARES: Readonly<Record<'flat-1945' | 'flat-1965' | 'flat-1975' | 'flat-1985' | 'row' | 'row-1985', Shares>> = {
  'flat-1945': { balcony: 24 / 43, panelFront: 6 / 24, bands: 4 / 43, panels: 7 / 43 },
  'flat-1965': { balcony: 7 / 11, panelFront: 6 / 7, bands: 3 / 11, panels: 2 / 11 },
  'flat-1975': { balcony: 13 / 21, panelFront: 7 / 12, bands: 11 / 21, panels: 10 / 21 },
  row: { balcony: 0, panelFront: 0, bands: 3 / 31, panels: 11 / 31 },
  // 2026-12-23: 28 flats and 31 low houses of 1985-2004 whose front could be read, sampled the same way.
  'flat-1985': { balcony: 10 / 28, panelFront: 3 / 10, bands: 1 / 28, panels: 4 / 28 },
  'row-1985': { balcony: 0, panelFront: 0, bands: 2 / 31, panels: 1 / 31 },
};
const PANEL_FRONTS = ['#e4e2da', '#e4e2da', '#c9cdca', '#8d9ea6', '#6f8f86', '#5f7f9a'] as const;
const BAR_FRONTS = ['#3a3f42', '#3a3f42', '#e9e7e0', '#4f6b5e'] as const;
const PANELS = ['#e6e3da', '#e6e3da', '#c3c8c8', '#8ea3b0', '#7d98a0', '#b9ad8a'] as const;

/** The longest straight wall of a footprint ([lng, lat] rings), metres. */
export function longestWallM(polygons: readonly number[][][][]): number {
  let most = 0;
  for (const polygon of polygons) for (const ring of polygon) for (let i = 1; i < ring.length; i++) {
    const [a, b] = [ring[i - 1], ring[i]], kx = 111320 * Math.cos(a[1] * Math.PI / 180);
    most = Math.max(most, Math.hypot((b[0] - a[0]) * kx, (b[1] - a[1]) * 110540));
  }
  return most;
}

/** The closed ground storeys of the read flats, by what stands in them: garage doors; storage doors between small windows; or
 *  small high windows alone. Blank ones (8 of the 35) count as small windows. Never a shop's ground, never a low row's. */
export const GROUND_SHARES: Readonly<Record<'flat-1945' | 'flat-1955' | 'flat-1965' | 'flat-1975' | 'flat-1985', { garages: number; stores: number; lights: number }>> = {
  'flat-1945': { garages: 0, stores: 5 / 19, lights: 5 / 19 }, 'flat-1955': { garages: 5 / 22, stores: 2 / 22, lights: 8 / 22 },
  'flat-1965': { garages: 5 / 11, stores: 0, lights: 2 / 11 }, 'flat-1975': { garages: 0, stores: 0, lights: 3 / 20 },
  'flat-1985': { garages: 3 / 28, stores: 1 / 28, lights: 2 / 28 },
};
const GROUND_DOORS = ['#7d8a90', '#7d8a90', '#3b4348', '#3b4348', '#c9ccc6', '#c9ccc6', '#d8cfae', '#8c4a3e', '#4a6d8f', '#5b7363'] as const;
/** The front with its closed ground storey, when the block draws one. */
export function withClosedGround(front: PostwarFront, year: number, storeys: number, blockSeed: string): PostwarFront {
  if (storeys < 3) return front;
  const p = GROUND_SHARES[year < 1955 ? 'flat-1945' : year < 1965 ? 'flat-1955' : year < 1975 ? 'flat-1965' : year < LATE_YEARS.from ? 'flat-1975' : 'flat-1985'];
  const at = (hashSeed(`ground|${blockSeed}`) >>> 5) % 10000 / 10000;
  const ground = at < p.garages ? 'garages' : at < p.garages + p.stores ? 'stores' : at < p.garages + p.stores + p.lights ? 'lights' : null;
  return ground ? { ...front, ground, groundHex: GROUND_DOORS[(hashSeed(`ground-hex|${blockSeed}`) >>> 9) % GROUND_DOORS.length] } : front;
}

/** A block's front, or an empty one: nothing to add, and the dice stay off. `storeys` counts the ground storey;
 *  `longSlab`: the pand has a street wall of DECK.lengthM. */
export function postwarFrontFor(year: number, storeys: number, blockSeed: string, longSlab = false): PostwarFront {
  const late = year >= LATE_YEARS.from, kind = storeys < 3 ? (late ? 'row-1985' : 'row') : year < 1965 ? 'flat-1945' : year < 1975 ? 'flat-1965' : late ? 'flat-1985' : 'flat-1975', p = FRONT_SHARES[kind];
  const draw = (salt: string) => (hashSeed(`${salt}|${blockSeed}`) >>> 5) % 10000 / 10000;
  const of = <T>(list: readonly T[], salt: string) => list[(hashSeed(`${salt}|${blockSeed}`) >>> 9) % list.length];
  const out: PostwarFront = late ? { bareTop: true } : {};
  if (draw('balcony') < p.balcony) {
    out.front = draw('front') < p.panelFront ? 'panel' : 'bars';
    // 21 loggias to 16 slab balconies were read.
    out.balcony = draw('loggia') < 21 / 37 ? 'framed' : 'slab';
    out.frontHex = of(out.front === 'panel' ? PANEL_FRONTS : BAR_FRONTS, 'front-hex');
  }
  // The stated length is the wall's (balconyStacks): a shorter wall of the same block takes stacks.
  if (storeys >= DECK.storeys && storeys >= 3 && longSlab) { out.balcony = 'deck'; out.front = 'panel'; out.frontHex = of(PANEL_FRONTS, 'front-hex'); }
  if (draw('bands') < p.bands) out.bands = true;
  if (draw('panels') < p.panels) out.panelHex = of(PANELS, 'panel-hex');
  return out;
}

/** A long slab of six storeys or more: both in the sample (1958 and 1972) carry a balustrade the length of every storey. */
export const DECK = { storeys: 6, lengthM: 35, depth: 1.2 } as const;
/**
 * A balcony stack (m). Measured on straightened fronts (rectified.ts; loggias 0363100012094067, ...115906, ...073963, ...090159
 * and the stacks ...131163, ...106780): the slab's top 0.52-0.80 under the sills of the windows beside it, 0.70 where nothing
 * leans forward; the rail 1.0-1.07 above the slab; uprights 0.11-0.15 apart, drawn stouter and wider apart so that they still
 * read from across the street; and always a door, as high as the windows' heads, never a window over a parapet.
 */
export const STACK = { halfW: 1.45, depth: 1.1, framedDepth: 0.75, slab: 0.18, rise: 0.08, rail: 1.05, barEvery: 0.21, barHalfW: 0.026, topRail: 0.08, maxStacks: 6, maxStoreys: 8, trisPerFloor: 84 } as const;
/** The balcony door's leaf, its frame and its bottom panel (m); `out` clears the window's own frame and sill board. */
export const STACK_DOOR = { width: 0.9, frame: 0.08, foot: 0.32, out: 0.1 } as const;
const SLAB_HEX = '#cfccc3', FRAME_HEX = '#efece4', GLASS_HEX = '#3b444a';

/**
 * The window axes that carry a stack: either side of the stair door, as a portiek flat has them, and again every five axes;
 * a wall of three or four axes has one, a narrower one none. Never the first or last axis of a wall that has others. A wall
 * with more than `most` spreads its pairs further apart, so a long front is never dressed at one end only.
 */
export function stackAxes(count: number, doorAxis: number | null, most: number = STACK.maxStacks): number[] {
  if (count < 3) return [];
  const door = doorAxis ?? Math.floor(count / 2), inner = (i: number) => i > 0 && i < count - 1;
  if (count < 5) return [[door + 1, door - 1, 1].find(inner) ?? 1];
  for (let every = 5; ; every += 5) {
    const out: number[] = [];
    for (let i = 1; i < count - 1; i++) { const m = (((i - door) % every) + every) % every; if (m === 1 || m === every - 1) out.push(i); }
    if (out.length <= Math.max(2, most)) return out;
  }
}

/** A balcony door: its frame, a pane over a bottom panel, and a light over the leaf from `light`. */
function balconyDoor(c: ExtraContext, s: ExtraSink, d0: number, d1: number, deck: number, head: number, light = head - (head - deck) * 0.2): void {
  const fr = STACK_DOOR.frame, o = STACK_DOOR.out;
  s.strip(c.f, d0, d1, o, deck, head, FRAME_HEX, o);
  s.strip(c.f, d0 + fr, d1 - fr, o + 0.008, deck + STACK_DOOR.foot, light - 0.03, GLASS_HEX, 0.004);
  s.strip(c.f, d0 + fr, d1 - fr, o + 0.008, light + 0.03, head - fr, GLASS_HEX, 0.004);
}

/** A balcony's front from its floor to the rail, and its two sides when it stands out from the wall. */
function balconyFront(c: ExtraContext, s: ExtraSink, b: { a0: number; a1: number; deck: number; depth: number; front: 'bars' | 'panel'; hex: string; framed: boolean }): void {
  const { a0, a1, deck, depth, front, hex, framed } = b, rail = deck + STACK.rail;
  const side = (at: number, sign: number) => ({ x0: c.f.x0 + c.f.ux * at, y0: c.f.y0 + c.f.uy * at, ux: c.f.nx, uy: c.f.ny, nx: c.f.ux * sign, ny: c.f.uy * sign, len: depth });
  const posts = (f: ExtraContext['f'], from: number, to: number, out: number) => {
    s.strip(f, from, to, out, rail - STACK.topRail, rail, hex, 0.05);
    const n = Math.max(1, Math.round((to - from) / STACK.barEvery));
    for (let i = 0; i <= n; i++) { const b = from + STACK.barHalfW + (to - from - 2 * STACK.barHalfW) * i / n; s.slope(f, b - STACK.barHalfW, b + STACK.barHalfW, out - 0.01, out - 0.01, rail - STACK.topRail, deck, hex); }
  };
  if (front === 'panel') s.box(c.f, a0, a1, depth - 0.05, depth, deck + 0.06, rail, hex, true, true);
  else { posts(c.f, a0, a1, depth); s.strip(c.f, a0, a1, depth, deck + 0.07, deck + 0.11, hex, 0.02); }
  if (!framed) for (const [at, sign] of [[a0, -1], [a1, 1]] as const) {
    if (front === 'panel') s.strip(side(at, sign), 0, depth - 0.02, 0.01, deck + 0.06, rail, hex, 0.01);
    else posts(side(at, sign), 0.02, depth - 0.02, 0.01);
  }
}

function balconyStacks(c: ExtraContext, s: ExtraSink): void {
  const front = c.postwarFront;
  if (!front?.balcony || !front.frontHex || c.readBalconies || c.layout.storeys < 2) return;
  const row = windowSpans(c, 0).sort((a, b) => a.x - b.x), door = doorSpan(c);
  const doorAxis = door && row.length ? row.reduce((best, w, i) => Math.abs(w.x - door.x) < Math.abs(row[best].x - door.x) ? i : best, 0) : null;
  const floors = Math.min(STACK.maxStoreys, c.layout.storeys);
  if (front.balcony === 'deck' && c.f.len >= DECK.lengthM) {
    for (let k = 0; k < c.layout.storeys; k++) {
      const z = storeyZ(c, k);
      if (z + STACK.rail > c.top - 0.2 || s.room() < 24) break;
      s.box(c.f, 0.15, c.f.len - 0.15, 0, DECK.depth, z - STACK.slab, z, SLAB_HEX, true);
      s.box(c.f, 0.15, c.f.len - 0.15, DECK.depth - 0.06, DECK.depth, z + 0.06, z + STACK.rail, front.frontHex, true, true);
    }
    return;
  }
  const most = Math.min(STACK.maxStacks, Math.floor(s.room() / (floors * STACK.trisPerFloor + 40)));
  if (most < 1) return;
  const framed = front.balcony === 'framed', depth = framed ? STACK.framedDepth : STACK.depth;
  const back = shadeHex(c.wallHex, 0.62);
  // Two lights: the door stands in the half nearer the stair, so a pair of stacks mirrors. Wide and narrow: in the casement.
  // The painted cell holds two windows, its casements on the outer sides; a wall of an odd count takes half a cell a window.
  const casementRight = (x: number) => { const cell = (x - (c.layout.gridStartM ?? 0)) / c.layout.bayWidthM / ((c.openings?.upper.axes.length ?? 1) > 1 ? 1 : 2); return cell - Math.floor(cell) > 0.5; };
  for (const axis of stackAxes(row.length, doorAxis, most)) {
    const x = row[axis].x, gap = Math.min(x - row[axis - 1].x - row[axis - 1].hw, row[axis + 1].x - row[axis + 1].hw - x);
    // The stack keeps clear of the windows either side of it.
    const half = Math.min(STACK.halfW, gap - 0.08);
    if (half < row[axis].hw + 0.1) continue;
    const a0 = x - half, a1 = x + half;
    if (a0 < 0.1 || a1 > c.f.len - 0.1) continue;
    // Whole stacks only: a budget that runs out leaves the last ones off, never a stack without its upper floors.
    if (s.room() < floors * STACK.trisPerFloor + 40) return;
    let topZ = 0;
    for (let k = 0; k < floors; k++) {
      const w = windowSpans(c, k).find(q => Math.abs(q.x - x) < 0.001), deck = storeyZ(c, k) + STACK.rise, rail = deck + STACK.rail;
      const ceiling = Math.min(deck + c.layout.storeyM - STACK.slab, c.top - 0.25);
      if (!w || rail + 0.3 > ceiling) break;
      s.begin();
      s.box(c.f, a0, a1, 0, depth, deck - STACK.slab, deck, SLAB_HEX, true);
      if (framed) {
        // The shaded wall behind, round the window: a loggia's depth without cutting the wall.
        s.strip(c.f, a0, w.x - w.hw, 0.012, deck, ceiling, back, 0.004);
        s.strip(c.f, w.x + w.hw, a1, 0.012, deck, ceiling, back, 0.004);
        if (ceiling > w.z1 + 0.02) s.strip(c.f, w.x - w.hw, w.x + w.hw, 0.012, w.z1, ceiling, back, 0.004);
      }
      const l = w.x - w.hw, r = w.x + w.hw, doorW = Math.min(STACK_DOOR.width, 2 * w.hw);
      if (framed) s.strip(c.f, l, r, 0.012, deck, w.z0, back, 0.004);
      const onRight = front.casement ? casementRight(x) : x < (door?.x ?? c.f.len / 2);
      const d0 = onRight ? r - doorW : l, d1 = d0 + doorW, light = w.z1 - (w.z1 - w.z0) * 0.3;
      balconyDoor(c, s, d0, d1, deck, w.z1, light);
      balconyFront(c, s, { a0, a1, deck, depth, front: front.front ?? 'bars', hex: front.frontHex, framed });
      if (!s.commit()) break;
      topZ = ceiling;
    }
    if (framed && topZ > 0) {
      const z0 = storeyZ(c, 0) + STACK.rise - STACK.slab, cap = topZ + STACK.slab;
      s.begin();
      for (const [f0, f1] of [[a0 - 0.1, a0], [a1, a1 + 0.1]]) s.box(c.f, f0, f1, 0, depth, z0, cap, SLAB_HEX, true, true);
      s.box(c.f, a0, a1, 0, depth, topZ, cap, SLAB_HEX, true);
      s.commit();
    }
  }
}

/** The glass over a stair (m), measured on Lauernessestraat 13-15: three panes a storey between slim pale frames. */
const STAIR_STRIP = { out: 0.05, frame: 0.07, paneM: 0.95 } as const;
/** Its glass shows the sky, the more so higher up: medians of 73 photographed strips (the middle one #5d7988), foot to head. */
const STAIR_GLASS = ['#577281', '#5d7988', '#69848d', '#7c99a2'] as const;
/** The slab over a street door (m). */
const CANOPY = { side: 0.45, out: 0.7, thick: 0.14, over: 0.12, maxHeadM: 3.4 } as const;
/** A photographed front's balconies, stair strips and door canopies (readStreet.ts), those that stand whole on this edge. */
function readFront(c: ExtraContext, s: ExtraSink): void {
  const read = c.postwarFront?.read;
  if (!read) return;
  const on = (o: { a0: number; a1: number }) => o.a0 > 0.04 && o.a1 < c.f.len - 0.04;
  for (const b of read.stairs) {
    if (!on(b)) continue;
    const z0 = c.base + b.footM, z1 = c.base + b.headM, fr = STAIR_STRIP.frame, out = STAIR_STRIP.out;
    s.begin();
    s.strip(c.f, b.a0, b.a1, out, z0, z1, FRAME_HEX, out);
    const panes = Math.max(1, Math.round((z1 - z0) / STAIR_STRIP.paneM)), high = (z1 - z0) / panes;
    for (let i = 0; i < panes; i++) s.strip(c.f, b.a0 + fr, b.a1 - fr, out + 0.008, z0 + i * high + fr / 2, z0 + (i + 1) * high - fr / 2, STAIR_GLASS[Math.floor(i * STAIR_GLASS.length / panes)], 0.004);
    s.commit();
  }
  for (const o of read.openings) {
    if (!o.door || !on(o) || o.headM > CANOPY.maxHeadM || !read.stairs.some(q => Math.min(q.a1, o.a1) > Math.max(q.a0, o.a0) && q.footM > o.headM)) continue;
    const z = c.base + o.headM + CANOPY.over;
    s.begin();
    s.box(c.f, Math.max(0.05, o.a0 - CANOPY.side), Math.min(c.f.len - 0.05, o.a1 + CANOPY.side), 0, CANOPY.out, z, z + CANOPY.thick, SLAB_HEX, true);
    s.commit();
  }
  for (const g of read.garages) {
    if (!on(g)) continue;
    const line = shadeHex(g.hex, 0.8), top = c.base + g.headM;
    s.begin();
    s.strip(c.f, g.a0, g.a1, 0.012, c.base + 0.02, top, FRAME_HEX, 0.006);
    s.strip(c.f, g.a0 + 0.07, g.a1 - 0.07, 0.022, c.base + 0.02, top - 0.07, g.hex, 0.006);
    for (let k = 1; k <= 4; k++) { const z = c.base + g.headM * k / 5; s.strip(c.f, g.a0 + 0.07, g.a1 - 0.07, 0.03, z - 0.012, z + 0.012, line, 0.004); }
    s.commit();
  }
  for (const b of read.balconies) {
    if (!on(b)) continue;
    const deck = c.base + b.deckM, depth = b.framed ? STACK.framedDepth : STACK.depth;
    s.begin();
    s.box(c.f, b.a0, b.a1, 0, depth, deck - STACK.slab, deck, SLAB_HEX, true);
    if (b.door) balconyDoor(c, s, b.door.a0, b.door.a1, deck, c.base + b.door.headM);
    balconyFront(c, s, { a0: b.a0, a1: b.a1, deck, depth, front: b.front, hex: b.hex, framed: !!b.framed });
    if (b.framed) for (const [f0, f1] of [[b.a0 - 0.1, b.a0], [b.a1, b.a1 + 0.1]]) s.box(c.f, f0, f1, 0, depth, deck - STACK.slab, Math.min(c.top, deck + 2.6), SLAB_HEX, true, true);
    s.commit();
  }
}

const STYLES = ['postwar', 'modern'] as const;
/** Heights this far apart are one eaves line: the terrace's bands then run at one height. */
export const LEVEL_RUN_M = 0.6;
/**
 * A terrace shares its floor bands or has none: they stay only when every house of the run has them, with the same number of
 * storeys at nearly one height, and then all run at the run's own pitch. A house of the run without a front of its own (a
 * plaster wall keeps its cell) takes an empty one, so it rolls no slab bands or balconies beside the terrace's. `scripts/look/check-band-steps.ts` counts the misses.
 */
export function levelRunBands<B extends { postwarFront?: PostwarFront; heightM: number; style?: string; bare?: boolean; postwarKit?: unknown; recipe?: unknown; specRecipe?: unknown; industrial?: unknown; registerForce?: readonly string[] }>(buildings: readonly B[], runOf: (b: B) => string | null, storeysOf: (b: B) => number): B[] {
  const runs = new Map<string, B[]>();
  for (const b of buildings) { const run = b.bare ? null : runOf(b); if (run) (runs.get(run) ?? runs.set(run, []).get(run)!).push(b); }
  const pitch = new Map<B, number | null>(), quiet = new Set<B>();
  for (const members of runs.values()) {
    if (members.length < 2) continue;
    if (members.some(b => b.postwarFront)) for (const b of members) if (!b.postwarFront && (STYLES as readonly string[]).includes(b.style ?? '') && !b.postwarKit && !b.recipe && !b.specRecipe && !b.industrial) quiet.add(b);
    if (!members.some(b => b.postwarFront?.bands)) continue;
    const heights = members.map(b => b.heightM), storeys = storeysOf(members[0]);
    const level = members.every(b => b.postwarFront?.bands && storeysOf(b) === storeys) && Math.max(...heights) - Math.min(...heights) <= LEVEL_RUN_M;
    for (const b of members) if (b.postwarFront?.bands) pitch.set(b, level ? heights.reduce((n, h) => n + h, 0) / heights.length / storeys : null);
  }
  return pitch.size || quiet.size ? buildings.map(b => {
    if (quiet.has(b)) return { ...b, postwarFront: {} };
    const at = pitch.get(b);
    if (at === undefined) return b;
    if (at !== null) return { ...b, postwarFront: { ...b.postwarFront, bandPitchM: at } };
    const { bands: _none, ...front } = b.postwarFront!;
    return { ...b, postwarFront: front, registerForce: b.registerForce?.filter(id => id !== 'postwar-floor-bands') };
  }) : [...buildings];
}

function floorBands(c: ExtraContext, s: ExtraSink): void {
  if (!c.postwarFront?.bands) return;
  const pitch = c.postwarFront.bandPitchM;
  for (let k = 0; k < Math.min(10, c.layout.storeys); k++) { const z = pitch ? c.base + (k + 1) * pitch : storeyZ(c, k); drawClearBand(c, s, k, z - 0.11, z + 0.07, 0.06, '#dedbd2'); }
}

/** A panel from each upper window's sill down to the head of the window below, or to just over the ground storey. */
function windowPanels(c: ExtraContext, s: ExtraSink): void {
  const hex = c.postwarFront?.panelHex;
  if (!hex) return;
  for (let k = 0; k < Math.min(8, c.layout.storeys); k++) {
    const below = k > 0 ? windowSpans(c, k - 1) : [];
    for (const w of windowSpans(c, k)) {
      const under = below.find(q => Math.abs(q.x - w.x) < 0.001), z0 = under ? under.z1 + 0.08 : storeyZ(c, k) + 0.05, z1 = w.z0 - 0.06;
      if (z1 - z0 < 0.3 || w.x - w.hw < 0.05 || w.x + w.hw > c.f.len - 0.05) continue;
      s.strip(c.f, w.x - w.hw, w.x + w.hw, 0.008, z0, z1, hex, 0.004);
    }
  }
}

/** What stands in a closed ground storey, on the window axes of the storeys above: the wall behind is bare brick (threeBuildingMesh.ts). */
function closedGround(c: ExtraContext, s: ExtraSink): void {
  const front = c.postwarFront, l = c.layout;
  if (!front?.ground || !front.groundHex || !c.groundLevel || c.shopfront) return;
  const doors = new Set(l.doorBays), start = l.gridStartM ?? 0, axes = c.openings?.upper.axes ?? [0.5], hex = front.groundHex, line = shadeHex(hex, 0.8);
  const spots: number[] = [];
  for (let i = 0; i < l.bays; i++) if (!doors.has(i)) for (const a of axes) spots.push(start + (i + a) * l.bayWidthM);
  const pitch = l.bayWidthM / axes.length, door = doorSpan(c);
  const leaf = (x: number, half: number, top: number, grooves: number) => {
    if (x - half < 0.12 || x + half > c.f.len - 0.12 || (door && Math.abs(x - door.x) < half + door.hw + 0.15) || s.room() < 12 + grooves * 2) return;
    s.begin();
    s.strip(c.f, x - half - 0.07, x + half + 0.07, 0.012, c.base + 0.02, c.base + top + 0.07, FRAME_HEX, 0.006);
    s.strip(c.f, x - half, x + half, 0.022, c.base + 0.02, c.base + top, hex, 0.006);
    for (let g = 1; g <= grooves; g++) { const z = c.base + top * g / (grooves + 1); s.strip(c.f, x - half, x + half, 0.03, z - 0.012, z + 0.012, line, 0.004); }
    s.commit();
  };
  const light = (x: number) => {
    const top = Math.min(2.1, l.groundM - 0.45), half = 0.32;
    if (top < 1.5 || x - half < 0.12 || x + half > c.f.len - 0.12 || s.room() < 12) return;
    s.begin();
    s.strip(c.f, x - half, x + half, 0.012, c.base + top - 0.62, c.base + top, FRAME_HEX, 0.006);
    s.strip(c.f, x - half + 0.07, x + half - 0.07, 0.022, c.base + top - 0.55, c.base + top - 0.07, GLASS_HEX, 0.006);
    s.commit();
  };
  const top = Math.min(2.15, l.groundM - 0.35);
  spots.forEach((x, i) => {
    if (front.ground === 'garages') { if (pitch >= 2.5) leaf(x, Math.min(1.15, pitch * 0.4), top, 4); else if (i % 2 === 0) leaf(x, 1.0, top, 4); }
    else if (front.ground === 'stores' && i % 2 === 0) leaf(x, 0.45, top, 0);
    else light(x);
  });
}

const READ_FRONT = 'postwar-read-front';
/** The only parts on a photographed front: its own, and the pale edge of a flat roof. */
export const READ_FRONT_EXTRAS: readonly string[] = [READ_FRONT, 'white-fascia'];
/** Never dice: a block's drawn front (threeBuildingFeatures.ts) forces the ones it has. */
export const POSTWAR_FRONT_COMPONENTS: readonly WallComponent[] = [
  { id: 'postwar-balcony-stacks', styles: STYLES, p: 0, wide: true, street: true, group: 'balcony', build: (c, s) => balconyStacks(c, s) },
  { id: 'postwar-floor-bands', styles: STYLES, p: 0, wide: true, build: (c, s) => floorBands(c, s) },
  { id: 'postwar-window-panels', styles: STYLES, p: 0, wide: true, build: (c, s) => windowPanels(c, s) },
  { id: READ_FRONT, styles: STYLES, p: 0, wide: true, street: true, group: 'balcony', build: (c, s) => readFront(c, s) },
  { id: 'postwar-closed-ground', styles: STYLES, p: 0, wide: true, street: true, build: (c, s) => closedGround(c, s) },
];
export const postwarFrontIds = (f: PostwarFront): string[] => [...(f.balcony ? ['postwar-balcony-stacks'] : []), ...(f.bands ? ['postwar-floor-bands'] : []), ...(f.panelHex ? ['postwar-window-panels'] : []), ...(f.read ? [READ_FRONT] : []), ...(f.ground ? ['postwar-closed-ground'] : [])];
/** The dice a post-war front replaces: other balconies, access decks, floor bands of any year, flower boxes. */
export const POSTWAR_FRONT_REPLACES: ReadonlySet<string> = new Set(['balcony-slabs', 'glass-balconies', 'gallery-walkway', 'floor-slab-edges', 'flower-boxes']);
