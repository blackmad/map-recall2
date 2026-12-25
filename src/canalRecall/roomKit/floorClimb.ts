// The ground under a building is drawn too (it is one sheet, filled in between the streets around the block), and where the
// street behind lies higher it climbs through a deep room's floor: under Damrak 89 it stood 0.2 m over the floor 9 m in,
// and the back of the shop had paving-grey ground for a floor. A room's floor therefore climbs just enough to stay over it.
import type { KitRoom } from './slots.js';

/** The floor stays this far over the ground, metres. */
export const FLOOR_OVER_GROUND_M = 0.03;
/** The steepest a shop floor may climb (metres per metre): more reads as a ramp. */
export const MAX_CLIMB = 0.05;
/** Nearer the glass than this the doorstep hides the ground. */
const FROM_M = 1;

/** Climb per metre from the glass (floor at `z`) to the back; undefined while any ground under the room is unknown. */
export function floorClimb(room: Pick<KitRoom, 'at' | 'ax' | 'ay' | 'W' | 'D'>, z: number, groundAt: (x: number, y: number) => number): number | undefined {
  let climb = 0;
  for (let behind = FROM_M; ; behind = Math.min(room.D, behind + 1)) {
    for (let i = 0; i <= 4; i++) {
      const x = room.W * (i / 4 - 0.5), y = room.D - behind;
      const g = groundAt(room.at[0] + room.ax[0] * x + room.ay[0] * y, room.at[1] + room.ax[1] * x + room.ay[1] * y);
      if (!Number.isFinite(g)) return undefined;
      climb = Math.max(climb, (g + FLOOR_OVER_GROUND_M - z) / behind);
    }
    if (behind >= room.D) return Math.min(MAX_CLIMB, climb);
  }
}
