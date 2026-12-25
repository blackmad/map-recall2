/**
 * A thin roof held up in the air: an entrance canopy, a covered platform, the roof over a loading yard. The map gives it
 * a base and a top about a metre apart and often nothing else, and the house grammar then painted it as a brick storey
 * (the canopy of the RAI's south entrance, 234 in the city). Without a stated colour or material it is pale metal.
 */
export const ROOF_SLAB_FROM_M = 3;
export const ROOF_SLAB_THICK_M = 1.6;
export const ROOF_SLAB_HEX = '#c9cdcb';

export function isRoofSlab(p: Readonly<Record<string, unknown>>, minHeightM: number, heightM: number): boolean {
  if (minHeightM < ROOF_SLAB_FROM_M || heightM - minHeightM > ROOF_SLAB_THICK_M || heightM <= minHeightM) return false;
  return !p.colour && !p.material && !p.roofColour && !p.facadeMappedColour && !p.kitWall && !p.frontCarrier && !p.largeTier && !p.underViaduct && !p.passage;
}
