/**
 * P1 #7 (lane storefronts-boutique-20261219): refines the generic `boutique` category (~803 rows) into specific real
 * trades (shoeShop, bags, lingerie, kidsClothes, secondHand, jeweller, sportsShop, tailor, stationery, homeShop,
 * opticien, drugstore, etc.) following PR 440's `build-generic-refine.ts` pattern.
 *
 *   node --import tsx scripts/retail-ground/build-boutique-refine.ts            # stage data/retail-ground/boutique-refine.json, print counts
 *   node --import tsx scripts/retail-ground/build-boutique-refine.ts --publish-staged  # merge the staged file as it is
 *   node --import tsx scripts/retail-ground/build-boutique-refine.ts --publish  # (integrator) merge into shop-templates.json
 */
import fs from 'node:fs';
import { routeTags } from '../../src/canalRecall/shopCategoryTable.ts';
import { boutiqueRefineTemplate, goodsTailTemplate, tagsForOvertureCategory } from '../../src/canalRecall/shopGenericRefine.ts';
import { refinedTemplateForFsq } from '../../src/canalRecall/shopKinds2.ts';
import { LEATHER_GEAR } from '../../src/canalRecall/shopTrades.ts';
import { fsqTags } from '../../src/canalRecall/retailFsq.ts';

const PUBLISHED = 'public/data/extracts/amsterdam/shop-templates.json';
const STAGING = 'data/retail-ground/boutique-refine.json';
const CACHES = [
  '.cache/retail-ground/overpass.json',
  '.cache/retail-ground/overpass-broad-20261129.json',
  '.cache/retail-ground/overpass-extra.json',
];
const OVERTURE = '.cache/retail-ground/overture/places-2026-10-21.0.json';
const NAME_M = 40, NEAR_M = 5, MIN_CONF = 0.5;
const FSQ = fs.readdirSync('data/retail-ground').filter(f => /^fsq-places-amsterdam-\d+\.json$/.test(f)).sort().pop();

type Row = [number, number, number, string?, number?];
type Ext = { templates: string[]; buildings: Record<string, Row>; trade?: Record<string, string>; refine?: Record<string, string>; fill?: string[] };
type Place = { name: string | null; addr?: string | null; cat: string | null; confidence: number | null; status: string | null; lng: number; lat: number };
type El = { id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> };

const ext = JSON.parse(fs.readFileSync(PUBLISHED, 'utf8')) as Ext;
// --publish-staged: merge the staged file as it is (no caches needed), on rows that are still a plain boutique. The staged
// list of 2026-12-20 was never merged, so none of its 305 shops had reached the game by 12-22 (notes 78ec4674, 6bc0a2d5).
if (process.argv.includes('--publish-staged')) {
  const staged = (JSON.parse(fs.readFileSync(STAGING, 'utf8')) as { refine: Record<string, string> }).refine;
  let n = 0;
  for (const [id, t] of Object.entries(staged)) {
    const r = ext.buildings[id], drawn = ext.refine?.[id] ?? ext.trade?.[id] ?? (r && ext.templates[r[0]]);
    if (drawn !== 'boutique') continue;
    (ext.refine ??= {})[id] = t; n++;
  }
  fs.writeFileSync(PUBLISHED, JSON.stringify(ext));
  console.log(`${n} of ${Object.keys(staged).length} staged boutique refinements merged into ${PUBLISHED}`);
  process.exit(0);
}
const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '');
const metres = (lon0: number, lat0: number, lon1: number, lat1: number) => Math.hypot((lon0 - lon1) * 67800, (lat0 - lat1) * 111320);

function grid<T>(items: T[], at: (t: T) => [number, number]) {
  const g = new Map<string, T[]>();
  for (const it of items) {
    const [x, y] = at(it);
    const k = `${Math.floor(x * 1000)},${Math.floor(y * 1000)}`;
    (g.get(k) ?? g.set(k, []).get(k)!).push(it);
  }
  return (lon: number, lat: number, r: number) => {
    const out: Array<{ d: number; it: T }> = [], gx = Math.floor(lon * 1000), gy = Math.floor(lat * 1000);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      for (const it of g.get(`${gx + dx},${gy + dy}`) ?? []) {
        const [x, y] = at(it), d = metres(x, y, lon, lat);
        if (d < r) out.push({ d, it });
      }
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
    seen.add(e.id);
    pois.push({ lon, lat, tags: e.tags });
  }
}
const places = (JSON.parse(fs.readFileSync(OVERTURE, 'utf8')) as { places: Place[] }).places
  .filter(p => p.cat && (p.confidence ?? 0) >= MIN_CONF && p.status !== 'closed');

type FsqRow = [string, string, number, number, string, number[], string, string | null];
const fsqFile = FSQ ? JSON.parse(fs.readFileSync(`data/retail-ground/${FSQ}`, 'utf8')) as { labels: string[]; places: FsqRow[] } : { labels: [], places: [] };
const fsqNear = grid(fsqFile.places.filter(p => !p[7]), p => [p[3], p[2]]);
const poiNear = grid(pois, p => [p.lon, p.lat]);
const placeNear = grid(places, p => [p.lng, p.lat]);
const rowList = Object.entries(ext.buildings).map(([id, r]) => ({ id, lon: r[1], lat: r[2] }));
const rowNear = grid(rowList, r => [r.lon, r.lat]);
const claimedBy = (owner: string, t: string | null) => {
  const r = ext.buildings[owner];
  if (!r || !t) return true;
  const c = current(owner, r);
  return c === t || c === 'boutique';
};

type BagUnits = { streets: string[]; uses: string[]; units: Array<[number, number, string, string, number, number, number, number, string]> };
const bag = JSON.parse(fs.readFileSync('data/retail-ground/bag-units.json', 'utf8')) as BagUnits;
const addrKey = (street: string, num: number | string) => `${fold(street)}|${String(num).replace(/^0+/, '')}`;
const pandAddrs = new Map<string, Set<string>>();
for (const u of bag.units) {
  const id = `NL.IMBAG.Pand.${u[8]}`;
  (pandAddrs.get(id) ?? pandAddrs.set(id, new Set()).get(id)!).add(addrKey(bag.streets[u[0]], u[1]));
}
function parseAddr(addr: string | null | undefined): string | null {
  const part = (addr ?? '').split(',').map(x => x.trim()).find(x => /\d/.test(x)) ?? '';
  const m = /^(.*?[a-zA-Z.'\u00C0-\u024F])\s+(\d+)/.exec(part);
  return m ? addrKey(m[1], m[2]) : null;
}

const current = (id: string, r: Row) => ext.refine?.[id] ?? ext.trade?.[id] ?? ext.templates[r[0]];

/**
 * Only refine `boutique` rows into genuine retail-shop trades (never upstairs offices, hotels, or restaurants/cafés
 * that happen to share a pand or sit nearby).
 */
const BOUTIQUE_RETAIL_TARGETS = new Set([
  'shoeShop', 'secondHand', 'lingerie', 'bags', 'kidsClothes', 'sportsShop', 'tailor',
  'jeweller', 'stationery', 'opticien', 'homeShop', 'furnishing', 'drugstore', 'souvenir',
  'locksmith', 'gallery', 'smartshop', 'recordShop', 'books', 'toyShop', 'laundry',
]);

/** Refine tags past `boutique` into a concrete retail trade template, or null to keep `boutique`. */
function refinedFromTags(tags: Record<string, string>): string | null {
  const b = boutiqueRefineTemplate(tags);
  if (b && b !== 'boutique' && BOUTIQUE_RETAIL_TARGETS.has(b)) return b;
  const r = routeTags(tags, { trades: true, kinds2: true }).template;
  if (r && r !== 'boutique' && BOUTIQUE_RETAIL_TARGETS.has(r)) return r;
  if (tags.shop === 'clothes' || tags.shop === 'boutique') return null;
  const g = goodsTailTemplate(tags);
  if (g && g !== 'boutique' && BOUTIQUE_RETAIL_TARGETS.has(g)) return g;
  return null;
}

function refinedFromFsq(name: string, labels: string[]): string | null {
  if (LEATHER_GEAR.test(name.trim().toLowerCase())) return null;
  const rf = refinedTemplateForFsq(name, labels);
  if (rf && BOUTIQUE_RETAIL_TARGETS.has(rf)) return rf;
  if (labels.some(l => /> Leather Goods Store$/.test(l))) return 'bags';
  if (labels.some(l => /> Vintage and Thrift Store$/.test(l))) return 'secondHand';
  if (labels.some(l => /> Gift Store$/.test(l))) return 'stationery';
  if (labels.some(l => /> Sunglasses Store$/.test(l))) return 'opticien';
  if (labels.some(l => /> Jewelry Store$/.test(l))) return 'jeweller';
  if (labels.some(l => /> (Sporting Goods Retail|Outdoor Supply Store)$/.test(l))) return 'sportsShop';
  if (labels.some(l => /> Tailor$/.test(l))) return 'tailor';
  if (labels.some(l => /> Shoe Repair Service$/.test(l))) return 'locksmith';
  const tags = fsqTags(name, labels);
  if (tags) return refinedFromTags(tags);
  const b = boutiqueRefineTemplate({ name });
  return b && BOUTIQUE_RETAIL_TARGETS.has(b) ? b : null;
}

const refine: Record<string, string> = {};
const from: Record<string, string> = {};
const bySource: Record<string, number> = {};
let boutiqueBefore = 0;

function overtureTagsForBoutique(cat: string, name: string): Record<string, string> | null {
  // Overture groups gift/concept stores with florists under `flowers_and_gifts_store`; only treat as florist if the name says flowers.
  if (cat.toLowerCase() === 'flowers_and_gifts_store' && !/\b(bloem|flower|florist|flora|plant|tuin)\b/i.test(name)) {
    return { shop: 'gift', name };
  }
  return tagsForOvertureCategory(cat, name);
}

const sameName = (fw: string, fn: string) => !!fn && (fn === fw || (fw.length >= 6 && fn.length >= 4 && (fn.startsWith(fw) || fw.startsWith(fn))));
const looseName = (fw: string, fn: string) => !!fn && (fn === fw || (fw.length >= 5 && fn.length >= 4 && (fn.startsWith(fw) || fn.includes(fw))));

for (const [id, r] of Object.entries(ext.buildings)) {
  if (current(id, r) !== 'boutique') continue;
  boutiqueBefore++;
  // Keep explicit leather-gear overrides (Mister B, ROB) on `boutique` so they take the `leather` room.
  if (ext.trade?.[id] === 'boutique') continue;
  const word = r[3] && !r[3].startsWith('@') ? r[3] : '';
  if (word && LEATHER_GEAR.test(word.trim().toLowerCase())) continue;

  let t: string | null = null;
  let why = '';

  if (word) {
    const fw = fold(word);
    // 1. Exact/near OSM POI by name (never match an unnamed OSM node).
    const osm = poiNear(r[1], r[2], NAME_M).find(h => sameName(fw, fold(h.it.tags.name ?? h.it.tags.brand ?? '')));
    if (osm) {
      t = refinedFromTags(osm.it.tags);
      if (t) why = `osm ${Object.entries(osm.it.tags).filter(([k]) => /^(shop|clothes|second_hand|amenity|craft|office)$/.test(k)).map(([k, v]) => `${k}=${v}`).join(' ')}`;
    }
    // 2. Overture place by name.
    if (!t) {
      const ov = placeNear(r[1], r[2], NAME_M).find(h => looseName(fw, fold(h.it.name ?? '')));
      const tags = ov && overtureTagsForBoutique(ov.it.cat!, ov.it.name ?? '');
      if (tags) {
        t = refinedFromTags(tags);
        if (t) why = `overture ${ov.it.cat} "${ov.it.name}" (name)`;
      }
    }
    // 3. Foursquare place by name.
    if (!t) {
      const fq = fsqNear(r[1], r[2], NAME_M).find(h => looseName(fw, fold(h.it[1])));
      if (fq) {
        const labels = fq.it[5].map(i => fsqFile.labels[i]);
        t = refinedFromFsq(fq.it[1], labels);
        if (t) why = `fsq "${fq.it[1]}" (${labels[0]}) (name)`;
      }
    }
    // 4. Sign word directly.
    if (!t) {
      t = boutiqueRefineTemplate({ name: word });
      if (t) why = 'name';
    }
  } else {
    // Unnamed boutique rows: only use a POI/place whose own nearest row is this pand (never steal a neighbour's trade).
    const mine = pandAddrs.get(id);
    if (mine?.size) {
      const ov = placeNear(r[1], r[2], 60).find(h => {
        const k = parseAddr(h.it.addr);
        const tg = k && mine.has(k) ? overtureTagsForBoutique(h.it.cat!, h.it.name ?? '') : null;
        return !!tg && !!refinedFromTags(tg);
      });
      if (ov) {
        t = refinedFromTags(overtureTagsForBoutique(ov.it.cat!, ov.it.name ?? '')!);
        if (t) why = `overture ${ov.it.cat} "${ov.it.name}" at ${ov.it.addr} (address)`;
      }
      if (!t) {
        const fq = fsqNear(r[1], r[2], 60).find(h => {
          const k = parseAddr(h.it[4]);
          return !!k && mine.has(k) && !!refinedFromFsq(h.it[1], h.it[5].map(i => fsqFile.labels[i]));
        });
        if (fq) {
          const labels = fq.it[5].map(i => fsqFile.labels[i]);
          t = refinedFromFsq(fq.it[1], labels);
          if (t) why = `fsq "${fq.it[1]}" at ${fq.it[4]} (address)`;
        }
      }
    }
    if (!t) {
      for (const h of poiNear(r[1], r[2], NEAR_M)) {
        if (!h.it.tags.shop && !h.it.tags.amenity && !h.it.tags.craft) continue;
        const cand = refinedFromTags(h.it.tags);
        const owner = rowNear(h.it.lon, h.it.lat, h.d + 0.01)[0];
        if (owner && owner.it.id !== id && claimedBy(owner.it.id, cand)) continue;
        if (cand) { t = cand; why = `osm ${h.it.tags.shop ?? h.it.tags.amenity ?? h.it.tags.craft} "${h.it.tags.name ?? ''}" ${h.d.toFixed(1)} m`; break; }
      }
    }
    if (!t) {
      for (const h of placeNear(r[1], r[2], NEAR_M)) {
        const tg = overtureTagsForBoutique(h.it.cat!, h.it.name ?? '');
        if (!tg) continue;
        const cand = refinedFromTags(tg);
        const owner = rowNear(h.it.lng, h.it.lat, h.d + 0.01)[0];
        if (owner && owner.it.id !== id && claimedBy(owner.it.id, cand)) continue;
        if (cand) { t = cand; why = `overture ${h.it.cat} "${h.it.name}" ${h.d.toFixed(1)} m`; break; }
      }
    }
    if (!t) {
      for (const h of fsqNear(r[1], r[2], NEAR_M)) {
        const labels = h.it[5].map(i => fsqFile.labels[i]);
        const cand = refinedFromFsq(h.it[1], labels);
        const owner = rowNear(h.it[3], h.it[2], h.d + 0.01)[0];
        if (owner && owner.it.id !== id && claimedBy(owner.it.id, cand)) continue;
        if (cand) { t = cand; why = `fsq "${h.it[1]}" (${labels[0]}) ${h.d.toFixed(1)} m`; break; }
      }
    }
  }

  if (!t || t === 'boutique' || !BOUTIQUE_RETAIL_TARGETS.has(t)) continue;
  refine[id] = t;
  from[id] = `boutique -> ${t} (${word || '-'}; ${why})`;
  const src = why.split(' ')[0];
  bySource[src] = (bySource[src] ?? 0) + 1;
}

const moved: Record<string, number> = {};
for (const t of Object.values(refine)) moved[t] = (moved[t] ?? 0) + 1;
const ranked = (m: Record<string, number>) => Object.fromEntries(Object.entries(m).sort((a, b) => b[1] - a[1]));
const refinedCount = Object.keys(refine).length;
const boutiqueAfter = boutiqueBefore - refinedCount;

fs.mkdirSync('data/retail-ground', { recursive: true });
fs.writeFileSync(STAGING, JSON.stringify({
  source: '© OpenStreetMap contributors (ODbL), cached Overpass answers; Overture Maps Places 2026-10-21.0 (CDLA-Permissive-2.0); FSQ OS Places; src/canalRecall/shopGenericRefine.ts',
  counts: { boutiqueBefore, boutiqueAfter, refined: refinedCount, bySource, moved: ranked(moved) },
  refine,
  from,
}, null, 1) + '\n');

console.log(`boutique rows: ${boutiqueBefore} -> ${boutiqueAfter} (refined ${refinedCount})`, bySource);
console.log('now drawn as:', ranked(moved));

if (process.argv.includes('--publish')) {
  ext.refine = { ...(ext.refine ?? {}), ...refine };
  fs.writeFileSync(PUBLISHED, JSON.stringify(ext));
  console.log(`merged ${refinedCount} boutique refine entries into ${PUBLISHED}`);
}
