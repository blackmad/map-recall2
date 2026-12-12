/**
 * Street names standing on end in the pitched views (lane feedback-older-20261211).
 *
 * The HUD canvas names streets along their direction on screen (road-network.js drawLabels, labelFade.ts
 * screenTextAngle). In the chase camera, pitched 65-75 degrees, a street running away from the camera projects to a
 * line climbing the screen, so its name stands upright; where two or three such streets meet their names stand side by
 * side like a picket fence (feedback 7a59211a, 2026-11-29, Kadijksplein: the Kattenburgerstraat, the
 * Kattenburgerplein and the Prins Hendrikkade, "these labels look bad/crowded/chaotic"), and the paths behind a park's
 * trees stand their names up out of the canopy (f0231957, 2026-11-30, the Cornelis Dopperkade from the
 * Diepenbrockstraat, "these road labels shouldn't be visible").
 *
 * In a pitched view a name whose screen angle is steeper than {@link STEEP_LINE_MAX_DEG} from horizontal is not drawn
 * (it fades out like a name that lost its room): the street is still named where it crosses the view, and a receding
 * street gets its name back once the rider turns into it. The flat map views (top-down, any rotation) keep every
 * angle: there a vertical name is an ordinary map label. `?labelSteep=0` off, `?labelSteep=<20-89>` another cap.
 */

/** Steepest screen angle a street name may take in a pitched view, degrees from horizontal. */
export const STEEP_LINE_MAX_DEG = 55;

/** The cap from the query: null (off) for `?labelSteep=0|off|false`, a number in [20, 89] for itself, else the default. */
export function steepLineCapFromQuery(search: string | null | undefined): number | null {
  const raw = new URLSearchParams(search || '').get('labelSteep');
  if (raw === null || raw.trim() === '') return STEEP_LINE_MAX_DEG;
  if (raw === '0' || raw === 'off' || raw === 'false') return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 20 && n <= 89 ? n : STEEP_LINE_MAX_DEG;
}

/** Degrees from horizontal of an upright screen text angle (radians, any fold). */
export function screenTiltDeg(angle: number): number {
  return Math.abs(Math.atan(Math.tan(angle))) * 180 / Math.PI;
}

/** True when a name at this screen angle stands too steep to draw (`capDeg` null: never). */
export function tooSteep(angle: number, capDeg: number | null): boolean {
  return capDeg !== null && Number.isFinite(angle) && screenTiltDeg(angle) > capDeg;
}
