// David 2026-12-26 (Cartier, Golden Thali, De Knappe Knip): "still showing some brick which looks weird". A template
// front on a house with no model of its own stood 0.3 m off each end of its street run (threeBuildingMesh retailFrontOn:
// `s0 = max(0.3, …)`, `s1 ≤ L - 0.3`), and that 0.3 m was drawn as the house's wall: a brick strip at both ends of nearly
// every generated shop front (2,902 of 3,598 ends on the 1,799 photo-read fronts), and a 0.6 m brick pier between two
// neighbouring shops. The 2025 street photos show the shop's own surround there (stone, the frame, glass): 436 ends
// on 401 fronts have glass within 0.15 m of the end. With the rule on, an end that stopped at that 0.3 m inset runs
// to the run's end less FRONT_END_GAP_M.

/**
 * What a front keeps off its run's end with the rule on (m): a hairline. At 0.02 m two neighbouring shops' posts left a slit
 * of 4 cm between them, as the sliver of wall behind is too thin to be drawn (check:house-slits, 22 on two tiles). Not 0: a
 * front that starts at 0 is one that turns the corner (threeBuildingMesh.ts retailFrontOn).
 */
export const FRONT_END_GAP_M = 0.004;
/** The template path's old inset at each end of a run (m). */
export const FRONT_END_INSET_M = 0.3;
/** An end within this of the old inset stopped there, not at a unit edge or a wall cut (m). */
const AT_INSET_M = 0.011;

/** `?frontEnds=0` (FRONT_ENDS=0, the global set false) keeps the 0.3 m of house wall at each end of a template front. */
export function frontEndsOn(): boolean {
  const g = globalThis as { __canalRecallFrontEnds?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallFrontEnds === 'boolean') return g.__canalRecallFrontEnds;
  return !/[?&]frontEnds=0\b/.test(g.location?.search ?? '') && g.process?.env?.FRONT_ENDS !== '0';
}

/** A front on [s0, s1] of a run L long: an end that stopped at the old 0.3 m inset runs to FRONT_END_GAP_M of the end. */
export function frontToRunEnds(s0: number, s1: number, L: number): [number, number] {
  const a = Math.abs(s0 - FRONT_END_INSET_M) <= AT_INSET_M ? FRONT_END_GAP_M : s0;
  const z = Math.abs(L - s1 - FRONT_END_INSET_M) <= AT_INSET_M ? L - FRONT_END_GAP_M : s1;
  return z - a > 0 ? [a, z] : [s0, s1];
}
