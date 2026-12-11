/**
 * Lane shop-tenant-data-20261211: the shop-templates extract's `trade` and `names` maps (src/canalRecall/shopTrades.ts).
 * Every row's template index and staged word are left as published, so `?shopTrades=0` draws byte-identically.
 *
 *   node --import tsx scripts/retail-ground/build-shop-trades.ts [--stage] [--explain=<pand id tail>]
 *
 * Writes data/retail-ground/shop-trades.json (counts and one receipt per changed row) and, with --stage, merges both
 * maps into public/data/extracts/amsterdam/shop-templates.json (re-run after build-templates.ts rewrites it).
 *
 * A row is matched to its OSM POI in the cached Overpass answers: a named row by its staged word (signWord of the POI's
 * name) within 40 m; a fixed-word row (GELATO) by the nearest POI of its template within 15 m. The horeca register
 * (data/retail-ground/horeca-licences-*.json) and Foursquare OS Places (fsq-places-amsterdam-*.json) are matched to the
 * business by name (retailStaleness.ts looseSameName) within 60 m / 40 m. Only a licence's category and spec are read:
 * its name field can carry a licensee's personal name, and nothing from it is written.
 */
import fs from 'node:fs';
import { CHAIN_TEMPLATES, RETAIL_TEMPLATES, TEMPLATE_LOOKS, signWord, templateForTags, type RetailTemplate } from '../../src/canalRecall/retailTemplates.ts';
import { looseSameName } from '../../src/canalRecall/retailStaleness.ts';
import { tradeKey } from '../../src/canalRecall/shopCategoryTable.ts';
import { cafeNotBar, fullSignWord, snackNotTakeaway, tradeTemplateForTags, type LicenceKind } from '../../src/canalRecall/shopTrades.ts';

const PUBLISHED = 'public/data/extracts/amsterdam/shop-templates.json', OUT = 'data/retail-ground/shop-trades.json';
const CACHES = ['.cache/retail-ground/overpass.json', '.cache/retail-ground/overpass-broad-20261129.json', '.cache/retail-ground/overpass-extra.json'];
const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const latest = (re: RegExp) => fs.readdirSync('data/retail-ground').filter(f => re.test(f)).sort().pop()!;

type Row = [number, number, number, string?, (0 | 1)?, unknown?];
const ext = JSON.parse(fs.readFileSync(PUBLISHED, 'utf8')) as { templates: string[]; buildings: Record<string, Row>; stale?: Record<string, unknown>; trade?: Record<string, string>; names?: Record<string, string> };
type Poi = { id: number; lon: number; lat: number; tags: Record<string, string> };
const pois: Poi[] = [], seen = new Set<number>();
for (const f of CACHES) {
  if (!fs.existsSync(f)) continue;
  const j = JSON.parse(fs.readFileSync(f, 'utf8')) as { elements?: Array<{ id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }> };
  for (const e of j.elements ?? []) {
    const lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon;
    if (lat === undefined || lon === undefined || !e.tags?.name && !e.tags?.shop && !e.tags?.amenity || seen.has(e.id)) continue;
    seen.add(e.id); pois.push({ id: e.id, lon, lat, tags: e.tags! });
  }
}
const fsqFile = latest(/^fsq-places-amsterdam-.*\.json$/), horecaFile = latest(/^horeca-licences-.*\.json$/);
const fsq = JSON.parse(fs.readFileSync(`data/retail-ground/${fsqFile}`, 'utf8')) as { labels: string[]; places: Array<[string, string, number, number, string | null, number[], string | null, unknown]> };
type Licence = { id: number; name: string; category: string; spec: string; status: string; at: [number, number] | null };
const horeca = JSON.parse(fs.readFileSync(`data/retail-ground/${horecaFile}`, 'utf8')) as Licence[] | Record<string, unknown>;
const licences = ((Array.isArray(horeca) ? horeca : Object.values(horeca).find(v => Array.isArray(v) && (v[0] as Licence)?.category !== undefined) ?? []) as Licence[]).filter(l => l.at);

const metres = (lon0: number, lat0: number, lon1: number, lat1: number) => Math.hypot((lon0 - lon1) * 67800, (lat0 - lat1) * 111320);
// A grid so the 32 k FSQ places and the licences are searched near each row only.
const cell = (lon: number, lat: number) => `${Math.floor(lon / 0.002)}:${Math.floor(lat / 0.0012)}`;
function grid<T>(items: T[], at: (t: T) => [number, number]): (lon: number, lat: number, r?: number) => T[] {
  const g = new Map<string, T[]>();
  for (const t of items) { const [x, y] = at(t), k = cell(x, y); (g.get(k) ?? g.set(k, []).get(k)!).push(t); }
  return (lon, lat, r = 1) => { const out: T[] = []; const span = Array.from({ length: 2 * r + 1 }, (_, i) => i - r); for (const dx of span) for (const dy of span) out.push(...(g.get(cell(lon + dx * 0.002, lat + dy * 0.0012)) ?? [])); return out; };
}
const poisNear = grid(pois, p => [p.lon, p.lat]), fsqNear = grid(fsq.places, p => [p[3], p[2]]), licNear = grid(licences, l => l.at!);

const trade: Record<string, string> = {}, names: Record<string, string> = {};
const receipts: Array<Record<string, unknown>> = [];
const count: Record<string, number> = {}, familyLeft: Record<string, number> = {};
const bump = (k: string) => { count[k] = (count[k] ?? 0) + 1; };
const explain = arg('explain');

for (const [id, row] of Object.entries(ext.buildings)) {
  const [ti, lon, lat, word] = row, t = ext.templates[ti] as RetailTemplate;
  // A chain draws its brand; an apotheek, exchange or money-transfer office letters its trade by convention.
  if (!t || word?.startsWith('@') || ext.stale?.[id] || (CHAIN_TEMPLATES as readonly string[]).includes(t)) continue;
  const fixedTrade = !['apotheek', 'exchange', 'moneyTransfer', 'redLight'].includes(t);
  const look = TEMPLATE_LOOKS[t];
  if (!look) continue;
  const near = poisNear(lon, lat).map(p => ({ p, d: metres(p.lon, p.lat, lon, lat) })).sort((a, b) => a.d - b.d);
  const poi = word
    ? near.find(({ p, d }) => d < 40 && !!p.tags.name && signWord(p.tags.name) === word)?.p
    : look.word !== 'name' ? near.find(({ p, d }) => d < 15 && templateForTags(p.tags) === t)?.p : undefined;
  if (explain && id.endsWith(explain)) console.log(id, t, word, poi?.tags);
  if (!poi) { bump('unmatched'); continue; }
  const name = poi.tags.name ?? '';
  // The full sign word: a cut name, or a fixed-word look's trade standing in for the business's own name.
  const full = name ? fullSignWord(name) : '';
  if (full && (look.word === 'name' ? full !== word && full.length > (word ?? '').length : fixedTrade && full !== look.word)) {
    names[id] = full; bump(look.word === 'name' ? 'names: cut name' : `names: own name over ${look.word}`);
    receipts.push({ pand: id, kind: 'name', template: t, was: word ?? look.word, now: full, osm: `node/${poi.id}` });
  }
  // The trade: a family front the POI's tags name a trade for; a brown bar the registers call a café; a snack bar.
  // FSQ's point can sit a block off (Snackbar Constantijn, 160 m): the same own name (fullSignWord) counts within 250 m.
  const own = name ? fullSignWord(name) : '';
  const fsqHere = name ? fsqNear(lon, lat, 2).filter(p => { const d = metres(p[3], p[2], lon, lat); return d < 40 && looseSameName(p[1], name) || d < 250 && !!own && own.length >= 5 && fullSignWord(p[1]) === own; }).flatMap(p => p[5].map(i => fsq.labels[i])) : [];
  const licHere = name ? licNear(lon, lat).filter(l => metres(l.at![0], l.at![1], lon, lat) < 60 && looseSameName(l.name.split('\n')[0], name))
    .sort((a, b) => Number(b.status === 'Verleend') - Number(a.status === 'Verleend') || metres(a.at![0], a.at![1], lon, lat) - metres(b.at![0], b.at![1], lon, lat))[0] : undefined;
  const lic: LicenceKind | undefined = licHere ? { category: licHere.category, spec: licHere.spec } : undefined;
  let to: string | null = null, why = '';
  const tt = tradeTemplateForTags(poi.tags);
  if (tt && tt !== t && /^fam/.test(t)) { to = tt; why = `OSM ${Object.entries(poi.tags).filter(([k]) => /^(shop|craft|office|amenity|healthcare)$/.test(k)).map(([k, v]) => `${k}=${v}`).join(' ')}${tt === 'tattoo' ? ` "${name}"` : ''}`; }
  else if (t === 'brownBar' && cafeNotBar(lic, fsqHere)) { to = 'coffeeBar'; why = lic ? `horeca licence ${lic.category} / ${lic.spec} (id ${licHere!.id})` : `FSQ ${fsqHere.join('; ')}`; }
  else if ((t === 'takeaway' || t === 'fastFood') && snackNotTakeaway(lic, fsqHere)) { to = 'snackbar'; why = lic && /^(snackbar|cafetaria)$/i.test(lic.spec) ? `horeca licence spec ${lic.spec} (id ${licHere!.id})` : 'FSQ Snack Place'; }
  if (/^fam/.test(t) && !to) { const k = `${t} ${tradeKey(poi.tags) ?? 'no trade tag'}`; familyLeft[k] = (familyLeft[k] ?? 0) + 1; }
  if (to && (RETAIL_TEMPLATES as readonly string[]).includes(to)) {
    trade[id] = to; bump(`trade: ${t} -> ${to}`);
    receipts.push({ pand: id, kind: 'trade', name, from: t, to, why, osm: `node/${poi.id}` });
  }
}

const out = { rule: 'src/canalRecall/shopTrades.ts; scripts/retail-ground/build-shop-trades.ts', sources: { fsq: fsqFile, horeca: horecaFile, osm: CACHES }, counts: Object.fromEntries(Object.entries(count).sort()), familyLeft: Object.fromEntries(Object.entries(familyLeft).sort((a, b) => b[1] - a[1])), trade, names, receipts };
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
console.log(JSON.stringify(out.counts, null, 1));
console.log('family fronts left (hosted rows, by trade tag):', Object.entries(familyLeft).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, n]) => `${n} ${k}`).join('; '));
console.log(`trade ${Object.keys(trade).length}, names ${Object.keys(names).length} -> ${OUT}`);
if (process.argv.includes('--stage')) {
  const pub = JSON.parse(fs.readFileSync(PUBLISHED, 'utf8'));
  pub.trade = trade; pub.names = names;
  fs.writeFileSync(PUBLISHED, JSON.stringify(pub));
  console.log(`staged trade + names -> ${PUBLISHED}`);
}
