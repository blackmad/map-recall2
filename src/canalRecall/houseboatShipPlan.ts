// A ship's hull plan for an outline that OSM maps as a plain rectangle.
//
// About 220 ships are mapped as rectangles at least 20 m long and 3.5 x as long as wide
// (the IJburg ship harbour alone has ~30 of them, 40.7 x 6.6 m each). Where the
// orthophoto says the boat is a ship (`form` barge or hullbox), the generator draws its
// hull from this plan instead of the rectangle, so a ship does not read as a box ark.
//
// Ported from the bespoke kit's syntheticShipRing (scripts/landmarks/houseboat-kit.ts),
// thinned from ~70 vertices to 14 so a ship stays inside the generator's per-boat triangle
// budget: a bluff canal-barge bow over the first `bow` share of the length (two vertices
// at the stem, so it reads blunt, not as a yacht's point), a parallel midbody, and a
// rounded stern whose transom is 0.64 of the beam (the kit's figures).

export type ShipPlanOptions = {
  /** Share of the length the bow narrows over; default 0.22, at most 1.4 beams. */
  bow?: number;
  /** Share of the length the stern narrows over; default 0.12, at most 0.8 beams. */
  stern?: number;
};

/** Half-width at the stem as a share of the half beam: a bluff bow, not a point. */
export const SHIP_STEM = 0.22;
/** Transom half-width as a share of the half beam (the kit's 1 - 0.36). */
export const SHIP_TRANSOM = 0.64;

/**
 * Hull plan in the boat frame (u along the length, v across, centred on the outline's
 * rectangle), counter-clockwise, 14 vertices, inside the L x W rectangle. `bowAt` picks
 * the end the bow is at: -1 at u = -L/2, +1 at u = +L/2.
 */
export function syntheticShipPlan(L: number, W: number, bowAt: 1 | -1 = -1, options: ShipPlanOptions = {}): [number, number][] {
  const h = W / 2;
  const bowLen = Math.min(L * (options.bow ?? 0.22), 1.4 * W), sternLen = Math.min(L * (options.stern ?? 0.12), 0.8 * W);
  // Half-width along the bow (t = 0 at the stem, 1 at the shoulder): the kit's sin^0.72 curve.
  const bowCurve = (t: number) => SHIP_STEM + (1 - SHIP_STEM) * Math.pow(Math.sin(t * Math.PI / 2), 0.72);
  // Starboard side (v < 0) from the stem aft, in a frame with the bow at u = -L/2.
  const side: [number, number][] = [
    [-L / 2, -h * SHIP_STEM],
    ...[0.3, 0.62].map(t => [-L / 2 + t * bowLen, -h * bowCurve(t)] as [number, number]),
    [-L / 2 + bowLen, -h],
    [L / 2 - sternLen, -h],
    [L / 2 - sternLen * 0.45, -h * (1 - (1 - SHIP_TRANSOM) * 0.45 * 0.45)],
    [L / 2, -h * SHIP_TRANSOM],
  ];
  // Starboard aft, then port forward: counter-clockwise with u east and v north.
  const ring: [number, number][] = [...side, ...side.slice().reverse().map(([u, v]) => [u, -v] as [number, number])];
  return bowAt === -1 ? ring : ring.map(([u, v]) => [-u, -v] as [number, number]);
}

/** Shoelace area (m²) of a ring; positive when counter-clockwise. */
export function ringArea(ring: readonly (readonly [number, number])[]): number {
  let a = 0;
  for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; a += p[0] * q[1] - q[0] * p[1]; }
  return a / 2;
}
