// Shutters clear of the door's surround (lane facade-fits-20261212, feedback triage 2026-12-12b cluster F; notes a32f9c65
// Amstelstraat "door too close to shutters", edbf13d9 Rokin "shutters overlapping door"). A leaf module: wallDressFit.ts
// (the dice 3D shutters) and bayTextures.ts (the shutters painted in a canal ground cell) both read it.
//
// 3D: wallDressFit.ts groundShutters' free() kept a leaf off the door leaf only, so a shutter beside the door bay's window
// stood against the door's jamb: the painted door frame (bayTextures.ts doorAt, 14 cm), the dice 'door-surround' jambs
// (0.2 m) or the 'portiek' piers (0.05 + 0.22 m).
// Painted: a canal ground cell with shutters (BayVariant.shutters, one in four canal houses) paints a leaf 0.4 of the
// window's width either side of each window. In a door cell the window beside the door is painted after the door, its
// left leaf over the door's 14 px surround and against the leaf (Rokin, edbf13d9: a dark leaf touching every door frame);
// a ground-assembly cell paints its door through windowAt, so shutters stood either side of the door itself.
// With the flag on, a pair of leaves that would come within DOOR_CLEAR_M of a door (its leaf; in the cell, DOOR_CLEAR_PX of
// it) is left out, and a door is never shuttered. `?shutterDoorClear=0` (SHUTTER_DOOR_CLEAR=0,
// `__canalRecallShutterDoorClear = false`) draws both as before, byte for byte.

/** The widest dice door surround (portiek, 0.27 m) and a margin of wall (m). */
export const DOOR_SURROUND_M = 0.27, DOOR_CLEAR_MARGIN_M = 0.08;
export const DOOR_CLEAR_M = DOOR_SURROUND_M + DOOR_CLEAR_MARGIN_M;
/** The same clearance in a painted cell (1 px = 1 cm on a 5.2 m bay): the painted surround's 14 px and 21 px of wall. */
export const DOOR_CLEAR_PX = 35;
export const SHUTTER_DOOR_CLEAR_DEFAULT = true;
export function shutterDoorClearEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]shutterDoorClear=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? SHUTTER_DOOR_CLEAR_DEFAULT : v === '1';
}
let cached: boolean | undefined;
export function shutterDoorClearOn(): boolean {
  const g = globalThis as { __canalRecallShutterDoorClear?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallShutterDoorClear === 'boolean') return g.__canalRecallShutterDoorClear;
  return (cached ??= shutterDoorClearEnabled(g.location?.search ?? null, g.process?.env?.SHUTTER_DOOR_CLEAR ?? null));
}
/** Painted shutters (bayTextures.ts windowAt): whether the leaves of a window at x..x+w (px) keep clear of a door x0..x1. */
export function paintedShuttersClear(x: number, w: number, door: readonly [number, number]): boolean {
  const leaves: Array<[number, number]> = [[x - w * 0.46, x - w * 0.06], [x + w * 1.06, x + w * 1.46]];
  return leaves.every(([a, b]) => b <= door[0] - DOOR_CLEAR_PX || a >= door[1] + DOOR_CLEAR_PX);
}
