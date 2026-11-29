// Texture-array layer choices shared by the gallery pages (pure, so node checks can import them).
import { BAY_LAYER_COUNT, FATIH_MASONRY_LAYER, bayLayer } from './bayLook.js';
import { CELL_LAYER_COUNT, cellLayer } from './facadeCells.js';
import { type BuildingLook } from './threeBuildingFeatures.js';

/** Layer indices for landmark-kit triangles, as ThreeBuildings.kitLayers() picks them. */
export function kitLayersFor(look: BuildingLook): { plain: number; flat: number; slope: number; fatihMasonry?: number } {
  const cells = look, roofBase = BAY_LAYER_COUNT;
  const plain = bayLayer('canal', 0, 'plain');
  return { plain, flat: roofBase + 3, slope: roofBase + 1, fatihMasonry: look === 'photo' ? FATIH_MASONRY_LAYER : undefined };
}
