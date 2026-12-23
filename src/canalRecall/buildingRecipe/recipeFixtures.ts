/**
 * Where a kit test reads a recipe's intent.json and facts.json. Most tests read live recipes under
 * scripts/building-recipes/houses/<id>. Recipes retired from the factory because a bespoke landmark replaced the building
 * (lane #226, 2026-11-05: pand-233585 by graansilo-korthals-altes, beursplein-5-165051 by the Beurs van Berlage) stay
 * here as frozen fixtures, so the kit tests built on them (giant order, arcade, facade dress, large tier) keep testing
 * the same inputs without the factory and check:stale-installs seeing an uninstalled recipe.
 */
import fs from 'node:fs';

export const HOUSES = 'scripts/building-recipes/houses';
export const RETIRED_RECIPE_FIXTURES = 'src/canalRecall/buildingRecipe/fixtures/retired-recipes';
const RETIRED = new Set(['pand-233585', 'beursplein-5-165051']);
export const recipeDir = (id: string): string => (RETIRED.has(id) ? `${RETIRED_RECIPE_FIXTURES}/${id}` : `${HOUSES}/${id}`);

const KIT_FIXTURES = 'scripts/building-recipes/kit-fixtures';
const readJson = (file: string) => JSON.parse(fs.readFileSync(file, 'utf8'));

/** The intent as it is installed: for tests about the building itself. */
export const installedIntent = (id: string) => readJson(`${recipeDir(id)}/intent.json`);

/**
 * The intent for a test of the kit. Those tests change one option of a real building and compare the two meshes, so they
 * need a building that stays as it is: kit-fixtures/ holds copies from 2026-12-22, which improving the installed building
 * does not touch. A house without a copy reads its own intent.
 */
export const kitIntent = (id: string) => fs.existsSync(`${KIT_FIXTURES}/${id}.json`) ? readJson(`${KIT_FIXTURES}/${id}.json`) : installedIntent(id);
