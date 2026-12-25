// Named seam-tear places (seamTears.ts, lane ground-tears-20261218): the slit area within r metres of each, with the
// default build, stays at or under its ceiling (the measured after value: Vossiusstraat 49.42 m2 before, 0.107 after).
// Pinned by scripts/own-ground/check-ground-spots.ts (check:ground-spots).

export interface SeamTearSpot { id: string; what: string; notes: string[]; lng: number; lat: number; r: number; /** Ceiling, m². */ maxM2: number }

export const SEAM_TEAR_SPOTS: readonly SeamTearSpot[] = [
  { id: 'vossiusstraat-vondelpark', what: 'Vossiusstraat by the Vondelpark: pale slivers along the seam of a lamp-post slab and the brick road, white wedges across the grass ("so many little tears in the ground")', notes: ['0497d907'], lng: 4.87576, lat: 52.35952, r: 60, maxM2: 0.11 },
  { id: 'dickenslaan-crossing-strip', what: 'Dickenslaan (Gein): a sky-blue band under the pavement where a crossing strip is drawn as clinkers; a seam that starts and ends at a kerb was read as closed (2026-12-22, 2.38 m2 before)', notes: [], lng: 4.94575, lat: 52.32378, r: 60, maxM2: 0.05 },
];
