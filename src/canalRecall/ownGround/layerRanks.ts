/**
 * Which ground layer lies over which, and which channel of the shore mask cuts it: what the passes over a finished cell
 * (groundValidator.ts, groundResolver.ts) and the audits need to know of the layers. On its own, so a change to how
 * ground is built is no change to those passes (scripts/own-ground/finishedKey.ts asks whether their code changed).
 */
import type { GroundLayer, GroundMask } from './groundCell.js';

/**
 * Intended precedence of the surface layers, higher draws over lower (plan G2: carriageway > cycle > footway > rail bed >
 * parking > courtyard > park > open ground > OSM fill > land). Overlays (paint, kerb, bollard, furniture, hedge, tram,
 * water, quay, deckBody) are not part of the surface and are left out.
 */
export const SURFACE_RANK: Partial<Record<GroundLayer, number>> = {
  land: 0, bare: 1, sand: 1, garden: 1.5, shrub: 2, bark: 2, bed: 2, lawn: 2, park: 2, wood: 2, parkGravel: 2.2, parkPath: 2.4,
  square: 3, parking: 3, ballast: 4, track: 4.5, gravel: 5, paving: 5, klinker: 6, brick: 6, asphalt: 6, cycle: 7, deckTop: 8,
};

/** Park surfaces rank between the OSM areas (1) and the street bands (2+), as their lifts do (parks.ts PARK_LIFT). */
export const PARK_RANK: Partial<Record<GroundLayer, number>> = { lawn: 1.2, garden: 1.2, bed: 1.4, shrub: 1.4, bark: 1.4, sand: 1.5, pond: 1.5, parkGravel: 1.7, parkPath: 1.7, bare: 1.3 };
/** Polygon-offset rank of coplanar layers (gameGround.ts OFFSET): later wins a tie. */
export const DRAW_RANK: Partial<Record<GroundLayer, number>> = { deckTop: 1, park: 1, wood: 1, square: 1, parking: 1, ...PARK_RANK, klinker: 2, brick: 2, asphalt: 2, gravel: 3, cycle: 3, paving: 3, klinkerRun: 3, pavingTile: 3, pavingSett: 3, pavingSlab: 3, paint: 4, tram: 5, ballast: 3, track: 3, turf: 3.5, clay: 3.5 };
/** Mask channel that cuts a layer (gameGround.ts CUT): 0 = R (water), 1 = G (water minus decks). */
export const CUT_CHANNEL: Partial<Record<GroundLayer, 0 | 1>> = { land: 0, park: 0, garden: 0, wood: 0, square: 0, parking: 0, lawn: 0, bed: 0, shrub: 0, bark: 0, sand: 0, parkGravel: 0, parkPath: 0, pond: 0, bare: 0, turf: 1, clay: 1, asphalt: 1, klinker: 1, brick: 1, cycle: 1, paving: 1, klinkerRun: 1, pavingTile: 1, pavingSett: 1, pavingSlab: 1, gravel: 1, kerb: 1, paint: 1, tram: 1, bollard: 1 };

/** Bilinear mask channel (0..1) at a scene point, as the GPU's LinearFilter samples it; 1 (land) outside. */
export function maskChannelAt(m: GroundMask, x: number, y: number, ch: 0 | 1): number {
  const fx = (x - m.x0) / m.res - 0.5, fy = (y - m.y0) / m.res - 0.5;
  if (fx <= -0.5 || fy <= -0.5 || fx >= m.width - 0.5 || fy >= m.height - 0.5) return 1;
  const i = Math.max(0, Math.min(m.width - 2, Math.floor(fx))), j = Math.max(0, Math.min(m.height - 2, Math.floor(fy)));
  const u = Math.max(0, Math.min(1, fx - i)), v = Math.max(0, Math.min(1, fy - j)), t = m.texels, a = (j * m.width + i) * 2 + ch, b = a + m.width * 2;
  return ((t[a] * (1 - u) + t[a + 2] * u) * (1 - v) + (t[b] * (1 - u) + t[b + 2] * u) * v) / 255;
}
