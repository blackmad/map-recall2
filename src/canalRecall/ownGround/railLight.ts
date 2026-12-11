// Tram rails drawn lighter and thinner (lane street-leftovers-20261211; feedback df3df7f5, Kinkerstraat at the
// Nassaukade, "what's happening here?": the junction's curves drew as a fan of near-black 10 cm stripes).
//
// The rails stay darker than the asphalt (the user rejected light steel rails as "thin white lines", issue #52,
// 2026-10-24; the 8 cm orthophoto has them under the road, Kinkerstraat luma 93 against 126), but the groove tone is
// taken halfway to the asphalt and the strip is a Ri60 grooved rail's visible width (head 55 mm + groove 42 mm reads
// as ~6 cm at riding distance), not 10 cm. `?railLight=1` (GROUND_TRIALS); off: RAIL_GROOVE_M and the groove tone.

/** The lighter rail's strip width (m); streets.ts RAIL_GROOVE_M (0.1) when off. */
export const RAIL_LIGHT_M = 0.06;
/** How far the groove tone moves toward the asphalt base (0: the groove, 1: the asphalt). */
export const RAIL_LIGHT_TOWARD = 0.5;

/** The lighter rail tone: the groove moved RAIL_LIGHT_TOWARD of the way to the asphalt, rounded to bytes. */
export function railLightTone(groove: readonly number[], asphalt: readonly number[], toward = RAIL_LIGHT_TOWARD): [number, number, number] {
  return [0, 1, 2].map(i => Math.round(groove[i] + (asphalt[i] - groove[i]) * toward)) as [number, number, number];
}
