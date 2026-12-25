// Puts the small tiles of src/canalRecall/tileBundles.ts together for the site: run after any script that writes one of those
// sets, and after a merge that touches one.
//   npm run tiles:bundle            writes <set>/bundles/
//   npm run check:tile-bundles      fails when they do not hold what the tiles hold
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { TILE_SETS, bundleFileOf, bundleText, tileKeyOf } from '../../src/canalRecall/tileBundles.js';

const ROOT = 'public/data/extracts/amsterdam', check = process.argv.includes('--check');
const text = (file: string): string => gunzipSync(readFileSync(file)).toString();
let stale = 0;
for (const set of Object.values(TILE_SETS)) {
  const from = `${ROOT}/${set.dir}/${set.tiles}`, to = `${ROOT}/${set.dir}/bundles`;
  const files = (readdirSync(from, { recursive: true }) as string[]).filter(f => f.endsWith('.json.gz')).sort();
  const bundles = new Map<string, [string, string][]>();
  for (const f of files) {
    const key = tileKeyOf(f), name = bundleFileOf(key, set.side);
    if (!bundles.has(name)) bundles.set(name, []);
    bundles.get(name)!.push([key, JSON.stringify(JSON.parse(text(`${from}/${f}`)))]);
  }
  const had = existsSync(to) ? readdirSync(to).filter(f => f.endsWith('.txt.gz')) : [];
  const changed = [...bundles].filter(([name, b]) => !had.includes(name) || text(`${to}/${name}`) !== bundleText(b)).map(([name]) => name), gone = had.filter(f => !bundles.has(f));
  console.log(`${set.dir}: ${files.length} tiles in ${bundles.size} bundles${changed.length + gone.length ? `, ${changed.length} ${check ? 'out of date' : 'written'}, ${gone.length} ${check ? 'to remove' : 'removed'}` : ''}`);
  stale += changed.length + gone.length;
  if (check) continue;
  mkdirSync(to, { recursive: true });
  for (const name of changed) writeFileSync(`${to}/${name}`, gzipSync(bundleText(bundles.get(name)!), { level: 9 }));
  for (const name of gone) rmSync(`${to}/${name}`);
}
if (check && stale) { console.error('The game reads the bundles, not the tiles: run `npm run tiles:bundle` and commit the result.'); process.exit(1); }
