/**
 * The shop directory: every business the game letters on a shopfront, for the shop card and for search
 * (src/canalRecall/shopDirectory/format.ts). Runs in any checkout in a few seconds, no network.
 *
 *   npm run shops:directory            write public/data/extracts/amsterdam/shops/
 *   npm run shops:directory -- --check fail when shop-templates.json changed and the directory was not rebuilt
 *   npm run shops:directory -- --report=<file.json>  also write the fronts left out and the loose name matches
 *
 * The fronts come from the ride's own decorator, so successors, trades and note fixes are in the names by construction.
 * A front with no word and no chain has no known business (the register's "assembly use" makes one up): it is left out.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { decorateShopTemplate, setShopTemplates } from '../../src/canalRecall/shopfronts.ts';
import { RETAIL_CHAINS } from '../../src/canalRecall/retailChains.ts';
import { parseGroundAddress } from '../../src/canalRecall/retailStaleness.ts';
import { ringEdges } from '../../src/canalRecall/retailHosting.ts';
import { FRONT_HIGHWAYS, SegmentGrid, streetDistance } from '../../src/canalRecall/streetFronts.ts';
import { routingWaySegments, type RoutingWay } from '../../src/canalRecall/routingWayParts.ts';
import { classifyPoi } from '../../src/canalRecall/poiCatalog.ts';
import { placeKindLabel } from '../../src/canalRecall/placeKind.ts';
import {
  categoryKind, LISTINGS_FILE, TEMPLATE_CHAIN_NAMES, cleanWebsite, commonHomepage, listingForWord, nameOfWord, osmKind, templateKind, usefulLine, websiteFrom, wikipediaUrl, wordIsOf,
  type Listing, type ListingsFile,
} from '../../src/canalRecall/shopDirectory/listings.ts';
import { addressFromOthers, isSameBusiness, nameKey, otherNames } from '../../src/canalRecall/shopDirectory/knownNames.ts';
import { pandDigits, shopTileOf, shopTilePath, SHOP_INDEX_PATH, type ShopEntry, type ShopIndexFile, type ShopIndexRow, type ShopTileFile } from '../../src/canalRecall/shopDirectory/format.ts';

const root = 'public/data/extracts/amsterdam';
const check = process.argv.includes('--check'), report = process.argv.find(a => a.startsWith('--report='))?.slice(9);
const json = <T>(f: string) => JSON.parse(fs.readFileSync(f, 'utf8')) as T;
const round = (v: number, d = 6) => +v.toFixed(d);

// ---- the fronts as drawn ----
type Extract = Parameters<typeof setShopTemplates>[0] & { units?: Record<string, unknown[]>; spans?: Record<string, number[]> };
const ext = json<NonNullable<Extract>>(`${root}/shop-templates.json`);
setShopTemplates(ext);
interface Front { pand: string; key: string; template: string; word: string; at: [number, number]; wall?: [number, number, number, number]; shared: boolean }
const fronts: Front[] = [];
for (const id of [...new Set([...Object.keys(ext.buildings), ...Object.keys(ext.units ?? {})])].sort()) {
  const p = decorateShopTemplate({ type: 'Feature', properties: { id } as Record<string, unknown>, geometry: null }).properties;
  const pand = pandDigits(id), row = p.shopTemplate as [string, number, number, string?] | undefined;
  if (!row || !pand) continue;
  const units = (p.shopUnits as Array<[string, number, number, number, number, string?]> | undefined) ?? [];
  if (!units.length) { fronts.push({ pand, key: pand, template: row[0], word: row[3] ?? '', at: [row[1], row[2]], shared: false }); continue; }
  units.forEach((u, i) => fronts.push({
    pand, key: `${pand}-${i}`, template: u[0], word: u[5] ?? '', at: [round((u[1] + u[3]) / 2), round((u[2] + u[4]) / 2)], wall: [u[1], u[2], u[3], u[4]], shared: units.length > 1,
  }));
}
const fingerprint = createHash('sha256').update(JSON.stringify(fronts)).digest('hex').slice(0, 16);
if (check) {
  const built = fs.existsSync(`${root}/${SHOP_INDEX_PATH}`) ? json<ShopIndexFile>(`${root}/${SHOP_INDEX_PATH}`).fronts : '(missing)';
  if (built !== fingerprint) { console.error(`shops: the shopfronts changed (${fingerprint}) after the directory was built (${built}). Run npm run shops:directory and commit ${root}/shops.`); process.exit(1); }
  console.log(`shops: directory matches the ${fronts.length} drawn fronts`);
  process.exit(0);
}

// ---- listings, in 60 m cells ----
const LAT0 = 52.37, KX = 111_320 * Math.cos(LAT0 * Math.PI / 180), KY = 110_540;
const local = (lng: number, lat: number): [number, number] => [(lng - 4.9) * KX, (lat - LAT0) * KY];
const file = JSON.parse(gunzipSync(fs.readFileSync(LISTINGS_FILE)).toString()) as ListingsFile;
const listings: Listing[] = [
  ...(['rows', 'gone'] as const).flatMap(k => file.osm[k].map(([id, name, lng, lat, address, website, tags]): Listing =>
    ({ source: k === 'rows' ? 'osm' : 'gone', name, lng, lat, address, website: cleanWebsite(website), osmId: id, tags }))),
  ...file.overture.rows.map(([name, lng, lat, address, website]): Listing => ({ source: 'overture', name, lng, lat, address, website: cleanWebsite(website) })),
];
const fsqFile = fs.readdirSync('data/retail-ground').filter(f => /^fsq-places-amsterdam-.*\.json$/.test(f)).sort().pop()!;
const fsq = json<{ labels: string[]; places: Array<[string, string, number, number, string | null, number[]]> }>(`data/retail-ground/${fsqFile}`);
for (const p of fsq.places) listings.push({ source: 'fsq', name: p[1], lng: p[3], lat: p[2], address: p[4] ?? '', category: fsq.labels[p[5][0]] });
const CELL = 60, cells = new Map<string, Listing[]>();
for (const l of listings) { const [x, y] = local(l.lng, l.lat), k = `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`; (cells.get(k) ?? cells.set(k, []).get(k)!).push(l); }
function near(at: [number, number]): Array<{ listing: Listing; m: number }> {
  const [x, y] = local(...at), gx = Math.floor(x / CELL), gy = Math.floor(y / CELL), out: Array<{ listing: Listing; m: number }> = [];
  for (let i = gx - 1; i <= gx + 1; i++) for (let j = gy - 1; j <= gy + 1; j++) for (const l of cells.get(`${i},${j}`) ?? []) {
    const [a, b] = local(l.lng, l.lat), m = Math.hypot(a - x, b - y);
    if (m <= CELL) out.push({ listing: l, m });
  }
  return out;
}

// ---- chains: what their branches agree on ----
const chainKeyOf = (f: Front) => (f.word.startsWith('@') ? f.word.slice(1) : TEMPLATE_CHAIN_NAMES[f.template] && !f.word ? f.template : '');
const chainName = (key: string) => TEMPLATE_CHAIN_NAMES[key] ?? RETAIL_CHAINS[key]?.name ?? nameOfWord(key.replace(/-/g, ' '));
const brandArticle = new Map<string, string>();
for (const l of listings) { const q = l.tags?.['brand:wikidata'], w = l.tags?.['brand:wikipedia']; if (q && w && (!brandArticle.has(q) || w.startsWith('en:'))) brandArticle.set(q, w); }

// ---- addresses: the BAG unit's own spelling ----
type Unit = [number, number, string, string, number, number, number, number, string];
const bag = json<{ streets: string[]; uses: string[]; units: Unit[] }>('data/retail-ground/bag-units.json');
const unitsOf = new Map<string, Unit[]>(), streetSpelling = new Map<string, string>();
for (const s of bag.streets) { const k = parseGroundAddress(s, '1')?.street; if (k) streetSpelling.set(k, s); }
for (const u of bag.units) if (/winkel|bijeenkomst|kantoor|gezondheid|overige|sport|logies/.test(bag.uses[u[4]] ?? '') && !/^\d/.test(u[3] ?? '')) (unitsOf.get(u[8]) ?? unitsOf.set(u[8], []).get(u[8])!).push(u);
const spell = (address: string | undefined): string => {
  const a = parseGroundAddress(address); if (!a) return '';
  const street = streetSpelling.get(a.street) ?? (address ?? '').replace(/\s*\d.*$/, '').trim();
  return `${street === street.toUpperCase() ? nameOfWord(street) : street} ${a.nr}${a.letter}`;
};
function addressOf(f: Front, listing: Listing | undefined, others: () => string): string {
  if (listing?.source !== 'gone' && listing?.address && parseGroundAddress(listing.address)) return spell(listing.address);
  const units = unitsOf.get(f.pand) ?? [], doors = new Map(units.map(u => [`${bag.streets[u[0]]} ${u[1]}${u[2] ?? ''}`, u]));
  if (doors.size === 1) return [...doors.keys()][0];
  // Several doors: a unit's own piece of wall picks the nearest; a front with only a point does not say which.
  const said = others();
  if (said) return spell(said);
  if (!f.wall) return '';
  const [x, y] = local(...f.at);
  return [...doors].map(([a, u]) => ({ a, m: Math.hypot(local(u[6], u[7])[0] - x, local(u[6], u[7])[1] - y) })).sort((a, b) => a.m - b.m)[0]?.a ?? '';
}

// ---- which way a front looks: the street wall of its footprint ----
type Pand = { ring: [number, number][]; owner: number };
const pands = new Map<string, Pand>(), wallSegs: number[] = [], wallOwners: number[] = [];
const tileRoot = `${root}/building-tiles/14`;
for (const x of fs.readdirSync(tileRoot)) for (const f of fs.readdirSync(path.join(tileRoot, x))) {
  const bytes = fs.readFileSync(path.join(tileRoot, x, f));
  for (const feature of JSON.parse((bytes[0] === 0x1f ? gunzipSync(bytes) : bytes).toString()).features ?? []) {
    const g = feature.geometry, outer = g.type === 'Polygon' ? g.coordinates[0] : g.type === 'MultiPolygon' ? g.coordinates[0][0] : null;
    if (!outer || Number(feature.properties.minHeight) > 2) continue;
    const ring = outer.map(([lng, lat]: number[]) => local(lng, lat)) as [number, number][], owner = pands.size, id = pandDigits(feature.properties.id);
    for (const e of ringEdges(ring)) { wallSegs.push(e.x0, e.y0, e.x1, e.y1); wallOwners.push(owner); }
    pands.set(id && !pands.has(id) ? id : `#${owner}`, { ring, owner });
  }
}
const streetSegs: number[] = [];
for (const w of json<Array<RoutingWay & { highway?: string }>>(`${root}/streets-routing.json`)) {
  if (w.highway && !FRONT_HIGHWAYS.has(w.highway)) continue;
  for (const [p, q] of routingWaySegments(w)) streetSegs.push(...local(p[1], p[0]), ...local(q[1], q[0]));
}
const streets = new SegmentGrid(Float32Array.from(streetSegs)), walls = new SegmentGrid(Float32Array.from(wallSegs), 25, Int32Array.from(wallOwners));
/** The point on the pand's street wall and the bearing out of it; -1 without a footprint. */
function facing(f: Front): { at: [number, number]; bearing: number } {
  const pand = pands.get(f.pand); if (!pand) return { at: f.at, bearing: -1 };
  const [x, y] = local(...f.at), edges = ringEdges(pand.ring).filter(e => e.len >= 1.5);
  const street = edges.filter(e => streetDistance(e, streets, walls, pand.owner) < Infinity);
  let best: { d: number; p: [number, number]; e: (typeof edges)[number] } | null = null;
  for (const e of street.length ? street : edges) {
    const dx = e.x1 - e.x0, dy = e.y1 - e.y0, t = Math.max(0, Math.min(1, ((x - e.x0) * dx + (y - e.y0) * dy) / (e.len * e.len)));
    const p: [number, number] = [e.x0 + dx * t, e.y0 + dy * t], d = Math.hypot(p[0] - x, p[1] - y);
    if (!best || d < best.d) best = { d, p, e };
  }
  if (!best) return { at: f.at, bearing: -1 };
  return { at: [round(best.p[0] / KX + 4.9), round(best.p[1] / KY + LAT0)], bearing: Math.round((Math.atan2(best.e.nx, best.e.ny) * 180 / Math.PI + 360) % 360) };
}

// ---- match ----
const kindOf = (l: Listing | undefined): string => {
  const tags = l?.tags; if (!tags) return '';
  const key = ['tourism', 'amenity', 'shop', 'leisure'].find(k => tags[k] && classifyPoi({ name: l!.name, [k]: tags[k] })) ?? ['shop', 'amenity', 'craft', 'healthcare'].find(k => tags[k] && tags[k] !== 'yes');
  return key && tags[key] !== 'yes' && tags[key] !== 'vacant' ? osmKind(tags[key]) || placeKindLabel(tags[key], tags, key) : '';
};
const matched: Array<{ front: Front; listing?: Listing; exact: boolean; near: ReturnType<typeof near>; chain: string }> = [], left: Array<{ key: string; template: string }> = [];
for (const front of fronts) {
  const chain = chainKeyOf(front), around = near(front.at);
  if (!front.word && !chain) {
    // The word is empty on templates that letter their trade (TABAK, APOTHEEK); the row still stands on its record's point.
    const own = front.shared || (ext.fill ?? []).some(id => pandDigits(id) === front.pand) ? undefined
      : around.filter(c => c.m <= 1.5 && c.listing.source === 'osm' && kindOf(c.listing)).sort((a, b) => a.m - b.m)[0]?.listing;
    if (!own || front.template === 'vacant' || front.template === 'redLight') { left.push({ key: front.key, template: front.template }); continue; }
    matched.push({ front, listing: own, exact: true, near: around, chain: '' }); continue;
  }
  if (chain) {
    const names = [chainName(chain), ...(RETAIL_CHAINS[chain]?.names ?? [])];
    const branch = around.filter(c => c.listing.source !== 'overture' && names.some(n => wordIsOf(n, c.listing.name) || c.listing.name.toLowerCase().startsWith(n.toLowerCase()) || c.listing.tags?.brand === n))
      .sort((a, b) => Number(a.listing.source !== 'osm') * 30 + a.m - Number(b.listing.source !== 'osm') * 30 - b.m)[0]?.listing;
    matched.push({ front, listing: branch, exact: true, near: around, chain }); continue;
  }
  const hit = listingForWord(front.word, around);
  matched.push({ front, listing: hit?.listing, exact: hit?.exact ?? false, near: around, chain: '' });
}
const branchSites = new Map<string, string[]>();
for (const m of matched) if (m.chain && m.listing?.website) (branchSites.get(m.chain) ?? branchSites.set(m.chain, []).get(m.chain)!).push(m.listing.website);
const homepage = new Map([...branchSites].map(([k, w]) => [k, commonHomepage(w)]));

// The names the fronts themselves go by, with their place: a neighbour's own name is never another shop's alias.
const nameOf = (m: (typeof matched)[number]) => m.chain ? chainName(m.chain) : m.listing?.name.trim() || nameOfWord(m.front.word);
const named = matched.map(m => ({ m, key: nameKey(nameOf(m)), at: local(...m.front.at) })), namedCells = new Map<string, typeof named>();
for (const n of named) { const k = n.at.map(v => Math.floor(v / CELL)).join(); (namedCells.get(k) ?? namedCells.set(k, []).get(k)!).push(n); }
function takenNear(self: (typeof matched)[number]): Set<string> {
  const [x, y] = local(...self.front.at).map(v => Math.floor(v / CELL)), own = nameKey(nameOf(self)), out = new Set<string>();
  for (let i = x - 1; i <= x + 1; i++) for (let j = y - 1; j <= y + 1; j++) for (const n of namedCells.get(`${i},${j}`) ?? []) if (n.m !== self && n.key !== own) out.add(n.key);
  return out;
}

const tiles = new Map<string, ShopTileFile>(), rows: Array<{ row: ShopIndexRow; id: string; m: number }> = [];
const count = { fronts: fronts.length, noBusiness: left.length, shops: 0, listed: 0, loose: 0, website: 0, ownSite: 0, chainSite: 0, wikipedia: 0, ownArticle: 0, osm: 0, hours: 0, line: 0, kind: 0, address: 0, maps: 0, otherNames: 0 };
const loose: Array<[string, string]> = [], unlisted: string[] = [];
for (const match of matched) {
  const { front, listing, exact, near: around, chain } = match;
  const name = chain ? chainName(chain) : listing?.name.trim() || nameOfWord(front.word), { at, bearing } = facing(front);
  const own = listing?.website || websiteFrom(name, around), site = own || (chain && homepage.get(chain)) || '';
  const self = { name, address: listing?.address || '', website: listing?.website || '' };
  const same = chain ? [] : around.filter(c => c.listing !== listing && isSameBusiness(self, c.listing, c.m));
  const category = same.map(c => categoryKind(c.listing.category)).find(Boolean) || categoryKind(listing?.category);
  const tags = listing?.tags, article = wikipediaUrl(tags?.wikipedia), brand = wikipediaUrl(tags?.['brand:wikipedia'] ?? brandArticle.get(tags?.['brand:wikidata'] ?? RETAIL_CHAINS[chain]?.wikidata ?? ''));
  const entry: ShopEntry = {
    key: front.key, name, kind: kindOf(listing) || templateKind(front.template) || category || '', address: addressOf(front, listing, () => chain ? '' : addressFromOthers(self, around)), at: front.wall ? front.at : at,
    ...(front.wall ? { wall: front.wall } : {}), ...(front.shared ? { shared: 1 as const } : {}),
    ...(usefulLine(tags) ? { line: usefulLine(tags) } : {}), ...(tags?.opening_hours && listing!.source === 'osm' ? { hours: tags.opening_hours } : {}),
    ...(site ? { website: site, ...(own ? {} : { chainSite: 1 as const }) } : {}),
    ...(article || brand ? { wikipedia: article || brand, ...(article ? {} : { chainArticle: 1 as const }) } : {}),
    ...(listing?.source === 'osm' ? { osm: listing.osmId } : {}),
  };
  const tile = shopTilePath(...shopTileOf(...entry.at));
  const t = tiles.get(tile) ?? tiles.set(tile, { version: 1, shops: {} }).get(tile)!;
  (t.shops[front.pand] ??= []).push(entry);
  count.shops++; count.maps++;
  if (listing) count.listed++; else unlisted.push(`${front.key} ${front.word}`);
  if (listing && !exact) { count.loose++; loose.push([front.word, listing.name]); }
  if (site) { count.website++; if (own) count.ownSite++; else count.chainSite++; }
  if (entry.wikipedia) { count.wikipedia++; if (article) count.ownArticle++; }
  if (entry.osm) count.osm++; if (entry.hours) count.hours++; if (entry.line) count.line++; if (entry.kind) count.kind++; if (entry.address) count.address++;
  const said = name.toLowerCase(), plainWord = front.word.startsWith('@') || !front.word || wordIsOf(front.word, name) ? '' : nameOfWord(front.word);
  const aliases = [...new Set([tags?.official_name, tags?.alt_name, tags?.old_name, tags?.short_name, tags?.['name:en'], chain && listing ? listing.name : '', plainWord]
    .flatMap(v => (v ?? '').split(';')).map(v => v.trim()).filter(v => v && v.toLowerCase() !== said))];
  const known = new Set([nameKey(name), ...aliases.map(nameKey)]);
  if (!chain) for (const other of otherNames({ ...self, address: entry.address }, around, takenNear(match))) if (!known.has(nameKey(other))) { known.add(nameKey(other)); aliases.push(other); count.otherNames++; }
  const kitchen = (tags?.cuisine ?? '').replace(/[;,_]+/g, ' ').toLowerCase().trim(), finer = [kitchen, category && category !== entry.kind ? category.replace(/^an? /, '') : ''].filter(Boolean).join(' ');
  const span = ext.spans?.[`NL.IMBAG.Pand.${front.pand}`]?.join(',');
  rows.push({ id: listing?.osmId ?? (span ? `${span}|${front.word}` : front.key), m: listing ? around.find(c => c.listing === listing)?.m ?? 0 : 0,
    row: [front.key, name, entry.kind, entry.address, entry.at[0], entry.at[1], bearing, ...(finer ? [aliases, finer] as const : aliases.length ? [aliases] as const : [])] });
}
// One search row per business: a shop over several buildings, or on two walls of a corner, keeps the front nearest its record.
const once = new Map<string, (typeof rows)[number]>();
for (const r of rows) { const h = once.get(r.id); if (!h || r.m < h.m) once.set(r.id, r); }
const source = `© OpenStreetMap contributors (ODbL), ${file.osm.at.slice(0, 10)}; Foursquare OS Places (Apache-2.0), ${/(\d{8})/.exec(fsqFile)![1]}; Overture Maps places (CDLA-Permissive-2.0), ${file.overture.release}; BAG (Kadaster, CC0)`;
const index: ShopIndexFile = { version: 1, source, fronts: fingerprint, rows: [...once.values()].map(r => r.row).sort((a, b) => a[0].localeCompare(b[0])) };

fs.rmSync(`${root}/shops`, { recursive: true, force: true });
const write = (f: string, v: unknown) => { fs.mkdirSync(path.dirname(`${root}/${f}`), { recursive: true }); fs.writeFileSync(`${root}/${f}`, `${JSON.stringify(v)}\n`); };
write(SHOP_INDEX_PATH, index);
let bytes = 0, most = 0;
for (const [f, t] of tiles) { write(f, t); const n = fs.statSync(`${root}/${f}`).size; bytes += n; most = Math.max(most, n); }
console.log('shops:', JSON.stringify({ ...count, searchRows: index.rows.length, tiles: tiles.size, indexKB: Math.round(fs.statSync(`${root}/${SHOP_INDEX_PATH}`).size / 1024), tilesKB: Math.round(bytes / 1024), biggestTileKB: Math.round(most / 1024) }, null, 1));
if (report) fs.writeFileSync(report, JSON.stringify({ count, left, loose, unlisted }, null, 1));
