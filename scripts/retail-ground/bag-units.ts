/**
 * BAG units in use (lane r25-d-shop-hosting-20261129; src/canalRecall/bagUnits.ts says why).
 *
 *   node --import tsx scripts/retail-ground/bag-units.ts [--streets=a,b] [--no-fetch]
 *
 * 1. Every in-use non-housing verblijfsobject in Amsterdam from the BAG WFS pages fetch-bag-uses.ts already cached
 *    (.cache/industrial/bag-pages, PDOK BAG WFS v2, CC0): address, use, m2, point, its pand.
 * 2. On the census streets (high-street-census.ts BRIEF, or --streets), every verblijfsobject from the PDOK BAG OGC API v2
 *    (all uses, all statuses; boxes along each named way, cached under .cache/retail-ground/bag-units/), with every pand
 *    it lies in (pand.href, resolved through the same boxes' pand items). In-use ones replace step 1's row.
 * Writes data/retail-ground/bag-units.json (BagUnitsExtract) and prints counts.
 */
import fs from 'node:fs';
import path from 'node:path';
import { rdToLngLat } from '../../src/canalRecall/rdCoordinates.ts';
import { CENSUS_STREETS, type BagUnitsExtract } from '../../src/canalRecall/bagUnits.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const PAGES = '.cache/industrial/bag-pages', CACHE = '.cache/retail-ground/bag-units', OUT = 'data/retail-ground/bag-units.json';
const OGC = 'https://api.pdok.nl/kadaster/bag/ogc/v2/collections';
const UA = { 'User-Agent': 'MapRecall/1.0 (+https://github.com/blackmad/map-recall2)' };
export const BRIEF: readonly string[] = CENSUS_STREETS;
const inUse = (s: string) => /in gebruik/i.test(s);

type Row = { id: string; street: string; nr: number; letter: string; add: string; use: string; m2: number; at: [number, number]; pands: string[] };
const rows = new Map<string, Row>();
// 1. WFS pages
for (const f of fs.readdirSync(PAGES)) {
  for (const ft of (JSON.parse(fs.readFileSync(path.join(PAGES, f), 'utf8')) as { features: Array<{ properties: Record<string, any>; geometry: { coordinates: [number, number] } }> }).features) {
    const p = ft.properties;
    // City-wide only the shop and horeca units (the census streets get every use from the OGC API below).
    if (!inUse(String(p.status ?? '')) || !p.pandidentificatie || !p.openbare_ruimte || !/winkel|bijeenkomst/.test(String(p.gebruiksdoel ?? ''))) continue;
    const [lng, lat] = rdToLngLat(ft.geometry.coordinates[0], ft.geometry.coordinates[1]);
    rows.set(String(p.identificatie), { id: String(p.identificatie), street: String(p.openbare_ruimte), nr: Number(p.huisnummer), letter: String(p.huisletter ?? '').toUpperCase(), add: String(p.toevoeging ?? '').toUpperCase(), use: String(p.gebruiksdoel), m2: Number(p.oppervlakte) || 0, at: [+lng.toFixed(7), +lat.toFixed(7)], pands: [String(p.pandidentificatie)] });
  }
}
const wfs = rows.size;
// 2. OGC boxes along the census streets
const streets = arg('streets')?.split(',') ?? BRIEF;
const ways = (JSON.parse(fs.readFileSync('.cache/retail-ground/overpass-named-ways-20261129.json', 'utf8')).elements as Array<{ tags: { name: string }; geometry?: Array<{ lat: number; lon: number }> }>).filter(w => w.geometry && streets.includes(w.tags.name));
const BOX = 0.0025, PAD = 0.0005; // ~170 x 280 m cells, 35-55 m pad
const boxes = new Set<string>();
for (const w of ways) for (const g of w.geometry!) for (const dx of [-PAD, PAD]) for (const dy of [-PAD, PAD]) boxes.add(`${Math.floor((g.lon + dx) / BOX)},${Math.floor((g.lat + dy) / BOX)}`);
fs.mkdirSync(CACHE, { recursive: true });
async function items(coll: string, key: string, bbox: string): Promise<Array<{ id: string; properties: Record<string, any>; geometry: { coordinates: [number, number] } | null }>> {
  const file = path.join(CACHE, `${coll}-${key}.json`);
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8')).features;
  if (process.argv.includes('--no-fetch')) return [];
  const out: any[] = [];
  let url: string | undefined = `${OGC}/${coll}/items?f=json&limit=1000&bbox=${bbox}`;
  while (url) {
    let j: any = null;
    for (let a = 0; a < 4 && !j; a++) { try { const r = await fetch(url, { headers: UA }); if (r.ok) j = await r.json(); } catch { /* retry */ } if (!j) await new Promise(r => setTimeout(r, 2000 * (a + 1))); }
    if (!j) throw new Error(`fetch failed: ${url}`);
    out.push(...j.features.map((f: any) => coll === 'pand' ? { id: f.id, properties: { identificatie: f.properties.identificatie } } : { id: f.id, properties: f.properties, geometry: f.geometry }));
    url = j.features.length === 1000 ? j.links?.find((l: { rel: string; href: string }) => l.rel === 'next')?.href : undefined;
  }
  fs.writeFileSync(file, JSON.stringify({ url: `${OGC}/${coll}/items?bbox=${bbox}`, fetched: new Date().toISOString().slice(0, 10), features: out }));
  return out;
}
const uuidToPand = new Map<string, string>();
const ogc: Array<{ properties: Record<string, any>; geometry: { coordinates: [number, number] } | null }> = [];
let n = 0;
for (const key of [...boxes].sort()) {
  const [bx, by] = key.split(',').map(Number), bbox = `${(bx * BOX).toFixed(5)},${(by * BOX).toFixed(5)},${((bx + 1) * BOX).toFixed(5)},${((by + 1) * BOX).toFixed(5)}`;
  // Pands reach over the box edge: a box's pand items are fetched with a margin so every VBO's pand resolves.
  const pbox = `${(bx * BOX - 0.0006).toFixed(5)},${(by * BOX - 0.0004).toFixed(5)},${((bx + 1) * BOX + 0.0006).toFixed(5)},${((by + 1) * BOX + 0.0004).toFixed(5)}`;
  for (const p of await items('pand', key, pbox)) uuidToPand.set(String(p.id), String(p.properties.identificatie));
  ogc.push(...await items('verblijfsobject', key, bbox));
  process.stderr.write(`\r${++n}/${boxes.size} boxes`);
}
process.stderr.write('\n');
let ogcRows = 0, multi = 0, unresolved = 0;
for (const f of ogc) {
  const p = f.properties;
  if (!inUse(String(p.status ?? '')) || !f.geometry || !p.openbare_ruimte_naam) continue;
  // Housing only on the census streets themselves (a range's flats over a shop); other streets' flats say nothing.
  if (!/winkel|bijeenkomst/.test(String(p.gebruiksdoel ?? '')) && !streets.includes(String(p.openbare_ruimte_naam))) continue;
  const hrefs: string[] = p['pand.href'] ?? [], pands = hrefs.map(h => uuidToPand.get(h.split('/').pop()!)).filter((v): v is string => !!v);
  if (pands.length < hrefs.length) unresolved++;
  if (!pands.length) continue;
  if (pands.length > 1) multi++;
  ogcRows++;
  rows.set(String(p.identificatie), { id: String(p.identificatie), street: String(p.openbare_ruimte_naam), nr: Number(p.huisnummer), letter: String(p.huisletter ?? '').toUpperCase(), add: String(p.toevoeging ?? '').toUpperCase(), use: String(p.gebruiksdoel), m2: Number(p.oppervlakte) || 0, at: [+f.geometry.coordinates[0].toFixed(7), +f.geometry.coordinates[1].toFixed(7)], pands });
}
const list = [...rows.values()].sort((a, b) => a.street < b.street ? -1 : a.street > b.street ? 1 : a.nr - b.nr || (a.letter + a.add < b.letter + b.add ? -1 : 1));
const streetIdx = new Map<string, number>(), useIdx = new Map<string, number>();
const ix = (m: Map<string, number>, k: string) => m.get(k) ?? (m.set(k, m.size), m.size - 1);
const out: BagUnitsExtract = {
  version: 1,
  source: `BAG verblijfsobjecten in use (Kadaster, CC0): PDOK BAG WFS v2 (non-housing, Amsterdam; ${PAGES}) and, on ${streets.length} census streets, the PDOK BAG OGC API v2 with every pand a unit lies in (${CACHE}); ${new Date().toISOString().slice(0, 10)}`,
  streets: [], uses: [],
  units: list.map(r => [ix(streetIdx, r.street), r.nr, r.letter, r.add, ix(useIdx, r.use), Math.round(r.m2), r.at[0], r.at[1], r.pands.join(',')]),
};
out.streets = [...streetIdx.keys()]; out.uses = [...useIdx.keys()];
fs.writeFileSync(OUT, JSON.stringify(out));
console.log(`bag units: ${wfs} WFS non-housing units in use; ${ogcRows} OGC units in use on ${streets.length} streets (${boxes.size} boxes), ${multi} in several panden, ${unresolved} with an unresolved pand -> ${OUT} (${(fs.statSync(OUT).size / 1024).toFixed(0)} KB, ${list.length} units)`);
