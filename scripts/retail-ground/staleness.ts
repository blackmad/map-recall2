/**
 * Shop staleness (lane shop-tenant-data-20261211, R6b; David's notes 2d5109da / 9d0e94b4): score every named template
 * row of the staged shop-templates extract for "this business is no longer there", from the open sources in the repo
 * (src/canalRecall/retailStaleness.ts scoreStaleness), and write a review list. Nothing is dropped: rows scored `stale`
 * whose address a dated source now gives to another business carry that successor in the extract's `stale` map, which
 * the game draws only with `?shopStale=1`.
 *
 *   node --import tsx scripts/retail-ground/staleness.ts [--extract=<shop-templates.json>] [--fetch-meta] [--stage] [--today=YYYY-MM-DD] [--explain=<pand>,...]
 *     [--review=<dir>]
 *
 * Inputs: data/retail-ground/shop-templates.json (rows), .cache/retail-ground/overpass*.json (the OSM nodes behind
 * them), data/retail-ground/fsq-places-amsterdam-*.json and fsq-closed-amsterdam-*.json (fsq-places.py [--closed]),
 * .cache/retail-ground/overture/places-*.json, data/retail-ground/horeca-licences-*.json, data/retail-ground/sign-reads.json,
 * and the OSM nodes' last edit and whether they were deleted since (.cache/retail-ground/osm-meta.json; --fetch-meta
 * asks the OSM API, naming the repo URL as contact).
 * Output: data/retail-ground/staleness.json (counts and every row not `ok`, with its signals and receipts); with
 * --stage, the extract's (default the staged one) `stale` map (pand -> the successor's row); with --review, <dir>/staleness-review.html.
 */
import fs from 'node:fs';
import path from 'node:path';
import { scoreStaleness, markDuplicates, gapTenant, successorWord, sureGap, sureSuccessor, type Evidence, type StaleRow, type StaleScore } from '../../src/canalRecall/retailStaleness.ts';
import { sameName } from '../../src/canalRecall/retailSources.ts';
import { fsqTags } from '../../src/canalRecall/retailFsq.ts';
import { CHAIN_TEMPLATES, signWord, templateForTags, type RetailTemplate } from '../../src/canalRecall/retailTemplates.ts';
import { chainForTags, RETAIL_CHAINS } from '../../src/canalRecall/retailChains.ts';
import { indexUnits, unitsAt, unitsOf, type BagUnitsExtract } from '../../src/canalRecall/bagUnits.ts';
import { parseGroundAddress } from '../../src/canalRecall/retailStaleness.ts';
import type { GemeentebladNotice } from '../../src/canalRecall/gemeentebladHoreca.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const TODAY = arg('today') ?? new Date().toISOString().slice(0, 10);
const STAGING = arg('extract') ?? 'data/retail-ground/shop-templates.json', OUT = arg('out') ?? 'data/retail-ground/staleness.json', META = '.cache/retail-ground/osm-meta.json';
const latest = (dir: string, re: RegExp) => fs.readdirSync(dir).filter(f => re.test(f)).sort().pop();
const read = <T>(f: string): T => JSON.parse(fs.readFileSync(f, 'utf8')) as T;

type Row = [number, number, number, string?, (0 | 1)?, unknown?];
type StaleRowOut = [string, number, number, string, (0 | 1)?];
const ext = read<{ templates: string[]; buildings: Record<string, Row>; fsq?: string[] }>(STAGING);
const LAT0 = 52.37, KX = 111320 * Math.cos(LAT0 * Math.PI / 180), KY = 111320;
const xy = (lng: number, lat: number): [number, number] => [(lng - 4.9) * KX, (lat - LAT0) * KY];
const dist = (a: [number, number], b: [number, number]) => { const p = xy(a[0], a[1]), q = xy(b[0], b[1]); return Math.hypot(p[0] - q[0], p[1] - q[1]); };
class Grid<T> {
  cells = new Map<string, T[]>();
  constructor(readonly size = 100) {}
  add(at: [number, number], v: T) { const [x, y] = xy(at[0], at[1]), k = `${Math.floor(x / this.size)},${Math.floor(y / this.size)}`; (this.cells.get(k) ?? this.cells.set(k, []).get(k)!).push(v); }
  near(at: [number, number]): T[] { const [x, y] = xy(at[0], at[1]), gx = Math.floor(x / this.size), gy = Math.floor(y / this.size), out: T[] = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) out.push(...(this.cells.get(`${gx + i},${gy + j}`) ?? [])); return out; }
}

// --- OSM nodes behind the rows (the shop cache, the broad census cache: nodes and way centres).
type Osm = { id: string; at: [number, number]; tags: Record<string, string> };
const osm: Osm[] = [];
for (const f of ['.cache/retail-ground/overpass.json', '.cache/retail-ground/overpass-extra.json', latest('.cache/retail-ground', /^overpass-broad-.*\.json$/) && `.cache/retail-ground/${latest('.cache/retail-ground', /^overpass-broad-.*\.json$/)}`]) {
  if (!f || !fs.existsSync(f)) continue;
  for (const e of read<{ elements: Array<{ type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }> }>(f).elements) {
    const lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon;
    if (lat === undefined || lon === undefined || !e.tags || !(e.tags.name || e.tags.brand)) continue;
    osm.push({ id: `${e.type}/${e.id}`, at: [lon, lat], tags: e.tags });
  }
}
const osmById = new Map(osm.map(o => [o.id, o])), osmGrid = new Grid<Osm>(30); for (const o of osmById.values()) osmGrid.add(o.at, o);

// --- The sources.
const unitIdx = fs.existsSync('data/retail-ground/bag-units.json') ? indexUnits(unitsOf(read<BagUnitsExtract>('data/retail-ground/bag-units.json'))) : null;
const bagBayForAddr = (addr?: string | null): { unitKey?: string; pands?: string[] } => {
  const ga = addr ? parseGroundAddress(addr) : null;
  if (!ga || ga.upper) return {};
  const unitKey = `${ga.street}|${ga.nr}|${ga.letter}`;
  if (!unitIdx) return { unitKey };
  const m = /^\s*(.*?\D)\s*(\d+.*)$/.exec((addr ?? '').replace(/,.*$/, '').replace(/\s+amsterdam\s*$/i, '').replace(/\b\d{4}\s?[A-Z]{2}\b.*$/, ''));
  const allHits = m ? unitsAt(m[1], m[2], unitIdx) : [];
  // When the address has no letter (e.g. "Jan Pieter Heijestraat 131"), prefer letterless BAG units (131-H)
  // over lettered neighbours (131A) so a bare-number record never steals a lettered bay.
  const exactLetter = !ga.letter ? allHits.filter(u => !u.letter) : allHits;
  const hits = exactLetter.length ? exactLetter : allHits;
  const pands = [...new Set(hits.flatMap(u => u.pands))];
  return pands.length ? { unitKey, pands } : { unitKey };
};
const evGrid = new Grid<Evidence & { at: [number, number] }>(60);
const addEv = (at: [number, number], e: Omit<Evidence, 'd'>) => {
  const bay = e.addr && !e.unitKey ? bagBayForAddr(e.addr) : {};
  evGrid.add(at, { ...bay, ...e, d: 0, at });
};
type FsqFile = { release: string; labels: string[]; places: Array<[string, string, number, number, string | null, number[], string | null, string | null]> };
const FRONT_FSQ = /^(Retail|Dining and Drinking)\b|^Business and Professional Services > Health and Beauty Service|^Health and Medicine > (Optometrist|Pharmacy)/;
const fsqFiles: string[] = [];
for (const [kind, re] of [['fsq', /^fsq-places-amsterdam-\d+\.json$/], ['fsqClosed', /^fsq-closed-amsterdam-\d+\.json$/]] as const) {
  const f = latest('data/retail-ground', re); if (!f) continue;
  fsqFiles.push(f);
  const x = read<FsqFile>(`data/retail-ground/${f}`);
  for (const [id, name, lat, lng, addr, li, refreshed, closed] of x.places) {
    if (!name) continue;
    const labels = li.map(i => x.labels[i]);
    addEv([lng, lat], { source: kind, id, name, addr, date: kind === 'fsq' ? refreshed : closed, front: labels.some(l => FRONT_FSQ.test(l)), tags: fsqTags(name, labels) ?? undefined });
  }
}
const OVERTURE_FILE = latest('.cache/retail-ground/overture', /^places-.*\.json$/);
// Overture's categories that name an office or a registered company rather than a shopfront.
const OFFICE = /consult|service|agency|_office|lawyer|attorney|accountant|tax|financ|insurance|dentist|dental|doctor|clinic|physio|psycholog|therap|b2b|lodging|hotel|hostel|apartment|travel|photograph|software|it_|marketing|real_estate|architect|engineer|school|education|church|association|organization|non_profit|counsel/;
const OVERTURE_TAGS: Record<string, Record<string, string>> = { restaurant: { amenity: 'restaurant' }, cafe: { amenity: 'cafe' }, coffee_shop: { amenity: 'cafe' }, bar: { amenity: 'bar' }, pub: { amenity: 'pub' }, bakery: { shop: 'bakery' }, clothing_store: { shop: 'clothes' }, hair_salon: { shop: 'hairdresser' }, ice_cream_shop: { amenity: 'ice_cream' }, florist: { shop: 'florist' }, flowers_and_gifts_shop: { shop: 'florist' }, supermarket: { shop: 'supermarket' }, grocery_store: { shop: 'convenience' }, butcher_shop: { shop: 'butcher' }, beauty_salon: { shop: 'beauty' }, nail_salon: { shop: 'beauty' }, barber: { shop: 'hairdresser' }, fast_food_restaurant: { amenity: 'fast_food' }, pizza_restaurant: { amenity: 'restaurant', cuisine: 'pizza' }, shoe_store: { shop: 'shoes' }, bookstore: { shop: 'books' }, optician: { shop: 'optician' }, bicycle_shop: { shop: 'bicycle' }, bike_store: { shop: 'bicycle' }, delicatessen: { shop: 'deli' }, wine_bar: { amenity: 'bar' }, cocktail_bar: { amenity: 'bar' } };
if (OVERTURE_FILE) for (const p of read<{ places: Array<{ id: string; name: string | null; cat: string | null; status: string | null; confidence: number; addr: string | null; src: string[]; lng: number; lat: number }> }>(`.cache/retail-ground/overture/${OVERTURE_FILE}`).places) {
  if (!p.name) continue;
  addEv([p.lng, p.lat], { source: 'overture', id: p.id, name: p.name, addr: p.addr, status: p.status, conf: p.confidence, via: p.src, front: !OFFICE.test(p.cat ?? ''), tags: p.cat && OVERTURE_TAGS[p.cat] ? { ...OVERTURE_TAGS[p.cat], name: p.name } : undefined });
}
const HORECA_FILE = latest('data/retail-ground', /^horeca-licences-\d+\.json$/);
const LICENCE_TAGS: Record<string, Record<string, string>> = { 'Café': { amenity: 'bar' }, 'Café met zaalverhuur': { amenity: 'bar' }, Restaurant: { amenity: 'restaurant' }, 'Restaurant met zaalverhuur': { amenity: 'restaurant' }, Eethuis: { amenity: 'restaurant' }, Fastfood: { amenity: 'fast_food' }, Alcoholvrij: { amenity: 'cafe' }, Coffeeshop: { shop: 'cannabis' } };
// The licence's specification is more exact than its category where it names the trade (IJswinkel IJburg: Alcoholvrij / IJssalon).
const SPEC_TAGS: Record<string, Record<string, string>> = { IJssalon: { amenity: 'ice_cream' }, Snackbar: { amenity: 'fast_food' }, Grillroom: { amenity: 'fast_food' }, Cafetaria: { amenity: 'fast_food' }, Afhaalrestaurant: { amenity: 'fast_food' }, 'Fastfood restaurant': { amenity: 'fast_food' }, Broodjeszaak: { amenity: 'fast_food', cuisine: 'sandwich' } };
// The register's coffeeshops are the city's coffeeshop register (category Coffeeshop, 154 rows on 2026-11-28): they type a
// successor FSQ / Overture call a "coffee shop" (scoreStaleness), and a gap filled there draws the coffeeshop template.
if (HORECA_FILE) for (const r of read<{ rows: Array<{ id: number; name: string; address: string; category: string; spec?: string; status: string; begin: string | null; end: string | null; at: [number, number] | null }> }>(`data/retail-ground/${HORECA_FILE}`).rows) {
  // The register's name field sometimes carries the licensees' names and birth dates on further lines: keep the first.
  const first = (r.name ?? '').split(/\r?\n/)[0].trim();
  if (!r.at || !first) continue;
  const name = r.category === 'Coffeeshop' && !/coffee ?shop/i.test(first) ? `Coffeeshop ${first}` : first;
  addEv(r.at, { source: 'horeca', id: String(r.id), name, addr: r.address, status: r.status, date: r.begin, end: r.end, front: r.category !== 'Hotel' && r.category !== 'Additionele horeca', tags: (SPEC_TAGS[r.spec ?? ''] ?? LICENCE_TAGS[r.category]) ? { ...(SPEC_TAGS[r.spec ?? ''] ?? LICENCE_TAGS[r.category]), name } : undefined });
}
const GEMEENTEBLAD_FILE = latest('data/retail-ground', /^gemeenteblad-horeca-\d+\.json$/);
if (GEMEENTEBLAD_FILE) for (const n of read<{ rows: GemeentebladNotice[] }>(`data/retail-ground/${GEMEENTEBLAD_FILE}`).rows) {
  if (!n.name || !n.address) continue;
  // Resolve coordinates from SRU locatiepunt, falling back to BAG unit point when SRU omitted locatiepunt.
  let at = n.at;
  if (!at && unitIdx) {
    const m = /^\s*(.*?\D)\s*(\d+.*)$/.exec(n.address);
    const hits = m ? unitsAt(m[1], m[2], unitIdx) : [];
    if (hits.length) at = hits[0].at;
  }
  if (!at) continue;
  addEv(at, { source: 'gemeenteblad', id: n.id, name: n.name, addr: n.address, date: n.date, status: n.status, front: n.front, tags: n.tags });
}
type SignRead = { node: number; pano: string; date: string; v: string; name?: string; tag?: string; conf: number };
// sign-reads-stale.json: this lane's own reads (the panorama shows a sign the other sources miss, e.g. the coffeeshop
// at De Clercqstraat 30 the register does not list); they override the shared reads for the same pand, here only.
const reads: Record<string, SignRead> = Object.assign({}, ...['sign-reads.json', 'sign-reads-stale.json'].map(f => `data/retail-ground/${f}`).filter(f => fs.existsSync(f)).map(f => read<{ reads: Record<string, SignRead> }>(f).reads));

// --- OSM last edit (the OSM API's multi-fetch, 400 ids a call, about one call a second), cached:
// id -> [last edit YYYY-MM-DD, version, 0 when deleted since the Overpass cache].
const meta: Record<string, [string, number, (0 | 1)?]> = fs.existsSync(META) ? read(META) : {};
async function fetchMeta(ids: string[]): Promise<void> {
  const want = ids.filter(id => !meta[id]);
  for (const t of ['node', 'way']) {
    const list = want.filter(id => id.startsWith(`${t}/`)).map(id => id.split('/')[1]);
    for (let i = 0; i < list.length; i += 400) {
      const chunk = list.slice(i, i + 400);
      const r = await fetch(`https://api.openstreetmap.org/api/0.6/${t}s.json?${t}s=${chunk.join(',')}`, { headers: { 'User-Agent': 'map-recall2 retail-ground (https://github.com/blackmad/map-recall2)' } });
      if (!r.ok) { console.warn(`osm api ${r.status} for ${t}s ${i}`); continue; }
      for (const e of (await r.json() as { elements: Array<{ id: number; timestamp: string; version: number; visible?: boolean }> }).elements) meta[`${t}/${e.id}`] = [e.timestamp.slice(0, 10), e.version, ...(e.visible === false ? [0 as const] : [])];
      console.log(`meta ${t}s: ${Math.min(i + 400, list.length)}/${list.length}`);
      fs.writeFileSync(META, JSON.stringify(meta));
      await new Promise(res => setTimeout(res, 1000));
    }
  }
}

// --- Each named row -> its OSM node: the nearest node within NODE_M whose name gives the row's word (or its chain).
const NODE_M = 30;
const wordOf = (tags: Record<string, string>) => signWord(tags.name ?? tags.brand ?? '');
type Scored = { pand: string; t: string; word: string; name: string; at: [number, number]; node?: string; chain?: boolean; source: string; row: StaleRow; score: StaleScore };
const fsqRows = new Set(ext.fsq ?? []);
const scored: Scored[] = [];
let unmatched = 0, unnamed = 0;
const rowsToMatch: Array<{ pand: string; r: Row; node?: Osm }> = [], unnamedRows: Array<[string, Row]> = [];
for (const [pand, r] of Object.entries(ext.buildings)) {
  const word = r[3] ?? '', at: [number, number] = [r[1], r[2]];
  // A chain template (ah, mcdonalds) is its own identity; a pand with a sign read was settled by the read.
  if (!word) { unnamed++; if (!CHAIN_TEMPLATES.includes(ext.templates[r[0]] as RetailTemplate) && !reads[pand.replace(/^NL\.IMBAG\.Pand\./, '')]) unnamedRows.push([pand, r]); continue; }
  const chainKey = word.startsWith('@') ? word.slice(1) : null;
  const cands = osmGrid.near(at).map(o => ({ o, d: dist(at, o.at) })).filter(v => v.d <= NODE_M)
    .filter(({ o }) => chainKey ? chainForTags(o.tags) === chainKey || sameName(o.tags.brand ?? o.tags.name, RETAIL_CHAINS[chainKey]?.word ?? chainKey) : wordOf(o.tags) === word || sameName(o.tags.name, word))
    .sort((a, b) => a.d - b.d);
  rowsToMatch.push({ pand, r, node: cands[0]?.o });
}
if (process.argv.includes('--fetch-meta')) await fetchMeta([...new Set(rowsToMatch.filter(v => v.node).map(v => v.node!.id))]);
for (const { pand, r, node } of rowsToMatch) {
  const word = r[3] ?? '', at: [number, number] = [r[1], r[2]], chain = word.startsWith('@');
  const key = pand.replace(/^NL\.IMBAG\.Pand\./, ''), rd = reads[key];
  let name: string, tags: Record<string, string> = {}, source: string;
  if (node) { tags = node.tags; name = tags.name ?? tags.brand ?? word; source = `osm:${node.id}`; }
  else if (fsqRows.has(pand)) { name = word; source = 'fsq-add'; }
  else if (rd?.name && signWord(rd.name) === word) { name = rd.name; source = 'sign-read'; }
  else { unmatched++; name = word; source = 'unmatched'; }
  const from = node?.at ?? at, near: Evidence[] = [];
  for (const e of evGrid.near(from)) { const d = dist(from, e.at); if (d <= 60) near.push({ ...e, d }); }
  if (rd && (!node || String(rd.node) === node.id.split('/')[1])) near.push({ source: 'read', id: rd.pano, name: rd.name ?? '', d: 0, date: rd.date, status: rd.v, conf: rd.conf, ...(rd.tag && rd.name ? { tags: { ...Object.fromEntries([rd.tag.split('=') as [string, string]]), name: rd.name } } : {}) });
  const checkDate = [tags.check_date, tags['check_date:opening_hours'], tags['survey:date']].filter(Boolean).sort().pop();
  const rowAddr = tags['addr:street'] && tags['addr:housenumber'] ? `${tags['addr:street']} ${tags['addr:housenumber']}` : undefined;
  const rowGa = parseGroundAddress(tags['addr:street'], tags['addr:housenumber']);
  const row: StaleRow = {
    name, street: tags['addr:street'], housenumber: tags['addr:housenumber'],
    pand, ...(rowGa && !rowGa.upper ? { unitKey: `${rowGa.street}|${rowGa.nr}|${rowGa.letter}` } : {}),
    checkDate, edited: node ? meta[node.id]?.[0] : undefined, deleted: node ? meta[node.id]?.[2] === 0 : false,
    chain: chain || !!tags.brand || !!tags['brand:wikidata'], horeca: /^(cafe|restaurant|bar|pub|fast_food)$/.test(tags.amenity ?? ''), near,
  };
  void rowAddr;
  // A row only a source filled (FSQ add) is its own evidence; score it on the sources alone.
  scored.push({ pand, t: ext.templates[r[0]], word, name, at, node: node?.id, chain: row.chain, source, row, score: scoreStaleness(row, TODAY) });
}
markDuplicates(scored, dist);

// --- Successors: a stale row whose address a dated source gives to another business draws that business (`?shopStale=1`).
/** pand -> the successor's row: [template name, lng, lat, word, nearest?]. */
const stale: Record<string, StaleRowOut> = {};
/** The default-on tier (sureSuccessor); gap fills (below) stay on `?shopStale=all`. */
const staleSure: string[] = [];
/** Gap fills two independent sources name (sureGap): default-on unless `?shopGapSure=0`. */
const gapSure: string[] = [];
type Out = { name: string; t: string; source: string; at: [number, number]; addr?: string; verdict: string; score: number; signals: StaleScore['signals']; successor?: { name: string; source: string; id: string; addr?: string | null; date?: string | null; t?: string } };
const out: Record<string, Out> = {};
for (const s of scored) {
  if (s.score.verdict === 'ok') continue;
  const su = s.score.successor, sut = su?.tags ? templateForTags(su.tags) : null;
  out[s.pand] = { name: s.name, t: s.t, source: s.source, at: s.at, ...(s.row.street ? { addr: `${s.row.street} ${s.row.housenumber ?? ''}`.trim() } : {}), verdict: s.score.verdict, score: s.score.score, signals: s.score.signals, ...(su ? { successor: { name: su.name, source: su.source, id: su.id, addr: su.addr, date: su.date, ...(sut ? { t: sut } : {}) } } : {}) };
  if (s.score.verdict === 'stale' && su && sut) {
    const r = ext.buildings[s.pand];
    // By template name, not index: the staged extract's `templates` list may predate newer templates (deli).
    stale[s.pand] = [sut, r[1], r[2], successorWord(su.name), ...(r[4] === 1 ? [1 as const] : [])] as StaleRowOut;
    if (sureSuccessor(s.row, s.score, TODAY)) staleSure.push(s.pand);
  }
}
// --- R6d: unnamed rows a current source names (gapTenant): the same `stale` map, the same flag.
const named = new Map<string, Evidence>();
const rowWords = new Grid<{ word: string; t: string; at: [number, number] }>(60);
for (const [, r] of Object.entries(ext.buildings)) rowWords.add([r[1], r[2]], { word: r[3] ?? '', t: ext.templates[r[0]], at: [r[1], r[2]] });
for (const [pand, r] of unnamedRows) {
  const at: [number, number] = [r[1], r[2]], near: Evidence[] = [];
  for (const e of evGrid.near(at)) { const d = dist(at, e.at); if (d <= 60) near.push({ ...e, d }); }
  // Taken: an OSM business or a named row of the same name within 60 m (drawn, or hosted, on another pand).
  const taken = (n: string) => osmGrid.near(at).some(o => dist(at, o.at) <= 60 && sameName(o.tags.name ?? o.tags.brand, n)) || rowWords.near(at).some(w => !!w.word && dist(at, w.at) <= 60 && (w.word === signWord(n) || sameName(w.word, n)));
  // The row's own kind binds: an unnamed butcher is named only by a butcher; the BAG fill's families by their trade
  // (famHoreca by food and drink, famGoods by a shop or a counter trade); an OSM vacant unit stays vacant. Names that are an address or say
  // "closed" are not a business's name.
  const rowT = ext.templates[r[0]];
  if (rowT === 'vacant') continue;
  const fits = (e: Evidence) => {
    if (!e.tags || /\bclosed\b|gesloten/i.test(e.name) || /^[^\d]*\d+\s*[a-z]?$/i.test(e.name.trim())) return false;
    // A name that is its street's (Albert Cuyp Markt on Albert Cuypstraat) is a place, not this shop.
    const ga = e.addr ? parseGroundAddress(e.addr) : null, nm = e.name.toLowerCase().replace(/[^a-z]/g, '').replace(/markt$|market$/, '');
    if (ga && nm.length >= 4 && ga.street.startsWith(nm)) return false;
    // Its BAG address names another pand that has no named row (the business is that pand's; Rozengracht 34's
    // bookshop next to an unnamed front): not this one. An address on a pand a named row holds is the source's slip
    // (Jan Pieter IJsje at 117, FSQ's 115 is BBrood's), so proximity stands.
    if (unitIdx && e.addr) {
      const m = /^\s*(.*?\D)\s*(\d+.*)$/.exec(e.addr.replace(/,.*$/, '').replace(/\s+amsterdam\s*$/i, '')), key = pand.replace(/^NL\.IMBAG\.Pand\./, '');
      const ps = m ? [...new Set(unitsAt(m[1], m[2], unitIdx).flatMap(u => u.pands))] : [];
      if (ps.length && !ps.includes(key) && ps.some(k => !ext.buildings[`NL.IMBAG.Pand.${k}`]?.[3])) return false;
    }
    const t = templateForTags(e.tags); if (!t) return false;
    if (rowT === 'famHoreca') return !!e.tags.amenity;
    // A shop unit also holds counter trades (ice cream, takeaway, a coffee bar), not a restaurant or a bar.
    if (rowT === 'famGoods') return !!e.tags.shop || /^(ice_cream|fast_food|cafe)$/.test(e.tags.amenity ?? '');
    return /^fam/.test(rowT) || t === rowT;
  };
  const e = gapTenant(near.filter(fits), taken, TODAY), t = e?.tags ? templateForTags(e.tags) : null;
  if (!e || !t) continue;
  named.set(pand, e);
  if (sureGap(e, near)) gapSure.push(pand);
  stale[pand] = [t, r[1], r[2], successorWord(e.name), ...(r[4] === 1 ? [1 as const] : [])] as StaleRowOut;
  out[pand] = { name: '', t: ext.templates[r[0]], source: 'unnamed row', at, verdict: 'named', score: 0, signals: [], successor: { name: e.name, source: e.source, id: e.id, addr: e.addr, date: e.date, t } };
}

// --- Tenants with no row (a business hosted on a pand another business's row holds: Maracuya, 095 under JP
// Hairstyling's row on a multi-unit corner pand): OSM businesses a template draws, with no row of their word within 30 m.
// Only near a row (20 m): a business in the drawn area, on a pand another row holds; the rest were never hosted.
const unseated: Array<{ id: string; name: string; at: [number, number]; t: string }> = [];
for (const o of osmById.values()) {
  if (!o.id.startsWith('node/') || Number(o.tags.level) > 0 || !o.tags.name) continue;
  const t = templateForTags(o.tags); if (!t) continue;
  const w = signWord(o.tags.name);
  if (!rowWords.near(o.at).some(v => dist(o.at, v.at) <= 20)) continue;
  // A chain template's row (ah, mcdonalds) carries no word: its template seats it.
  if (!rowWords.near(o.at).some(v => dist(o.at, v.at) <= 30 && ((!v.word && v.t === t) || v.word === w || sameName(v.word, o.tags.name) || (v.word.startsWith('@') && chainForTags(o.tags) === v.word.slice(1))))) unseated.push({ id: o.id, name: o.tags.name, at: o.at, t });
}

const bySignal: Record<string, number> = {};
for (const s of scored) if (s.score.verdict !== 'ok') for (const g of s.score.signals) if (g.w > 0) bySignal[g.kind] = (bySignal[g.kind] ?? 0) + 1;
const counts = { rows: Object.keys(ext.buildings).length, unnamed, scored: scored.length, osmMatched: scored.filter(s => s.node).length, unmatched, withMeta: scored.filter(s => s.row.edited).length,
  stale: scored.filter(s => s.score.verdict === 'stale').length, check: scored.filter(s => s.score.verdict === 'check').length, ok: scored.filter(s => s.score.verdict === 'ok').length,
  staleWithSuccessor: Object.keys(stale).length - named.size, staleSure: staleSure.length, unnamedNamed: named.size, gapSure: gapSure.length, unseated: unseated.length, bySignal };
fs.writeFileSync(OUT, JSON.stringify({ rule: 'src/canalRecall/retailStaleness.ts scoreStaleness (stale >= STALE_AT, check >= CHECK_AT) + markDuplicates; scripts/retail-ground/staleness.ts', today: TODAY,
  sources: { osm: 'OpenStreetMap (ODbL) via .cache/retail-ground/overpass*.json; last edit via Overpass out meta', fsq: fsqFiles.join(', ') + ' (FSQ OS Places, Apache-2.0)', overture: `Overture Maps ${OVERTURE_FILE} (CDLA-Permissive-2.0)`, horeca: `${HORECA_FILE} (Gemeente Amsterdam, CC BY 4.0)`, ...(GEMEENTEBLAD_FILE ? { gemeenteblad: `${GEMEENTEBLAD_FILE} (Gemeenteblad Amsterdam, public domain)` } : {}), reads: 'data/retail-ground/sign-reads.json (data.amsterdam.nl panoramas, CC BY 4.0)' },
  counts, stale, staleSure, gapSure, rows: out, unseated: unseated.map(u => ({ ...u, at: u.at.map(v => +v.toFixed(6)) })) }, null, 1));
console.log(JSON.stringify(counts));
console.log(`-> ${OUT}`);

for (const p of (arg('explain') ?? '').split(',').filter(Boolean)) {
  const s = scored.find(v => v.pand.endsWith(p));
  console.log(s ? `${s.pand} ${s.name} (${s.source}) ${s.score.verdict} ${s.score.score} ${JSON.stringify(s.score.signals)} successor ${s.score.successor ? `${s.score.successor.source}:${s.score.successor.name} ${s.score.successor.addr}` : '-'}` : `${p}: no scored row`);
  if (s) for (const e of s.row.near.filter(e => e.d < 40).sort((a, b) => a.d - b.d)) console.log(`   ${e.source.padEnd(9)} ${e.d.toFixed(0).padStart(3)} m ${e.name} | ${e.addr ?? ''} | ${e.date ?? ''} ${e.status ?? ''}${e.front === false ? ' (no front)' : ''}`);
}

if (process.argv.includes('--stage')) {
  const staged = read<Record<string, unknown>>(STAGING);
  if (Object.keys(stale).length) staged.stale = stale; else delete staged.stale;
  if (staleSure.length) staged.staleSure = staleSure; else delete staged.staleSure;
  if (gapSure.length) staged.gapSure = gapSure; else delete staged.gapSure;
  fs.writeFileSync(STAGING, JSON.stringify(staged));
  console.log(`staged ${Object.keys(stale).length} successor rows (${staleSure.length} default-on) -> ${STAGING} (stale, staleSure)`);
}

const review = arg('review');
if (review) {
  fs.mkdirSync(review, { recursive: true });
  const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
  const list = Object.entries(out).sort((a, b) => b[1].score - a[1].score);
  const rowsHtml = list.map(([pand, o]) => `<tr class="${o.verdict}"><td>${o.score}</td><td>${o.verdict}</td><td><b>${esc(o.name)}</b><br><small>${esc(o.t)} · ${esc(o.addr ?? '')} · ${esc(o.source)}</small></td><td>${o.signals.map(g => `<span class="${g.w > 0 ? 'up' : 'down'}">${g.kind} ${g.w > 0 ? '+' : ''}${g.w}${g.date ? ` (${g.date})` : ''}</span>`).join(' ')}</td><td>${o.successor ? `${esc(o.successor.name)}<br><small>${esc(o.successor.source)} ${esc(o.successor.addr ?? '')} ${esc(o.successor.date ?? '')} → ${esc(o.successor.t ?? 'no template')}</small>` : ''}</td><td><a href="https://data.amsterdam.nl/data/geozoek?locatie=${o.at[1]},${o.at[0]}" target="_blank">panorama</a><br><small>${esc(pand.replace('NL.IMBAG.Pand.', ''))}</small></td></tr>`).join('\n');
  fs.writeFileSync(path.join(review, 'staleness-review.html'), `<!doctype html><meta charset="utf-8"><title>Shop staleness review ${TODAY}</title>
<style>body{font:14px system-ui;margin:24px}table{border-collapse:collapse}td{border-bottom:1px solid #ddd;padding:4px 8px;vertical-align:top}.stale td:nth-child(2){color:#b00;font-weight:600}.check td:nth-child(2){color:#a60}.up{color:#b00}.down{color:#070}span{white-space:nowrap;margin-right:6px}</style>
<h1>Shop staleness review (${TODAY})</h1><p>${counts.scored} named rows scored; <b>${counts.stale}</b> stale (${counts.staleWithSuccessor} with a successor the game draws under <code>?shopStale=1</code>), ${counts.check} to check. Rule: src/canalRecall/retailStaleness.ts. Signals: ${esc(JSON.stringify(bySignal))}.</p>
<table><tr><th>score</th><th>verdict</th><th>row</th><th>signals</th><th>successor</th><th></th></tr>${rowsHtml}</table>`);
  console.log(`review -> ${path.join(review, 'staleness-review.html')}`);
}
