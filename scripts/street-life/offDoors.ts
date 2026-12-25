// Keeps plants and benches at the fronts off the doors the game draws (front-doors.ts lists them). Pure.
type P2 = readonly [number, number];
export interface Door { at: P2; hw: number }
/** `x0`..`x1`: the model's own reach along the wall (its x axis), in metres. */
export interface Standing { at: P2; yaw: number; x0: number; x1: number }
/** Room kept beside a door, how far something may move from where it was seen, and how far off the door's wall it still stands in front of it. */
export const OFF_DOOR = { gapM: 0.05, maxMoveM: 1.6, frontM: 1.2 } as const;

/**
 * How far along its own x axis a thing moves so that no door stands behind it: 0 where none does, null where every place
 * within reach blocks a door or `free` refuses it.
 */
export function moveOffDoors(s: Standing, doors: readonly Door[], free: (move: number) => boolean = () => true): number | null {
  const ux = Math.cos(s.yaw), uy = Math.sin(s.yaw), cuts: [number, number][] = [];
  for (const d of doors) {
    const dx = d.at[0] - s.at[0], dy = d.at[1] - s.at[1], along = dx * ux + dy * uy, off = Math.abs(dy * ux - dx * uy);
    if (off > OFF_DOOR.frontM || Math.abs(along) > OFF_DOOR.maxMoveM + d.hw + s.x1 - s.x0) continue;
    // Moves strictly between these put the thing over the door.
    cuts.push([along - d.hw - OFF_DOOR.gapM - s.x1, along + d.hw + OFF_DOOR.gapM - s.x0]);
  }
  const blocked = (m: number) => cuts.some(([a, b]) => m > a + 1e-6 && m < b - 1e-6);
  if (!blocked(0)) return 0;
  const tries = cuts.flat().filter(m => Math.abs(m) <= OFF_DOOR.maxMoveM && !blocked(m) && free(m)).sort((a, b) => Math.abs(a) - Math.abs(b));
  return tries[0] ?? null;
}
