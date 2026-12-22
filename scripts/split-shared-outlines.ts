// Give pands that carry one merged outline their own (src/canalRecall/sharedOutlines.ts), in building-tiles and bag-tiles.
// The register's outlines (PDOK BAG WFS, CC0) are kept in scripts/data/bag-gaps/shared-outlines.geojson, so a tile rebuild
// can be repaired offline.
//
//   node --import tsx scripts/split-shared-outlines.ts --fetch    # find the groups, fetch and stage their outlines
//   node --import tsx scripts/split-shared-outlines.ts --write    # put the staged outlines into the tiles
//   npm run check:shared-outlines                                 # fails on a merged outline we could split
//
// After --write: build-covers.ts (a model no longer covers the neighbours) and a world compile.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fetchRetry } from './lib/ahnFootprint.ts';
import { outlineRings, outlinesApart, sharedOutlines, type OutlineFeature } from '../src/canalRecall/sharedOutlines.ts';

const ROOT = path.resolve(import.meta.dirname, '..'), EXTRACT = path.join(ROOT, 'public/data/extracts/amsterdam');
const STAGED = path.join(ROOT, 'scripts/data/bag-gaps/shared-outlines.geojson');
const DIRS = ['building-tiles', 'bag-tiles'] as const, has = (k: string) => process.argv.includes(`--${k}`);
type Collection = { features: OutlineFeature[] };
const tileFiles = (dir: string) => (fs.readdirSync(path.join(EXTRACT, dir, '14'), { recursive: true }) as string[]).filter(f => f.endsWith('.geojson.gz')).map(f => path.join(EXTRACT, dir, '14', f)).sort();
const readTile = (f: string) => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString()) as Collection;
const groups = () => sharedOutlines((function* () { for (const f of tileFiles('building-tiles')) yield* readTile(f).features; })());
const staged = (): Collection => (fs.existsSync(STAGED) ? JSON.parse(fs.readFileSync(STAGED, 'utf8')) : { features: [] });

async function register(ids: readonly string[]): Promise<Map<string, OutlineFeature['geometry']>> {
  const out = new Map<string, OutlineFeature['geometry']>();
  for (let i = 0; i < ids.length; i += 40) {
    const or = ids.slice(i, i + 40).map(id => `<PropertyIsEqualTo><ValueReference>identificatie</ValueReference><Literal>${id.split('.').pop()}</Literal></PropertyIsEqualTo>`).join('');
    const url = 'https://service.pdok.nl/lv/bag/wfs/v2_0?' + new URLSearchParams({ service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: 'bag:pand', outputFormat: 'application/json', srsName: 'EPSG:4326', filter: `<Filter xmlns="http://www.opengis.net/fes/2.0"><Or>${or}</Or></Filter>` });
    const res = await fetchRetry(url, r => (r.headers.get('content-type') ?? '').includes('json'));
    for (const f of ((await res.json()) as { features: Array<{ properties: { identificatie: string }; geometry: OutlineFeature['geometry'] }> }).features) out.set(`NL.IMBAG.Pand.${f.properties.identificatie}`, f.geometry);
  }
  return out;
}
const r6 = (c: unknown): unknown => (typeof c === 'number' ? Math.round(c * 1e6) / 1e6 : (c as unknown[]).map(r6));

if (has('fetch')) {
  const found = groups(), own = await register(found.flat()), old = staged().features, keep = new Map(old.map(f => [String(f.properties.id), f]));
  let split = 0;
  for (const g of found) {
    const shapes = g.map(id => own.get(id));
    if (!shapes.every(s => s) || !outlinesApart(shapes.map(s => outlineRings(s!)))) { console.log(`left as it is: ${g.map(i => i.split('.').pop()).join(' ')} (${shapes.every(s => s) ? 'overlap in the register too' : 'a pand is gone from the register'})`); continue; }
    split++;
    g.forEach((id, i) => keep.set(id, { type: 'Feature', properties: { id }, geometry: { type: shapes[i]!.type, coordinates: r6(shapes[i]!.coordinates) } } as OutlineFeature));
  }
  fs.writeFileSync(STAGED, `${JSON.stringify({ type: 'FeatureCollection', features: [...keep.values()].sort((a, b) => String(a.properties.id).localeCompare(String(b.properties.id))) })}\n`);
  console.log(`${found.length} merged outlines, ${split} the register draws apart; ${keep.size} outlines staged`);
} else if (has('write')) {
  const own = new Map(staged().features.map(f => [String(f.properties.id), f.geometry]));
  for (const dir of DIRS) {
    let changed = 0;
    for (const f of tileFiles(dir)) {
      const fc = readTile(f), merged = new Set(sharedOutlines(fc.features).flat().filter(id => own.has(id)));
      if (!merged.size) continue;
      for (const x of fc.features) if (merged.has(String(x.properties.id))) { x.geometry = own.get(String(x.properties.id))!; changed++; }
      fs.writeFileSync(f, zlib.gzipSync(`${JSON.stringify(fc)}\n`));
    }
    console.log(`${dir}: ${changed} outlines replaced`);
  }
} else {
  const own = new Set(staged().features.map(f => String(f.properties.id))), left = groups(), open = left.filter(g => g.every(id => own.has(id)));
  console.log(`${left.length} outlines shared by different pands; ${open.length} the staged register outlines would split`);
  for (const g of open) console.log(`FAIL ${g.map(i => i.split('.').pop()).join(' ')}: run --write`);
  if (open.length) process.exitCode = 1;
}
