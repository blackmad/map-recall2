/**
 * Street annex census (lane shops-ride-review, pose `postwar-row`): which shed-sized pands gardenSheds.ts
 * streetAnnexParent takes out of the shed rule (a shed against a much taller building, by a street), city-wide, and how
 * many of them find their parent in their own tile (the chunk dresses those in the parent's wall with one door; the
 * rest draw bare in their own mapped colour), and which wall colour each takes (`colours`). Each z14 tile alone, its streets as the world bake has them.
 *
 *   node --import tsx scripts/retail-ground/street-annex-census.ts [--tiles=N] [--out=artifacts/shop-run/street-annex.json]
 */
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import path from 'node:path';
const { gameChain, loadTile, EXTRACT, ROOT } = await import('../world/pipeline.ts');
const { shellStreets } = await import('../world/shellBake.ts');
const { isGardenShed, mappedWallHex, streetAnnexParent, wallMeasured } = await import('../../src/canalRecall/gardenSheds.ts');
const { SegmentGrid } = await import('../../src/canalRecall/streetFronts.ts');
const { ORIGIN } = await import('../../src/canalRecall/threeBuildingFeatures.ts');

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const out = path.resolve(arg('out') ?? path.join(ROOT, 'artifacts/shop-run/street-annex.json'));
const root = path.join(EXTRACT, 'building-tiles/14');
const tiles = fs.readdirSync(root).flatMap(x => fs.readdirSync(path.join(root, x)).map(f => `${x}/${f.replace(/\.geojson\.gz$/, '')}`)).sort().slice(0, Number(arg('tiles') ?? 1e9));
const chain = gameChain();
type Colour = 'own-measured' | 'parent-measured-over-guess' | 'own-guess' | 'parent-no-own';
const rows: Array<{ id: string; parent: string; tile: string; at: number[]; colour: Colour }> = [];
let sheds = 0;
const t0 = performance.now();
for (const [i, t] of tiles.entries()) {
  const features = (await loadTile(t, chain)).map(r => r.styled) as Array<{ type: 'Feature'; properties: Record<string, unknown>; geometry: { type: string; coordinates: number[][][] } }>;
  const st = shellStreets(ROOT, features as never);
  const grid = st?.length ? new SegmentGrid(st) : null;
  for (const f of features) {
    if (!isGardenShed(f, grid, ORIGIN)) continue;
    sheds++;
    const parent = streetAnnexParent(f, features, grid, ORIGIN);
    if (!parent) continue;
    // Which colour the annex wall takes (threeBuildingFeatures.ts annexDressed): own measured, else the parent's
    // measured, else its own guess. `parent-measured-over-guess` are the annexes the measured-first order changed.
    const own = mappedWallHex(f.properties), pf = features.find(x => String(x.properties.id) === parent)!;
    const colour: Colour = own && wallMeasured(f.properties) ? 'own-measured' : !own ? 'parent-no-own' : wallMeasured(pf.properties) ? 'parent-measured-over-guess' : 'own-guess';
    rows.push({ id: String(f.properties.id), parent, tile: t, at: f.geometry.coordinates[0][0], colour });
  }
  if (i % 25 === 0) console.error(`${i + 1}/${tiles.length} ${t} ${rows.length} annexes of ${sheds} sheds, ${Math.round((performance.now() - t0) / 1000)} s`);
}
const colours: Record<string, number> = {};
for (const r of rows) colours[r.colour] = (colours[r.colour] ?? 0) + 1;
const summary = { tiles: tiles.length, sheds, annexes: rows.length, parents: new Set(rows.map(r => r.parent)).size, colours };
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ summary, rows }, null, 1));
console.log(JSON.stringify(summary));
