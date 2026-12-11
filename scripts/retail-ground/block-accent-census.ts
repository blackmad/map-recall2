/**
 * Note 228f57ec census (lane shops-ride-review): which shop pands' street runs, longer than HOST_LONG_RUN_M, draw their
 * shop cells in the pand's own colour instead of the template front's board (groundFloor/synth.ts runAccentHex), and
 * how many metres. Each z14 tile is meshed alone (walls mode, photo look), as shop-run-census.ts does.
 *
 *   node --import tsx scripts/retail-ground/block-accent-census.ts [--tiles=N] [--out=artifacts/shop-run/block-accent.json]
 */
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import path from 'node:path';
const { gameChain, loadTile, EXTRACT, ROOT } = await import('../world/pipeline.ts');
const { shellStreets, shellProfiles } = await import('../world/shellBake.ts');
const { buildFeatureChunk } = await import('../../src/canalRecall/threeBuildingFeatures.ts');
const { blockAccentProbe } = await import('../../src/canalRecall/threeBuildingMesh.ts');

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const out = path.resolve(arg('out') ?? path.join(ROOT, 'artifacts/shop-run/block-accent.json'));
const root = path.join(EXTRACT, 'building-tiles/14');
const tiles = fs.readdirSync(root).flatMap(x => fs.readdirSync(path.join(root, x)).map(f => `${x}/${f.replace(/\.geojson\.gz$/, '')}`)).sort().slice(0, Number(arg('tiles') ?? 1e9));
const chain = gameChain();
const rows = new Map<string, { id: string; tile: string; runs: Array<{ m: number; street: boolean }> }>();
let tile = '';
blockAccentProbe.sink = (id, runM, street) => {
  const r = rows.get(id) ?? { id, tile, runs: [] };
  if (!r.runs.some(x => Math.abs(x.m - runM) < 0.01)) r.runs.push({ m: Math.round(runM * 10) / 10, street });
  rows.set(id, r);
};
const t0 = performance.now();
for (const [i, t] of tiles.entries()) {
  tile = t;
  const features = (await loadTile(t, chain)).map(r => r.styled);
  if (!features.some(f => f.properties.shopKind !== undefined)) continue;
  buildFeatureChunk(features as never, 'photo', 'walls', shellStreets(ROOT, features as never), shellProfiles(ROOT));
  if (i % 25 === 0) console.error(`${i + 1}/${tiles.length} ${t} ${rows.size} pands, ${Math.round((performance.now() - t0) / 1000)} s`);
}
const all = [...rows.values()], street = all.filter(r => r.runs.some(x => x.street));
const summary = { tiles: tiles.length, pands: all.length, pandsOnStreet: street.length, streetMetres: Math.round(street.reduce((s, r) => s + r.runs.filter(x => x.street).reduce((a, x) => a + x.m, 0), 0)) };
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ summary, rows: all.sort((a, b) => Math.max(...b.runs.map(x => x.m)) - Math.max(...a.runs.map(x => x.m))) }, null, 1));
console.log(JSON.stringify(summary));
console.log(`-> ${path.relative(ROOT, out)} (${Math.round((performance.now() - t0) / 1000)} s)`);
