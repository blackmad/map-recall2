/**
 * Lane shop-interiors-20261211: the shop-templates extract's `refine` map (src/canalRecall/shopKinds2.ts): pand id ->
 * a finer template (lighting, appliance, queerBar) for the rows whose OSM POI asks for one. Every row's template index
 * is left as published, so `?shopKinds2=0` (the default) draws byte-identically.
 *
 *   node --import tsx scripts/retail-ground/build-shop-refine.ts            # stage data/retail-ground/shop-refine.json, print coverage
 *   node --import tsx scripts/retail-ground/build-shop-refine.ts --publish  # (integrator) also merge `refine` into the published extract
 *
 * A row is matched to its POI in the cached Overpass answers (.cache/retail-ground/overpass*.json): a named row by its
 * folded name within 40 m, an unnamed one by its point within 2 m. build-templates.ts rewrites the published extract; re-run this
 * after it (or carry `refine` forward there).
 */
import fs from 'node:fs';
import { refinedTemplateForTags } from '../../src/canalRecall/shopKinds2.ts';
import { CHAIN_TEMPLATES } from '../../src/canalRecall/retailTemplates.ts';

const PUBLISHED = 'public/data/extracts/amsterdam/shop-templates.json', STAGING = 'data/retail-ground/shop-refine.json';
const CACHES = ['.cache/retail-ground/overpass.json', '.cache/retail-ground/overpass-broad-20261129.json', '.cache/retail-ground/overpass-extra.json'];
type El = { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> };

const ext = JSON.parse(fs.readFileSync(PUBLISHED, 'utf8')) as { templates: string[]; buildings: Record<string, [number, number, number, string?]>; refine?: Record<string, string> };
const pois: Array<{ lon: number; lat: number; tags: Record<string, string> }> = [];
for (const f of CACHES) {
  if (!fs.existsSync(f)) continue;
  const j = JSON.parse(fs.readFileSync(f, 'utf8')) as { elements?: El[] } | El[];
  for (const e of Array.isArray(j) ? j : j.elements ?? []) {
    const lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon;
    if (lat !== undefined && lon !== undefined && e.tags && refinedTemplateForTags(e.tags)) pois.push({ lon, lat, tags: e.tags });
  }
}
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
const metres = (a: { lon: number; lat: number }, lon: number, lat: number) => Math.hypot((a.lon - lon) * 67800, (a.lat - lat) * 111320);

const refine: Record<string, string> = {}, from: Record<string, string> = {};
const CUISINE_SET = new Set(['pizzeria', 'japanese', 'asian', 'indian', 'steakhouse', 'mexican']);
for (const [id, row] of Object.entries(ext.buildings)) {
  const [, lon, lat, word] = row;
  // A named row: the POI of that name within 40 m (an address host moves the row's point off the POI); else within 2 m.
  const same = (p: (typeof pois)[number]) => !!word && fold(p.tags.name ?? p.tags.brand ?? '').replace(/ /g, '') === fold(word).replace(/ /g, '');
  const hit = pois.find(p => same(p) && metres(p, lon, lat) < 40) ?? (word ? undefined : pois.find(p => metres(p, lon, lat) < 2));
  if (!hit) continue;
  const t = refinedTemplateForTags(hit.tags)!;
  if (t === ext.templates[row[0]]) continue;
  // Chain rows (`@brand` or chain templates like mcdonalds) keep their chain template & archetype; only independent eateries/takeaways refine by cuisine.
  if (CUISINE_SET.has(t) && (word?.startsWith('@') || (CHAIN_TEMPLATES as readonly string[]).includes(ext.templates[row[0]]))) continue;
  refine[id] = t;
  from[id] = `${ext.templates[row[0]]} -> ${t} (${word ?? hit.tags.name ?? ''})`;
}
const counts: Record<string, number> = {};
for (const t of Object.values(refine)) counts[t] = (counts[t] ?? 0) + 1;
fs.mkdirSync('data/retail-ground', { recursive: true });
fs.writeFileSync(STAGING, JSON.stringify({ source: '© OpenStreetMap contributors (ODbL), cached Overpass answers; shopKinds2.ts TYPE_FIXES', refine, from }, null, 1) + '\n');
console.log(`POIs asking for a refinement: ${pois.length}; rows refined: ${Object.keys(refine).length}`, counts);
for (const line of Object.values(from)) console.log('  ' + line);
if (process.argv.includes('--publish')) {
  ext.refine = refine;
  fs.writeFileSync(PUBLISHED, JSON.stringify(ext));
  console.log(`published refine (${Object.keys(refine).length}) into ${PUBLISHED}`);
}
