/**
 * Where a large model's live shops are, for `intent.retailBays` (src/canalRecall/buildingRecipe/largeRetailBays.ts): the
 * published shop extract's row and units of the pand. Every script that compiles a large model for its GLB or mesh hash
 * passes these hooks (large.ts, large-mesh-hashes.ts, reexport-large.ts), so an install and its hash read the same
 * shops. A model without `retailBays` gets no hooks: unchanged. A tenant change in the extract changes which windows
 * open, so the model is reinstalled with it (the mesh-hash check says so).
 */
import fs from 'node:fs';
import type {ExtractShops} from '../../src/canalRecall/buildingRecipe/largeRetailBays.ts';

export const SHOP_EXTRACT = 'public/data/extracts/amsterdam/shop-templates.json';
let extract: {buildings: Record<string, unknown>; units?: Record<string, unknown>} | null = null;

export function shopsOfPand(pandId: string): ExtractShops {
  extract ??= JSON.parse(fs.readFileSync(SHOP_EXTRACT, 'utf8'));
  const key = `NL.IMBAG.Pand.${pandId}`;
  return {row: extract!.buildings[key], units: extract!.units?.[key]};
}

/** `compileLargeBuilding` hooks for this intent: `retailShops` when it states `retailBays`, else none. */
export function largeRetailHooks(intent: {pandId: string; retailBays?: true}): {retailShops?: ExtractShops} {
  return intent.retailBays ? {retailShops: shopsOfPand(intent.pandId)} : {};
}
