/**
 * Mark large-building candidates (public/canal-drive/dominant-building-backlog.json)
 * that a placed model now draws. The backlog itself is built once from the tiles
 * and then enriched (ride visibility, identity); rebuilding it drops that
 * enrichment, so coverage is refreshed in place here. Idempotent.
 */
import fs from 'node:fs';
import { PLACED_MODELS } from '../../src/canalRecall/landmarks/placedModels';
import { ORDINARY_BUILDINGS } from '../../src/canalRecall/landmarks/ordinaryModels';

const FILE = 'public/canal-drive/dominant-building-backlog.json';
const UNBUILT = 'needs-identification-and-research';

/** OSM/BAG id → placed model id; a bare 16-digit BAG pand number also resolves. */
export function coverageIndex(models: readonly { id: string; suppressOsmIds?: readonly string[] }[]): Map<string, string> {
  const index = new Map<string, string>();
  for (const model of models) for (const id of model.suppressOsmIds ?? []) {
    if (!index.has(id)) index.set(id, model.id);
    const pand = /Pand\.(\d{16})$/.exec(id)?.[1];
    if (pand && !index.has(pand)) index.set(pand, model.id);
  }
  return index;
}

export function coveringModel(candidate: { id: string; aliases?: string[] }, index: Map<string, string>): string | undefined {
  for (const id of [candidate.id, ...(candidate.aliases ?? [])]) {
    const hit = index.get(id) ?? index.get(id.replace(/^NL\.IMBAG\.Pand\./, ''));
    if (hit) return hit;
  }
  return undefined;
}

if (process.argv[1]?.endsWith('refresh-dominant-coverage.ts')) {
  const backlog = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  const index = coverageIndex(PLACED_MODELS);
  const recipes = new Set(ORDINARY_BUILDINGS.map(m => m.id));
  let built = 0;
  for (const c of backlog.candidates) {
    const modelId = coveringModel(c, index);
    if (modelId) { Object.assign(c, { status: recipes.has(modelId) ? 'recipe-model' : 'manual-model', modelId }); built++; }
    else if (c.status === 'manual-model' || c.status === 'recipe-model') { c.status = UNBUILT; delete c.modelId; }
  }
  fs.writeFileSync(FILE, JSON.stringify(backlog, null, 2) + '\n');
  console.log(`${built} of ${backlog.candidates.length} large-building candidates are drawn by a placed model.`);
}
