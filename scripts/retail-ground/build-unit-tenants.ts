/**
 * Lane shop-tenant-data-20261211 (triage cause 3): one fused tenant record per BAG unit (src/canalRecall/unitTenants.ts).
 *
 *   node --import tsx scripts/retail-ground/build-unit-tenants.ts [--today=2026-12-11] [--full=<path>] [--unit=<street nr>]
 *
 * Units: data/retail-ground/bag-units.json (BAG verblijfsobjecten in use, non-housing; ground floor: no numeric
 * toevoeging). Sources joined by address (retailStaleness.ts parseGroundAddress; the letter must agree when both carry
 * one): OSM POIs with addr:* in the cached Overpass answers, FSQ OS Places (open and closed), Overture places, the horeca
 * register. Only a licence's category, spec, status and term are read (its name field can carry a licensee's personal
 * name: the first line is matched, never written).
 *
 * Writes data/retail-ground/unit-tenants.json (counts, the stale review list, the missing-tenant list, the pinned note
 * units) and, with --full, every fused unit (large: give a path outside the repo).
 */
import fs from 'node:fs';
import { parseGroundAddress } from '../../src/canalRecall/retailStaleness.ts';
import { fuseUnit, STALE_RIVAL, type TenantSource, type UnitTenant } from '../../src/canalRecall/unitTenants.ts';
import { tradeKey } from '../../src/canalRecall/shopCategoryTable.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const today = arg('today') ?? new Date().toISOString().slice(0, 10);
const latest = (re: RegExp) => fs.readdirSync('data/retail-ground').filter(f => re.test(f)).sort().pop()!;
const read = <T>(f: string) => JSON.parse(fs.readFileSync(f, 'utf8')) as T;

type Unit = [number, number, string, string, number, number, number, number, string];
const bag = read<{ streets: string[]; uses: string[]; units: Unit[] }>('data/retail-ground/bag-units.json');
const SHOP_USE = /winkel|bijeenkomst|kantoor|gezondheid|overige|sport|logies/;
// The street as parseGroundAddress spells it (Eerste -> 1e, spaces dropped), so BAG and the sources' strings meet.
const norm = (street: string) => parseGroundAddress(street, '1')?.street ?? street.toLowerCase();
const key = (street: string, nr: number, letter: string) => `${norm(street)}|${nr}|${letter.toUpperCase()}`;
type U = { key: string; street: string; nr: number; letter: string; pand: string; lng: number; lat: number; sources: TenantSource[] };
const units = new Map<string, U>();
for (const [si, nr, letter, toev, use, , lng, lat, pand] of bag.units) {
  if (!SHOP_USE.test(bag.uses[use] ?? '') || /^\d/.test(toev ?? '')) continue; // an upper-floor unit (toevoeging 1, 2, ...)
  const k = key(bag.streets[si], nr, letter ?? '');
  if (!units.has(k)) units.set(k, { key: k, street: bag.streets[si], nr, letter: letter ?? '', pand: `NL.IMBAG.Pand.${pand}`, lng, lat, sources: [] });
}
// A letterless source address matches the letterless unit, else the number's only unit.
const byNr = new Map<string, U[]>();
for (const u of units.values()) { const k = key(u.street, u.nr, ''); (byNr.get(k) ?? byNr.set(k, []).get(k)!).push(u); }
let placed = 0, unplaced = 0;
function attach(street: string | null | undefined, hn: string | null | undefined, s: TenantSource): void {
  const a = parseGroundAddress(street, hn);
  if (!a || a.upper || !s.name) { unplaced++; return; }
  const exact = units.get(key(a.street, a.nr, a.letter));
  const u = exact ?? (!a.letter ? ((l: U[] | undefined) => l?.find(x => !x.letter) ?? (l?.length === 1 ? l[0] : undefined))(byNr.get(key(a.street, a.nr, ''))) : undefined);
  if (!u) { unplaced++; return; }
  u.sources.push(s); placed++;
}

// OSM: named business POIs with an address.
const seenOsm = new Set<number>();
for (const f of ['.cache/retail-ground/overpass.json', '.cache/retail-ground/overpass-broad-20261129.json', '.cache/retail-ground/overpass-extra.json']) {
  if (!fs.existsSync(f)) continue;
  for (const e of read<{ elements?: Array<{ id: number; tags?: Record<string, string> }> }>(f).elements ?? []) {
    const t = e.tags; if (!t?.name || !t['addr:street'] || !t['addr:housenumber'] || seenOsm.has(e.id) || !tradeKey(t)) continue;
    seenOsm.add(e.id);
    attach(t['addr:street'], t['addr:housenumber'], { src: 'osm', name: t.name, category: tradeKey(t)! });
  }
}
// FSQ, open and closed.
for (const [file, closed] of [[latest(/^fsq-places-amsterdam-.*\.json$/), false], [latest(/^fsq-closed-amsterdam-.*\.json$/), true]] as const) {
  const j = read<{ labels: string[]; places: Array<[string, string, number, number, string | null, number[], string | null, string | null]> }>(`data/retail-ground/${file}`);
  for (const p of j.places) if (p[4]) attach(p[4], null, { src: 'fsq', name: p[1], category: j.labels[p[5][0]], ...(p[6] ? { seen: p[6] } : {}), ...(closed || p[7] ? { closed: true } : {}) });
}
// Overture.
const ovFile = fs.readdirSync('.cache/retail-ground/overture').filter(f => /^places-.*\.json$/.test(f)).sort().pop();
if (ovFile) for (const p of read<{ places: Array<{ name: string; cat: string | null; status: string | null; addr: string | null }> }>(`.cache/retail-ground/overture/${ovFile}`).places)
  if (p.addr) attach(p.addr.replace(/^.*,\s*(?=[^,]*\d)/, ''), null, { src: 'overture', name: p.name, ...(p.cat ? { category: p.cat } : {}), ...(p.status === 'closed' ? { closed: true } : {}) });
// The horeca register: a granted licence in its term is seen today; else its start. Name: the first line only.
type Licence = { name: string; address: string; category: string; spec: string; status: string; begin: string | null; end: string | null };
const hor = read<Licence[] | Record<string, unknown>>(`data/retail-ground/${latest(/^horeca-licences-.*\.json$/)}`);
for (const l of (Array.isArray(hor) ? hor : Object.values(hor).find(v => Array.isArray(v) && (v[0] as Licence)?.category !== undefined) ?? []) as Licence[]) {
  const live = l.status === 'Verleend' && (!l.end || l.end >= today);
  attach(l.address, null, { src: 'licence', name: (l.name ?? '').split('\n')[0], category: l.spec || l.category, ...(live ? { seen: today } : l.begin ? { seen: l.begin } : {}), ...(l.end && l.end < today ? { closed: true } : {}) });
}

// Fuse, then compare with what the ride draws (the published template rows and the row-level staleness).
const ext = read<{ templates: string[]; buildings: Record<string, [number, number, number, string?]>; stale?: Record<string, unknown>; quiet?: string[]; names?: Record<string, string> }>('public/data/extracts/amsterdam/shop-templates.json');
const quiet = new Set(ext.quiet ?? []);
const fused: Array<U & { t: UnitTenant }> = [];
for (const u of units.values()) { const t = fuseUnit(u.sources, today); if (t) fused.push({ ...u, t }); }
const counts = {
  units: units.size, withSource: fused.length, multiSource: fused.filter(f => f.t.sources.length >= 2).length,
  fresh: fused.filter(f => f.t.freshness >= STALE_RIVAL).length,
  stale: fused.filter(f => f.t.stale).length,
  staleOnDrawnPand: fused.filter(f => f.t.stale && ext.buildings[f.pand]).length,
  staleAlsoRowStale: fused.filter(f => f.t.stale && ext.stale?.[f.pand]).length,
  // A fresh, agreed business on a pand the ride draws no tenant on (and no sign read says it is quiet).
  missingTenant: 0, sourcesPlaced: placed, sourcesUnplaced: unplaced,
};
const missing = fused.filter(f => f.t.freshness >= STALE_RIVAL && f.t.sources.length >= 2 && !ext.buildings[f.pand] && !quiet.has(f.pand) && !/office|company|lawyer|kantoor|Business and Professional/i.test(f.t.category ?? ''));
counts.missingTenant = missing.length;
const brief = (f: (typeof fused)[number]) => ({ unit: `${f.street} ${f.nr}${f.letter}`, pand: f.pand, name: f.t.name, sign: f.t.sign, category: f.t.category, freshness: f.t.freshness, lastSeen: f.t.lastSeen, sources: f.t.sources, ...(f.t.osm ? { osm: f.t.osm } : {}), row: ext.buildings[f.pand] ? `${ext.templates[ext.buildings[f.pand][0]]} ${ext.buildings[f.pand][3] ?? ''}`.trim() : null });
// The units behind tonight's notes (regression pins): Kinkerstraat 224-242 (3f545a9d), Overtoom 205 Giant (c7d09365),
// Bilderdijkstraat 185 Reshare (75b74aca), Overtoom 117 Miuz (251aa6a2), Eerste Helmersstraat 83A (f0863d66),
// Eerste Constantijn Huygensstraat 86H Uncommon (932fe565) and the Flowers & Powers swap (2d5109da, De Clercqstraat).
const PINS = ['Kinkerstraat 224', 'Kinkerstraat 228', 'Kinkerstraat 230', 'Kinkerstraat 232', 'Kinkerstraat 234', 'Kinkerstraat 236', 'Kinkerstraat 238', 'Kinkerstraat 242', 'Overtoom 205', 'Bilderdijkstraat 185', 'Overtoom 117', 'Eerste Helmersstraat 83A', 'Eerste Constantijn Huygensstraat 86', 'Kinkerstraat 65'];
const pinned = PINS.map(p => ({ pin: p, units: fused.filter(f => `${f.street} ${f.nr}${f.letter}` === p || `${f.street} ${f.nr}` === p).map(f => ({ ...brief(f), names: f.t.names.map(n => `${n.name} [${n.sources.join('+')} ${n.freshness.toFixed(2)}${n.closed ? ' closed' : ''}]`) })) }));
const out = { rule: 'src/canalRecall/unitTenants.ts; scripts/retail-ground/build-unit-tenants.ts', today, counts, pinned, stale: fused.filter(f => f.t.stale).map(brief), missing: missing.map(brief) };
fs.writeFileSync('data/retail-ground/unit-tenants.json', JSON.stringify(out, null, 1));
if (arg('full')) fs.writeFileSync(arg('full')!, JSON.stringify(fused.map(f => ({ ...brief(f), names: f.t.names }))));
const want = arg('unit'); if (want) for (const f of fused) if (`${f.street} ${f.nr}${f.letter}`.startsWith(want)) console.log(JSON.stringify({ ...brief(f), names: f.t.names }));
console.log(JSON.stringify(counts, null, 1));
for (const p of pinned) console.log(p.pin, JSON.stringify(p.units.map(u => [u.name, u.row, u.names])));
