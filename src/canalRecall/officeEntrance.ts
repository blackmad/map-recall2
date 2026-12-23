/**
 * One main entrance per office, school or hall (TODO "Offices repeat one entrance per wall run", random rides 2026-12-22).
 *
 * The house grammar gives every wall run on a street a door, and a long run one every few bays (stair cores). On the
 * photographs an office has one glazed main entrance, under a slab, near the middle of the wall on its street. This
 * picks that wall and that bay for a `notHome` building; every other run keeps its window bands down to the street.
 * Pure. `?officeEntrance=0` / OFFICE_ENTRANCE=0 gives the old doors back.
 */
type G = { location?: { search?: string }; process?: { env?: Record<string, string | undefined> } } & Record<string, unknown>;
let cached: boolean | undefined;
export function officeEntranceOn(): boolean {
  const g = globalThis as G;
  if (typeof g.__canalRecallOfficeEntrance === 'boolean') return g.__canalRecallOfficeEntrance as boolean;
  return (cached ??= !(/[?&]officeEntrance=0\b/.test(g.location?.search ?? '') || g.process?.env?.OFFICE_ENTRANCE === '0'));
}

/** A run this much farther from its street than the nearest one still counts as on the street (a stepped front). */
export const ENTRANCE_ROAD_SLACK_M = 15;
/** Shortest run with room for a two-leaf entrance and glass beside it. */
export const ENTRANCE_MIN_RUN_M = 4;

/** The run that carries the entrance: the longest of those on the nearest street; -1 when no run faces one. */
export function entranceRun(runs: readonly { lenM: number; streetM: number; street: boolean }[]): number {
  const facing = runs.map((r, i) => ({ ...r, i })).filter(r => r.street);
  const roomy = facing.filter(r => r.lenM >= ENTRANCE_MIN_RUN_M), pool = roomy.length ? roomy : facing;
  if (!pool.length) return -1;
  const nearest = Math.min(...pool.map(r => r.streetM));
  return pool.filter(r => !(r.streetM > nearest + ENTRANCE_ROAD_SLACK_M)).reduce((a, r) => (r.lenM > a.lenM ? r : a)).i;
}

/** The bay nearest the middle of the run among those that can carry a door (their centre on a street wall). */
export function entranceBay(bays: number, allowed: (bay: number) => boolean): number | null {
  const middle = (bays - 1) / 2;
  let best: number | null = null;
  for (let b = 0; b < bays; b++) if (allowed(b) && (best === null || Math.abs(b - middle) < Math.abs(best - middle))) best = b;
  return best;
}
