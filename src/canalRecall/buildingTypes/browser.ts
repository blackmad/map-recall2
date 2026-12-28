/**
 * Browser entry for the building-types runtime (default on since 2026-10-16). Bundle:
 *   esbuild src/canalRecall/buildingTypes/browser.ts --bundle --format=iife --global-name=CanalRecallBuildingTypes \
 *     --outfile=public/canal-drive/js/building-types.bundle.js --minify
 * three.js is injected by the landmark source (`createBuildingTypes({THREE, ...})`), so this bundle has no copy of it.
 */
export {areaAnchor, areaRadiusMetres, createBuildingTypes, groupByArea, suppressionIds, instanceMatrix, partitionByDistance, farMassing} from './runtime.ts';
export {TypePackReader, modelAddress} from './packs.ts';
