// The city box's large wind turbines for the ride (random rides 2026-12-22), from OpenStreetMap.
//
//   npx tsx scripts/turbines/build-wind-turbines.ts                 fetch (Overpass, cached) and stage, printing coverage
//   npx tsx scripts/turbines/build-wind-turbines.ts --publish       also copy the staged extract into the game's extract
//   OVERPASS=<url>                                                  another Overpass mirror
//
// Source: OpenStreetMap contributors, ODbL. Cache: artifacts/turbines/raw.json (not committed).
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { CITY_BOX } from '../../src/canalRecall/streetFurniture/extract.ts';
import { TURBINES_EXTRACT, turbineRows, type OsmTurbine, type TurbinesExtract } from '../../src/canalRecall/turbines/windTurbines.ts';

const RAW = 'artifacts/turbines/raw.json', STAGE = `artifacts/turbines/${TURBINES_EXTRACT}`, OUT = `public/data/extracts/amsterdam/${TURBINES_EXTRACT}`;
const [w, s, e, n] = CITY_BOX;
type Raw = { elements: Array<{ id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }> };

async function fetchRaw(): Promise<Raw> {
  if (existsSync(RAW)) return JSON.parse(readFileSync(RAW, 'utf8')) as Raw;
  const q = `[out:json][timeout:120];nwr["power"="generator"]["generator:source"="wind"](${s},${w},${n},${e});out center tags;`;
  const res = await fetch(process.env.OVERPASS ?? 'https://overpass-api.de/api/interpreter', { method: 'POST', body: new URLSearchParams({ data: q }), headers: { 'User-Agent': 'canal-recall-extract' } });
  if (!res.ok) throw new Error(`overpass ${res.status}`);
  const json = await res.json() as Raw;
  mkdirSync('artifacts/turbines', { recursive: true });
  writeFileSync(RAW, JSON.stringify(json));
  return json;
}

const found: OsmTurbine[] = (await fetchRaw()).elements.flatMap(el => {
  const lat = el.lat ?? el.center?.lat, lng = el.lon ?? el.center?.lon;
  return lat === undefined || lng === undefined ? [] : [{ id: el.id, lng, lat, tags: el.tags ?? {} }];
});
const turbines = turbineRows(found);
const extract: TurbinesExtract = { version: 1, source: 'OpenStreetMap contributors (ODbL), power=generator + generator:source=wind via Overpass; sizes from the tags, else a plain default', built: new Date().toISOString().slice(0, 10), turbines };
mkdirSync('artifacts/turbines', { recursive: true });
writeFileSync(STAGE, JSON.stringify(extract));
console.log(`${found.length} mapped, ${turbines.length} staged at ${STAGE} (${found.length - turbines.length} small ones left out)`);
if (process.argv.includes('--publish')) { copyFileSync(STAGE, OUT); console.log(`published ${OUT}`); }
