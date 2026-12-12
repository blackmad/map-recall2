// Free-standing flag masts for the ride (lane props-flags-20261211; David 12-11, 515fd246 "please model real flags off a
// flag pole"): OSM man_made=flagpole nodes in the city box, each with the flag we can source from its tags or none.
//
//   npx tsx scripts/flags/build-flagpoles.ts            fetch (Overpass, cached) and stage, printing coverage
//   npx tsx scripts/flags/build-flagpoles.ts --publish  also copy the staged extract into the game's extract
//
// Source: OpenStreetMap contributors, ODbL (Overpass API). BGT's paal/vlaggenmast holds only 2 masts inside Amsterdam
// (G0363) on 2026-12-11, so OSM is the register here. Cache: artifacts/flags/raw/ (not committed). Staging:
// artifacts/flags/staging/flagpoles-v1.json. Published: public/data/extracts/amsterdam/flagpoles-v1.json.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { CITY_BOX } from '../../src/canalRecall/streetFurniture/extract.ts';
import { designForTags, type FlagpolesExtract } from '../../src/canalRecall/flags/flagpoles.ts';
import { FLAG_DESIGNS } from '../../src/canalRecall/flags/flagCloth.ts';

const RAW = 'artifacts/flags/raw/overpass-flagpoles.json', STAGE = 'artifacts/flags/staging/flagpoles-v1.json';
const OUT = 'public/data/extracts/amsterdam/flagpoles-v1.json';
const [w, s, e, n] = CITY_BOX;

async function fetchRaw(): Promise<{ elements: Array<{ id: number; lat: number; lon: number; tags?: Record<string, string> }> }> {
  if (existsSync(RAW)) return JSON.parse(readFileSync(RAW, 'utf8'));
  const q = `[out:json][timeout:120];node["man_made"="flagpole"](${s},${w},${n},${e});out body;`;
  let json: any = null;
  for (let attempt = 0; !json; attempt++) {
    const res = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: new URLSearchParams({ data: q }), headers: { 'User-Agent': 'map-recall2 (https://github.com/blackmad/map-recall2)' } });
    if (res.ok) json = await res.json();
    else if (attempt > 5 || (res.status < 500 && res.status !== 429)) throw new Error(`overpass ${res.status}`);
    else await new Promise(r => setTimeout(r, 5000 * (attempt + 1)));
  }
  mkdirSync('artifacts/flags/raw', { recursive: true });
  writeFileSync(RAW, JSON.stringify(json));
  return json;
}

const raw = await fetchRaw();
const poles: FlagpolesExtract['poles'] = [];
const byDesign: Record<string, number> = {};
for (const el of raw.elements) {
  const tags = el.tags ?? {}, design = designForTags(tags);
  const h = Number.parseFloat(tags.height ?? '');
  poles.push([+el.lon.toFixed(6), +el.lat.toFixed(6), design ? FLAG_DESIGNS.indexOf(design) : -1, Number.isFinite(h) && h > 2 && h < 40 ? +h.toFixed(1) : 0, el.id]);
  byDesign[design ?? 'bare'] = (byDesign[design ?? 'bare'] ?? 0) + 1;
}
poles.sort((a, b) => a[4] - b[4]);
const extract: FlagpolesExtract = { version: 1, source: 'OpenStreetMap contributors (ODbL), man_made=flagpole via Overpass; flag designs only where flag:type/flag:name/subject name one we draw', built: new Date().toISOString().slice(0, 10), designs: [...FLAG_DESIGNS], poles };
mkdirSync('artifacts/flags/staging', { recursive: true });
writeFileSync(STAGE, JSON.stringify(extract));
console.log(`${poles.length} masts staged at ${STAGE}`, byDesign);
if (existsSync(OUT)) {
  const old = JSON.parse(readFileSync(OUT, 'utf8')) as FlagpolesExtract;
  const ids = new Set(old.poles.map(p => p[4]));
  console.log(`published has ${old.poles.length}; new ids ${poles.filter(p => !ids.has(p[4])).length}, gone ${old.poles.filter(p => !poles.some(q => q[4] === p[4])).length}`);
}
if (process.argv.includes('--publish')) { copyFileSync(STAGE, OUT); console.log(`published ${OUT}`); }
