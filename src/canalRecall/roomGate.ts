// Whether a room chunk is worth a job in the building worker (phone rides, 31 Dec 2026).
//
// A `cellrooms:` chunk is asked for in every z20 square a store's outline touches, and a `rooms:` chunk in every z18
// square with a shop. Most of those squares hold no window with a room behind it, and the only way to learn that was to
// lay the whole store out again: on a phone's one worker 59 of 73 cell room jobs of a 20 second ride came back empty,
// and house detail waited behind them. The walls chunk already knows: it draws a pane in every opening a room will
// stand behind, one range per square (`<id>:cellpane@<x>/<y>`, `<id>:pane`), and hides it when the room draws.
//
// So the room waits for its walls (before them it stands behind the coarse shell, where nobody sees it), and is built
// only if they hold a pane for it. `?roomGate=0` builds every one, as before.
import { PANE_SUFFIX, ROOMS_PREFIX } from './nearRooms.js';
import { CELL_PANE_SUFFIX, CELL_ROOMS_PREFIX, cellPaneTileId } from './shopCellRooms.js';

/** The stores a room chunk is for, and the `near:` chunks whose walls hold their panes. */
export type RoomStores = { near: readonly string[]; ids: readonly string[] };
export type RoomVerdict = 'build' | 'wait' | 'none';

let cached: boolean | undefined;
export function roomGateOn(): boolean {
  const g = globalThis as { location?: { search?: string } };
  return (cached ??= !/[?&]roomGate=0\b/.test(g.location?.search ?? ''));
}

/** `rangesOf`: an installed walls chunk's range ids (empty when it has no walls), undefined while it is not installed. */
export function roomVerdict(key: string, stores: RoomStores, rangesOf: (nearKey: string) => { has(id: string): boolean } | undefined): RoomVerdict {
  const tile = key.startsWith(CELL_ROOMS_PREFIX) ? key.slice(CELL_ROOMS_PREFIX.length) : null;
  if (tile === null && !key.startsWith(ROOMS_PREFIX)) return 'build';
  let missing = false;
  for (const near of stores.near) {
    const ranges = rangesOf(near);
    if (!ranges) { missing = true; continue; }
    for (const id of stores.ids) if (tile === null ? ranges.has(id + PANE_SUFFIX) : ranges.has(cellPaneTileId(id, tile)) || ranges.has(id + CELL_PANE_SUFFIX)) return 'build';
  }
  return missing ? 'wait' : 'none';
}
