/**
 * Room between two memory clean-ups in Safari (`?gcRoom=1`, or `?gcRoom=<MB page>,<MB worker>`; off without it).
 *
 * WebKit's Heap.cpp: after a complete clean-up the heap may grow by a share of what it holds, and once the process uses more
 * than half its limit (about 2 GB on an iPhone) that share is 24 %. Less than a third then always remains, so every second
 * clean-up is a complete one, and on David's iPhone each of those was a stop one could see (1 Jan 2027).
 *
 * "What it holds" counts memory outside the heap by its size, used or not. WebAssembly memory is address space: a page of it
 * costs nothing until it is written. So memory that nobody touches gives the heap 24 % of its size as extra room. That room
 * does fill with garbage before a clean-up: 256 MB here is about 60 MB more at the top.
 */
export interface GcRoom { page: number; worker: number }
export const GC_ROOM: GcRoom = { page: 256, worker: 32 };
/** Beyond this the address space of a phone's page, or the room in garbage, would count. */
export const MAX_MB = 1024;
const WASM_PAGES_A_MB = 16;

export function gcRoomAsked(search: string): GcRoom | null {
  const v = new URLSearchParams(search).get('gcRoom');
  if (!v || v === '0') return null;
  if (v === '1') return GC_ROOM;
  const [page, worker = 0] = v.split(',').map(Number), ok = (mb: number) => Number.isInteger(mb) && mb >= 0 && mb <= MAX_MB;
  return ok(page) && ok(worker) ? { page, worker } : null;
}

/** Keeps `mb` of untouched memory for as long as this page or worker lives; once, however many bundles ask. */
export function keepGcRoom(mb: number, scope: { __canalRecallGcRoom?: unknown } = globalThis as { __canalRecallGcRoom?: unknown }): boolean {
  if (!mb || scope.__canalRecallGcRoom || typeof WebAssembly === 'undefined') return false;
  try { scope.__canalRecallGcRoom = new WebAssembly.Memory({ initial: mb * WASM_PAGES_A_MB }); return true; } catch { return false; } // no room for it: as without
}
