/**
 * Buurthuizen list (lane buurthuizen-20261122, David: "do all the buurthuizen / huizen van de wijk").
 *
 * Every Amsterdam community centre from two open sources, resolved to the BAG pand it stands in, deduplicated, ranked
 * by ride exposure and labelled with what the game draws there today:
 *   - the municipality's Maatschappelijke voorzieningen (maps.amsterdam.nl open_geodata MAATSCHAPPELIJKE_VZN,
 *     categories "Huis van de wijk" and "Buurtkamer"), data/buurthuizen/sources/mvzn-20261122.json;
 *   - OpenStreetMap amenity=community_centre|social_centre and names like buurthuis/buurtcentrum/huis van de wijk,
 *     data/buurthuizen/sources/osm-20261122.json.
 * A point resolves to the BAG pand it falls in (bag-tiles), else the nearest pand edge within SNAP_M. Two sources on
 * one pand are one centre (the municipality's name and category win). Ride exposure is ride-visibility/v1
 * (scripts/building-recipes/ride-visibility.ts: seeded routes between teachable destinations, visible wall metres).
 * Today's state: `landmark` (a covers.json model claims the pand), `kit` (a building type or ordinary-catalogue model),
 * `template:<t>` (a shopfront template already drawn), `generic` otherwise.
 *
 *   node --max-old-space-size=8192 --import tsx scripts/buurthuizen/build-list.ts [--routes=600] [--seed=7]
 *
 * Writes docs/reports/buurthuizen-20261122.json and data/buurthuizen/centres.json (the input build-templates.ts hosts).
 */
import fs from 'node:fs';
import { lngLatToRd, rdToLngLat } from '../../src/canalRecall/facade/rdNew.ts';
import { loadFootprints, sampleRoutes, scorer } from '../building-recipes/ride-visibility.ts';
import { centreName, isCommunityCentreTags } from '../../src/canalRecall/communityCentres.ts';

const arg = (n: string, d: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const SNAP_M = 20;
type XY = [number, number];

type Src = { source: 'gemeente' | 'osm'; ref: string; name: string; category: string; address: string; lng: number; lat: number; tags?: Record<string, string> };
const srcs: Src[] = [];
const mvzn = JSON.parse(fs.readFileSync('data/buurthuizen/sources/mvzn-20261122.json', 'utf8'));
for (const f of mvzn.features) {
  const p = f.properties, [lng, lat] = f.geometry.coordinates;
  srcs.push({ source: 'gemeente', ref: p.MVZN_ID, name: String(p.Naam).trim(), category: p.Categorie, address: `${p.Adres} ${p.Huisnummer}`.trim(), lng, lat });
}
const osm = JSON.parse(fs.readFileSync('data/buurthuizen/sources/osm-20261122.json', 'utf8'));
for (const e of osm.elements) {
  const t = e.tags ?? {}, c = e.type === 'node' ? [e.lon, e.lat] : e.center ? [e.center.lon, e.center.lat] : null;
  if (!c || !isCommunityCentreTags(t)) continue;
  srcs.push({ source: 'osm', ref: `${e.type}/${e.id}`, name: t.name ?? '', category: t.amenity ?? 'named', address: `${t['addr:street'] ?? ''} ${t['addr:housenumber'] ?? ''}`.trim(), lng: c[0], lat: c[1], tags: t });
}
console.log(`sources: ${srcs.filter(s => s.source === 'gemeente').length} gemeente, ${srcs.filter(s => s.source === 'osm').length} OSM`);

const fp = loadFootprints();
console.log(`footprints ${fp.pands.size}`);
const inRing = (p: XY, ring: XY[]) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c; } return c; };
const segD = (p: XY, a: XY, b: XY) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0; return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); };
const ringD = (p: XY, ring: XY[]) => { let d = Infinity; for (let i = 0; i + 1 < ring.length; i++) d = Math.min(d, segD(p, ring[i], ring[i + 1])); return d; };
function pandAt(lng: number, lat: number): { id: string; d: number } | null {
  const r = lngLatToRd([lng, lat]), p: XY = [r.x, r.y];
  const cands = fp.near([p[0] - SNAP_M, p[1] - SNAP_M, p[0] + SNAP_M, p[1] + SNAP_M]);
  for (const id of cands) if (fp.pands.get(id)!.polys.some(poly => inRing(p, poly[0]) && !poly.slice(1).some(h => inRing(p, h)))) return { id, d: 0 };
  let best: { id: string; d: number } | null = null;
  for (const id of cands) { const d = Math.min(...fp.pands.get(id)!.polys.map(poly => ringD(p, poly[0]))); if (d <= SNAP_M && (!best || d < best.d)) best = { id, d }; }
  return best;
}
/** Party walls: another pand's edge within 0.5 m of this pand's wall over at least 3 m. */
function attached(id: string): number {
  const me = fp.pands.get(id)!, ring = me.polys[0][0];
  let shared = 0;
  const others = fp.near(me.box).filter(o => o !== id).map(o => fp.pands.get(o)!.polys.map(p => p[0])).flat();
  for (let i = 0; i + 1 < ring.length; i++) {
    const a = ring[i], b = ring[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let s = 0.5; s < len; s += 1) { const t = s / len, q: XY = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; if (others.some(o => ringD(q, o) < 0.5)) shared += 1; }
  }
  return shared;
}
const perimeter = (id: string) => { const r = fp.pands.get(id)!.polys[0][0]; let s = 0; for (let i = 0; i + 1 < r.length; i++) s += Math.hypot(r[i + 1][0] - r[i][0], r[i + 1][1] - r[i][1]); return s; };

const covers = JSON.parse(fs.readFileSync('public/canal-drive/models/covers.json', 'utf8'));
const landmarkOf = new Map<string, string>();
for (const [name, m] of Object.entries(covers.models as Record<string, { p?: string[] }>)) for (const p of m.p ?? []) landmarkOf.set(p.replace(/^NL\.IMBAG\.Pand\./, ''), name);
const kitTypes = new Set<string>((covers.buildingTypes as string[]).map(s => s.replace(/^NL\.IMBAG\.Pand\./, '')));
const ordinary = new Set<string>(JSON.parse(fs.readFileSync('public/canal-drive/ordinary-buildings-data/catalogue.json', 'utf8')).models.map((m: { buildingId: string }) => m.buildingId.replace(/^NL\.IMBAG\.Pand\./, '')));
const templates = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/shop-templates.json', 'utf8'));
const uses = JSON.parse(fs.readFileSync('.cache/industrial/bag-uses.json', 'utf8')).pands as Record<string, { vbos: number; area: Record<string, number> }>;

type Centre = { key: string; name: string; kind: 'huis-van-de-wijk' | 'buurtkamer' | 'osm'; address: string; lng: number; lat: number; pand: string | null; snapM: number | null; sources: Array<{ source: string; ref: string; name: string; category: string }>; osmTags?: Record<string, string> };
const byPand = new Map<string, Centre>(), unresolved: Centre[] = [];
const kindOf = (s: Src): Centre['kind'] => s.category === 'Huis van de wijk' ? 'huis-van-de-wijk' : s.category === 'Buurtkamer' ? 'buurtkamer' : 'osm';
// Gemeente first, so a pand's name and kind come from the municipality.
for (const s of [...srcs].sort((a, b) => (a.source === b.source ? 0 : a.source === 'gemeente' ? -1 : 1))) {
  const hit = pandAt(s.lng, s.lat), ref = { source: s.source, ref: s.ref, name: s.name, category: s.category };
  if (hit && byPand.has(hit.id)) {
    const c = byPand.get(hit.id)!; c.sources.push(ref);
    if (s.tags && !c.osmTags) c.osmTags = s.tags;
    if (c.kind === 'buurtkamer' && kindOf(s) === 'huis-van-de-wijk') { c.kind = 'huis-van-de-wijk'; c.name = s.name; }
    continue;
  }
  const c: Centre = { key: '', name: s.name || (s.tags?.operator ?? 'Buurthuis'), kind: kindOf(s), address: s.address, lng: s.lng, lat: s.lat, pand: hit?.id ?? null, snapM: hit ? +hit.d.toFixed(1) : null, sources: [ref], ...(s.tags ? { osmTags: s.tags } : {}) };
  if (hit) byPand.set(hit.id, c); else unresolved.push(c);
}
const all = [...byPand.values(), ...unresolved];
console.log(`centres: ${byPand.size} on a pand, ${unresolved.length} unresolved`);

const routes = sampleRoutes(Number(arg('routes', '600')), Number(arg('seed', '7')));
console.log(`routes ${routes.routes}, ${(routes.metres / 1000).toFixed(0)} km`);
const score = scorer(routes.samples, fp);
const DAM = lngLatToRd([4.8932, 52.3731]);
const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
const rows = all.map(c => {
  const r = lngLatToRd([c.lng, c.lat]), distDamM = Math.round(Math.hypot(r.x - DAM.x, r.y - DAM.y));
  const ride = c.pand ? score(c.pand) : null;
  const id = c.pand ? c.pand.replace(/^passage:/, '').replace(/:\d+$/, '').replace(/^NL\.IMBAG\.Pand\./, '') : null, full = id ? `NL.IMBAG.Pand.${id}` : '';
  const state = !id ? 'no-pand' : landmarkOf.has(id) ? `landmark:${landmarkOf.get(id)}` : kitTypes.has(id) || ordinary.has(id) ? 'kit' : templates.buildings[full] ? `template:${templates.templates[templates.buildings[full][0]]}` : 'generic';
  const att = c.pand ? attached(c.pand) : 0, per = c.pand ? perimeter(c.pand) : 0;
  const u = id ? uses[id] : undefined;
  const setting = !id ? null : att / Math.max(per, 1) > 0.15 || (u?.vbos ?? 0) > 3 ? 'in-block' : 'freestanding';
  return { ...c, pand: id, key: `${slug(c.name)}-${id ? id.slice(-6) : 'x'}`, displayName: centreName(c.name, c.kind), distDamM, ride, setting, partyWallM: att, pandUses: u?.area ?? null, state };
});
rows.sort((a, b) => (b.ride?.score ?? 0) - (a.ride?.score ?? 0) || a.distDamM - b.distDamM);
rows.forEach((r, i) => Object.assign(r, { rideRank: i + 1 }));
const report = {
  lane: 'buurthuizen-20261122', generated: '2026-11-22', method: 'scripts/buurthuizen/build-list.ts (header)',
  sources: [mvzn.source, osm.source], counts: { centres: rows.length, byKind: count(rows, r => r.kind), byState: count(rows, r => r.state.split(':')[0]), bySetting: count(rows, r => String(r.setting)) },
  centres: rows,
};
fs.mkdirSync('docs/reports', { recursive: true });
fs.writeFileSync('docs/reports/buurthuizen-20261122.json', JSON.stringify(report, null, 1) + '\n');
// The hosting input: one point per centre on a pand, at the source point (build-templates.ts hosts it like a shop node).
const centres = rows.filter(r => r.pand && r.state !== 'no-pand' && !r.state.startsWith('landmark')).map(r => ({ key: r.key, pand: r.pand, name: r.displayName, kind: r.kind, at: [+r.lng.toFixed(6), +r.lat.toFixed(6)], rideRank: (r as { rideRank?: number }).rideRank }));
fs.mkdirSync('data/buurthuizen', { recursive: true });
fs.writeFileSync('data/buurthuizen/centres.json', JSON.stringify({ note: 'scripts/buurthuizen/build-list.ts; hosted by scripts/retail-ground/build-templates.ts as the communityCentre template', centres }, null, 1) + '\n');
console.log(JSON.stringify(report.counts));
console.log('top 25 by ride exposure:');
for (const r of rows.slice(0, 25)) console.log(`${String((r as { rideRank?: number }).rideRank).padStart(3)} ${r.displayName.padEnd(44).slice(0, 44)} ${r.address.padEnd(28).slice(0, 28)} ${String(r.ride?.score ?? 0).padStart(8)} ${r.setting} ${r.state}`);
function count<T>(xs: T[], f: (x: T) => string) { return xs.reduce((m, x) => (m[f(x)] = (m[f(x)] ?? 0) + 1, m), {} as Record<string, number>); }
void rdToLngLat;
