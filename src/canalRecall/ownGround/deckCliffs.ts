// Cliffs in the riding surface over a deck (lane street-fixes-20261211, feedback 0052abb2, the Ryckerbrug BRU0167): the
// measure of scripts/own-ground/deck-cliff-census.ts and of the deckBisect regression. A deck is sampled on a station ×
// lateral lattice at CLIFF_STEP_M across its riding width (rideEdges / edges / halfWidth, + the lateral blend); a cliff
// is a pair of neighbouring samples whose heights differ by more than CLIFF_DZ_M at a grade over CLIFF_GRADE (a wall,
// not the end ease's ramp). A deck is torn with CLIFF_PAIRS_MIN pairs.
import { DECK_BLEND_M, type DeckSurface, type GroundSurface } from './surface.js';
import { deckLevelHeight, type RoadIndex } from './roadSurfaces.js';

/** CLIFF_WET_M: a sample whose riding height is within this of the water level (or under it) is the canal, not a road. */
export const CLIFF_WET_M = 0.3, CLIFF_STEP_M = 0.5, CLIFF_DZ_M = 0.2, CLIFF_GRADE = 1, CLIFF_PAIRS_MIN = 3;
/** One deck's row in the census. */
export interface DeckCliffs { id: string; family: string; pairs: number; worst: number; lng: number; lat: number }

/** The cliffs of one deck's riding surface (`height`: the surface the road polygons drape on). */
/** `height`: what the road polygons drape on at a point (undefined: no road polygon there). */
export function deckCliffs(deck: DeckSurface, height: (x: number, y: number) => number | undefined, waterZ: (x: number, y: number) => number = () => -Infinity): { pairs: number; worst: number; at: [number, number] | null } {
  const p = deck.profile, n = p.x.length, edges = p.rideEdges ?? p.edges;
  let pairs = 0, worst = 0, at: [number, number] | null = null;
  const lattice: ({ x: number; y: number; z: number } | undefined)[][] = [];
  const stride = Math.max(1, Math.round(CLIFF_STEP_M / ((p.s[n - 1] - p.s[0]) / Math.max(1, n - 1) || CLIFF_STEP_M)));
  for (let i = 0; i < n; i += stride) {
    if (p.s[i] < deck.span[0] - 2 || p.s[i] > deck.span[1] + 2) { lattice.push([]); continue; }
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = p.x[b] - p.x[a], dy = p.y[b] - p.y[a], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    const left = Math.max(p.halfWidth[i], edges?.left[i] ?? 0) + DECK_BLEND_M, right = Math.max(p.halfWidth[i], edges?.right[i] ?? 0) + DECK_BLEND_M;
    const row: ({ x: number; y: number; z: number } | undefined)[] = [];
    for (let t = -Math.floor(right / CLIFF_STEP_M); t <= Math.floor(left / CLIFF_STEP_M); t++) {
      const x = p.x[i] + nx * t * CLIFF_STEP_M, y = p.y[i] + ny * t * CLIFF_STEP_M;
      // Off the deck's edge over the water the surface falls to the canal bed: the deck body's side, no road on it.
      const z = height(x, y);
      row.push(z === undefined || z < waterZ(x, y) + CLIFF_WET_M ? undefined : { x, y, z });
    }
    lattice.push(row);
  }
  const test = (u: { x: number; y: number; z: number } | undefined, v: { x: number; y: number; z: number } | undefined) => {
    if (!u || !v) return;
    const dz = Math.abs(u.z - v.z), d = Math.max(0.05, Math.hypot(u.x - v.x, u.y - v.y));
    if (dz > CLIFF_DZ_M && dz / d > CLIFF_GRADE) { pairs++; if (dz > worst) { worst = dz; at = [(u.x + v.x) / 2, (u.y + v.y) / 2]; } }
  };
  for (let r = 0; r < lattice.length; r++) {
    const row = lattice[r], next = lattice[r + 1] ?? [];
    // Rows of neighbouring stations are centred on the road line: the same lateral offset is the same index from the middle.
    const off = (next.length - row.length) >> 1;
    for (let j = 0; j < row.length; j++) { test(row[j], row[j + 1]); test(row[j], next[j + off]); }
  }
  return { pairs, worst, at };
}


/**
 * What the road build drapes on at a point (roadSurfaces.ts buildRoadSurfaces): deck-level polygons (h ≥ 1) on
 * deckLevelHeight, ground polygons on the street surface; undefined off every survey polygon.
 */
export function surveyDrape(surface: GroundSurface, index: RoadIndex, rect: readonly [number, number, number, number]): (x: number, y: number) => number | undefined {
  const deckH = deckLevelHeight(surface, rect);
  return (x, y) => {
    const recs = index.findAll(x, y);
    if (!recs.length) return undefined;
    return recs.some(j => index.records[j].h >= 1) ? deckH(x, y) : surface.streetHeight(x, y);
  };
}
