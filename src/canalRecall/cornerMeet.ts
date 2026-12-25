// A store's two faces meet at its corner (batch 2, notes 82f80a53 STACH Haarlemmerstraat and df2059f4 Tea Stories
// Haarlemmerdijk). A front that wraps its corner (shopCornerWrap.ts) stopped 0.3 m short of the corner on both runs, so
// a 0.6 m pier of the pand's ground cell (painted the store's colour on one face only: STACH's navy) stood in the corner;
// and a short chamfer between the runs (Tea Stories, 1.5 m) took a dark backing with nothing drawn on it, a black block.
// Default on; `?cornerMeet=0` (CORNER_MEET=0) off, byte-identical to before. With the flag both faces run to the corner
// and a chamfer carries its own narrow front piece (its door when it is wide enough, the board without lettering).
// Pure: Node build, tests, the browser and the mesh workers.
export const CORNER_MEET_DEFAULT = true;
export function cornerMeetEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]cornerMeet=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? CORNER_MEET_DEFAULT : v === '1';
}
let cached: boolean | undefined;
/** The flag for this page, worker (engine/workerPool.ts forwards it) or process; a test sets `__canalRecallCornerMeet`. */
export function cornerMeetOn(): boolean {
  const g = globalThis as { __canalRecallCornerMeet?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallCornerMeet === 'boolean') return g.__canalRecallCornerMeet;
  return (cached ??= cornerMeetEnabled(g.location?.search ?? null, g.process?.env?.CORNER_MEET ?? null));
}
/** A chamfer piece at least this long (m) carries a front; a shorter one keeps the dark backing. */
export const CHAMFER_FRONT_MIN_M = 0.8;
/** Which end of a run of `len` metres a corner at `(cx, cy)` lies on (the run from (x0, y0) along (ux, uy)). */
export function cornerEnd(x0: number, y0: number, ux: number, uy: number, len: number, cx: number, cy: number): 'start' | 'end' {
  return Math.hypot(cx - x0, cy - y0) <= Math.hypot(cx - (x0 + ux * len), cy - (y0 + uy * len)) ? 'start' : 'end';
}
/**
 * What a chamfer piece takes from the shop it belongs to (note 886a199c, Japanese Express, Jan van Galenstraat 173: "what's
 * with these blank brown boxes?"). The piece carries no letters, so `noEmptyBoard` read it as a shop without a name and
 * painted its board out in the flat wall colour, between the two lettered boards. A shop with something on its board keeps
 * the plain board across the corner, in the same colour: a logo's board is the template's, never the pui paint's.
 */
export function cornerBoardOf(front: { word?: string; logo?: unknown; chain?: unknown; board?: unknown; paint?: string }): { plainBoard?: true; paint?: undefined } {
  if (!front.word?.trim() && !front.logo && !front.chain && !front.board) return {};
  return { plainBoard: true, ...(front.logo && front.paint ? { paint: undefined } : {}) };
}
