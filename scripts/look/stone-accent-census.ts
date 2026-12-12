// Lane windows-accents (2026-12-12, rider note d0092e2e "these yellow brick accents look bad most places"): how many
// generic fronts draw the warm default dressings (facadeOrnaments.ts CREAM #e4d9bf / SANDSTONE #cdbb98), through the
// runtime's own extras pass (scripts/world/pipeline.ts loadTile + buildFeatureChunk 'extras'), and what `?stoneAccents=1`
// recolours. Pands a model hides (look/modelCovered.ts) are left out: the game does not draw their generic mesh.
//
//   node --import tsx scripts/look/stone-accent-census.ts [--tiles=8414/5384,...] [--json=out.json]
//   STONE_ACCENTS=1 node --import tsx scripts/look/stone-accent-census.ts ...   (the flag on: `changed` counts the remap)
import '../world/useBrowserMath.js';
import fs from 'node:fs';
import path from 'node:path';
import { EXTRACT, ROOT, gameChain, loadTile, type Feature } from '../world/pipeline.js';
import { shellProfiles, shellStreets } from '../world/shellBake.js';
import { buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.js';
import { stoneAccentProbe } from '../../src/canalRecall/threeBuildingMesh.js';
import { extraUsage } from '../../src/canalRecall/facadeExtras.js';
import { modelCoveredIds } from './modelCovered.js';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const dir = path.join(EXTRACT, 'building-tiles/14');
const tiles = arg('tiles')?.split(',') ?? fs.readdirSync(dir).flatMap(x => fs.readdirSync(path.join(dir, x)).map(y => `${x}/${y.replace(/\.geojson\.gz$/, '')}`));
const covered = modelCoveredIds();
const short = (id: string) => id.replace(/^NL\.IMBAG\.Pand\./, '');

const per = new Map<string, { tris: number; changed: number; warm: number }>();
stoneAccentProbe.sink = (id, tris, changed, warm) => { if (!covered.has(short(id))) per.set(id, { tris, changed, warm }); };
// Which components drew the warm triangles (by hex on each component's output, as built: before the mesher's own drops).
const byComp = new Map<string, { tris: number; walls: number }>();
extraUsage.built = (comp, _group, tris) => {
  const warm = tris.filter(t => /^#(e4d9bf|cdbb98)$/i.test(t.hex)).length;
  if (!warm) return;
  const e = byComp.get(comp) ?? { tris: 0, walls: 0 };
  e.tris += warm; e.walls++; byComp.set(comp, e);
};

const chain = gameChain();
let n = 0, features = 0;
for (const tile of tiles) {
  const rows = await loadTile(tile, chain);
  const fs_ = rows.map(r => r.styled) as Feature[];
  if (!fs_.length) continue;
  features += fs_.length;
  buildFeatureChunk(fs_, 'photo', 'extras', shellStreets(ROOT, fs_), shellProfiles(ROOT), fs_);
  if (++n % 20 === 0) console.error(`${n}/${tiles.length} tiles`);
}
const all = [...per.values()], withExtras = all.filter(p => p.tris > 0), warm = all.filter(p => p.warm > 0);
const out = {
  tiles: n, features, drawnGeneric: all.length, withExtras: withExtras.length,
  warmBuildings: warm.length, warmShareOfDrawn: +(warm.length / Math.max(1, all.length)).toFixed(4), warmShareOfWithExtras: +(warm.length / Math.max(1, withExtras.length)).toFixed(4),
  warmTris: warm.reduce((a, p) => a + p.warm, 0), extrasTris: all.reduce((a, p) => a + p.tris, 0),
  changedBuildings: all.filter(p => p.changed > 0).length, changedTris: all.reduce((a, p) => a + p.changed, 0),
  // Warm triangles and walls by component (every pand, models included: the probe has no building id).
  components: Object.fromEntries([...byComp.entries()].sort((a, b) => b[1].tris - a[1].tris)),
};
console.log(JSON.stringify(out, null, 1));
const json = arg('json');
if (json) fs.writeFileSync(json, JSON.stringify(out, null, 1) + '\n');
