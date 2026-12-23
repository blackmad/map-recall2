/**
 * Job A (branch mistral/shop-tenants, run 2026-12-23): who is in each shop unit today, on six streets
 * (Haarlemmerdijk, Haarlemmerstraat, Kinkerstraat, Jan Evertsenstraat, Ferdinand Bolstraat, Utrechtsestraat).
 *
 *   node --import tsx scripts/retail-ground/extract-shop-tenants.ts [--overlay=docs/extraction/shop-tenants-web-overlay.json]
 *
 * Units: data/retail-ground/bag-units.json (BAG verblijfsobjecten in use, non-housing), filtered to the six streets,
 * to a shop-ish BAG use (/winkel|bijeenkomst|kantoor|gezondheid|overige|sport|logies/, the same filter
 * scripts/retail-ground/build-unit-tenants.ts uses) and to the ground floor (parseGroundAddress says not upper).
 *
 * our_name: the name the ride draws today, from the PUBLISHED extract public/data/extracts/amsterdam/shop-templates.json
 * (which has src/canalRecall/shopNoteFixes.ts applied — verified by shopNoteFixes.test.ts). A unit takes the word of
 * the nearest drawn span of its pand (ext.units[pand], point-to-segment < 25 m), else the pand's whole-row word
 * (ext.buildings[pand]), else "" (no tenant name drawn). Note fixes that touch these streets are recorded in `note`
 * and never disputed: the published extract already carries them.
 *
 * Evidence (each record keeps url, date, says), attached by ground address (parseGroundAddress; a letter both state
 * must agree, else the number's only unit):
 *   osm       fresh Overpass 2026-12-23 (out meta; .cache/retail-ground/overpass-shoptenants*-20261223.json,
 *             overpass-st-{shop,amenity,craft,office,healthcare}-20261223.json), date = the element's last edit.
 *             Cached Overpass answers (.cache/retail-ground/overpass*.json, 2026-11-14/29) fill gaps, dated from
 *             .cache/retail-ground/osm-meta.json. Name-only POIs (no addr tags) within 10 m are noted, never evidence.
 *   fsq       FSQ OS Places 2026-11-17 (Apache-2.0), open + closed files, date = date_refreshed / date_closed.
 *   overture  Overture Maps places 2026-10-21.0 (CDLA-Permissive-2.0), undated per place.
 *   municipal Gemeente Amsterdam: horeca licences 2026-11-28 (term begin/end) + gemeenteblad 2026-12-20 (row date).
 *   panorama  data/retail-ground/sign-reads.json: Opus reads of the city's own panoramas (data.amsterdam.nl, CC BY 4.0),
 *             date = the photo date; v=match confirms the drawn name, v=other names a rival, v=vacant says vacant.
 *   web       optional overlay file (--overlay), added after the targeted web checks; date = retrieval date.
 *
 * Fusion: names cluster by looseSameName (src/canalRecall/retailStaleness.ts). A group's weight is the best member
 * weight (dated evidence: 1 within a year, sliding to 0.15 at five years; undated: osm 0.4, overture 0.5, else 0.3;
 * closed: 0) + 0.1 per extra independent family, capped at 1 — the same curve as src/canalRecall/unitTenants.ts.
 * status: same / changed (rival weight >= 0.7) / vacant / closed / unknown. confidence: high = two independent
 * families agree; medium = one good dated source, or the newest dated side of a disagreement (capped, per the job);
 * low = anything weaker. Two records of one family (licence + gemeenteblad, both Gemeente Amsterdam) count once.
 *
 * Output: docs/extraction/shop-tenants.jsonl, one line per unit, streets in the job's order.
 */
import fs from 'node:fs';
import { parseGroundAddress, looseSameName } from '../../src/canalRecall/retailStaleness.ts';
import { tradeKey } from '../../src/canalRecall/shopCategoryTable.ts';
import { NOTE_FIXES } from '../../src/canalRecall/shopNoteFixes.ts';
import { RETAIL_CHAINS, chainForTags, unitChainKey } from '../../src/canalRecall/retailChains.ts';
import { CHAIN_TEMPLATES, templateForTags } from '../../src/canalRecall/retailTemplates.ts';

/** Display name of a chain template (retailTemplates.ts CHAIN_TEMPLATES); the game draws the brand front, no word. */
const CHAIN_DISPLAY: Record<string, string> = {
  ah: 'Albert Heijn', jumbo: 'Jumbo', dirk: 'Dirk', etos: 'Etos', hema: 'HEMA', action: 'Action', febo: 'FEBO',
  stach: 'Stach', sla: 'SLA', bruna: 'Bruna', bestseller: 'Bestseller', duck: 'Duck Store',
  moneyTransfer: 'Western Union', gallgall: 'Gall & Gall', mcdonalds: "McDonald's", kruidvat: 'Kruidvat',
};
/** The chain identity a business name points to: a RETAIL_CHAINS key, or 'T:<template>' for a chain template. */
function chainOfName(name: string): string | null {
  const k = chainForTags({ name });
  if (k) return k;
  const t = templateForTags({ name });
  return t && (CHAIN_TEMPLATES as readonly string[]).includes(t) ? `T:${t}` : null;
}

const TODAY = '2026-12-23';
const STREETS = ['Haarlemmerdijk', 'Haarlemmerstraat', 'Kinkerstraat', 'Jan Evertsenstraat', 'Ferdinand Bolstraat', 'Utrechtsestraat'];
const SHOP_USE = /winkel|bijeenkomst|kantoor|gezondheid|overige|sport|logies/;
const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const read = <T,>(f: string): T => JSON.parse(fs.readFileSync(f, 'utf8')) as T;

type Unit = {
  street: string; nr: number; letter: string; toev: string; address: string;
  use: string; m2: number; lng: number; lat: number; pand16: string; pands: string[]; key: string;
};
type Evidence = {
  family: 'osm' | 'fsq' | 'overture' | 'municipal' | 'panorama' | 'web';
  name: string; seen?: string; closed?: boolean; vacant?: boolean; noShop?: boolean;
  category?: string; hours?: string; chain?: string; url: string; says: string; weight?: number;
};

// ---------------------------------------------------------------- units
const bag = read<{ streets: string[]; uses: string[]; units: Array<[number, number, string, string, number, number, number, number, string]> }>('data/retail-ground/bag-units.json');
const units: Unit[] = [];
for (const [si, nr, letter, toev, use, m2, lng, lat, pand16] of bag.units) {
  const street = bag.streets[si];
  if (!STREETS.includes(street)) continue;
  if (!SHOP_USE.test(bag.uses[use] ?? '')) continue;
  if (/^\d/.test(toev ?? '')) continue; // an upper-floor unit (toevoeging 1, 2, ...), as build-unit-tenants.ts skips
  const hn = `${nr}${letter ?? ''}${toev ?? ''}`;
  const a = parseGroundAddress(street, hn);
  if (!a || a.upper) continue; // upper floor
  units.push({
    street, nr, letter: letter ?? '', toev: toev ?? '', address: `${street} ${hn}`,
    use: bag.uses[use], m2, lng, lat, pand16,
    // A unit can span several panden: bag-units joins their ids with commas. Keep every id, compare in full.
    pands: String(pand16).split(',').map(p => `NL.IMBAG.Pand.${p}`),
    key: `${a.street}|${a.nr}|${a.letter}`,
  });
}
const byKey = new Map<string, Unit[]>();
for (const u of units) { const l = byKey.get(u.key) ?? []; l.push(u); byKey.set(u.key, l); }
const byNr = new Map<string, Unit[]>();
for (const u of units) { const k = `${u.key.split('|')[0]}|${u.nr}|`; const l = byNr.get(k) ?? []; l.push(u); byNr.set(k, l); }

/** Attach one address-string source to a unit (exact key, else the number's letterless/only unit). */
function attach(addr: string | null | undefined, ev: Evidence): Unit | null {
  if (!addr) return null;
  const a = parseGroundAddress(addr);
  if (!a || a.upper || !ev.name) return null;
  const exact = (byKey.get(`${a.street}|${a.nr}|${a.letter}`) ?? [])[0];
  const u = exact ?? (!a.letter ? ((l: Unit[] | undefined) => l?.find(x => !x.letter && !x.toev) ?? (l?.length === 1 ? l[0] : undefined))(byNr.get(`${a.street}|${a.nr}|`)) : undefined);
  if (!u) return null;
  (u as Unit & { ev?: Evidence[] }).ev = [...((u as Unit & { ev?: Evidence[] }).ev ?? []), ev];
  return u;
}
const evOf = (u: Unit): Evidence[] => (u as Unit & { ev?: Evidence[] }).ev ?? [];

// ------------------------------------------------------- our_name (published extract)
type Span = [number, number, number, number, number, string?];
const ext = read<{
  templates: string[];
  buildings: Record<string, [number, number, number, string?, number?]>;
  units: Record<string, Span[]>;
  quiet?: string[];
}>('public/data/extracts/amsterdam/shop-templates.json');
const quiet = new Set(ext.quiet ?? []);

/** What the ride draws on a unit: the display name, the chain identity, the raw extract word. */
type Drawn = { display: string; chain: string | null; word: string; template: string; how: string };
function drawnOf(template: string, word: string | undefined, how: string): Drawn {
  const w = (word ?? '').trim();
  if (w.startsWith('@')) {
    const key = w.slice(1);
    const c = RETAIL_CHAINS[key];
    return { display: c?.name ?? w, chain: c ? key : null, word: w, template, how };
  }
  if (w) {
    const key = unitChainKey(template, w);
    return { display: w, chain: key, word: w, template, how };
  }
  if ((CHAIN_TEMPLATES as readonly string[]).includes(template)) {
    return { display: CHAIN_DISPLAY[template] ?? template, chain: `T:${template}`, word: '', template, how };
  }
  return { display: '', chain: null, word: '', template, how };
}

/** Point-to-segment distance in metres (equirectangular approximation, Amsterdam lat). */
function segDist(lng: number, lat: number, s: Span): number {
  const kx = 111320 * Math.cos((lat * Math.PI) / 180), ky = 110540;
  const ax = s[1] * kx, ay = s[2] * ky, bx = s[3] * kx, by = s[4] * ky, px = lng * kx, py = lat * ky;
  const dx = bx - ax, dy = by - ay;
  const t = dx * dx + dy * dy === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

const ourName = new Map<string, Drawn>();
for (const u of units) {
  // Prefer a span match on any of the unit's panden, else the first pand row.
  let spanBest: { s: Span; d: number } | null = null;
  let rowBest: Drawn | null = null;
  for (const pand of u.pands) {
    const spans = ext.units[pand];
    if (spans?.length) {
      for (const s of spans) { const d = segDist(u.lng, u.lat, s); if (!spanBest || d < spanBest.d) spanBest = { s, d }; }
    }
    const b = ext.buildings[pand];
    if (b && !rowBest) rowBest = drawnOf(ext.templates[b[0]] ?? '', b[3], 'pand row');
  }
  if (spanBest && spanBest.d < 25) {
    ourName.set(u.address, drawnOf(ext.templates[spanBest.s[0]] ?? '', spanBest.s[5], `span ${spanBest.d.toFixed(1)} m`));
    continue;
  }
  if (rowBest) { ourName.set(u.address, rowBest); continue; }
  ourName.set(u.address, { display: '', chain: null, word: '', template: '', how: u.pands.some(p => quiet.has(p)) ? 'quiet pand' : 'no row' });
}

// ------------------------------------------------------- note fixes on these streets
const fixes = NOTE_FIXES.filter(f => STREETS.some(s => f.place.includes(s)) || units.some(u => u.pands.includes(f.pand)));
const fixByPand = new Map<string, typeof NOTE_FIXES[number]>();
for (const f of fixes) fixByPand.set(f.pand, f);

// ------------------------------------------------------- evidence: OSM (fresh + cached)
type OsmEl = { type: string; id: number; lat?: number; lon?: number; timestamp?: string; tags?: Record<string, string> };
const freshFiles = [
  '.cache/retail-ground/overpass-shoptenants-20261223.json',
  ...['shop', 'amenity', 'craft', 'office', 'healthcare'].map(t => `.cache/retail-ground/overpass-st-${t}-20261223.json`),
];
const seenIds = new Set<string>();
const nearby: Array<{ el: OsmEl; unit: Unit; d: number }> = [];
let osmFresh = 0, osmCached = 0;

function osmEvidence(el: OsmEl, dated: boolean, cacheNote: string): Evidence | null {
  const t = el.tags ?? {};
  if (!t.name) return null;
  const key = tradeKey(t);
  const vacant = t.shop === 'vacant' || !!t['disused:shop'];
  if (!key && !vacant) return null;
  const id = `${el.type}/${el.id}`;
  const seen = dated && el.timestamp ? el.timestamp.slice(0, 10) : undefined;
  const tmpl = templateForTags(t);
  const chain = chainForTags(t) ?? (tmpl && (CHAIN_TEMPLATES as readonly string[]).includes(tmpl) ? `T:${tmpl}` : undefined);
  return {
    family: 'osm', name: t.name, ...(seen ? { seen } : {}), ...(vacant ? { vacant: true } : {}),
    ...(key ? { category: key } : {}), ...(t.opening_hours ? { hours: t.opening_hours } : {}), ...(chain ? { chain } : {}),
    url: `https://www.openstreetmap.org/${id}`,
    says: `OSM ${id} names "${t.name}"${t['addr:street'] ? ` at ${t['addr:street']} ${t['addr:housenumber'] ?? ''}`.trim() : ' (no address tags)'}${key ? ` (${key})` : ''}${seen ? `, last edit ${seen}` : ''}${cacheNote}`,
  };
}

for (const f of freshFiles) {
  if (!fs.existsSync(f)) continue;
  for (const el of read<{ elements: OsmEl[] }>(f).elements ?? []) {
    const id = `${el.type}/${el.id}`;
    if (seenIds.has(id)) continue;
    seenIds.add(id);
    const t = el.tags ?? {};
    if (!t.name) continue;
    const ev = osmEvidence(el, true, '');
    if (t['addr:street'] && t['addr:housenumber']) {
      if (ev && attach(`${t['addr:street']} ${t['addr:housenumber']}`, ev)) osmFresh++;
    } else if (ev && el.lat != null && el.lon != null) {
      // No address tags: note only, never evidence. Within 10 m of a unit?
      for (const u of units) {
        const d = Math.hypot((u.lng - el.lon!) * 111320 * Math.cos((u.lat * Math.PI) / 180), (u.lat - el.lat!) * 110540);
        if (d < 10) { nearby.push({ el, unit: u, d }); break; }
      }
    }
  }
}
// Cached Overpass answers fill what the fresh queries missed (dated from osm-meta.json).
const osmMeta = read<Record<string, [string, number]>>('.cache/retail-ground/osm-meta.json');
for (const [f, cacheDate] of [['.cache/retail-ground/overpass.json', '2026-11-14'], ['.cache/retail-ground/overpass-broad-20261129.json', '2026-11-29'], ['.cache/retail-ground/overpass-extra.json', '2026-11-14']] as const) {
  if (!fs.existsSync(f)) continue;
  for (const el of read<{ elements: OsmEl[] }>(f).elements ?? []) {
    const id = `${el.type}/${el.id}`;
    if (seenIds.has(id)) continue;
    seenIds.add(id);
    const t = el.tags ?? {};
    if (!t.name || !t['addr:street'] || !t['addr:housenumber']) continue;
    const meta = osmMeta[id];
    const ev = osmEvidence({ ...el, timestamp: meta ? `${meta[0]}T00:00:00Z` : undefined }, !!meta, ` (cached Overpass ${cacheDate})`);
    if (ev && attach(`${t['addr:street']} ${t['addr:housenumber']}`, ev)) osmCached++;
  }
}

// ------------------------------------------------------- evidence: FSQ open + closed
for (const [file, closedFile] of [['fsq-places-amsterdam-20261117.json', false], ['fsq-closed-amsterdam-20261117.json', true]] as const) {
  const j = read<{ labels: string[]; places: Array<[string, string, number, number, string | null, number[], string | null, string | null]> }>(`data/retail-ground/${file}`);
  for (const p of j.places) {
    if (!p[4] || !p[1]) continue;
    const ev: Evidence = {
      family: 'fsq', name: p[1], ...(p[6] ? { seen: p[6] } : {}), ...(closedFile || p[7] ? { closed: true } : {}),
      category: j.labels[p[5]?.[0]] ?? undefined,
      url: `data/retail-ground/${file}`,
      says: `FSQ OS Places 2026-11-17 lists "${p[1]}" at ${p[4]}${p[6] ? `, refreshed ${p[6]}` : ''}${closedFile || p[7] ? `, closed ${p[7] ?? 'in closed file'}` : ''}`,
    };
    attach(p[4], ev);
  }
}

// ------------------------------------------------------- evidence: Overture
const ovFile = fs.readdirSync('.cache/retail-ground/overture').filter(f => /^places-.*\.json$/.test(f)).sort().pop()!;
// Overture "places" include infrastructure (bridges, parks): only a business category is tenant evidence.
const NOT_A_BUSINESS = /bridge|park|road|street|square|plein|brug|tuin|garden|cemetery|begraafplaats|station|halt|path|cycle|water|canal|gracht|lock|sluice|playground|speeltuin|monument|standbeeld|artwork|public_art|parking|garage|bridge/i;
for (const p of read<{ places: Array<{ name: string; cat: string | null; basic?: string | null; status: string | null; addr: string | null }> }>(`.cache/retail-ground/overture/${ovFile}`).places) {
  if (!p.addr || !p.name) continue;
  if (NOT_A_BUSINESS.test(`${p.cat ?? ''} ${p.basic ?? ''}`)) continue;
  const addr = p.addr.replace(/^.*,\s*(?=[^,]*\d)/, '');
  attach(addr, {
    family: 'overture', name: p.name, ...(p.status === 'closed' ? { closed: true } : {}), ...(p.cat ? { category: p.cat } : {}),
    url: `.cache/retail-ground/overture/${ovFile}`,
    says: `Overture places 2026-10-21 lists "${p.name}" at ${addr}${p.status === 'closed' ? ', status closed' : ''}`,
  });
}

// ------------------------------------------------------- evidence: municipal (horeca licence + gemeenteblad)
type Licence = { name: string; address: string; category: string; spec: string; status: string; begin: string | null; end: string | null };
const hor = read<{ rows: Licence[] }>('data/retail-ground/horeca-licences-20261128.json');
for (const l of hor.rows ?? []) {
  const live = l.status === 'Verleend' && (!l.end || l.end >= TODAY);
  attach(l.address, {
    family: 'municipal', name: (l.name ?? '').split('\n')[0], ...(live ? { seen: TODAY } : l.begin ? { seen: l.begin } : {}),
    ...(l.end && l.end < TODAY ? { closed: true } : {}), category: l.spec || l.category,
    url: 'data/retail-ground/horeca-licences-20261128.json',
    says: `horeca licence ${l.status} (${l.spec || l.category}) for "${(l.name ?? '').split('\n')[0]}" at ${l.address}${l.begin ? `, term ${l.begin}..${l.end ?? 'open'}` : ''}`,
  });
}
type GmbRow = { date: string; kind: string; status: string; name: string; rawName?: string; address: string; soortInrichting?: string };
const gmb = read<{ rows: GmbRow[] }>('data/retail-ground/gemeenteblad-horeca-20261220.json');
for (const r of gmb.rows ?? []) {
  attach(r.address, {
    family: 'municipal', name: r.rawName ?? r.name, seen: r.date, category: r.soortInrichting,
    url: 'data/retail-ground/gemeenteblad-horeca-20261220.json',
    says: `gemeenteblad ${r.date} ${r.kind} ${r.status}: "${r.rawName ?? r.name}" at ${r.address}${r.soortInrichting ? ` (${r.soortInrichting})` : ''}`,
  });
}

// ------------------------------------------------------- evidence: panorama sign reads (per pand)
const signReads = read<{ reads: Record<string, { pano: string; date: string; v: string; name?: string; conf?: number; tag?: string }> }>('data/retail-ground/sign-reads.json');
for (const u of units) {
  const r = u.pand16.split(',').map(p => signReads.reads[p]).find(Boolean);
  if (!r) continue;
  const base = { url: 'data/retail-ground/sign-reads.json', };
  if (r.v === 'match' && r.name) attach(u.address, { family: 'panorama', name: r.name, seen: r.date, ...base, says: `panorama ${r.pano} (${r.date}) reads the sign "${r.name}" (v=match, conf ${r.conf ?? '?'})` });
  else if (r.v === 'other' && r.name) attach(u.address, { family: 'panorama', name: r.name, seen: r.date, ...base, says: `panorama ${r.pano} (${r.date}) reads a different sign "${r.name}" (v=other${r.tag ? `, ${r.tag}` : ''})` });
  else if (r.v === 'vacant') attach(u.address, { family: 'panorama', name: '', seen: r.date, vacant: true, ...base, says: `panorama ${r.pano} (${r.date}) reads the front as vacant (v=vacant)` });
  else if (r.v === 'noShop') attach(u.address, { family: 'panorama', name: '', seen: r.date, noShop: true, ...base, says: `panorama ${r.pano} (${r.date}) reads no shop front (v=noShop)` });
  // unreadable / occluded: no evidence either way.
}

// ------------------------------------------------------- fusion
const yearWeight = (seen: string): number => {
  const years = (Date.parse(TODAY) - Date.parse(seen)) / (365.25 * 864e5);
  return years <= 1 ? 1 : years >= 5 ? 0.15 : 1 - (years - 1) * 0.2125;
};
const weightOf = (e: Evidence): number => {
  if (e.closed) return 0;
  if (e.seen) return yearWeight(e.seen);
  return e.family === 'osm' ? 0.4 : e.family === 'overture' ? 0.5 : 0.3;
};
/** Source names carry artefacts (Overture's "Name | City | Category", FSQ's "®"): cut them for display and grouping. */
const cleanName = (n: string): string => n.split(' | ')[0].replace(/®/g, '').trim();
/** looseSameName counts a shared distinctive word; a shared TRADE word alone (coffeeshop, not in the project's TRADE
 *  set) must not merge two businesses ("Hunter's Coffeeshop" vs "Coffeeshop Sevilla"). */
const EXTRA_TRADE = /\b(coffeeshop|coffee shop|smartshop|headshop|smokehouse|growshop)\b/gi;
const stripTrade = (s: string) => s.replace(EXTRA_TRADE, ' ').replace(/\s+/g, ' ').trim();
function sameBiz(a: string, b: string): boolean {
  if (!looseSameName(a, b)) return false;
  const sa = stripTrade(a), sb = stripTrade(b);
  if (sa === a && sb === b) return true;
  // The match must survive without the trade word on at least one side.
  return looseSameName(sa, sb) || looseSameName(a, sb) || looseSameName(sa, b);
}
type Group = { name: string; evs: Evidence[]; families: Set<string>; weight: number; lastSeen?: string; closed: boolean; chain: string | null };
function groupsOf(evs: Evidence[]): Group[] {
  const groups: Evidence[][] = [];
  for (const e of evs) {
    if (!e.name) continue;
    const g = groups.find(x => x.some(o => sameBiz(cleanName(o.name), cleanName(e.name)) || (!!e.chain && !!o.chain && e.chain === o.chain)));
    if (g) g.push(e); else groups.push([e]);
  }
  return groups.map(g => {
    const fams = new Set(g.map(e => e.family));
    const w = Math.max(...g.map(weightOf));
    // Recency and closure follow the newest DATED record: a closed record dated later than the open ones retires the name.
    const dated = g.filter(e => e.seen).sort((a, b) => (a.seen! < b.seen! ? -1 : 1));
    const newest = dated[dated.length - 1];
    const openSeen = g.filter(e => !e.closed && e.seen).map(e => e.seen!).sort().pop();
    const chain = g.map(e => e.chain ?? chainOfName(e.name)).find((c): c is string => !!c) ?? null;
    return {
      name: cleanName(g.map(e => e.name).sort((a, b) => b.length - a.length)[0]), evs: g, families: fams,
      weight: Math.min(1, w + 0.1 * (fams.size - 1)),
      ...(openSeen ? { lastSeen: openSeen } : {}),
      closed: g.every(e => e.closed) || !!newest?.closed,
      chain,
    };
  }).sort((a, b) => b.weight - a.weight || b.families.size - a.families.size);
}

const tradeOf = (g: Group | undefined): string => {
  if (!g) return '';
  const osm = g.evs.find(e => e.family === 'osm' && e.category);
  if (osm?.category) return osm.category.replace(/^[a-z]+=/, '');
  const fsq = g.evs.find(e => e.family === 'fsq' && e.category);
  if (fsq?.category) return fsq.category.split('>').pop()!.trim().toLowerCase();
  const mun = g.evs.find(e => e.family === 'municipal' && e.category);
  if (mun?.category) return mun.category.toLowerCase();
  return '';
};

type Line = {
  address: string; building_id: string; our_name: string; current_name: string;
  status: 'same' | 'changed' | 'vacant' | 'closed' | 'unknown';
  trade: string; hours: string; sources: Array<{ url: string; date: string; says: string }>;
  confidence: 'high' | 'medium' | 'low'; note: string;
};

const lines: Line[] = [];
const stats = { units: units.length, withEvidence: 0, spanMatch: 0, pandRow: 0, noRow: 0, nearbyNoted: 0 };
for (const u of units) {
  const our = ourName.get(u.address)!;
  if (our.how.startsWith('span')) stats.spanMatch++; else if (our.how === 'pand row') stats.pandRow++; else stats.noRow++;
  const evs = evOf(u);
  if (evs.length) stats.withEvidence++;
  const groups = groupsOf(evs);
  const open = groups.filter(g => !g.closed);
  const top = open[0];
  const vacantEv = evs.filter(e => e.vacant && weightOf(e) >= 0.5);
  const closedGroups = groups.filter(g => g.closed);
  const fix = u.pands.map(p => fixByPand.get(p)).find(Boolean);
  const notes: string[] = [];
  if (fix) notes.push(`PINNED by note fix ${fix.note} ("${fix.place}"): the published extract carries this correction; not disputed.`);
  if (u.pands.some(p => quiet.has(p))) notes.push("pand is in the extract's quiet list (drawn without a tenant name).");
  if (our.word && our.display !== our.word) notes.push(`extract word "${our.word}" (template ${our.template}) draws as ${our.display}.`);
  const sameAsOur = (g: Group) =>
    (!!our.display && g.evs.some(e => sameBiz(our.display, cleanName(e.name)))) || (!!our.chain && !!g.chain && our.chain === g.chain);

  let status: Line['status'] = 'unknown';
  let current = '';
  let conf: Line['confidence'] = 'low';
  let trade = '', hours = '';

  if (top && top.weight >= 0.3) {
    // A rival group with real weight: the newest dated side leads, confidence capped at medium (the job's rule).
    const rival = open.find(g => g !== top && g.weight >= 0.5 && !sameBiz(g.name, top.name) && !(top.chain && g.chain && top.chain === g.chain));
    const lead = rival && (rival.lastSeen ?? '') > (top.lastSeen ?? '') ? rival : top;
    current = lead.name;
    trade = tradeOf(lead);
    hours = lead.evs.find(e => e.hours)?.hours ?? '';
    if (sameAsOur(lead)) status = 'same';
    else if (!our.display) { status = 'changed'; notes.push('the ride draws no tenant name on this unit.'); }
    else if (lead.weight >= 0.7) status = 'changed';
    else { status = 'unknown'; notes.push(`weak evidence names "${lead.name}" (weight ${lead.weight.toFixed(2)}).`); }
    if (rival) {
      notes.push(`sources disagree: "${top.name}" [${[...top.families].join('+')}${top.lastSeen ? ` ${top.lastSeen}` : ''}] vs "${rival.name}" [${[...rival.families].join('+')}${rival.lastSeen ? ` ${rival.lastSeen}` : ''}]; newest dated leads.`);
      conf = 'medium';
    } else if (lead.families.size >= 2 && lead.weight >= 0.7) conf = 'high';
    else if (lead.families.size >= 2 || lead.evs.some(e => e.seen)) conf = 'medium';
    else conf = 'low';
  } else if (vacantEv.length && !top) {
    status = 'vacant';
    conf = vacantEv.some(e => e.seen) ? 'medium' : 'low';
    notes.push('no open tenant evidence; vacancy read: ' + vacantEv.map(e => e.says).join('; '));
  } else if (closedGroups.length && !top) {
    const c = closedGroups[0];
    status = 'closed';
    current = c.name;
    conf = c.evs.some(e => e.seen) ? 'medium' : 'low';
    notes.push('all evidence for this name says closed: ' + c.evs.map(e => e.says).join('; '));
  } else if (evs.length) {
    notes.push('evidence too weak or undated for a verdict: ' + evs.map(e => e.says).join('; '));
  }
  // Name-only OSM POIs within 10 m, noted when the unit has no name evidence.
  if (!current) {
    const near = nearby.filter(n => n.unit === u);
    if (near.length) { stats.nearbyNoted++; notes.push('nearby OSM POI without address tags (not used as evidence): ' + near.map(n => `"${n.el.tags!.name}" ${n.d.toFixed(0)} m`).join(', ')); }
  }
  if (fix && status === 'changed') notes.push('NOTE: fresh evidence disagrees with the pinned correction — flagged for David, not disputed here.');

  lines.push({
    address: u.address, building_id: u.pand16, our_name: our.display, current_name: current,
    status, trade, hours,
    sources: evs.map(e => ({ url: e.url, date: e.seen ?? '', says: e.says })),
    confidence: conf, note: notes.join(' '),
  });
}

// ------------------------------------------------------- web overlay (targeted checks)
const overlayPath = arg('overlay');
if (overlayPath && fs.existsSync(overlayPath)) {
  const overlay = read<Array<Partial<Line> & { address: string }>>(overlayPath);
  const byAddress = new Map(lines.map(l => [l.address, l]));
  for (const o of overlay) {
    const l = byAddress.get(o.address);
    if (!l) { console.error('overlay address not a unit:', o.address); continue; }
    Object.assign(l, Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'address')));
    l.sources = [...l.sources, ...((o.sources as Line['sources']) ?? [])];
    if (o.note) l.note = [l.note, o.note].filter(Boolean).join(' ');
  }
  console.error(`overlay applied: ${overlay.length} lines`);
}

// ------------------------------------------------------- output
lines.sort((a, b) => {
  const sa = STREETS.indexOf(a.address.split(' ')[0] === 'Jan' ? 'Jan Evertsenstraat' : a.address.replace(/ \d.*$/, ''));
  const sb = STREETS.indexOf(b.address.split(' ')[0] === 'Jan' ? 'Jan Evertsenstraat' : b.address.replace(/ \d.*$/, ''));
  return sa - sb || a.address.localeCompare(b.address, 'nl', { numeric: true });
});
fs.mkdirSync('docs/extraction', { recursive: true });
fs.writeFileSync('docs/extraction/shop-tenants.jsonl', lines.map(l => JSON.stringify(l)).join('\n') + '\n');

const count = (k: keyof Line) => lines.reduce((m, l) => (m[l[k] as string] = (m[l[k] as string] ?? 0) + 1, m), {} as Record<string, number>);
console.log(JSON.stringify({
  ...stats, osmFresh, osmCached,
  perStreet: lines.reduce((m, l) => { const s = STREETS.find(s => l.address.startsWith(s + ' ')) ?? '?'; m[s] = (m[s] ?? 0) + 1; return m; }, {} as Record<string, number>),
  status: count('status'), confidence: count('confidence'),
  withCurrentName: lines.filter(l => l.current_name).length,
}, null, 1));
