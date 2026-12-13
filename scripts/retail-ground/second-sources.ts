/**
 * Round 7 (lane retail-look-20261114): second sources for shop hosting, OSM staying the base (retailSources.ts).
 *   node --import tsx scripts/retail-ground/second-sources.ts --source=horeca|atp|overture|fsq [--apply]
 * Each source's records are hosted on the pand their point lies in (else hostOnFront from the point); the OSM nodes of
 * the same kind are hosted as build-templates.ts hosts them (with its address hosts). Per source it writes
 * data/retail-ground/sources/<source>.json (counts, every move and add, the OSM nodes the source does not list) and,
 * with --apply, merges its fixes into data/retail-ground/source-hosts.json, which build-templates.ts reads:
 *   hosts: OSM node -> the source's pand (a move; a BAG address host in address-hosts.json outranks it);
 *   adds:  businesses OSM lacks, as synthetic nodes with OSM-style tags (templateForTags decides if one draws).
 * A move or add is applied only when the source's point lies inside a pand with BAG shop or horeca space.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { hostOnFront, insideRing } from '../../src/canalRecall/retailHosting.ts';
import { compareSources, nameTokens, sameName, MATCH_M, ATP_SPIDERS, ATP_BBOX, WINKEL_USE, addressUnitHost, osmDuplicate, type OsmRec, type SourceRec } from '../../src/canalRecall/retailSources.ts';
import { rdToLngLat } from '../../src/canalRecall/rdCoordinates.ts';
import { nodes, local, near, facing, open, bagUses, bagKey, type Node } from './city.ts';
import { vbosNear } from './bag-vbo.ts';
import { addressPand, matchAddress, parseHouseNumber } from '../../src/canalRecall/retailAddress.ts';
import { addressVerdict, indexUnits, unitsOf, type BagUnitsExtract } from '../../src/canalRecall/bagUnits.ts';
import { fsqTags, fsqFresh, fsqHealthGate, isFsqHealth, FSQ_FRESH_FROM } from '../../src/canalRecall/retailFsq.ts';
import { templateForTags } from '../../src/canalRecall/retailTemplates.ts';
import { segDist } from '../../src/canalRecall/retailHosting.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const SOURCE = arg('source') ?? 'horeca', OUT = `data/retail-ground/sources/${SOURCE}.json`, HOSTS = 'data/retail-ground/source-hosts.json';
type Rec = SourceRec & { tags: Record<string, string>; inside: boolean; meta: Record<string, unknown> };

const shopSpace = (pand: string) => { const u = bagUses[pand]; return (u?.area.winkelfunctie ?? 0) + (u?.area.bijeenkomstfunctie ?? 0); };
/** The pand a point lies in (exact), else the host hostOnFront picks from it. */
function pandAt(lng: number, lat: number): { pand: string | null; inside: boolean } {
  const [x, y] = local(lng, lat), cands = near(x, y), inn = cands.find(c => insideRing(c.ring, x, y));
  if (inn) return { pand: bagKey(inn.id), inside: true };
  const h = hostOnFront(cands, x, y, id => bagUses[bagKey(id)], facing, open, true);
  return { pand: h ? bagKey(h.id) : null, inside: false };
}
const dist = (a: [number, number], b: [number, number]) => { const p = local(a[0], a[1]), q = local(b[0], b[1]); return Math.hypot(p[0] - q[0], p[1] - q[1]); };

// The address hosts build-templates.ts applies, so the OSM side is hosted as the game hosts it.
const addressHosts = new Map<string, string>(fs.existsSync('data/retail-ground/address-hosts.json') ? Object.entries((JSON.parse(fs.readFileSync('data/retail-ground/address-hosts.json', 'utf8')) as { hosts: Record<string, { pand: string }> }).hosts).map(([k, v]) => [k, v.pand]) : []);
// Lane r25-d-shop-hosting-20261129: the BAG units in use (bagUnits.ts) settle an address, as build-templates.ts does.
const UNITS = 'data/retail-ground/bag-units.json';
const unitIdx = process.env.BAG_UNITS !== '0' && fs.existsSync(UNITS) ? indexUnits(unitsOf(JSON.parse(fs.readFileSync(UNITS, 'utf8')) as BagUnitsExtract)) : null;
function osmHost(n: Node): string | null {
  const [x, y] = local(n.lon, n.lat), geom = () => { const h = hostOnFront(near(x, y), x, y, id => bagUses[bagKey(id)], facing, open, true); return h ? bagKey(h.id) : null; };
  const t = n.tags ?? {};
  if (unitIdx && t['addr:street'] && t['addr:housenumber']) {
    const plain = hostOnFront(near(x, y), x, y, id => bagUses[bagKey(id)], facing, open), v = addressVerdict(t['addr:street'], t['addr:housenumber'], plain ? bagKey(plain.id) : null, unitIdx);
    if (v.kind === 'keep') return plain ? bagKey(plain.id) : null;
    if (v.kind === 'move') return v.pand;
    return geom();
  }
  const a = unitIdx ? null : addressHosts.get(String(n.id)); if (a) return a;
  return geom();
}

async function horeca(): Promise<{ src: Rec[]; kind: (n: Node) => boolean; provenance: string }> {
  const RAW = 'artifacts/terraces/raw', day = fs.readdirSync(RAW).sort().pop()!;
  const rows = fs.readdirSync(path.join(RAW, day)).flatMap(f => (JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(RAW, day, f))).toString()) as { _embedded: { exploitatievergunning: Array<Record<string, any>> } })._embedded.exploitatievergunning);
  const AMENITY: Record<string, string> = { 'Café': 'bar', 'Café met zaalverhuur': 'bar', 'Restaurant': 'restaurant', 'Restaurant met zaalverhuur': 'restaurant', 'Eethuis': 'restaurant', 'Fastfood': 'fast_food', 'Alcoholvrij': 'cafe', 'Coffeeshop': 'bar' };
  const src: Rec[] = [];
  for (const r of rows) {
    const amenity = AMENITY[r.zaakCategorie]; if (!amenity || !/^(Verleend|Deels verleend)$/.test(r.statusVergunning ?? '') || !r.locatie) continue;
    const [lng, lat] = rdToLngLat(r.locatie.coordinates[0], r.locatie.coordinates[1]), { pand, inside } = pandAt(lng, lat);
    const name = r.zaakCategorie === 'Coffeeshop' && !/coffee ?shop/i.test(r.zaaknaam) ? `Coffeeshop ${r.zaaknaam}` : String(r.zaaknaam);
    const m = /^(.*?)\s+(\d+\S*)\s+Amsterdam$/.exec(r.adres ?? '');
    src.push({ id: `horeca:${r.zaaknummer}`, name, at: [+lng.toFixed(6), +lat.toFixed(6)], pand, inside, tags: { amenity, name, ...(m ? { 'addr:street': m[1], 'addr:housenumber': m[2] } : {}) }, meta: { categorie: r.zaakCategorie, adres: r.adres } });
  }
  return { src, kind: n => /^(cafe|restaurant|bar|pub|fast_food)$/.test(n.tags?.amenity ?? ''), provenance: `Gemeente Amsterdam, horeca exploitatievergunningen (api.data.amsterdam.nl/v1/horeca/exploitatievergunning), CC BY 4.0, fetched ${day}` };
}

// All the Places (github.com/alltheplaces/alltheplaces, CC0 output): the Dutch chain spiders' latest run, cached under
// .cache/retail-ground/atp/<run>/<spider>.geojson by fetch-atp.ts (only these spiders' files, never the 3 GB bundle;
// _runs.json names the run each file came from when a spider's latest output was empty). A chain is matched by brand:
// an OSM node whose brand (else name) names the same chain.
// Lane shop-sources-20261212: a record with an address is hosted on that address's BAG shop unit (addressUnitHost), at
// the unit's point; the ATP point is kept in meta.pointAt for the duplicate test. A record whose address names no shop
// unit, or that has none (Albert Heijn's spider gives none), stays on its point and is never applied.
const BBOX = ATP_BBOX;
async function atp(): Promise<{ src: Rec[]; kind: (n: Node) => boolean; provenance: string; nameOf: (n: Node) => string }> {
  const ROOT = '.cache/retail-ground/atp', run = arg('run') ?? fs.readdirSync(ROOT).filter(d => /^\d{4}-/.test(d)).sort().pop()!;
  const runsOf = fs.existsSync(path.join(ROOT, run, '_runs.json')) ? (JSON.parse(fs.readFileSync(path.join(ROOT, run, '_runs.json'), 'utf8')) as { spiders: Record<string, { run: string | null }> }).spiders : {};
  const src: Rec[] = [], brands = new Set<string>(), empty: string[] = [], fallback: string[] = [];
  for (const sp of ATP_SPIDERS) {
    const from = runsOf[sp]?.run; if (from && from !== run) fallback.push(`${sp} from ${from}`);
    const f = path.join(ROOT, run, `${sp}.geojson`);
    if (!fs.existsSync(f) || !fs.statSync(f).size) { empty.push(sp); continue; }
    for (const ft of (JSON.parse(fs.readFileSync(f, 'utf8')) as { features: Array<{ geometry?: { type: string; coordinates: [number, number] }; properties: Record<string, string> }> }).features) {
      const c = ft.geometry?.type === 'Point' ? ft.geometry.coordinates : null;
      if (!c || c[0] < BBOX[0] || c[0] > BBOX[2] || c[1] < BBOX[1] || c[1] > BBOX[3]) continue;
      const p = ft.properties, brand = p.brand ?? p.name ?? sp; brands.add(brand);
      const { pand, inside } = pandAt(c[0], c[1]);
      const tags: Record<string, string> = Object.fromEntries(Object.entries(p).filter(([k]) => /^(shop|amenity|brand|brand:wikidata|name|cuisine)$/.test(k)));
      tags.name ??= brand;
      const m = /^(.*?)\s+(\d+\S*)$/.exec(p['addr:street_address'] ?? '');
      if (m) { tags['addr:street'] = m[1].replace(/,\s*$/, ''); tags['addr:housenumber'] = m[2]; } // Douglas writes "Nieuwendijk, 186"
      const rec: Rec = { id: `atp:${sp}:${p.ref ?? `${c[0]},${c[1]}`}`, name: brand, at: [+c[0].toFixed(6), +c[1].toFixed(6)], pand, inside, tags, meta: { spider: sp, address: p['addr:street_address'] ?? p['addr:full'] ?? '', branch: p.branch ?? '' } };
      const u = m && unitIdx ? addressUnitHost(m[1], m[2], inside ? pand : null, unitIdx, tags.shop ? WINKEL_USE : undefined) : null;
      if (u) { rec.meta.pointAt = rec.at; rec.meta.unit = u.unit; rec.meta.unitM2 = u.m2; rec.meta.pointPand = pand; rec.pand = u.pand; rec.at = [+u.at[0].toFixed(6), +u.at[1].toFixed(6)]; rec.inside = true; }
      src.push(rec);
    }
  }
  if (empty.length) console.log(`atp: no data in this run for ${empty.join(', ')}`);
  if (fallback.length) console.log(`atp: empty in run ${run}, read from an earlier run: ${fallback.join(', ')}`);
  const names = [...brands];
  const nameOf = (n: Node) => n.tags?.brand ?? n.tags?.name ?? '';
  return { src, kind: n => names.some(b => sameName(b, nameOf(n))), nameOf, provenance: `All the Places run ${run} (alltheplaces-data.openaddresses.io, output CC0-1.0), spiders: ${ATP_SPIDERS.filter(s => !empty.includes(s)).join(', ')}; empty this run: ${empty.join(', ') || 'none'}${fallback.length ? `; empty in this run, read from an earlier one: ${fallback.join(', ')}` : ''}` };
}

// Overture Maps places (scripts/retail-ground/overture-places.py, the Amsterdam bbox of one release, CDLA-Permissive-2.0):
// a second opinion on non-chain shops (OSM nodes with a shop tag and no brand). Only open records with confidence >=
// OVERTURE_MIN_CONF in shop, food and personal-care categories; none here come from OSM (checked: BrightQuery, Meta,
// Foursquare, Microsoft, ...), so agreement is independent. Records marked permanently_closed are kept apart: an OSM
// shop matching one is reported as possibly stale, never removed.
const OVERTURE_MIN_CONF = 0.6, OVERTURE_KINDS = /(_store|^shopping|restaurant|eatery|^bar|cafe|bakery|personal_or_beauty_service|^food)/;
let closed: Rec[] = [];
async function overture(): Promise<{ src: Rec[]; kind: (n: Node) => boolean; provenance: string }> {
  const ROOT = '.cache/retail-ground/overture', file = fs.readdirSync(ROOT).filter(f => f.startsWith('places-')).sort().pop()!;
  const j = JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8')) as { release: string; places: Array<{ id: string; name: string | null; cat: string | null; basic: string | null; status: string | null; brand: string | null; confidence: number; addr: string | null; src: string[]; lng: number; lat: number }> };
  const src: Rec[] = []; closed = [];
  for (const r of j.places) {
    if (!r.name || r.brand || !OVERTURE_KINDS.test(r.basic ?? '') || r.confidence < OVERTURE_MIN_CONF) continue;
    const { pand, inside } = pandAt(r.lng, r.lat);
    const rec: Rec = { id: `overture:${r.id}`, name: r.name, at: [+r.lng.toFixed(6), +r.lat.toFixed(6)], pand, inside, tags: { name: r.name, 'overture:category': r.cat ?? '' }, meta: { cat: r.cat, basic: r.basic, conf: r.confidence, addr: r.addr, src: r.src } };
    (r.status === 'permanently_closed' ? closed : src).push(rec);
  }
  return { src, kind: n => !!n.tags?.shop && !n.tags.brand, provenance: `Overture Maps places release ${j.release}, Amsterdam bbox only (CDLA-Permissive-2.0), read with DuckDB from the public parquet` };
}

// Lane r25-a-fsq-20261129: Foursquare OS Places (scripts/retail-ground/fsq-places.py, the inner-city box of one release,
// Apache 2.0), the lowest-precedence source: OSM > horeca licence > FSQ. Only open places FSQ refreshed since
// FSQ_FRESH_FROM whose category maps to a template (retailFsq.ts fsqTags), inside the broad Overpass cache's box (the
// census's, so "no OSM business here" can be checked against every OSM shop, amenity, office and craft, not only the
// template nodes). Moves are never applied; an add goes where its own address is a BAG unit (else, with no address,
// the pand its point lies in), and only on a pand with BAG shop or horeca space that no OSM business and no other
// source's add holds (fsqGate below). The template is decided later by build-templates.ts from the tags.
const BROAD = '.cache/retail-ground/overpass-broad-20261129.json';
async function fsq(): Promise<{ src: Rec[]; kind: (n: Node) => boolean; provenance: string }> {
  const file = fs.readdirSync('data/retail-ground').filter(f => /^fsq-places-amsterdam-\d+\.json$/.test(f)).sort().pop()!;
  const j = JSON.parse(fs.readFileSync(`data/retail-ground/${file}`, 'utf8')) as { release: string; fetched: string; labels: string[]; places: Array<[string, string, number, number, string | null, number[], string | null, string | null]> };
  const box = broadBox(), src: Rec[] = [];
  for (const [id, name, lat, lng, address, li, refreshed, closed] of j.places) {
    if (!fsqFresh(refreshed, closed) || lng < box[0] || lng > box[2] || lat < box[1] || lat > box[3]) continue;
    const labels = li.map(i => j.labels[i]), tags = fsqTags(name, labels);
    if (!tags || !templateForTags(tags)) continue;
    const m = /^(.*?)\s+(\d+.*)$/.exec((address ?? '').trim());
    const { pand, inside } = pandAt(lng, lat);
    src.push({ id: `fsq:${id}`, name, at: [lng, lat], pand, inside, tags: { ...tags, ...(m ? { 'addr:street': m[1], 'addr:housenumber': m[2] } : {}) }, meta: { label: labels[0], refreshed, address } });
  }
  return { src, kind: n => !!(n.tags?.shop || n.tags?.amenity), provenance: `Foursquare OS Places ${j.release} (Hugging Face foursquare/fsq-os-places, Apache-2.0), fetched ${j.fetched}; open, refreshed since ${FSQ_FRESH_FROM}, inner-city box` };
}
function broadBox(): [number, number, number, number] {
  let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity;
  for (const el of broadElements()) { w = Math.min(w, el.lon); e = Math.max(e, el.lon); s = Math.min(s, el.lat); n = Math.max(n, el.lat); }
  return [w, s, e, n];
}
let broadCache: Array<{ lon: number; lat: number; x: number; y: number }> | null = null;
/** Every OSM business in the census's broad cache (high-street-census.ts's filter: ground floor, not a building outline
 *  tagged with a use, not street furniture). */
function broadElements() {
  if (broadCache) return broadCache;
  const SKIP = /^(bench|waste_basket|bicycle_parking|parking|parking_entrance|vending_machine|post_box|telephone|recycling|drinking_water|toilets|atm|charging_station|clock|fountain|motorcycle_parking|parcel_locker|grit_bin|shelter|loading_dock|bicycle_repair_station|letter_box|taxi|car_sharing|waste_disposal|public_bookcase|compressed_air|water_point|bbq|picnic_table|playground|pitch|garden|park|outdoor_seating|hunting_stand|street_lamp)$/;
  broadCache = [];
  for (const e of (JSON.parse(fs.readFileSync(BROAD, 'utf8')) as { elements: Array<{ lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }> }).elements) {
    const lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon, t = e.tags; if (lat == null || lon == null || !t) continue;
    if (t.building && !t.shop && !t.amenity) continue;
    if (Number(String(t.level ?? '0').split(';')[0]) > 0) continue;
    if (SKIP.test(t.amenity ?? t.leisure ?? '')) continue;
    if (!(t.shop || t.amenity || t.office || t.craft || t.healthcare || t.tourism || t.leisure)) continue;
    const [x, y] = local(lon, lat); broadCache.push({ lon, lat, x, y });
  }
  return broadCache;
}
/** The census's host test (high-street-census.ts poisOn, HOST_M 6 m): a point is on a pand when inside it, or within
 *  6 m and nearer it than any other footprint. */
const ringDist = (r: [number, number][], x: number, y: number) => { if (insideRing(r, x, y)) return 0; let d = Infinity; for (let i = 1; i < r.length; i++) d = Math.min(d, segDist(r[i - 1][0], r[i - 1][1], r[i][0], r[i][1], x, y)); return d; };
function onPand(pand: string, x: number, y: number): boolean {
  const b = near(x, y).find(c => bagKey(c.id) === pand); if (!b) return false;
  const d = ringDist(b.ring, x, y); if (d > 6) return false;
  return d === 0 || !near(x, y).some(o => o.id !== b.id && ringDist(o.ring, x, y) < d);
}
/** FSQ's pand: its own address's BAG unit when the address parses (null when it names no unit near the point: the
 *  address outranks the point, which on the census's (b) fronts named another unit 2 times in 3); else the pand its
 *  point lies in. Measured in docs/reports/retail-fsq-20261129.md. */
async function fsqPand(r: Rec, held?: ReadonlySet<string>): Promise<{ pand: string; at: [number, number] } | null> {
  const street = r.tags['addr:street'], nr = r.tags['addr:housenumber'], [x, y] = local(r.at[0], r.at[1]);
  if (!street || !nr) return r.inside && r.pand ? { pand: r.pand, at: r.at } : null;
  // Lane r25-d: the units in use (bagUnits.ts). The point's pand when it holds the address, else the address's unit
  // (the gate below drops it when an OSM business holds that pand: My Broodje's 98-H shares its pand with the
  // coffeeshop at 96-H, and FSQ's point lies in the shop next door, OBJET at 100, panorama 2025-06). An address that
  // names no unit in use (withdrawn, or a typo) falls back to a free shop pand the point lies in.
  if (unitIdx) {
    const v = addressVerdict(street, nr, r.inside ? r.pand : null, unitIdx);
    if (v.kind === 'keep') return { pand: r.pand!, at: r.at };
    if (v.kind === 'move') return { pand: v.pand, at: v.at };
    return r.inside && r.pand && shopSpace(r.pand) > 0 && !held?.has(r.pand) ? { pand: r.pand, at: r.at } : null;
  }
  const vbos = await vbosNear(r.id, r.at[0], r.at[1]); if (!vbos) return null;
  const hits = matchAddress(street, nr, vbos); if (!hits.length) return null;
  const p = addressPand(hits.map(v => ({ ...v, at: local(v.at[0], v.at[1]) })), near(x, y), insideRing);
  // The unit's own point (inside the pand) is where build-templates.ts hosts it, not FSQ's point.
  const v = p && hits.find(h => { const [hx, hy] = local(h.at[0], h.at[1]); return insideRing(p.ring, hx, hy); });
  return p && v ? { pand: bagKey(p.id), at: v.at } : null;
}

const loaders: Record<string, () => Promise<{ src: Rec[]; kind: (n: Node) => boolean; provenance: string; nameOf?: (n: Node) => string }>> = { horeca, atp, overture, fsq };
if (!loaders[SOURCE]) throw new Error(`unknown --source=${SOURCE}`);
const { src, kind, provenance, nameOf } = await loaders[SOURCE]();
const kindNodes = (await nodes()).filter(n => kind(n)), osmNodes = kindNodes.filter(n => Number(n.tags?.level ?? 0) <= 0);
const osm: (OsmRec & { node: Node; street?: string; housenumber?: string })[] = osmNodes.map(n => ({ id: String(n.id), name: nameOf ? nameOf(n) : n.tags?.name ?? '', at: [n.lon, n.lat] as [number, number], pand: osmHost(n), node: n, street: n.tags?.['addr:street'], housenumber: n.tags?.['addr:housenumber'] }));
// A coarse grid so each source record looks only at nearby OSM records.
const G = 0.002, cell = (a: [number, number]) => `${Math.floor(a[0] / G)},${Math.floor(a[1] / G)}`, idx = new Map<string, typeof osm>();
for (const o of osm) { const k = cell(o.at); (idx.get(k) ?? idx.set(k, []).get(k)!).push(o); }
const nearOsm = (a: [number, number]) => { const out: typeof osm = []; for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) out.push(...(idx.get(`${Math.floor(a[0] / G) + dx},${Math.floor(a[1] / G) + dy}`) ?? [])); return out; };
const { verdicts, unmatched } = compareSources(src, osm, dist, nearOsm);
// Lane shop-sources-20261212: an ATP add that repeats an OSM node (same brand and address anywhere, or within MATCH_M
// of the ATP point as well as of the unit, or on the same pand) is that node: a confirm or a move, never a new store.
let atpDuplicates = 0;
// An OSM node on an upper floor counts too (Action Ookmeerweg 404 is level 1): never re-added on the ground floor.
const upper = kindNodes.filter(n => Number(n.tags?.level ?? 0) > 0).map(n => ({ id: String(n.id), name: nameOf ? nameOf(n) : n.tags?.name ?? '', at: [n.lon, n.lat] as [number, number], pand: null, street: n.tags?.['addr:street'], housenumber: n.tags?.['addr:housenumber'], upper: true }));
if (SOURCE === 'atp') for (const v of verdicts) {
  if (v.kind !== 'add') continue;
  const r = v.source as Rec, o = osmDuplicate({ name: r.name, at: r.at, pointAt: r.meta.pointAt as [number, number] | undefined, pand: r.pand, street: r.tags['addr:street'], housenumber: r.tags['addr:housenumber'] }, [...osm, ...upper], dist);
  if (!o) continue;
  if ('upper' in o) { atpDuplicates++; v.kind = 'confirm'; v.osm = null; r.meta.upperFloor = o.id; continue; }
  atpDuplicates++; v.osm = o; v.kind = o.pand === r.pand ? 'confirm' : 'move';
  const i = unmatched.indexOf(o); if (i >= 0) unmatched.splice(i, 1);
}
// FSQ: re-host each add (no same-name OSM business within MATCH_M) on its address's pand, fetching BAG units only near
// the pands an add could fill (BAG shop space, no OSM node of any kind hosted there).
if (SOURCE === 'fsq') {
  const held = new Set(osm.map(o => o.pand).filter(Boolean) as string[]);
  const cand = (x: number, y: number) => near(x, y).filter(c => !held.has(bagKey(c.id)) && shopSpace(bagKey(c.id)) > 0 && ringDist(c.ring, x, y) <= 40);
  let fetched = 0;
  for (const v of verdicts) {
    if (v.kind !== 'add') continue;
    const r = v.source as Rec, [x, y] = local(r.at[0], r.at[1]);
    if (!cand(x, y).length) { r.pand = null; continue; }
    fetched++;
    const p = await fsqPand(r, held);
    r.pand = p?.pand ?? null; r.inside = !!p; if (p) r.meta.hostAt = p.at;
  }
  console.log(`fsq: ${fetched} adds near an open shop pand looked up by address`);
}
const count = verdicts.reduce((m, v) => (m[v.kind] = (m[v.kind] ?? 0) + 1, m), {} as Record<string, number>);
// ATP points are often geocoded (no address on Albert Heijn's): a chain store needs a chain-sized unit there.
const MIN_M2: Record<string, number> = { atp: 100 };
// An ATP record settled on its address's shop unit (meta.unit) needs no size test: the unit is the store.
const usable = (r: Rec) => r.inside && !!r.pand && (!!r.meta.unit || shopSpace(r.pand) > (MIN_M2[SOURCE] ?? 0));
// Round 7b (integrator): a name match alone moved the wrong business about 1 in 7 (Tensai Ramen / Ramen Bar). A move
// needs the source's own address to be a BAG unit inside the target pand, or (permits) the same name exactly; an ATP
// add needs the address too. Everything else keeps the OSM host and is listed.
const exactName = (a: string, b: string) => { const r = (v: string) => v.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, ''); return r(a) === r(b); };
async function addressIn(r: Rec): Promise<boolean> {
  const street = r.tags['addr:street'], nr = r.tags['addr:housenumber'];
  if (!street || !nr || !r.pand) return false;
  const vbos = await vbosNear(r.id, r.at[0], r.at[1]); if (!vbos) return false;
  const hits = matchAddress(street, nr, vbos); if (!hits.length) return false;
  const [x, y] = local(r.at[0], r.at[1]);
  const p = addressPand(hits.map(v => ({ ...v, at: local(v.at[0], v.at[1]) })), near(x, y), insideRing);
  return !!p && bagKey(p.id) === r.pand;
}
// The OSM node's own address, when it has one, must not name another place: another street, or a number more than
// ADDR_NUMBER_SLACK away (a shop over 29-33 is one place; Tensai Ramen at Reguliersdwarsstraat 49 is not the Ramen Bar
// at Geelvinckssteeg 4).
const ADDR_NUMBER_SLACK = 4;
function addrConflict(v: { source: Rec; osm: OsmRec }): boolean {
  const t = (v.osm as OsmRec & { node?: Node }).node?.tags ?? {}, a = parseHouseNumber(t['addr:housenumber']), b = parseHouseNumber(v.source.tags['addr:housenumber']);
  if (!t['addr:street'] || !a || !v.source.tags['addr:street'] || !b) return false;
  const st = (x: string) => nameTokens(x).join('');
  return st(t['addr:street']) !== st(v.source.tags['addr:street']) || Math.abs(a.nr - b.nr) > ADDR_NUMBER_SLACK;
}
const gate: Record<string, { move: (v: { source: Rec; osm: OsmRec }) => Promise<string | null>; add: (r: Rec) => Promise<string | null> }> = {
  horeca: { move: async v => addrConflict(v) ? null : exactName(v.source.name, v.osm.name) ? 'exact name' : await addressIn(v.source) ? 'BAG address' : null, add: async () => 'permit at a BAG horeca address' },
  // Lane shop-sources-20261212: the record's own address names a BAG shop unit in use (addressUnitHost above), which
  // is where it was hosted; addressIn's ±30 m VBO box and same-pand test refused geocoded points (49 of 50 moves held).
  // An add also needs a pand no OSM business is on (the census's broad cache and host test, as FSQ's gate): OSM stays
  // the base, so Etos Scheldestraat 74 does not take the row of Venetie IJs (68) on the same pand.
  atp: { move: async v => !addrConflict(v) && v.source.meta.unit ? 'BAG unit' : null, add: async r => !r.meta.unit ? null : osmBusinessOn(r) ? (r.meta.heldBy = 'an OSM business on the pand', null) : 'BAG unit' },
  overture: { move: async () => null, add: async () => null },
  fsq: { move: async () => null, add: async r => fsqGate(r) },
};
// FSQ precedence: no OSM business of any kind on the pand (the broad cache, the census's test), no other source's add
// on it, and one FSQ place per pand (the most recently refreshed; then the one hosted by its address).
const otherAdds = new Set<string>();
if (SOURCE === 'fsq' && fs.existsSync(HOSTS)) for (const a of (JSON.parse(fs.readFileSync(HOSTS, 'utf8')) as { adds: Array<{ lon: number; lat: number; source: string }> }).adds) if (a.source !== 'fsq') { const p = pandAt(a.lon, a.lat).pand; if (p) otherAdds.add(p); }
const fsqBest = new Map<string, Rec>();
async function fsqGate(r: Rec): Promise<string | null> {
  const pand = r.pand!;
  if (otherAdds.has(pand)) return null;
  if (!fsqHealthGate(r.meta.label as string, r.tags['addr:housenumber'])) return null;
  if (broadElements().some(e => Math.abs(e.x - local(r.at[0], r.at[1])[0]) < 120 && onPand(pand, e.x, e.y))) return null;
  // A health practice ranks below any other FSQ place on the pand, however recently refreshed.
  const prev = fsqBest.get(pand), key = (q: Rec) => `${isFsqHealth(q.meta.label as string) ? 0 : 1}|${q.meta.refreshed ?? ''}|${q.tags['addr:street'] ? 1 : 0}`;
  if (prev && key(prev) >= key(r)) return null;
  if (prev) why.delete(prev.id);
  fsqBest.set(pand, r);
  return r.tags['addr:street'] ? 'BAG address' : 'inside, no address';
}
function osmBusinessOn(r: Rec): boolean { const [x] = local(r.at[0], r.at[1]); return broadElements().some(e => Math.abs(e.x - x) < 120 && onPand(r.pand!, e.x, e.y)); }
const why = new Map<string, string>();
for (const v of verdicts) {
  const r = v.source as Rec; if (!usable(r)) continue;
  if (v.kind === 'move') { const g = await gate[SOURCE].move({ source: r, osm: v.osm! }); if (g) why.set(r.id, g); }
  else if (v.kind === 'add' && !osm.some(o => o.pand === r.pand)) { const g = await gate[SOURCE].add(r); if (g) why.set(r.id, g); }
}
// ATP: two chains' adds that name one pand (Etos and Zeeman both at Europaplein 24, the RAI) are not trusted: both held.
const sharedPand: string[] = [];
if (SOURCE === 'atp') {
  const byPand = new Map<string, string[]>();
  for (const v of verdicts) if (v.kind === 'add' && why.has(v.source.id)) (byPand.get(v.source.pand!) ?? byPand.set(v.source.pand!, []).get(v.source.pand!)!).push(v.source.id);
  for (const ids of byPand.values()) if (ids.length > 1) for (const id of ids) { why.delete(id); sharedPand.push(id); }
}
const moves = verdicts.filter(v => v.kind === 'move'), adds = verdicts.filter(v => v.kind === 'add');
// An add on a pand some OSM node of this kind already holds is the same place under another name (a rename, a
// second permit): it confirms the pand, not a new business.
const osmPands = new Set(osm.map(o => o.pand).filter(Boolean));
const realAdds = adds.filter(v => !osmPands.has(v.source.pand));
const report = {
  source: SOURCE, provenance, date: new Date().toISOString().slice(0, 10), matchM: MATCH_M,
  counts: { records: src.length, osm: osm.length, ...count, ...(SOURCE === 'atp' ? { addressedToUnit: src.filter(r => r.meta.unit).length, duplicatesOfOsm: atpDuplicates, addsHeldSharedPand: sharedPand.length } : {}), addsOnOsmPand: adds.length - realAdds.length, addsNew: realAdds.length, osmNotListed: unmatched.length, movesApplicable: moves.filter(v => why.has(v.source.id)).length, movesHeld: moves.filter(v => usable(v.source as Rec) && !why.has(v.source.id)).length, addsApplicable: realAdds.filter(v => why.has(v.source.id)).length },
  moves: moves.map(v => ({ applied: why.get(v.source.id) ?? null, held: why.has(v.source.id) ? undefined : !usable(v.source as Rec) ? 'not inside a shop pand' : !(v.source as Rec).meta.unit && SOURCE === 'atp' ? ((v.source as Rec).tags['addr:street'] ? 'address names no BAG shop unit' : 'no address') : addrConflict({ source: v.source as Rec, osm: v.osm! }) ? 'OSM address names another place' : 'gate', osm: v.osm!.id, osmName: v.osm!.name, name: v.source.name, from: v.osm!.pand, to: v.source.pand, inside: (v.source as Rec).inside, shopM2: v.source.pand ? shopSpace(v.source.pand) : 0, d: +dist(v.osm!.at, v.source.at).toFixed(1), meta: (v.source as Rec).meta })),
  adds: realAdds.map(v => ({ applied: why.get(v.source.id) ?? null, ...((v.source as Rec).meta.heldBy ? { held: (v.source as Rec).meta.heldBy } : {}), id: v.source.id, name: v.source.name, pand: v.source.pand, inside: (v.source as Rec).inside, shopM2: v.source.pand ? shopSpace(v.source.pand) : 0, tags: (v.source as Rec).tags, at: v.source.at, ...((v.source as Rec).meta.unit ? { unit: (v.source as Rec).meta.unit, pointAt: (v.source as Rec).meta.pointAt, pointPand: (v.source as Rec).meta.pointPand } : {}) })),
  /** ATP: every record settled on its address's BAG unit, with its verdict (the HEMA Haarlemmerplein 10 trace). */
  ...(SOURCE === 'atp' ? { addressed: verdicts.filter(v => (v.source as Rec).meta.unit).map(v => ({ id: v.source.id, name: v.source.name, unit: (v.source as Rec).meta.unit, pand: v.source.pand, pointPand: (v.source as Rec).meta.pointPand, kind: v.kind, osm: v.osm?.id ?? null, osmPand: v.osm?.pand ?? null, applied: why.get(v.source.id) ?? null })) } : {}),
  /** Listed only, never removed: a source's spider can miss a store. */
  osmNotListed: unmatched.map(o => ({ id: o.id, name: o.name, pand: o.pand, amenity: (o as typeof osm[number]).node.tags?.amenity })),
};
if (closed.length) {
  const c = compareSources(closed, osm, dist, nearOsm).verdicts.filter(v => v.osm);
  Object.assign(report.counts, { osmMatchingClosed: c.length });
  Object.assign(report, { possiblyClosed: c.map(v => ({ osm: v.osm!.id, name: v.osm!.name, overture: v.source.id, meta: (v.source as Rec).meta })) });
}
// The lists are capped in the staged report (counts stay whole); the full lists come back by re-running the script.
const CAP = 400, capped: Record<string, number> = {};
for (const k of ['moves', 'adds', 'osmNotListed', 'possiblyClosed'] as const) { const a = (report as Record<string, unknown>)[k] as unknown[] | undefined; if (a && a.length > CAP) { capped[k] = a.length; (report as Record<string, unknown>)[k] = a.slice(0, CAP); } }
if (Object.keys(capped).length) Object.assign(report, { capped: { at: CAP, lengths: capped } });
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(report));
console.log(`${SOURCE}: ${JSON.stringify(report.counts)} -> ${OUT}`);
if (process.argv.includes('--apply')) {
  const cur = fs.existsSync(HOSTS) ? JSON.parse(fs.readFileSync(HOSTS, 'utf8')) : { note: 'second-sources.ts --apply: OSM node hosts moved by a second source, and businesses OSM lacks', hosts: {}, adds: [], provenance: {} };
  for (const k of Object.keys(cur.hosts)) if (cur.hosts[k].source === SOURCE) delete cur.hosts[k];
  // An add an owner corrected by hand (`corrected`: who, when, the true address) survives a re-apply, and the source's
  // fresh row with that id does not replace it (TTH, 2026-12-12: FSQ gave the wrong street).
  cur.adds = cur.adds.filter((a: { source: string; corrected?: string }) => a.source !== SOURCE || a.corrected);
  const corrected = new Set(cur.adds.filter((a: { corrected?: string }) => a.corrected).map((a: { id: string }) => a.id));
  for (const v of moves) if (why.has(v.source.id)) cur.hosts[v.osm!.id] = { pand: v.source.pand, at: v.source.at, source: SOURCE, name: v.source.name, was: v.osm!.pand, why: why.get(v.source.id) };
  // An FSQ add carries the pand its address names and the unit's point there (build-templates.ts hosts it on that pand).
  for (const v of realAdds) if (why.has(v.source.id) && !corrected.has(v.source.id)) cur.adds.push({ id: v.source.id, lon: v.source.at[0], lat: v.source.at[1], tags: (v.source as Rec).tags, source: SOURCE, ...(SOURCE === 'fsq' ? { pand: v.source.pand, at: (v.source as Rec).meta.hostAt, refreshed: (v.source as Rec).meta.refreshed, label: (v.source as Rec).meta.label } : {}) });
  cur.provenance[SOURCE] = provenance;
  fs.writeFileSync(HOSTS, JSON.stringify(cur, null, 1));
  console.log(`applied: ${Object.values(cur.hosts).filter((h: any) => h.source === SOURCE).length} hosts, ${cur.adds.filter((a: any) => a.source === SOURCE).length} adds -> ${HOSTS}`);
}
