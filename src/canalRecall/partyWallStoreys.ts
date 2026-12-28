/**
 * Windows cut by a neighbour's box (feedback 18a9d3 Slotervaart, e058c8 / 1a223c Jacob van Lennepkade; verify report
 * 2026-11-19 §3: "drop or clip openings which intersect ... a neighbouring building's box").
 *
 * A party wall shared with a lower neighbour is cut over the neighbour's height (coplanarSurfaces.ts sharedWallCuts);
 * what is left above it kept the window cells' grid, so the row of windows at the neighbour's roofline showed its upper
 * half standing on the neighbour's roof. Here a piece whose bottom was raised by a cut to part-way up a cell row is
 * split at the next whole row: the part-row strip is drawn as plain wall (the building's plain layer), the whole rows
 * above keep their windows. A piece that was not raised, or that starts on a row line, comes back unchanged
 * (byte-identical where no neighbour box cuts a window).
 *
 * 2026-12-23 (David on Potvisstraat: "windows weird here"): the same for a piece whose TOP was lowered, the wall under a
 * passage's deck, and for windows cut upright where a neighbour's box ends part-way along the wall. `?wholeWindows=0` restores.
 */

/** The wall pieces whose v runs in window cells (one v unit = one storey / the ground storey). */
export const CELL_KINDS: ReadonlySet<string> = new Set(['upper', 'ground', 'door']);
/** A bottom within this share of a row of its line counts as on the line. */
export const ROW_EPS = 0.02;

/** A row cut this far up has its window whole: the head stands at 0.84 of the row, its lintel under this. */
export const HEAD_CLEAR = 0.9;

export function wholeWindowsOn(): boolean {
  const g = globalThis as { __canalRecallWholeWindows?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallWholeWindows === 'boolean') return g.__canalRecallWholeWindows;
  return !/[?&]wholeWindows=0\b/.test(g.location?.search ?? '') && g.process?.env?.WHOLE_WINDOWS !== '0';
}
/** For the count of houses with cut windows (scripts/check-cut-house-windows.ts): each house whose drawn wall still ends inside a window. */
export const cutWindowProbe: { sink: ((id: string, side: 'top' | 'bottom' | 'end') => void) | null } = { sink: null };

/** Counts the part rows turned plain (scripts/check-projection-windows.ts reports them). */
export const partyWallProbe = { strips: 0 };

export interface CellPiece { kind: string; layer: number; z0: number; z1: number; v0?: number; v1: number; u0: number; u1: number; along0: number; along1: number }

/**
 * `q` the wall quad before cutting, `pieces` what the cuts left of it, `tops` the neighbours' cut tops on this wall (a
 * piece raised to another height, a shop door's recess, is left alone). Plain strips use the plain wall's UVs (metres / 5
 * along, metres / 3 up, as the mesher's other plain pieces). `unders`: the heights the cuts start at, for a wall that
 * goes on under a deck.
 */
export function wholeCellPieces<Q extends CellPiece>(q: Q, pieces: Q[], plainLayer: number | undefined, edgeLenM: number, tops: readonly number[], unders: readonly number[] = []): Q[] {
  if (plainLayer === undefined || !tops.length || !CELL_KINDS.has(q.kind) || q.z1 - q.z0 < 1e-6) return pieces;
  const qv0 = q.v0 ?? 0, perZ = (q.v1 - qv0) / (q.z1 - q.z0);
  const out: Q[] = [];
  for (const lowered of pieces) {
    const p = wholeTop(q, lowered, plainLayer, edgeLenM, unders, out);
    if (!p) continue;
    if (p.z0 <= q.z0 + 1e-6 || !tops.some(t => Math.abs(t - p.z0) < 1e-6)) { out.push(p); continue; }
    const v = qv0 + (p.z0 - q.z0) * perZ, f = v - Math.floor(v);
    if (f < ROW_EPS || f > 1 - ROW_EPS) { out.push(p); continue; }
    partyWallProbe.strips++;
    const vc = Math.ceil(v), zc = Math.min(p.z1, q.z0 + (vc - qv0) / perZ);
    out.push({ ...p, kind: 'upper-wall', layer: plainLayer, z1: zc, u0: p.along0 * edgeLenM / 5, u1: p.along1 * edgeLenM / 5, v0: p.z0 / 3, v1: zc / 3 });
    if (p.z1 - zc > 1e-6) out.push({ ...p, z0: zc, v0: vc });
  }
  return out;
}

/** `p` without the part row a deck over it cuts (pushed to `out` as plain wall); null when nothing else is left. */
function wholeTop<Q extends CellPiece>(q: Q, p: Q, plainLayer: number, edgeLenM: number, unders: readonly number[], out: Q[]): Q | null {
  if (p.z1 >= q.z1 - 1e-6 || !unders.some(t => Math.abs(t - p.z1) < 1e-6)) return p;
  const qv0 = q.v0 ?? 0, perZ = (q.v1 - qv0) / (q.z1 - q.z0), v = qv0 + (p.z1 - q.z0) * perZ, f = v - Math.floor(v);
  if (f < ROW_EPS || f > HEAD_CLEAR) return p;
  partyWallProbe.strips++;
  const vf = Math.floor(v), zf = Math.max(p.z0, q.z0 + (vf - qv0) / perZ);
  out.push(plainPiece({ ...p, z0: zf }, p.along0, p.along1, edgeLenM, plainLayer));
  return zf - p.z0 > 1e-6 ? { ...p, z1: zf, v1: vf } : null;
}

/** Whether a drawn cell piece ends inside a window: at its foot, its top, or at one of `ends`, where a neighbour's box starts or stops (m along the wall). */
export function cutSides(p: CellPiece, edgeLenM: number, ends: readonly number[], perCell = 1): Array<'top' | 'bottom' | 'end'> {
  if (!CELL_KINDS.has(p.kind)) return [];
  const part = (n: number) => n - Math.floor(n), v0 = part(p.v0 ?? 0), v1 = part(p.v1), out: Array<'top' | 'bottom' | 'end'> = [];
  if (v0 > 0.16 && v0 < HEAD_CLEAR) out.push('bottom');
  if (v1 > 0.16 && v1 < HEAD_CLEAR) out.push('top');
  for (const [along, u] of [[p.along0, p.u0], [p.along1, p.u1]] as const) {
    const a = along * edgeLenM;
    if (a > WALL_END_M && a < edgeLenM - WALL_END_M && ends.some(e => Math.abs(e - a) < 0.01) && part(u * perCell) > COLUMN_PIER_SHARE && part(u * perCell) < 1 - COLUMN_PIER_SHARE) out.push('end');
  }
  return out;
}

// --- Window columns cut by a shopfront (David 2026-12-22 on note 615d5496, Wax Bar, Van Baerlestraat: "one of the
// windows in the brick is being cut in half by the inserted storefront"; also db34cca0 / ab7186f3, Ceintuurbaan).
// A template front covers [s0, s1] of the wall and cuts the ground storey there; the wall left beside it keeps the cell
// grid, so a cell the front's end lands in showed half a house window against the front's frame. The part cell is
// drawn as plain wall instead, the whole cells beyond keep their windows. `?cutColumns=0` (CUT_COLUMNS=0) restores.

export function cutColumnsOn(): boolean {
  const g = globalThis as { __canalRecallCutColumns?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallCutColumns === 'boolean') return g.__canalRecallCutColumns;
  return !/[?&]cutColumns=0\b/.test(g.location?.search ?? '') && g.process?.env?.CUT_COLUMNS !== '0';
}

/** A cut this far into a cell (either side) lies in the pier beside the window: the window is whole or wholly gone. */
export const COLUMN_PIER_SHARE = 0.15;
/** A piece ending this near the wall's own end (m) ends with the wall, not at a front. */
export const WALL_END_M = 0.02;
/** Counts the part cells turned plain. */
export const cutColumnProbe = { strips: 0 };

/**
 * `pieces` what the cuts left of a wall quad, `ends` the front cuts' ends on this wall in metres along the edge
 * (`edgeLenM` long). A cell piece that starts or stops at a front end part-way through a window has that part cell drawn
 * plain (the plain layer, plain-wall UVs); a piece with no such end comes back unchanged. `perCell`: windows side by side in
 * one cell, each with its own pier.
 */
export function wholeColumnPieces<Q extends CellPiece>(pieces: Q[], plainLayer: number | undefined, edgeLenM: number, ends: readonly number[], perCell = 1): Q[] {
  if (plainLayer === undefined || !ends.length) return pieces;
  const out: Q[] = [];
  for (const p0 of pieces) {
    if (!CELL_KINDS.has(p0.kind) || Math.abs(p0.along1 - p0.along0) < 1e-9) { out.push(p0); continue; }
    let p = p0;
    const strips: Q[] = [];
    for (const side of [0, 1] as const) {
      const a = (side === 0 ? p.along0 : p.along1) * edgeLenM;
      // The wall's own end is no cut: a front that runs to the corner ends there too, and an odd number of windows (two to a
      // cell) ends its cells half-way, so the last window of every storey above was bricked up (over half of the shop pands).
      if (a < WALL_END_M || a > edgeLenM - WALL_END_M || !ends.some(e => Math.abs(e - a) < 0.01)) continue;
      const uAt = side === 0 ? p.u0 : p.u1, uFar = side === 0 ? p.u1 : p.u0;
      const dir = Math.sign(uFar - uAt);
      if (!dir) continue;
      // How far into its cell the cut lands, counted from the side kept.
      const nAt = uAt * perCell, f = dir > 0 ? nAt - Math.floor(nAt) : Math.ceil(nAt) - nAt;
      if (f < COLUMN_PIER_SHARE || f > 1 - COLUMN_PIER_SHARE) continue;
      const uEdge = (dir > 0 ? Math.ceil(nAt) : Math.floor(nAt)) / perCell;
      if ((uEdge - uFar) * dir >= 0) { strips.push(plainPiece(p, p.along0, p.along1, edgeLenM, plainLayer)); p = { ...p, along0: p.along1 }; break; }
      const t = (uEdge - p.u0) / (p.u1 - p.u0), aEdge = p.along0 + (p.along1 - p.along0) * t;
      if (side === 0) { strips.push(plainPiece(p, p.along0, aEdge, edgeLenM, plainLayer)); p = { ...p, along0: aEdge, u0: uEdge }; }
      else { strips.push(plainPiece(p, aEdge, p.along1, edgeLenM, plainLayer)); p = { ...p, along1: aEdge, u1: uEdge }; }
    }
    cutColumnProbe.strips += strips.length;
    out.push(...strips);
    if (Math.abs(p.along1 - p.along0) > 1e-9) out.push(p);
  }
  return out;
}

/** Where a piece of wall stands: along its edge (0-1) and its heights (m). */
export type CellRect = { along0: number; along1: number; z0: number; z1: number };

/** The sides on which a window that stands at its own place is smaller than it was placed (for cutWindowProbe). */
export function placedCutSides(p: CellRect, full: CellRect): Array<'top' | 'bottom' | 'end'> {
  const off = (a: number, b: number) => Math.abs(a - b) > 1e-3;
  return [...(off(p.z0, full.z0) ? ['bottom' as const] : []), ...(off(p.z1, full.z1) ? ['top' as const] : []), ...(off(p.along0, full.along0) || off(p.along1, full.along1) ? ['end' as const] : [])];
}

/** `pieces` what the cuts left of one window that stands at its own place: the window when nothing was cut off, else plain wall. */
export function wholePlaced<Q extends CellPiece>(q: Q, pieces: Q[], plainLayer: number | undefined, edgeLenM: number): Q[] {
  if (plainLayer === undefined || (pieces.length === 1 && !placedCutSides(pieces[0], q).length)) return pieces;
  return pieces.map(p => plainPiece(p, p.along0, p.along1, edgeLenM, plainLayer));
}

function plainPiece<Q extends CellPiece>(p: Q, along0: number, along1: number, edgeLenM: number, plainLayer: number): Q {
  return { ...p, kind: 'upper-wall', layer: plainLayer, along0, along1, u0: along0 * edgeLenM / 5, u1: along1 * edgeLenM / 5, v0: p.z0 / 3, v1: p.z1 / 3 };
}
