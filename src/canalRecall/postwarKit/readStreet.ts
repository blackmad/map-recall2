/**
 * The street front of a generated post-war flat as a photo shows it: its windows and doors, its balconies and the tall
 * strip of glass over the stair, each in its own place (2026-12-26). The block's drawn front (fronts.ts) put a
 * balcony stack beside the middle of the wall and windows on an even grid, straight over the entrance and its stair.
 *
 * `read-fronts.json` lists them per pand (`fronts`); the wall is the building's free wall of that length that looks the way
 * the photo's did, so the back keeps the drawn windows. `?postwarStreets=0` restores the drawn front.
 */
import { openingsOnRun, parseReadEnd, type EndOpening } from './endWalls.js';

type FlagGlobals = { __canalRecallPostwarStreets?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
/** `?postwarStreets=0|1`, else globalThis `__canalRecallPostwarStreets`, else env POSTWAR_STREETS, else on. */
export function postwarStreetsOn(search?: string): boolean {
  try {
    const g = globalThis as FlagGlobals;
    const q = search ?? g.location?.search;
    if (q) { const v = new URLSearchParams(q).get('postwarStreets'); if (v !== null && v !== '') return v !== '0'; }
    if (search === undefined && typeof g.__canalRecallPostwarStreets === 'boolean') return g.__canalRecallPostwarStreets;
    return (search === undefined ? g.process?.env?.POSTWAR_STREETS : undefined) !== '0';
  } catch { return true; }
}

/** The glass over a stair: left, right, foot and head (m). */
export type StairStrip = { a0: number; a1: number; footM: number; headM: number };
/** A balcony: left, right and the top of its floor (m), whether it stands out from the wall or between side walls, and its front. */
export type ReadBalcony = { a0: number; a1: number; deckM: number; framed?: true; front: 'bars' | 'panel'; hex: string;
  /** The balcony door's left and right; it reaches from the floor to `headM`. */ door?: { a0: number; a1: number; headM: number } };
/** A garage or storage door on the street storey: left, right and head (m). */
export type GarageDoor = { a0: number; a1: number; headM: number; hex: string };
/** What stands on a photographed front. */
export type StreetParts = Pick<ReadStreet, 'openings' | 'stairs' | 'balconies' | 'garages'>;
export type ReadStreet = { lenM: number; /** The way the wall looks, degrees from north. */ bearingDeg: number; openings: EndOpening[]; stairs: StairStrip[]; balconies: ReadBalcony[]; garages: GarageDoor[] };

const dm = (m: number) => Math.round(m * 10), HEX = /^#[0-9a-f]{6}$/;
/**
 * `151@88 7.33.23.44 d70.82.0.21 s71.80.28.120 bo15.38.14#4f8a5b.29.38.45`: length and bearing; windows and doors as an end
 * wall's (endWalls.ts parseReadEnd); `s` a stair strip; `b` a balcony, its `o`pen bars or `p`anel front (`O`, `P`: between side
 * walls), left, right and floor, colour, and its door's left, right and head; `g` a garage door's left, right and head, and colour. Decimetres. An `m` after the bearing: seen from the other end.
 */
export function parseReadStreet(text: string): ReadStreet | null {
  const [size, ...rest] = text.split(' '), mirrored = size.endsWith('m'), [len, bearing] = size.replace('m', '').split('@').map(Number);
  if (!(len > 0) || !Number.isFinite(bearing)) return null;
  const isPart = (p: string) => 'sbg'.includes(p[0]);
  const walls = parseReadEnd([len, ...rest.filter(p => !isPart(p))].join(' '));
  if (!walls) return null;
  const stairs: StairStrip[] = [], balconies: ReadBalcony[] = [], garages: GarageDoor[] = [];
  for (const part of rest.filter(isPart)) {
    if (part[0] === 's') {
      const [a0, a1, footM, headM] = part.slice(1).split('.').map(n => Number(n) / 10);
      if (!(a1 > a0 && headM > footM)) return null;
      stairs.push({ a0, a1, footM, headM });
      continue;
    }
    if (part[0] === 'g') {
      const [door, colour] = part.slice(1).split('#'), [a0, a1, headM] = door.split('.').map(n => Number(n) / 10), hex = `#${colour}`;
      if (!(a1 > a0 && headM > 0 && HEX.test(hex))) return null;
      garages.push({ a0, a1, headM, hex });
      continue;
    }
    const [box, tail] = part.slice(2).split('#'), [a0, a1, deckM] = box.split('.').map(n => Number(n) / 10), [colour, ...door] = (tail ?? '').split('.'), hex = `#${colour}`;
    if (!(a1 > a0) || !Number.isFinite(deckM) || !HEX.test(hex) || !/[opOP]/.test(part[1])) return null;
    const [d0, d1, headM] = door.map(n => Number(n) / 10);
    balconies.push({ a0, a1, deckM, ...(part[1] === 'O' || part[1] === 'P' ? { framed: true as const } : {}), front: part[1].toLowerCase() === 'p' ? 'panel' : 'bars', hex, ...(d1 > d0 && headM > deckM ? { door: { a0: d0, a1: d1, headM } } : {}) });
  }
  const read = { ...walls, bearingDeg: bearing, stairs, balconies, garages };
  return mirrored ? mirrorStreet(read) : read;
}
export function formatReadStreet(r: ReadStreet): string {
  const box = (...m: number[]) => m.map(dm).join('.');
  return [`${dm(r.lenM)}@${Math.round(r.bearingDeg)}`, ...r.openings.map(o => `${o.door ? 'd' : ''}${box(o.a0, o.a1, o.sillM, o.headM)}`), ...r.stairs.map(s => `s${box(s.a0, s.a1, s.footM, s.headM)}`),
    ...r.balconies.map(b => { const kind = b.front === 'panel' ? 'p' : 'o'; return `b${b.framed ? kind.toUpperCase() : kind}${box(b.a0, b.a1, b.deckM)}${b.hex}${b.door ? `.${box(b.door.a0, b.door.a1, b.door.headM)}` : ''}`; }),
    ...r.garages.map(g => `g${box(g.a0, g.a1, g.headM)}${g.hex}`)].join(' ');
}

/** The same front seen from the other end: a twin entrance built the other way round. */
export function mirrorStreet(r: ReadStreet): ReadStreet {
  const flip = <T extends { a0: number; a1: number }>(o: T): T => ({ ...o, a0: r.lenM - o.a1, a1: r.lenM - o.a0 });
  return { ...r, openings: r.openings.map(flip), stairs: r.stairs.map(flip), garages: r.garages.map(flip), balconies: r.balconies.map(b => ({ ...flip(b), ...(b.door ? { door: flip(b.door) } : {}) })) };
}

/**
 * The published fronts: each design once (as above, its size without a bearing), and per pand which one it has, the way
 * its wall looks and whether it is the other way round: `3@268m`.
 */
export type StreetFronts = { designs: string[]; pands: Record<string, string> };
export function streetFrontText(table: StreetFronts, pand: string): string | undefined {
  const [design, way] = table.pands[pand]?.split('@') ?? [], text = design !== undefined ? table.designs[Number(design)] : undefined;
  return text?.replace(' ', `@${way} `);
}

/** The wall and the reading face the same way within this (degrees). */
const SAME_WAY_DEG = 30;
/** Flats of one design may differ this much in length (m): the front is stretched to fit. */
const SAME_FRONT_M = 1.3;
/** Bare wall (m) at either end of a front beside its balconies, garages and stair glass. */
const END_GAP_M = 0.06;
/** Nobody steps onto a balcony through a wall: where the photo shows neither door nor window behind the railing, a door in its middle. */
const DOOR_HALF_M = 0.45, DOOR_HIGH_M = 2.2;
function withDoor(b: ReadBalcony, openings: readonly EndOpening[], topM: number): ReadBalcony {
  const at = (b.a0 + b.a1) / 2, headM = Math.min(b.deckM + DOOR_HIGH_M, topM - 0.2);
  if (b.door || b.a1 - b.a0 < 2 * DOOR_HALF_M + 0.2 || headM < b.deckM + 1.8 || openings.some(o => o.sillM < b.deckM + 1.8 && o.headM > b.deckM + 0.5 && Math.min(o.a1, b.a1) - Math.max(o.a0, b.a0) > 0.3)) return b;
  return { ...b, door: { a0: at - DOOR_HALF_M, a1: at + DOOR_HALF_M, headM } };
}
/** What stands on a run of a building's wall, along the run (`ltr`: it runs left to right as seen); null when the photo shows another wall. */
export function streetOnRun(read: ReadStreet, wall: { lenM: number; topM: number; nx: number; ny: number; ltr: boolean }): StreetParts | null {
  const at = read.bearingDeg * Math.PI / 180;
  if (wall.nx * Math.sin(at) + wall.ny * Math.cos(at) < Math.cos(SAME_WAY_DEG * Math.PI / 180)) return null;
  const openings = openingsOnRun(read, wall.lenM, wall.topM, wall.ltr, SAME_FRONT_M);
  if (openings === 'other') return null;
  const k = wall.lenM / read.lenM;
  // Measured to a decimetre, a part at the end of a front can reach past the wall.
  const inside = (a: number) => Math.min(wall.lenM - END_GAP_M, Math.max(END_GAP_M, a));
  const along = <T extends { a0: number; a1: number }>(o: T): T => { const a0 = o.a0 * k, a1 = o.a1 * k; return { ...o, a0: inside(wall.ltr ? a0 : wall.lenM - a1), a1: inside(wall.ltr ? a1 : wall.lenM - a0) }; };
  return { openings, garages: read.garages.map(along), stairs: read.stairs.map(along).map(s => ({ ...s, headM: Math.min(s.headM, wall.topM - 0.15) })).filter(s => s.headM - s.footM > 1.5),
    balconies: read.balconies.map(b => ({ ...along(b), ...(b.door ? { door: along(b.door) } : {}) })).filter(b => b.deckM + 1.2 < wall.topM).map(b => withDoor(b, openings, wall.topM)) };
}
