type G = { __canalRecallRoomKit?: boolean; location?: { search?: string }; matchMedia?: (q: string) => { matches: boolean }; process?: { env?: Record<string, string | undefined> } };
/**
 * On (David 2026-12-22: every shop), but for touch devices: there the old triangle rooms stay until a real phone has been tried,
 * since these made the full view 4 s later on a phone-sized page. They were off everywhere for a day (2026-12-25): the page ran out
 * of JavaScript memory, which the ground workers' fix ended (HISTORY). `?roomKit=1` or `0` (ROOM_KIT) decides on any device.
 * A worker can't see the pointer: engine/workerPool.ts writes the page's answer into the worker's address.
 */
export function roomKitOn(): boolean {
  const g = globalThis as G;
  if (typeof g.__canalRecallRoomKit === 'boolean') return g.__canalRecallRoomKit;
  const asked = /[?&]roomKit=(0|1|all)\b/.exec(g.location?.search ?? '')?.[1] ?? g.process?.env?.ROOM_KIT;
  if (asked) return asked !== '0';
  try { return !g.matchMedia?.('(pointer: coarse)')?.matches; } catch { return true; }
}
