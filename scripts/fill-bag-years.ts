/**
 * Fills the construction year of the buildings the facts tiles have none for, from the building register (BAG).
 *
 * `build-building-facts.ts` takes the year from the OSM export's `start_date`. Some 6,400 register buildings that the
 * tiles draw have no such tag, and the pieces the tile build cuts from a building (`passage:`, `tower:`, `part:`) have
 * an id of their own that the export does not know. A building without a year gets no period: an office of 2008 drew
 * white walls and house windows (David Ricardostraat, 2026-12-22), and the office rule
 * (src/canalRecall/industrial/publicUse.ts) passes it by.
 *
 * Only adds: a row that already has a year is left alone, and new rows go at the end, because the tile's `rows` count
 * positions in `buildings`. Running it twice gives the same files.
 *
 *   node --import tsx scripts/fill-bag-years.ts [--publish] [--check] [--years=.cache/bag-years.json]
 *
 * --check fetches nothing and fails when more drawn pieces lack a year than `MAX_WITHOUT_YEAR`.
 * Run it after every `build:building-facts -- --publish`, then scripts/industrial/extend-from-bag.ts.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { plausibleYear, shortBuildingId, type BuildingFactRow, type BuildingFactTile } from '../src/canalRecall/buildingFacts.ts';
import { withYears } from '../src/canalRecall/bagYears.ts';

const EXTRACT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../public/data/extracts/amsterdam');
const flag = (name: string) => process.argv.includes(`--${name}`);
const cache = process.argv.find(a => a.startsWith('--years='))?.slice(8) ?? '.cache/bag-years.json';
/** Demolished or renumbered since the tiles were cut, or 1005 ("unknown") in the register itself. */
const MAX_WITHOUT_YEAR = 1_560;
const gunzip = (file: string) => JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString());

const tiles: { factsFile: string; facts: BuildingFactTile; missing: { key: string; pand: string }[] }[] = [];
const tileRoot = path.join(EXTRACT, 'building-tiles/14');
for (const x of fs.readdirSync(tileRoot)) for (const file of fs.readdirSync(path.join(tileRoot, x))) {
  const factsFile = path.join(EXTRACT, 'building-facts/14', x, file.replace('.geojson.gz', '.json.gz'));
  const facts: BuildingFactTile = fs.existsSync(factsFile) ? gunzip(factsFile) : { version: 1, buildings: {} };
  const missing = new Map<string, string>();
  for (const f of gunzip(path.join(tileRoot, x, file)).features ?? []) {
    const id = String(f.properties?.id ?? ''), pand = /NL\.IMBAG\.Pand\.(\d{16})/.exec(id)?.[1], key = shortBuildingId(id);
    if (pand && !plausibleYear(facts.buildings[key]?.[0] ?? 0)) missing.set(key, pand);
  }
  if (missing.size) tiles.push({ factsFile, facts, missing: [...missing].map(([key, pand]) => ({ key, pand })) });
}
const wanted = [...new Set(tiles.flatMap(t => t.missing.map(m => m.pand)))].sort();
const pieces = tiles.reduce((n, t) => n + t.missing.length, 0);
console.log(`${pieces} drawn pieces of ${wanted.length} register buildings have no year, in ${tiles.length} tiles`);
if (flag('check')) {
  if (pieces > MAX_WITHOUT_YEAR) { console.error(`FAIL more than ${MAX_WITHOUT_YEAR}: run scripts/fill-bag-years.ts --publish`); process.exit(1); }
  process.exit(0);
}

const years: Record<string, number> = fs.existsSync(cache) ? JSON.parse(fs.readFileSync(cache, 'utf8')) : {};
const WFS = 'https://service.pdok.nl/lv/bag/wfs/v2_0', BATCH = 25; // a longer filter is refused (HTTP 431)
const ask = wanted.filter(p => years[p] === undefined);
async function fetchYears(ids: string[]): Promise<void> {
  const filter = `<fes:Filter xmlns:fes="http://www.opengis.net/fes/2.0"><fes:Or>${ids.map(id => `<fes:PropertyIsEqualTo><fes:ValueReference>identificatie</fes:ValueReference><fes:Literal>${id}</fes:Literal></fes:PropertyIsEqualTo>`).join('')}</fes:Or></fes:Filter>`;
  const body = new URLSearchParams({ service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: 'bag:pand', outputFormat: 'application/json', count: '1000', propertyName: 'identificatie,bouwjaar', filter });
  for (let attempt = 0; ; attempt++) {
    try {
      const r = await fetch(`${WFS}?${body}`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      for (const id of ids) years[id] = 0;
      for (const { properties: p } of ((await r.json()) as { features: { properties: Record<string, unknown> }[] }).features) years[String(p.identificatie)] = Number(p.bouwjaar) || 0;
      return;
    } catch (error) {
      if (attempt >= 4) throw error;
      await new Promise(r => setTimeout(r, 2000 * (attempt + 1)));
    }
  }
}
const batches: string[][] = [];
for (let i = 0; i < ask.length; i += BATCH) batches.push(ask.slice(i, i + BATCH));
for (let i = 0; i < batches.length; i += 4) await Promise.all(batches.slice(i, i + 4).map(fetchYears));
fs.mkdirSync(path.dirname(cache), { recursive: true });
fs.writeFileSync(cache, JSON.stringify(years));

let filled = 0;
const eras: Record<string, number> = {};
for (const { factsFile, facts, missing } of tiles) {
  const rows: Record<string, number> = {};
  for (const { key, pand } of missing) if (plausibleYear(years[pand])) { rows[key] = years[pand]; filled++; const e = years[pand] < 1945 ? 'before 1945' : years[pand] < 2000 ? '1945-1999' : 'from 2000'; eras[e] = (eras[e] ?? 0) + 1; }
  const next = withYears(facts.buildings as Record<string, BuildingFactRow>, rows);
  const out = flag('publish') ? factsFile : path.join('artifacts/bag-years/staging', path.relative(EXTRACT, factsFile));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, zlib.gzipSync(JSON.stringify({ ...facts, buildings: next }), { level: 9 }));
}
console.log(`filled ${filled}`, eras, flag('publish') ? 'published' : 'staged in artifacts/bag-years/staging');
