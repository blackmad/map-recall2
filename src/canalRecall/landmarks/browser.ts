// What the Canal Recall page needs from the signature-landmark modules,
// bundled into one global. The placement arithmetic is typed and tested; the
// browser side is a painting adapter that reads what this exposes.

export {
  fitOrientedFootprint,
  footprintClipFeature,
  footprintPolygon,
  metresBetween,
  metresPerDegreeLongitude,
  modelExtent,
  normaliseBearing,
  offsetByMetres,
  placementFor,
  scaledExtent,
  scaleToFootprintWidth,
  scaleToHeight,
  pointInRing,
} from './signaturePlacement';

export type {
  LatLng,
  LngLat,
  ModelBounds,
  OrientedFootprint,
  ScaledExtent,
  SignatureModelAttribution,
  SignatureModelSpec,
  SignaturePlacement,
} from './signaturePlacement';

export { SIGNATURE_MODELS, signatureModel, suppressedOsmIds } from './signatureModels';

// Main's basemap suppression, re-exported so the signature layer can hide the
// extrusions it replaces with the same mechanism the rest of the game uses.
export { basemapBuildingFilter, encodeBasemapBuildingId } from '../buildingStyle';

export {rdProjectionBasis,rdProjectedSurvey} from './rdProjectionBasis';

export { ALL_MANUAL_LANDMARKS, MANUAL_LANDMARKS, MANUAL_ORDINARY_BUILDINGS } from './manualModels';
import modelVersions from './modelAssetVersions.json' with { type: 'json' };
import { ORDINARY_BUILDINGS, ORDINARY_BUILDING_VERSIONS, ORDINARY_CATEGORY_BUILDINGS, STREET_SURVEY_HOUSES } from './ordinaryModels';
import { MANUAL_LANDMARKS as manualModels } from './manualModels';
import { installDraws } from './blankInstalls';
export { ORDINARY_BUILDINGS, ORDINARY_CATEGORY_BUILDINGS, STREET_SURVEY_HOUSES };
export { BUILDING_CATEGORIES, CATEGORY_LABEL, countsAsLandmark } from '../buildingCategory';
/** Everything the game draws: every placed manual model (landmarks + manual
 * ordinary blocks) and the ordinary-buildings catalogue (both categories).
 * Drawing is not landmark status — see SIGNATURE_MODELS for that. A measured blank install (blankInstalls.ts, #264)
 * yields to the generic facade; `?bareFronts=0` draws it again. Its covers.json entry hides pands only while it is shown. */
export const GAME_BUILDING_MODELS = [...manualModels, ...ORDINARY_BUILDINGS.filter(m => installDraws(m.id))];
export const MODEL_ASSET_VERSIONS = { ...modelVersions, ...ORDINARY_BUILDING_VERSIONS };
export { SharedAssetCache } from './sharedAssetCache';
export { streetChunksEnabled, heldStreetChunks, streetSurveyMode, withoutStreetSurveys, applyStreetChunks, chunkSpecFor, rowWallChunks, pandIndexForFace } from './ordinaryChunks';
export { rowFrontFlagNow } from '../houseLine/rowFrontFlag';
export { createRecipeLook } from '../buildingRecipe/recipeLook';
export { lod1IsCurrent, chooseLevel, initialLevel, footprintRadiusPixels, lod1Url, lod2IsCurrent, lod2Url, chooseLandmarkLevel, initialLandmarkLevel } from './landmarkLod';
import type { LandmarkLodEntry } from './landmarkLod';
import modelLods from './modelLods.json' with { type: 'json' };
/**
 * Ids that have a `<id>.lod1.glb`, with the fingerprint it was built from (also its cache-busting version), and
 * `lod2` for those with a `<id>.lod2.glb` (lane R4-B #244; a model under the lod1 threshold has only `lod2`).
 */
export const MODEL_LODS: Readonly<Record<string, LandmarkLodEntry>> = modelLods as Record<string, LandmarkLodEntry>;
/** Building pages: paint the ride's shader window grid on a raw GLB's unphotographed walls (feedback 13fa7f). */
export { applyWindowGrids } from '../look/galleryWindowGrid';
