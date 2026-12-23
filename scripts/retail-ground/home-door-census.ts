/**
 * Census: what each shop front leaves of its street wall, and whether the homes over it have a street door
 * (docs in src/canalRecall/homeDoors.ts).
 *
 *   node --import tsx scripts/retail-ground/home-door-census.ts --tiles=8414/5385,... [--out=file.json]
 */
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import { ROOT, gameChain, loadTile, type Feature } from '../world/pipeline.ts';
import { shellProfiles, shellStreets } from '../world/shellBake.ts';
import { buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { frontProbe } from '../../src/canalRecall/threeBuildingMesh.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const rows: unknown[] = [];
const chain = gameChain();
for (const tile of (arg('tiles') ?? '8414/5385').split(',')) {
  const features = (await loadTile(tile, chain)).map(r => r.styled) as Feature[];
  frontProbe.sink = r => { const { e, tris, cuts, parts, ...rest } = r as unknown as Record<string, unknown>; rows.push({ tile, ...rest, line: e }); };
  buildFeatureChunk(features, 'photo', 'walls', shellStreets(ROOT, features), shellProfiles(ROOT), features);
  frontProbe.sink = null as never;
  console.error(tile, features.length, rows.length);
}
fs.writeFileSync(arg('out') ?? '/dev/stdout', JSON.stringify(rows));
