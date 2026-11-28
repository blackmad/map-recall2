/**
 * Amsterdam horeca exploitation licences (lane retail-categories-20261128; David 2026-11-29: a second source for fronts
 * OSM leaves empty). Every licensed café, bar, restaurant and the like, with its name, address, category and point,
 * from the city's DSO API (dataset "horeca", table exploitatievergunning; data.overheid.nl "Verleende
 * exploitatievergunningen horeca met terrasgrenzen en ontheffingen", CC BY 4.0, Gemeente Amsterdam).
 *
 *   node --import tsx scripts/retail-ground/fetch-horeca.ts [--out=data/retail-ground/horeca-licences-<date>.json]
 *
 * Output: one row per licence: id, name, address, postcode, category, spec, status, begin, end, [lng, lat] (WGS84).
 */
import fs from 'node:fs';
import { rdToLngLat } from '../../src/canalRecall/facade/rdNew.ts';

const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
const out = process.argv.find(a => a.startsWith('--out='))?.slice(6) ?? `data/retail-ground/horeca-licences-${today}.json`;
const FIELDS = 'id,zaaknaam,adres,postcode,zaakCategorie,zaakSpecificatie,statusVergunning,begindatum,einddatum,locatie';
let url: string | null = `https://api.data.amsterdam.nl/v1/horeca/exploitatievergunning/?_format=json&_pageSize=1000&_fields=${FIELDS}`;
const rows: unknown[] = [];
while (url) {
  const r = await fetch(url, { headers: { 'User-Agent': 'map-recall2 retail-categories (https://github.com/blackmad/map-recall2)' } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  const j = await r.json() as { _embedded: { exploitatievergunning: any[] }; _links?: { next?: { href?: string } } };
  for (const v of j._embedded.exploitatievergunning) {
    const c = v.locatie?.coordinates, ll = c ? rdToLngLat({ x: c[0], y: c[1] }) : null;
    rows.push({ id: v.id, name: v.zaaknaam ?? '', address: v.adres ?? '', postcode: v.postcode ?? '', category: v.zaakCategorie ?? '', spec: v.zaakSpecificatie ?? '',
      status: v.statusVergunning ?? '', begin: v.begindatum ?? null, end: v.einddatum ?? null, at: ll ? [Math.round(ll[0] * 1e6) / 1e6, Math.round(ll[1] * 1e6) / 1e6] : null });
  }
  url = j._links?.next?.href ?? null;
  process.stdout.write(`\r${rows.length}`);
}
fs.writeFileSync(out, JSON.stringify({ source: 'https://api.data.amsterdam.nl/v1/horeca/exploitatievergunning/ (Gemeente Amsterdam, dataset horeca; data.overheid.nl gsy50tekojkcgw)', licence: 'CC BY 4.0, Gemeente Amsterdam', fetched: new Date().toISOString().slice(0, 10), rows }));
console.log(`\n${rows.length} licences -> ${out}`);
