/**
 * High-street shopfront census (lane retail-categories-20261128; David 2026-11-28: "a lot of empty retail fronts - what
 * other sorts of retail categories would we need to add?").
 *
 * For the high streets riders use (ranked by ride exposure: ride-visibility.ts's seeded routes, route metres per street
 * name), every ground pand whose street wall faces the street, classified by what the game draws on its ground floor and,
 * for an undressed front, why:
 *   dressed   a shop template the game draws (shop-templates.json, an accepted look)
 *   bespoke   a block-face chunk or kit replaces the pand (its own modelled front)
 *   generic   a shop ground floor with no template: the plain measured pui (the "empty" front)
 *   quietShop BAG registers retail/horeca but the game draws no shop
 * and for generic / quietShop:
 *   (a) an OSM business stands on it whose category has no template (counted by shop=* / amenity=* / office=* ...),
 *   (a') its category has a template that is real-only and not accepted (drawn as nothing),
 *   (c) its category has a template but the pand did not get it (join / placement),
 *   (b) OSM has nothing on it; then the horeca licence register (Gemeente Amsterdam, CC BY 4.0) is tried.
 *
 *   node --max-old-space-size=8192 --import tsx scripts/retail-ground/high-street-census.ts [--routes=600] [--json=out.json] [--md=out.md]
 *
 * --all classifies every street's pands, not only the brief's (rows carry their street; the tables still list the brief's).
 * --templates=<shop-templates.json> reads another extract (a before/after census of one change; RETAIL_INDIE2=0 for round 2's
 * before). Inputs: building tiles, streets-routing.json, shopfronts.json, shop-templates.json, chunks.json, kit-pands.json,
 * .cache/industrial/bag-uses.json, .cache/retail-ground/overpass-broad-20261129.json (nwr shop/amenity/office/craft/
 * tourism/leisure/healthcare over the inner city, out center), .cache/retail-ground/overpass-named-ways-20261129.json
 * (way[highway][name], out geom, same box), data/retail-ground/horeca-licences-*.json.
 */
import fs from 'node:fs';
import { grid, local, near, bagUses, bagKey, type Building } from './city.ts';
import { chainOwnFront } from '../../src/canalRecall/retailChains.ts';
import { templateForTags, REAL_ONLY_TEMPLATES, realAccepted, CHAIN_TEMPLATES, type RetailTemplate } from '../../src/canalRecall/retailTemplates.ts';
import { chainForTags, RETAIL_CHAINS } from '../../src/canalRecall/retailChains.ts';
import { bagAllowsShop } from '../../src/canalRecall/shopGate.ts';
import { rdToLngLat } from '../../src/canalRecall/facade/rdNew.ts';
import { sampleRoutes } from '../building-recipes/ride-visibility.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const EX = 'public/data/extracts/amsterdam';
const BRIEF = ['Kinkerstraat', 'Haarlemmerdijk', 'Haarlemmerstraat', 'Utrechtsestraat', 'Ferdinand Bolstraat', 'Van Woustraat', 'Javastraat', 'De Clercqstraat',
  'Jan Pieter Heijestraat', 'Damstraat', 'Nieuwendijk', 'Kalverstraat', 'Leidsestraat', 'Overtoom', 'Albert Cuypstraat'];

// ---- what the game draws
const shopfronts = JSON.parse(fs.readFileSync(`${EX}/shopfronts.json`, 'utf8')) as { kinds: string[]; buildings: Record<string, number>; chains?: Record<string, unknown> };
const templates = JSON.parse(fs.readFileSync(arg('templates') ?? `${EX}/shop-templates.json`, 'utf8')) as { templates: string[]; buildings: Record<string, [number, ...unknown[]]>; neutral?: string[]; quiet?: string[] };
const neutral = new Set(templates.neutral ?? []), quiet = new Set(templates.quiet ?? []);
const bespoke = new Set<string>();
for (const c of JSON.parse(fs.readFileSync('public/canal-drive/ordinary-buildings-data/chunks.json', 'utf8')).chunks) for (const id of c.suppress ?? []) bespoke.add(String(id));
for (const v of Object.values<any>(JSON.parse(fs.readFileSync(`${EX}/kit-pands.json`, 'utf8')).ids)) if (v.pand) bespoke.add(`NL.IMBAG.Pand.${v.pand}`);
// An own-front chain (CHAINS_OWN_FRONT) draws its real-only type template whether or not the look won, as
// threeBuildingFeatures does; without this the census counted pipoos on JPH as held while the game drew it.
const drawnTemplate = (t: string, word?: string) => !(REAL_ONLY_TEMPLATES as readonly string[]).includes(t) || realAccepted(t)
  || (!!word && word.startsWith('@') && chainOwnFront(word.slice(1)));
type State = 'dressed' | 'bespoke' | 'generic' | 'quietShop' | 'quiet';
function stateOf(id: string): { state: State; template?: string; kind?: string } {
  if (bespoke.has(id)) return { state: 'bespoke' };
  const row = templates.buildings[id], t = row ? templates.templates[row[0]] : undefined;
  const isQuiet = quiet.has(id) || (!neutral.has(id) && shopfronts.buildings[id] === undefined && !t);
  const shopBag = bagAllowsShop(bagUses[bagKey(id)]);
  if (t && drawnTemplate(t, row?.[3]) && !isQuiet) return { state: 'dressed', template: t };
  if (isQuiet) return { state: shopBag ? 'quietShop' : 'quiet', template: t };
  const k = shopfronts.buildings[id];
  return { state: 'generic', template: t, kind: k === undefined ? 'groundShop(neutral)' : shopfronts.kinds[k] };
}

// ---- pand -> the street it fronts (nearest named segment to its ring, within FRONT_M). Named ways from Overpass, not
// streets-routing.json: the routing extract drops most of the pedestrian Leidsestraat and Kalverstraat.
const namedSegs: { name: string; x0: number; y0: number; x1: number; y1: number }[] = [];
for (const w of JSON.parse(fs.readFileSync('.cache/retail-ground/overpass-named-ways-20261129.json', 'utf8')).elements) {
  if (!w.geometry || /^(service|footway|cycleway|steps|path|track|corridor|platform|bridleway)$/.test(w.tags.highway)) continue;
  for (let i = 1; i < w.geometry.length; i++) { const a = local(w.geometry[i - 1].lon, w.geometry[i - 1].lat), b = local(w.geometry[i].lon, w.geometry[i].lat); namedSegs.push({ name: w.tags.name, x0: a[0], y0: a[1], x1: b[0], y1: b[1] }); }
}
const FRONT_M = 20, SEG_CELL = 40;
const segGrid = new Map<string, number[]>();
namedSegs.forEach((s, i) => {
  const x0 = Math.floor(Math.min(s.x0, s.x1) / SEG_CELL), x1 = Math.floor(Math.max(s.x0, s.x1) / SEG_CELL), y0 = Math.floor(Math.min(s.y0, s.y1) / SEG_CELL), y1 = Math.floor(Math.max(s.y0, s.y1) / SEG_CELL);
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) (segGrid.get(`${x},${y}`) ?? segGrid.set(`${x},${y}`, []).get(`${x},${y}`)!).push(i);
});
const segD = (s: typeof namedSegs[number], x: number, y: number) => {
  const dx = s.x1 - s.x0, dy = s.y1 - s.y0, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((x - s.x0) * dx + (y - s.y0) * dy) / L)) : 0;
  return Math.hypot(x - s.x0 - t * dx, y - s.y0 - t * dy);
};
function nearestStreet(x: number, y: number, maxM: number): { name: string; d: number } | null {
  let best: { name: string; d: number } | null = null;
  const gx = Math.floor(x / SEG_CELL), gy = Math.floor(y / SEG_CELL), r = Math.ceil(maxM / SEG_CELL);
  for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) for (const i of segGrid.get(`${gx + dx},${gy + dy}`) ?? []) {
    const d = segD(namedSegs[i], x, y); if (d <= maxM && (!best || d < best.d)) best = { name: namedSegs[i].name, d };
  }
  return best;
}
function streetOf(b: Building): { name: string; d: number } | null {
  let best: { name: string; d: number } | null = null;
  for (const [x, y] of b.ring) { const s = nearestStreet(x, y, FRONT_M); if (s && (!best || s.d < best.d)) best = s; }
  return best;
}

// ---- ride exposure per street name
const nRoutes = Number(arg('routes') ?? '600');
console.error(`routes ${nRoutes} ...`);
const { samples } = sampleRoutes(nRoutes, 7);
const exposure = new Map<string, number>();
for (const s of samples) {
  const [lng, lat] = rdToLngLat({ x: s.x, y: s.y }), [x, y] = local(lng, lat), st = nearestStreet(x, y, 8);
  if (st) exposure.set(st.name, (exposure.get(st.name) ?? 0) + 5 * s.passes);
}

// ---- businesses: broad OSM (nodes and way/relation centres) and horeca licences
type Poi = { src: 'osm' | 'horeca'; x: number; y: number; tags: Record<string, string>; ref: string };
const osm: Poi[] = [];
for (const e of JSON.parse(fs.readFileSync('.cache/retail-ground/overpass-broad-20261129.json', 'utf8')).elements) {
  const lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon; if (lat == null || !e.tags) continue;
  if (e.tags.building && !e.tags.shop && !e.tags.amenity) continue; // a building outline tagged with an office/tourism use, not a front
  const lvl = Number(String(e.tags.level ?? '0').split(';')[0]); if (lvl > 0) continue; // upper-floor businesses
  const [x, y] = local(lon, lat); osm.push({ src: 'osm', x, y, tags: e.tags, ref: `${e.type[0]}${e.id}` });
}
const horecaFile = fs.readdirSync('data/retail-ground').filter(f => /^horeca-licences-\d+\.json$/.test(f)).sort().pop()!;
const horeca: Poi[] = (JSON.parse(fs.readFileSync(`data/retail-ground/${horecaFile}`, 'utf8')).rows as any[])
  .filter(r => r.at && r.status !== 'Buiten behandeling' && (!r.end || r.end >= '2026-11-29'))
  .map(r => { const [x, y] = local(r.at[0], r.at[1]); return { src: 'horeca' as const, x, y, tags: { name: r.name, horeca: r.category, spec: r.spec, address: r.address }, ref: `h${r.id}` }; });
const POI_CELL = 30;
const idx = (list: Poi[]) => { const g = new Map<string, Poi[]>(); for (const p of list) { const k = `${Math.floor(p.x / POI_CELL)},${Math.floor(p.y / POI_CELL)}`; (g.get(k) ?? g.set(k, []).get(k)!).push(p); } return g; };
const osmIdx = idx(osm), horecaIdx = idx(horeca);
const inRing = (r: [number, number][], x: number, y: number) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
const ringD = (r: [number, number][], x: number, y: number) => { if (inRing(r, x, y)) return 0; let d = Infinity; for (let i = 1; i < r.length; i++) d = Math.min(d, segD({ name: '', x0: r[i - 1][0], y0: r[i - 1][1], x1: r[i][0], y1: r[i][1] }, x, y)); return d; };
/** Businesses on a pand: inside its footprint, else within HOST_M of it and nearer it than any other footprint. */
const HOST_M = 6;
function poisOn(b: Building, g: Map<string, Poi[]>): Poi[] {
  const out: Poi[] = [], gx = Math.floor(b.cx / POI_CELL), gy = Math.floor(b.cy / POI_CELL);
  for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) for (const p of g.get(`${gx + dx},${gy + dy}`) ?? []) {
    const d = ringD(b.ring, p.x, p.y); if (d > HOST_M) continue;
    if (d > 0 && near(p.x, p.y).some(o => o.id !== b.id && ringD(o.ring, p.x, p.y) < d)) continue;
    out.push(p);
  }
  return out;
}
const SKIP = /^(bench|waste_basket|bicycle_parking|parking|parking_entrance|vending_machine|post_box|telephone|recycling|drinking_water|toilets|atm|charging_station|clock|fountain|motorcycle_parking|parcel_locker|grit_bin|shelter|loading_dock|bicycle_repair_station|letter_box|taxi|car_sharing|waste_disposal|public_bookcase|compressed_air|water_point|bbq|picnic_table|playground|pitch|garden|park|outdoor_seating|hunting_stand|street_lamp)$/;
const catOf = (t: Record<string, string>) => t.shop ? `shop=${t.shop}` : t.amenity ? `amenity=${t.amenity}` : t.office ? `office=${t.office === 'yes' ? 'yes' : t.office}` : t.craft ? `craft=${t.craft}` : t.healthcare ? `healthcare=${t.healthcare}` : t.tourism ? `tourism=${t.tourism}` : t.leisure ? `leisure=${t.leisure}` : '?';
const relevant = (p: Poi) => p.src === 'horeca' || !SKIP.test(p.tags.amenity ?? p.tags.leisure ?? '') && (catOf(p.tags) !== '?') && !(p.tags.shop === 'vacant' && false);
/** The template the pipeline would give a POI (chain-type template for a chain, else the type's). */
const tplFor = (t: Record<string, string>): RetailTemplate | null => { const ty = templateForTags(t); if (ty && CHAIN_TEMPLATES.includes(ty)) return ty; const c = chainForTags(t); return c ? RETAIL_CHAINS[c].template : ty; };

// ---- census
type Row = { id: string; street: string; state: State; template?: string; kind?: string; why?: string; cat?: string; name?: string; ref?: string; at?: [number, number]; horeca?: string };
const quietCount = new Map<string, number>();
const rows: Row[] = [], streetsSeen = new Map<string, { pands: number; shopBag: number }>();
for (const list of grid.values()) for (const b of list) {
  const st = streetOf(b); if (!st) continue;
  const s = streetsSeen.get(st.name) ?? streetsSeen.set(st.name, { pands: 0, shopBag: 0 }).get(st.name)!;
  s.pands++; if (bagAllowsShop(bagUses[bagKey(b.id)])) s.shopBag++;
  if (!process.argv.includes('--all') && !BRIEF.includes(st.name) && !(arg('extra') ?? '').split(',').includes(st.name)) continue;
  const so = stateOf(b.id);
  if (so.state === 'quiet') { quietCount.set(st.name, (quietCount.get(st.name) ?? 0) + 1); continue; }
  const r: Row = { id: b.id, street: st.name, ...so, at: [b.cx, b.cy] };
  if (so.state === 'generic' || so.state === 'quietShop') {
    const ps = poisOn(b, osmIdx).filter(relevant);
    const vacant = ps.find(p => p.tags.shop === 'vacant' || p.tags['disused:shop'] || p.tags['disused:amenity']);
    const withTpl = ps.map(p => ({ p, t: tplFor(p.tags) })).find(x => x.t);
    if (withTpl) { r.why = drawnTemplate(withTpl.t!) ? 'c' : "a'"; r.cat = `${catOf(withTpl.p.tags)} -> ${withTpl.t}`; r.name = withTpl.p.tags.name; r.ref = withTpl.p.ref; }
    else if (ps.filter(p => p !== vacant).length) { const p = ps.find(q => q !== vacant)!; r.why = 'a'; r.cat = catOf(p.tags); r.name = p.tags.name; r.ref = p.ref; }
    else { r.why = vacant ? 'b-vacant' : 'b'; }
    const h = poisOn(b, horecaIdx)[0];
    if (h) r.horeca = `${h.tags.horeca}: ${h.tags.name}`;
  }
  rows.push(r);
}

// ---- report
const by = <T,>(xs: T[], f: (x: T) => string) => { const m = new Map<string, T[]>(); for (const x of xs) (m.get(f(x)) ?? m.set(f(x), []).get(f(x))!).push(x); return m; };
const lines: string[] = [];
const ranked = [...streetsSeen.entries()].filter(([, v]) => v.shopBag >= 15).map(([n, v]) => ({ n, ...v, e: Math.round(exposure.get(n) ?? 0) })).sort((a, b) => b.e - a.e);
lines.push('## Streets by ride exposure (streets with >= 15 BAG retail/horeca pands)', '', '| # | street | route m | pands | BAG shop pands | in brief |', '|---|---|---|---|---|---|');
ranked.slice(0, 30).forEach((s, i) => lines.push(`| ${i + 1} | ${s.n} | ${s.e} | ${s.pands} | ${s.shopBag} | ${BRIEF.includes(s.n) ? 'yes' : ''} |`));
lines.push('', '## Per street: what the ground floor draws', '', '| street | route m | dressed | bespoke | generic | (a) uncovered cat | (a\') held tpl | (c) join | (b) nothing | of (b): horeca licence | quiet but BAG shop | quiet, no BAG shop |', '|---|---|---|---|---|---|---|---|---|---|---|---|');
const streetsOut = [...BRIEF, ...(arg('extra') ?? '').split(',').filter(Boolean)];
const tot: Record<string, number> = {};
for (const n of streetsOut) {
  const rs = rows.filter(r => r.street === n), g = rs.filter(r => r.state === 'generic');
  const c = { dressed: rs.filter(r => r.state === 'dressed').length, bespoke: rs.filter(r => r.state === 'bespoke').length, generic: g.length,
    a: g.filter(r => r.why === 'a').length, ah: g.filter(r => r.why === "a'").length, c: g.filter(r => r.why === 'c').length, b: g.filter(r => r.why?.startsWith('b')).length,
    bh: g.filter(r => r.why?.startsWith('b') && r.horeca).length, qs: rs.filter(r => r.state === 'quietShop').length };
  for (const [k, v] of Object.entries(c)) tot[k] = (tot[k] ?? 0) + v;
  lines.push(`| ${n} | ${Math.round(exposure.get(n) ?? 0)} | ${c.dressed} | ${c.bespoke} | ${c.generic} | ${c.a} | ${c.ah} | ${c.c} | ${c.b} | ${c.bh} | ${c.qs} | ${quietCount.get(n) ?? 0} |`);
}
lines.push(`| **total** | | ${tot.dressed} | ${tot.bespoke} | ${tot.generic} | ${tot.a} | ${tot.ah} | ${tot.c} | ${tot.b} | ${tot.bh} | ${tot.qs} |`);
const undressed = rows.filter(r => r.state === 'generic' || r.state === 'quietShop');
lines.push('', '## Missing categories, ranked by generic fronts they would fill (a and a\')', '', '| category | generic | quiet-BAG-shop | examples (pand, name, OSM) |', '|---|---|---|---|');
const cats = by(undressed.filter(r => r.why === 'a' || r.why === "a'"), r => r.cat!);
for (const [k, v] of [...cats.entries()].sort((a, b) => b[1].filter(r => r.state === 'generic').length - a[1].filter(r => r.state === 'generic').length).slice(0, 40))
  lines.push(`| ${k} | ${v.filter(r => r.state === 'generic').length} | ${v.filter(r => r.state === 'quietShop').length} | ${v.filter(r => r.state === 'generic').slice(0, 3).map(r => `${r.id.slice(-16)} ${r.name ?? '?'} (${r.street}, ${r.ref})`).join('; ')} |`);
lines.push('', '## (c) join failures: a template category on a generic front', '', '| template | n | examples |', '|---|---|---|');
for (const [k, v] of [...by(undressed.filter(r => r.why === 'c' && r.state === 'generic'), r => r.cat!).entries()].sort((a, b) => b[1].length - a[1].length).slice(0, 20))
  lines.push(`| ${k} | ${v.length} | ${v.slice(0, 3).map(r => `${r.id.slice(-16)} ${r.name ?? '?'} (${r.street}, ${r.ref})`).join('; ')} |`);
lines.push('', '## (b) generic fronts with nothing in OSM: horeca licence fills', '', '| licence category | n | examples |', '|---|---|---|');
for (const [k, v] of [...by(undressed.filter(r => r.why?.startsWith('b') && r.horeca && r.state === 'generic'), r => r.horeca!.split(':')[0]).entries()].sort((a, b) => b[1].length - a[1].length))
  lines.push(`| ${k} | ${v.length} | ${v.slice(0, 4).map(r => `${r.id.slice(-16)} ${r.horeca!.split(': ')[1]} (${r.street})`).join('; ')} |`);
lines.push('', '## Generic fronts by the shop cell they draw', '', ...[...by(rows.filter(r => r.state === 'generic'), r => r.kind ?? '?').entries()].map(([k, v]) => `- ${k}: ${v.length}`));
const md = lines.join('\n');
console.log(md);
if (arg('md')) fs.writeFileSync(arg('md')!, md + '\n');
if (arg('json')) fs.writeFileSync(arg('json')!, JSON.stringify({ rows: rows.map(r => ({ ...r, at: undefined })), exposure: Object.fromEntries([...exposure].filter(([, v]) => v > 2000)) }, null, 1));
