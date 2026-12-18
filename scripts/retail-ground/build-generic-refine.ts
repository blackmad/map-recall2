/**
 * Lane generic-refine-20261218 (src/canalRecall/shopGenericRefine.ts): breaks the generic goods front (famGoods, a
 * furniture showroom on 940 rows) into the trades its rows are. Adds to the shop-templates extract's `refine` map only
 * for rows that draw famGoods today; every other entry and every template index stay as published.
 *
 *   node --import tsx scripts/retail-ground/build-generic-refine.ts            # stage data/retail-ground/generic-refine.json, print counts
 *   node --import tsx scripts/retail-ground/build-generic-refine.ts --publish  # (integrator) also merge into the published extract
 *
 * Sources, in order: a named row's OSM POI (same folded name within 40 m, cached Overpass answers) routed through
 * shopCategoryTable.ts routeTags, then the long-tail table; an Overture place of the same name within 40 m; for a fill
 * row (BAG winkel unit, no OSM business) the Overture place within 6 m whose nearest row is this one (confidence >= 0.5,
 * not closed). A row no source speaks for keeps famGoods.
 */
import fs from 'node:fs';
import { routeTags } from '../../src/canalRecall/shopCategoryTable.ts';
import { INFERRED_TRADES, goodsTailTemplate, tagsForOvertureCategory } from '../../src/canalRecall/shopGenericRefine.ts';
import { fsqTags } from '../../src/canalRecall/retailFsq.ts';

const PUBLISHED = 'public/data/extracts/amsterdam/shop-templates.json', STAGING = 'data/retail-ground/generic-refine.json';
const CACHES = ['.cache/retail-ground/overpass.json', '.cache/retail-ground/overpass-broad-20261129.json', '.cache/retail-ground/overpass-extra.json'];
const OVERTURE = '.cache/retail-ground/overture/places-2026-10-21.0.json';
const NEAR_M = 15, NAME_M = 40, MIN_CONF = 0.5;
const FSQ = fs.readdirSync('data/retail-ground').filter(f => /^fsq-places-amsterdam-\d+\.json$/.test(f)).sort().pop();

type Row = [number, number, number, string?, number?];
type Ext = { templates: string[]; buildings: Record<string, Row>; trade?: Record<string, string>; refine?: Record<string, string>; fill?: string[] };
type Place = { name: string | null; addr?: string | null; cat: string | null; confidence: number | null; status: string | null; lng: number; lat: number };
type El = { id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> };

const ext = JSON.parse(fs.readFileSync(PUBLISHED, 'utf8')) as Ext;
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '');
const metres = (lon0: number, lat0: number, lon1: number, lat1: number) => Math.hypot((lon0 - lon1) * 67800, (lat0 - lat1) * 111320);

/** A 0.001-degree grid (about 70 x 110 m) for the near lookups. */
function grid<T>(items: T[], at: (t: T) => [number, number]) {
  const g = new Map<string, T[]>();
  for (const it of items) { const [x, y] = at(it); const k = `${Math.floor(x * 1000)},${Math.floor(y * 1000)}`; (g.get(k) ?? g.set(k, []).get(k)!).push(it); }
  return (lon: number, lat: number, r: number) => {
    const out: Array<{ d: number; it: T }> = [], gx = Math.floor(lon * 1000), gy = Math.floor(lat * 1000);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const it of g.get(`${gx + dx},${gy + dy}`) ?? []) {
      const [x, y] = at(it), d = metres(x, y, lon, lat); if (d < r) out.push({ d, it });
    }
    return out.sort((a, b) => a.d - b.d);
  };
}

const seen = new Set<number>(), pois: Array<{ lon: number; lat: number; tags: Record<string, string> }> = [];
for (const f of CACHES) {
  if (!fs.existsSync(f)) { console.warn(`missing ${f}`); continue; }
  for (const e of (JSON.parse(fs.readFileSync(f, 'utf8')) as { elements: El[] }).elements) {
    const lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon;
    if (lat === undefined || lon === undefined || !e.tags || seen.has(e.id)) continue;
    seen.add(e.id); pois.push({ lon, lat, tags: e.tags });
  }
}
const places = (JSON.parse(fs.readFileSync(OVERTURE, 'utf8')) as { places: Place[] }).places
  .filter(p => p.cat && (p.confidence ?? 0) >= MIN_CONF && p.status !== 'closed');
// Foursquare OS Places (inner city box only): name, lat, lng, labels by index.
type FsqRow = [string, string, number, number, string, number[], string, string | null];
const fsqFile = FSQ ? JSON.parse(fs.readFileSync(`data/retail-ground/${FSQ}`, 'utf8')) as { labels: string[]; places: FsqRow[] } : { labels: [], places: [] };
/** fsqTags, plus the kinds it leaves out on purpose that still say a shop window here (a boutique, a misc store by name). */
const fsqTagsLoose = (name: string, labels: string[]): Record<string, string> | null => {
  if (labels.some(l => /^Retail > (Boutique|Fashion Retail)$/.test(l))) return { shop: 'clothes', name };
  if (labels.some(l => /^Retail > (Miscellaneous Store|Arts and Crafts Store|Office Supply Store)$/.test(l))) { const g = goodsTailTemplate({ name }); return g ? { shop: 'yes', name, trade: g } : { shop: 'craft', name }; }
  return fsqTags(name, labels);
};
const fsqNear = grid(fsqFile.places.filter(p => !p[7]), p => [p[3], p[2]]);
const poiNear = grid(pois, p => [p.lon, p.lat]), placeNear = grid(places, p => [p.lng, p.lat]);
const rowList = Object.entries(ext.buildings).map(([id, r]) => ({ id, lon: r[1], lat: r[2] }));
const rowNear = grid(rowList, r => [r.lon, r.lat]);

// BAG addresses per pand (data/retail-ground/bag-units.json: [street, number, letter, addition, use, m2, lng, lat, pand]),
// so a listing is matched to a shop by its house number before any distance (David 12-18: "sure?" to address matching).
type BagUnits = { streets: string[]; uses: string[]; units: Array<[number, number, string, string, number, number, number, number, string]> };
const bag = JSON.parse(fs.readFileSync('data/retail-ground/bag-units.json', 'utf8')) as BagUnits;
const addrKey = (street: string, num: number | string) => `${fold(street)}|${String(num).replace(/^0+/, '')}`;
const pandAddrs = new Map<string, Set<string>>(), pandUses = new Map<string, string[]>();
for (const u of bag.units) {
  const id = `NL.IMBAG.Pand.${u[8]}`;
  (pandAddrs.get(id) ?? pandAddrs.set(id, new Set()).get(id)!).add(addrKey(bag.streets[u[0]], u[1]));
  (pandUses.get(id) ?? pandUses.set(id, []).get(id)!).push(bag.uses[u[4]]);
}
/** "Street 12A", "Street 146 1", "Hotel X, Street 10" -> the street|number key, or null. */
function parseAddr(addr: string | null | undefined): string | null {
  const part = (addr ?? '').split(',').map(x => x.trim()).find(x => /\d/.test(x)) ?? '';
  const m = /^(.*?[a-zA-Z.'\u00C0-\u024F])\s+(\d+)/.exec(part);
  return m ? addrKey(m[1], m[2]) : null;
}
/** Only housing in the pand's BAG units (no shop, horeca or office unit): the front is a house, not a shop. */
const housingOnly = (id: string) => { const us = pandUses.get(id); return !!us?.length && us.every(x => /woonfunctie/.test(x) && !/winkel|bijeenkomst|kantoor/.test(x)); };

const current = (id: string, r: Row) => ext.refine?.[id] ?? ext.trade?.[id] ?? ext.templates[r[0]];
/** The template the tags route to, past the generic front: routeTags, then the long-tail table. */
function templateOf(tags: Record<string, string>): string | null {
  const t = routeTags(tags, { trades: true, kinds2: true }).template;
  if (t && !/^fam/.test(t) && t !== 'vacant') return t;
  return goodsTailTemplate(tags);
}

const fill = new Set(ext.fill ?? []);
/** The neighbour row already shows this trade (the listing is its own) or is itself an unknown front competing for it. */
const claimedBy = (owner: string, t: string | null) => { const r = ext.buildings[owner]; if (!r || !t) return true; const c = current(owner, r); return c === t || c === 'famGoods'; };
const refine: Record<string, string> = {}, from: Record<string, string> = {};
const before: Record<string, number> = {}, after: Record<string, number> = {}, bySource: Record<string, number> = {};
let generic = 0;
const housing: string[] = [];
for (const [id, r] of Object.entries(ext.buildings)) {
  before[current(id, r)] = (before[current(id, r)] ?? 0) + 1;
  if (current(id, r) !== 'famGoods') continue;
  generic++;
  const word = r[3] && !r[3].startsWith('@') ? r[3] : '';
  let t: string | null = null, why = '';
  if (word) {
    const osm = poiNear(r[1], r[2], NAME_M).find(h => fold(h.it.tags.name ?? h.it.tags.brand ?? '') === fold(word));
    if (osm) { t = templateOf(osm.it.tags); why = `osm ${Object.entries(osm.it.tags).filter(([k]) => /^(shop|amenity|craft|office|healthcare|leisure|tourism)$/.test(k)).map(([k, v]) => `${k}=${v}`).join(' ')}`; }
    if (!t) {
      const ov = placeNear(r[1], r[2], NAME_M).find(h => fold(h.it.name ?? '') === fold(word)) ?? placeNear(r[1], r[2], NAME_M).find(h => (fold(word).length >= 4 && fold(h.it.name ?? '').startsWith(fold(word))) || (fold(word).length >= 6 && fold(h.it.name ?? '').includes(fold(word))));
      const tags = ov && tagsForOvertureCategory(ov.it.cat!, ov.it.name ?? '');
      if (tags) { t = templateOf(tags); why = `overture ${ov.it.cat} "${ov.it.name}" (name)`; }
    }
    if (!t) { t = goodsTailTemplate({ name: word }); why = 'name'; }
  }
  if (!t) {
    // A listing at one of this pand's BAG addresses, within 80 m (a geocode is often on the street or the next pand).
    const mine = pandAddrs.get(id);
    if (mine?.size) {
      // Several listings can share the pand's addresses (an office upstairs): a street-level trade before an office.
      const ov = placeNear(r[1], r[2], 80).filter(h => { const k = parseAddr(h.it.addr); return !!k && mine.has(k) && !!tagsForOvertureCategory(h.it.cat!, h.it.name ?? '') && !!templateOf(tagsForOvertureCategory(h.it.cat!, h.it.name ?? '')!); })
        .sort((a, b) => Number(templateOf(tagsForOvertureCategory(a.it.cat!, a.it.name ?? '')!) === 'office') - Number(templateOf(tagsForOvertureCategory(b.it.cat!, b.it.name ?? '')!) === 'office') || a.d - b.d)[0];
      if (ov) { t = templateOf(tagsForOvertureCategory(ov.it.cat!, ov.it.name ?? '')!); why = `overture ${ov.it.cat} "${ov.it.name}" at ${ov.it.addr} (address)`; }
      if (!t) {
        const fq = fsqNear(r[1], r[2], 80).find(h => { const k = parseAddr(h.it[4]); const tg = k && mine.has(k) ? fsqTagsLoose(h.it[1], h.it[5].map(i => fsqFile.labels[i])) : null; return !!tg && !!templateOf(tg); });
        if (fq) { t = templateOf(fsqTagsLoose(fq.it[1], fq.it[5].map(i => fsqFile.labels[i]))!); why = `fsq "${fq.it[1]}" at ${fq.it[4]} (address)`; }
      }
    }
  }
  if (!t && (fill.has(id) || !word)) {
    // The nearest place within NEAR_M whose own nearest row is this one (a neighbour's business is not ours).
    for (const h of placeNear(r[1], r[2], NEAR_M)) {
      const owner = rowNear(h.it.lng, h.it.lat, h.d + 0.01)[0];
      const tags = tagsForOvertureCategory(h.it.cat!, h.it.name ?? '');
      // A listing nearer a neighbour is that neighbour's only if the neighbour draws the same trade or is itself unknown.
      if (owner && owner.it.id !== id && tags && claimedBy(owner.it.id, templateOf(tags))) continue;
      if (!tags) continue; // a bridge, a walking tour or an unmapped kind: try the next place
      t = templateOf(tags); why = `overture ${h.it.cat} "${h.it.name}" ${h.d.toFixed(1)} m`;
      if (t) break;
    }
  }
  if (!t && (fill.has(id) || !word)) {
    // Foursquare, the same way (its labels go through retailFsq.ts fsqTags).
    for (const h of fsqNear(r[1], r[2], NEAR_M)) {
      const owner = rowNear(h.it[3], h.it[2], h.d + 0.01)[0];
      const tags = fsqTagsLoose(h.it[1], h.it[5].map(i => fsqFile.labels[i]));
      if (!tags) continue;
      if (owner && owner.it.id !== id && claimedBy(owner.it.id, templateOf(tags))) continue;
      t = templateOf(tags); why = `fsq "${h.it[1]}" (${fsqFile.labels[h.it[5][0]]}) ${h.d.toFixed(1)} m`;
      if (t) break;
    }
  }
  if (!t && fill.has(id) && housingOnly(id)) { housing.push(id); continue; }
  if (!t && INFERRED_TRADES[id]) { t = INFERRED_TRADES[id][0]; why = `inferred: ${INFERRED_TRADES[id][1]}`; }
  if (!t || t === 'famGoods') continue;
  refine[id] = t; from[id] = `famGoods -> ${t} (${word || '-'}; ${why})`;
  const src = why.split(' ')[0]; bySource[src] = (bySource[src] ?? 0) + 1;
}
for (const [id, r] of Object.entries(ext.buildings)) { const t = refine[id] ?? current(id, r); after[t] = (after[t] ?? 0) + 1; }
const moved: Record<string, number> = {};
for (const t of Object.values(refine)) moved[t] = (moved[t] ?? 0) + 1;
const ranked = (m: Record<string, number>) => Object.fromEntries(Object.entries(m).sort((a, b) => b[1] - a[1]));
fs.mkdirSync('data/retail-ground', { recursive: true });
fs.writeFileSync(STAGING, JSON.stringify({
  source: '© OpenStreetMap contributors (ODbL), cached Overpass answers; Overture Maps Places 2026-10-21.0 (CDLA-Permissive-2.0); src/canalRecall/shopGenericRefine.ts',
  counts: { famGoodsBefore: generic, famGoodsAfter: (after.famGoods ?? 0) - housing.length, housingDropped: housing.length, refined: Object.keys(refine).length, bySource, moved: ranked(moved) },
  refine, from, housing,
}, null, 1) + '\n');
console.log(`housing-only fill rows dropped: ${housing.length}`);
console.log(`famGoods rows: ${generic} -> ${(after.famGoods ?? 0) - housing.length} (refined ${Object.keys(refine).length})`, bySource);
console.log('now drawn as:', ranked(moved));
if (process.argv.includes('--publish')) {
  ext.refine = { ...(ext.refine ?? {}), ...refine };
  // A fill row on a pand whose BAG units are all housing draws no shop: the row and its fill entry go.
  for (const id of housing) delete ext.buildings[id];
  if (housing.length) ext.fill = (ext.fill ?? []).filter(id => !housing.includes(id));
  fs.writeFileSync(PUBLISHED, JSON.stringify(ext));
  console.log(`merged ${Object.keys(refine).length} refine entries into ${PUBLISHED}`);
}
