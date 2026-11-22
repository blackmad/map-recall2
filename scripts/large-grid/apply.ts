/**
 * Write the lane's measured grids (grids-20261122.json) into the houses' intents (lane large-ordinary-20261122):
 * `otherWallsGrid` and, per crop, a `sources` entry (Gemeente Amsterdam panorama, CC BY 4.0) when the intent lacks one.
 * Validates each intent after writing. `--only=id,id` limits it.
 *
 *   node --import tsx scripts/large-grid/apply.ts [--grids=scripts/large-grid/grids-20261122.json] [--only=a,b]
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {validateLargeIntent} from '../../src/canalRecall/buildingRecipe/largeIntent.ts';

const arg = (k: string, d = '') => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const grids = JSON.parse(fs.readFileSync(arg('grids', 'scripts/large-grid/grids-20261122.json'), 'utf8')) as Record<string, ({crop: string} & Record<string, unknown>)[] | string>;
const only = arg('only').split(',').filter(Boolean);
const sourceData = path.join(os.homedir(), 'Code/map-recall2-source-data');
for (const [id, entries] of Object.entries(grids)) {
  if (id.startsWith('_') || typeof entries === 'string' || (only.length && !only.includes(id))) continue;
  const file = `scripts/building-recipes/houses/${id}/intent.json`;
  const intent = JSON.parse(fs.readFileSync(file, 'utf8'));
  const walls = JSON.parse(fs.readFileSync(path.join(sourceData, 'pand-reference-walls', intent.pandId, 'walls.json'), 'utf8')).walls as {tag: string; panoId: string; capturedAt: string; sha256?: string}[];
  intent.otherWallsGrid = entries.map(({crop, ...e}) => {
    const w = walls.find(x => x.tag === crop);
    if (!w) throw Error(`${id}: no crop ${crop}`);
    const image = `staging/pand-reference-walls/${intent.pandId}/${crop}.jpg`;
    let src = intent.sources.find((s: {image?: string}) => s.image === image);
    if (!src) {
      src = {id: `pano-${w.capturedAt}-${crop}`, kind: 'street-panorama', capturedAt: w.capturedAt, url: `https://api.data.amsterdam.nl/panorama/panoramas/${w.panoId}/`, image, license: 'Gemeente Amsterdam panorama, CC BY 4.0'};
      intent.sources.push(src);
    }
    return {source: src.id, ...e, by: 'eye'};
  });
  validateLargeIntent(intent);
  fs.writeFileSync(file, JSON.stringify(intent, null, 1) + '\n');
  console.log(`${id}: ${intent.otherWallsGrid.length} grid(s)`);
}
