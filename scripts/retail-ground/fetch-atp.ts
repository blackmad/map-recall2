/**
 * Lane shop-sources-20261212: refresh the All the Places cache second-sources.ts --source=atp reads.
 *   node --import tsx scripts/retail-ground/fetch-atp.ts [--back=8]
 * Reads data.alltheplaces.xyz/runs/history.json, takes the latest run and fetches only ATP_SPIDERS' per-spider GeoJSON
 * (never the 3 GB bundle), keeps the features inside the Amsterdam box, and writes
 * .cache/retail-ground/atp/<latest run>/<spider>.geojson plus _runs.json (spider -> the run its file came from).
 * A spider whose latest file is empty (jumbo_nl, etos_nl and douglas_nl were empty on 2026-10-31, 11-28 and 12-05:
 * their spiders erred) falls back to the newest of the last --back runs that has features, and _runs.json says so.
 * Output is CC0-1.0. The User-Agent names the repo URL only.
 */
import fs from 'node:fs';
import path from 'node:path';
import { ATP_SPIDERS, ATP_BBOX } from '../../src/canalRecall/retailSources.ts';

const UA = 'map-recall2 (https://github.com/blackmad/map-recall2)';
const BACK = Number(process.argv.find(a => a.startsWith('--back='))?.slice(7) ?? 8);
const get = async (url: string) => { const r = await fetch(url, { headers: { 'User-Agent': UA } }); return r.ok ? r.text() : null; };
type FC = { type: string; features: Array<{ geometry?: { type: string; coordinates: [number, number] } }> };

const runs = (JSON.parse((await get('https://data.alltheplaces.xyz/runs/history.json'))!) as Array<{ run_id: string }>).map(r => r.run_id).sort().reverse();
const latest = runs[0], OUT = path.join('.cache/retail-ground/atp', latest);
fs.mkdirSync(OUT, { recursive: true });
const manifest: Record<string, { run: string; features: number; amsterdam: number } | { run: null }> = {};
for (const sp of ATP_SPIDERS) {
  let got: { run: string; fc: FC } | null = null;
  for (const run of runs.slice(0, BACK)) {
    const txt = await get(`https://alltheplaces-data.openaddresses.io/runs/${run}/output/${sp}.geojson`);
    if (!txt) continue;
    const fc = JSON.parse(txt) as FC;
    if (fc.features?.length) { got = { run, fc }; break; }
  }
  if (!got) { manifest[sp] = { run: null }; fs.writeFileSync(path.join(OUT, `${sp}.geojson`), ''); console.log(`${sp}: empty in the last ${BACK} runs`); continue; }
  const keep = got.fc.features.filter(f => { const c = f.geometry?.type === 'Point' ? f.geometry.coordinates : null; return !!c && c[0] >= ATP_BBOX[0] && c[0] <= ATP_BBOX[2] && c[1] >= ATP_BBOX[1] && c[1] <= ATP_BBOX[3]; });
  fs.writeFileSync(path.join(OUT, `${sp}.geojson`), JSON.stringify({ type: 'FeatureCollection', features: keep }));
  manifest[sp] = { run: got.run, features: got.fc.features.length, amsterdam: keep.length };
  console.log(`${sp}: ${keep.length} in Amsterdam of ${got.fc.features.length} (run ${got.run}${got.run === latest ? '' : ', fallback'})`);
}
fs.writeFileSync(path.join(OUT, '_runs.json'), JSON.stringify({ latest, fetched: new Date().toISOString(), bbox: ATP_BBOX, spiders: manifest }, null, 1));
console.log(`-> ${OUT}`);
