/**
 * Which shop fronts have a door a rider can see (David 2026-12-25 of the Albert Heijn on the Damrak: "will this shop still have a
 * door? do shops get doors?"). Every live front of the city is built as the game builds it, a tile at a time.
 *
 *   node --import tsx scripts/shop-doors/census.ts [--tiles=8414/5384,...] [--shard=1/4] [--json=out.json] [--list]
 */
import '../world/useBrowserMath.js';
import fs from 'node:fs';
import path from 'node:path';
import { EXTRACT, ROOT, gameChain, loadTile, type Feature } from '../world/pipeline.js';
import { shellProfiles, shellStreets } from '../world/shellBake.js';
import { buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.js';
import { frontProbe } from '../../src/canalRecall/threeBuildingMesh.js';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3), dir = path.join(EXTRACT, 'building-tiles/14');
const all = arg('tiles')?.split(',') ?? fs.readdirSync(dir).flatMap(x => fs.readdirSync(path.join(dir, x)).map(y => `${x}/${y.replace(/\.geojson\.gz$/, '')}`)), [part, parts] = (arg('shard') ?? '1/1').split('/').map(Number);
type Row = { id: string; template: string; name: string; m: number; door: string; doorM: number; at: number; tile: string };
const rows: Row[] = []; let tile = '';
frontProbe.sink = r => { if (r.path === 'template') rows.push({ id: r.id.replace('NL.IMBAG.Pand.', ''), template: r.template ?? '', name: r.name ?? '', m: +(r.s1 - r.s0).toFixed(1), door: r.door?.kind ?? r.door0 ?? 'none', doorM: r.door ? +(r.door.a1 - r.door.a0).toFixed(2) : 0, at: r.door ? +((r.door.a0 + r.door.a1) / 2 - r.s0).toFixed(1) : -1, tile }); };
const chain = gameChain();
for (const [i, t] of all.entries()) {
  if (i % parts !== part - 1) continue;
  const features = (await loadTile(t, chain)).map(r => r.styled) as Feature[]; tile = t;
  if (features.length) buildFeatureChunk(features, 'photo', 'walls', shellStreets(ROOT, features), shellProfiles(ROOT), features);
}
const count = new Map<string, number>(); for (const r of rows) count.set(r.door, (count.get(r.door) ?? 0) + 1);
console.log(rows.length, 'fronts', [...count].map(([k, n]) => `${k} ${n}`).join(', '));
if (process.argv.includes('--list')) for (const r of rows) console.log(JSON.stringify(r));
if (arg('json')) fs.writeFileSync(arg('json')!, JSON.stringify(rows));
