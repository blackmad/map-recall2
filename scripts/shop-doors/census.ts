/**
 * Which shop fronts have a door a rider can see (David 2026-12-25 of the Albert Heijn on the Damrak: "will this shop still have a
 * door? do shops get doors?"). Every live front of the city is built as the game builds it, a tile at a time.
 *
 *   node --import tsx scripts/shop-doors/census.ts [--tiles=8414/5384,...] [--shard=1/4] [--json=out.json] [--list]
 *   npm run check:shop-doors    the busiest shopping tiles only: fails on a shop building without any door that is not in
 *                               known.json, and on a door too narrow to walk in by (`-- --update` drops the ones that got a door)
 */
import '../world/useBrowserMath.js';
import fs from 'node:fs';
import path from 'node:path';
import { EXTRACT, ROOT, gameChain, loadTile, type Feature } from '../world/pipeline.js';
import { shellProfiles, shellStreets } from '../world/shellBake.js';
import { buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.js';
import { frontProbe } from '../../src/canalRecall/threeBuildingMesh.js';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3), dir = path.join(EXTRACT, 'building-tiles/14');
const check = process.argv.includes('--check');
const all = arg('tiles')?.split(',') ?? (check ? ['8414/5384', '8414/5383'] : fs.readdirSync(dir).flatMap(x => fs.readdirSync(path.join(dir, x)).map(y => `${x}/${y.replace(/\.geojson\.gz$/, '')}`))), [part, parts] = (arg('shard') ?? '1/1').split('/').map(Number);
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
if (check) {
  // Not counted: window brothels, and the read historic fronts, which draw the doors they were read with.
  const file = new URL('./known.json', import.meta.url), known = JSON.parse(fs.readFileSync(file, 'utf8')) as { note: string; ids: string[] };
  const byId = new Map<string, Row[]>(); for (const r of rows) byId.set(r.id, [...(byId.get(r.id) ?? []), r]);
  const none = [...byId].filter(([, l]) => l.every(r => !r.doorM && r.door !== 'redLight' && r.door !== 'host')).map(([id]) => id).sort(), fresh = none.filter(id => !known.ids.includes(id)), thin = rows.filter(r => r.doorM && r.doorM < 0.75);
  for (const id of fresh) console.error(`no door: ${id} ${byId.get(id)!.map(r => `${r.template} ${r.name} ${r.m} m (${r.door})`).join('; ')}`);
  for (const r of thin) console.error(`too narrow a door (${r.doorM} m): ${r.id} ${r.template} ${r.name}`);
  console.log(`${none.length} shop buildings without a door (${known.ids.length} known), ${thin.length} doors under 0.75 m`);
  if (fresh.length || thin.length) process.exitCode = 1;
  else if (process.argv.includes('--update')) fs.writeFileSync(file, `${JSON.stringify({ ...known, ids: none }, null, 1)}\n`);
}
