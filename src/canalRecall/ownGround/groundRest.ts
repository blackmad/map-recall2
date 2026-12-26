// The ground worker lets go of its raw data when it has nothing to do (touch devices, ready-made ground).
//
// The worker keeps the relief, water, streets and parks round the rider for the next cell it builds: 58 of its 69 MB
// 28 s into a phone-sized ride (heap snapshot, 2026-12-26). With ready-made ground (finishedGround.ts) near cells need
// none of it; only a far block, or a cell without a file, does, and then it is read again from the browser's cache.
// iOS counts the workers towards the page's 2 GB. `?groundRest=0` keeps the data as before.

/** How long the worker must have had nothing to do, so a ride that keeps asking does not read its data twice. */
export const GROUND_REST_MS = 2500;

export function groundRestFlag(touch: boolean, search?: string): boolean {
  const g = globalThis as { location?: { search?: string } };
  const raw = new URLSearchParams(search ?? g.location?.search ?? '').get('groundRest');
  return raw === '0' ? false : raw === '1' ? true : touch;
}

export interface GroundWork {
  /** What the worker said of ready-made ground at its start: 'on', or why it builds every cell. */
  finished: string | undefined;
  /** Cells asked or waiting for a worker, far blocks and stand-ins still out. */
  cells: number; far: number; standIns: number;
}

/** Nothing is out, and the next near cell arrives ready-made. */
export const mayRest = (work: GroundWork): boolean => work.finished === 'on' && work.cells === 0 && work.far === 0 && work.standIns === 0;

/** The eviction that keeps nothing: no relief tile is within -1 m, and no cell is named. */
export const REST_MESSAGE = { type: 'evict', x: 0, y: 0, keepM: -1, keep: [] as string[] } as const;
