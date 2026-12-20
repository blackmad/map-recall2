/**
 * De Bogen's arch shops with a room behind their glass (David 2026-12-20, "now we've lost interiors"; `?archRooms=0` off):
 * the flag, and where the rooms stand, for the viaduct's mesher (ownGround/railBridge.ts), whose dark infill across an
 * arch would otherwise stand in front of the room. Only the rows' ends (archUnits.json, the ground's local metres).
 */
import rows from './archUnits.json' with { type: 'json' };

export function archRoomsOn(): boolean {
  const g = globalThis as { __canalRecallArchRooms?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallArchRooms === 'boolean') return g.__canalRecallArchRooms;
  return !/[?&]archRooms=0\b/.test(g.location?.search ?? '') && g.process?.env?.ARCH_ROOMS !== '0';
}

type Seg = { a: readonly [number, number]; b: readonly [number, number] };
const SEGS = Object.values(rows as unknown as Record<string, Seg>);

/** Whether an arch shop's bay (its face from `a` to `b`) passes within `tolM` of the point (local metres). */
export function archRoomAt(x: number, y: number, tolM = 1.2): boolean {
  if (!archRoomsOn()) return false;
  for (const { a, b } of SEGS) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
    const t = ((x - a[0]) * dx + (y - a[1]) * dy) / L2;
    if (t < 0 || t > 1) continue;
    if (Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) <= tolM) return true;
  }
  return false;
}
