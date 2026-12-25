/**
 * Census: what each shop front leaves of its street wall, and whether the homes over it have a street door
 * (docs in src/canalRecall/homeDoors.ts).
 *
 *   node --import tsx scripts/retail-ground/home-door-census.ts --tiles=8414/5385,... [--out=file.json]
 */
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { ROOT, gameChain, loadTile, type Feature } from '../world/pipeline.ts';
import { shellProfiles, shellStreets } from '../world/shellBake.ts';
import { buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { frontProbe } from '../../src/canalRecall/threeBuildingMesh.ts';

/** Every shop front the mesher builds on these tiles, with the homes' doors it drew. */
export async function probeFronts(tiles: readonly string[]): Promise<unknown[]> {
  const rows: unknown[] = [], chain = gameChain();
  for (const tile of tiles) {
    const features = (await loadTile(tile, chain)).map(r => r.styled) as Feature[];
    frontProbe.sink = r => { const { e, tris, cuts, parts, ...rest } = r as unknown as Record<string, unknown>; rows.push({ tile, ...rest, line: e }); };
    buildFeatureChunk(features, 'photo', 'walls', shellStreets(ROOT, features), shellProfiles(ROOT), features);
    frontProbe.sink = undefined;
    console.error(tile, features.length, rows.length);
  }
  return rows;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  fs.writeFileSync(arg('out') ?? '/dev/stdout', JSON.stringify(await probeFronts((arg('tiles') ?? '8414/5385').split(','))));
}
