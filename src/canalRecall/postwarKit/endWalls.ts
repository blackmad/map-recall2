/**
 * The end walls of generated rows and flats of 1945-2004: the free wall across a building from the neighbour it is built
 * against. The mesher laid a front on it, a door and a full row of wide windows. `?postwarEnds=0` restores that.
 *
 * Read on straightened city panoramas of such walls (scripts/postwar-fronts/end-walls.ts, readings in end-walls.json).
 * Fronts, shops and hidden walls left out:
 *
 *                          low rows (21)   flats (29)
 *   no window                   8              5
 *   one window                  5              -
 *   one column of windows       3             16
 *   two columns                 5              8
 *   a front door                2              2
 *
 * A block draws one of these for all its ends (the block's seed), so the two ends of a row match.
 */
import { hash01 } from '../facadeExtraCore.js';
import { hashSeed } from '../wallBays.js';

type FlagGlobals = { __canalRecallPostwarEnds?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
/** `?postwarEnds=0|1`, else globalThis `__canalRecallPostwarEnds`, else env POSTWAR_ENDS, else on. */
export function postwarEndsOn(search?: string): boolean {
  try {
    const g = globalThis as FlagGlobals;
    const q = search ?? g.location?.search;
    if (q) { const v = new URLSearchParams(q).get('postwarEnds'); if (v !== null && v !== '') return v !== '0'; }
    if (search === undefined && typeof g.__canalRecallPostwarEnds === 'boolean') return g.__canalRecallPostwarEnds;
    return (search === undefined ? g.process?.env?.POSTWAR_ENDS : undefined) !== '0';
  } catch { return true; }
}

export type EndEdge = { x0: number; y0: number; x1: number; y1: number; nx: number; ny: number; len: number; hole?: boolean };
/** An end wall is at least this long (m); shorter free walls are jogs and stair towers. */
export const END_MIN_M = 5;
/** Share of each long wall that must be free of neighbours, or the building stands in a corner and this is a front. */
const FLANK_FREE = 0.9;
/** The neighbour across is at least this share of the building's height: a shed or garage behind a house makes no end of its front. */
export const NEIGHBOUR_SHARE = 0.7;
/** Edges within about 11 degrees of a direction count as facing it. */
const FACING = 0.98;

/**
 * The end walls among a building's edges. `party`: a neighbour stands against this edge; `built`: one about as high.
 * `ridgeDeg`: the roof's measured ridge; a wall it runs along lies under the eaves, a front or a back.
 * Of the photographed walls it takes 43 of the 50 real ends and 2 of the 31 fronts; where the ridge is known (six in ten)
 * ridge and neighbour agree for 91 in 100, and the rest keep the ordinary wall.
 */
export function endWallEdges<E extends EndEdge>(edges: readonly E[], party: (e: E) => boolean, built: (e: E) => boolean = party, ridgeDeg?: number): Set<E> {
  const out = new Set<E>(), ring = edges.filter(e => !e.hole);
  const partySet = new Set(ring.filter(party));
  if (!partySet.size) return out;
  const facing = (nx: number, ny: number) => ring.filter(e => e.nx * nx + e.ny * ny > FACING);
  const length = (list: readonly E[]) => list.reduce((s, e) => s + e.len, 0);
  const free = (list: readonly E[]) => length(list) > 0 && length(list.filter(e => !partySet.has(e))) >= FLANK_FREE * length(list);
  for (const e of ring) {
    if (partySet.has(e) || out.has(e)) continue;
    if (ridgeDeg !== undefined && Math.abs(Math.cos(ridgeDeg * Math.PI / 180) * e.nx + Math.sin(ridgeDeg * Math.PI / 180) * e.ny) < 0.7) continue;
    const wall = facing(e.nx, e.ny), len = length(wall.filter(w => !partySet.has(w)));
    if (len < END_MIN_M || wall.some(w => partySet.has(w))) continue;
    if (length(facing(-e.nx, -e.ny).filter(w => partySet.has(w) && built(w))) < len / 2) continue;
    if (!free(facing(-e.ny, e.nx)) || !free(facing(e.ny, -e.nx))) continue;
    for (const w of wall) out.add(w);
  }
  return out;
}

/** The parts that turn the corner with the front: its floor bands and the pale edge of a flat roof. */
export const END_EXTRAS: readonly string[] = ['postwar-floor-bands', 'white-fascia'];

/** What an end wall shows: window columns `at` (m from the wall's left end, their centres), and on which storeys. */
export type EndLook = { /** Centres of the window columns along the wall (m). */ at: number[]; /** Width of the cell round one window (m). */ cellM: number; /** One window on the ground storey only. */ groundOnly?: true };
/** Under this many storeys a building is a house of a row, from it a flat. */
const FLAT_STOREYS = 3;
/** Cell widths (m): the window takes 0.7 of it, so 1.0, 1.25 and 1.55 m windows (0.8-2.2 m read). */
const CELLS = [1.45, 1.8, 2.2] as const;

export function endLook(lenM: number, storeys: number, blockSeed: string): EndLook {
  const h = hashSeed(`end|${blockSeed}`), kind = hash01(`${blockSeed}:end`), cellM = CELLS[(h >>> 5) % CELLS.length];
  const flat = storeys >= FLAT_STOREYS;
  // Shares of the readings above; the few front doors are left out.
  const [blank, single, column] = flat ? [5 / 29, 0, 16 / 29] : [8 / 21, 5 / 21, 3 / 21];
  if (kind < blank) return { at: [], cellM };
  // Eight of the thirteen single columns stand by a corner, 1.2-2.2 m in, the rest near the middle.
  const inset = Math.min(lenM / 2, 1.7 + ((h >>> 9) % 6) / 10), near = (h >>> 13) % 13 < 8;
  const x = near ? inset : lenM * (0.45 + ((h >>> 17) % 11) / 100), first = (h >>> 21) & 1 ? lenM - x : x;
  if (kind < blank + single) return { at: [first], cellM, groundOnly: true };
  if (kind < blank + single + column || lenM < 2 * inset + cellM) return { at: [first], cellM };
  return { at: [inset, lenM - inset], cellM };
}
