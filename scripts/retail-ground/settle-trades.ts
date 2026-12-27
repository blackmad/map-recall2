/**
 * Settles what the shops sell from the listings that name them, and who stands behind a front without a name.
 *   1. src/canalRecall/roomKit/listedRooms.ts: Foursquare's category beside the OSM tags gives a café, a coffee bar and a
 *      cannabis coffeeshop each its own room, and moves the sweet shops, bakeries and grocers filed as something else.
 *      Rooms go to src/canalRecall/roomKit/listedRooms.gen.ts by template and name; a new front goes into the extract.
 *   2. src/canalRecall/paintedNames.ts: fronts with a painted kind and no row, read from the compiled world cells.
 *
 *   node --import tsx scripts/retail-ground/settle-trades.ts [--write]
 *
 * Reads data/retail-ground/fsq-places-amsterdam-*.json (Foursquare OS Places, Apache 2.0; the inner city only) and
 * .cache/retail-ground/osm-names.json (every named shop, amenity, craft, office and tourism object: Overpass `out center tags`).
 * Run after any rebuild of shop-templates.json; then world:compile. Idempotent. Receipts: data/retail-ground/settled-trades.json.
 */
import fs from 'node:fs';
import zlib from 'node:zlib';
import { looseSameName } from '../../src/canalRecall/retailStaleness.ts';
import { fsqTags } from '../../src/canalRecall/retailFsq.ts';
import { signWord, templateForTags } from '../../src/canalRecall/retailTemplates.ts';
import { fullSignWord } from '../../src/canalRecall/shopTrades.ts';
import { PAINTED_TEMPLATE } from '../../src/canalRecall/paintedShops.ts';
import { paintedFront } from '../../src/canalRecall/paintedNames.ts';
import { CHAIN_ROOMS } from '../../src/canalRecall/roomKit/chainRooms.ts';
import { TRADE_FIXES, worldsApart } from '../../src/canalRecall/roomKit/tradeFixes.ts';
import { listedRoom } from '../../src/canalRecall/roomKit/listedRooms.ts';
import { decodeCell, decodeGlobalStrings } from '../../src/canalRecall/world/cellFormat.ts';
import { NOTE_PINS } from '../../src/canalRecall/shopExtractPins.ts';
import { insideRing } from '../../src/canalRecall/retailHosting.ts';

const EXTRACT = 'public/data/extracts/amsterdam/shop-templates.json', GEN = 'src/canalRecall/roomKit/listedRooms.gen.ts', RECEIPTS = 'data/retail-ground/settled-trades.json', WORLD = 'public/data/extracts/amsterdam/world-v1';
const write = process.argv.includes('--write'), read = <T>(p: string): T => JSON.parse(fs.readFileSync(p, 'utf8')) as T;
type Row = [number, number, number, string?, ...unknown[]]; type Unit = [number, number, number, number, number, string?];
type Ext = { templates: string[]; buildings: Record<string, Row>; units?: Record<string, Unit[]>; names?: Record<string, string>; refine?: Record<string, string>; trade?: Record<string, string>; quiet?: string[]; stale?: Record<string, unknown> };
const ext = read<Ext>(EXTRACT), KX = 67_955, KY = 111_260;

/** Seen by the listing service since; an older record is as likely the last tenant. */
const FSQ_FROM = '2023-01-01', FSQ_FILL_FROM = '2025-01-01', MATCH_M = 50, LETTERED_M = 120;
type Place = { name: string; x: number; y: number; address: string | null; labels: string[]; seen: string };
type Named = { name: string; x: number; y: number; tags: Record<string, string> };
class Near<T extends { x: number; y: number }> {
  private cells = new Map<string, T[]>();
  add(t: T): void { const k = `${Math.floor(t.x * 1000)},${Math.floor(t.y * 1000)}`; (this.cells.get(k) ?? this.cells.set(k, []).get(k)!).push(t); }
  within(x: number, y: number, r: number): T[] { const out: Array<[number, T]> = []; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const t of this.cells.get(`${Math.floor(x * 1000) + i},${Math.floor(y * 1000) + j}`) ?? []) { const d = Math.hypot((t.x - x) * KX, (t.y - y) * KY); if (d <= r) out.push([d, t]); } return out.sort((a, b) => a[0] - b[0]).map(o => o[1]); }
}
const fsqFile = fs.readdirSync('data/retail-ground').filter(f => /^fsq-places-amsterdam-\d+\.json$/.test(f)).sort().pop()!;
const raw = read<{ labels: string[]; places: Array<[string, string, number, number, string | null, number[], string | null]> }>(`data/retail-ground/${fsqFile}`);
const places: Place[] = raw.places.map(p => ({ name: p[1], x: p[3], y: p[2], address: p[4], labels: p[5].map(i => raw.labels[i]), seen: p[6] ?? '' })), fsq = new Near<Place>(); places.forEach(p => fsq.add(p));
const osm = new Near<Named>(), KINDS = ['shop', 'amenity', 'craft', 'office', 'tourism', 'leisure'];
for (const e of read<{ elements: Array<{ lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }> }>('.cache/retail-ground/osm-names.json').elements) { const x = e.lon ?? e.center?.lon, y = e.lat ?? e.center?.lat; if (e.tags?.name && x !== undefined && y !== undefined && KINDS.some(k => e.tags![k])) osm.add({ name: e.tags.name, x, y, tags: e.tags }); }

const plain = (s: string): string => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
const slug = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const alike = (a: string, b: string): boolean => { const p = plain(a), q = plain(b); return p === q || p.length > 4 && q.length > 4 && (p.startsWith(q) || q.startsWith(p)); };
/** The same business nearest to a point: its exact name first, then a loose one. */
const find = <T extends { name: string; x: number; y: number }>(n: Near<T>, x: number, y: number, name: string): T | undefined => { const c = n.within(x, y, MATCH_M); return c.find(t => alike(t.name, name)) ?? c.find(t => looseSameName(name, t.name)); };

/** As much of a name as a board takes, from its start, never ending on "op" or "by". */
const fitting = (name: string): string => { const w = name.split(/\s+/); for (let n = w.length; n > 0; n--) { if (n < w.length && /^(op|de|het|van|der|by|en|&|and|the|of)$/i.test(w[n - 1])) continue; const s = fullSignWord(w.slice(0, n).join(' ')); if (s) return s; } return signWord(name) ?? ''; };

// ---- 1. what the named shops sell
const rooms: Record<string, Record<string, string>> = {}, clash = new Set<string>(), stays = new Map<string, number>(), moves = new Map<string, number>(), receipts: Record<string, string> = {}, counts: Record<string, number> = {};
const fronts: Array<() => void> = [];
const index = (t: string): number => { const i = ext.templates.indexOf(t); return i < 0 ? ext.templates.push(t) - 1 : i; };
let listed = 0, seen = 0;
const fixes = new Map(TRADE_FIXES.map(f => [`${f.pand.replace(/^0/, 'NL.IMBAG.Pand.0')} ${plain(f.name)}`, f])), fixed = new Set<string>(), apart: string[] = [];
const settle = (pand: string, template: string, x: number, y: number, words: string[], set: (t: string) => void): void => {
  const name = words[0]; if (!name || name.startsWith('@')) return; seen++;
  // A front read by hand (tradeFixes.ts) comes first, and its room is looked up as that trade's.
  const fixKey = words.map(w => `${pand} ${plain(w)}`).find(k => fixes.has(k)), fx = fixKey && fixes.get(fixKey);
  if (fx) { fixed.add(fixKey); if (template !== fx.template) { counts[`${template} > ${fx.template}`] = (counts[`${template} > ${fx.template}`] ?? 0) + 1; receipts[`${pand} ${name}`] = `${template} > ${fx.template} (front); ${fx.why}`; fronts.push(() => set(fx.template)); template = fx.template; } }
  const near = find(fsq, x, y, name), f = near && near.seen >= FSQ_FROM ? near : undefined, o = find(osm, x, y, name); if (f || o) listed++;
  const v = listedRoom(template, { name, fsq: f?.labels.map(l => l.split(' > ').pop()!) ?? [], osm: o?.tags ?? {} });
  const now = v && 'template' in v ? v.template : template, tagged = o && templateForTags({ ...o.tags, name: 'x' });
  if (!fx && worldsApart(now, tagged ?? null)) apart.push(`${pand.split('.').pop()} ${name}: ${now}, osm ${tagged}`);
  if (!v) words.forEach(w => { const k = `${template}/${slug(w)}`; stays.set(k, (stays.get(k) ?? 0) + 1); });
  if (!v || words.some(w => CHAIN_ROOMS[slug(w)]?.kind)) return;
  const to = 'kind' in v ? v.kind : v.template; counts[`${template} > ${to}`] = (counts[`${template} > ${to}`] ?? 0) + 1;
  receipts[`${pand} ${name}`] = `${template} > ${to}${'template' in v ? ' (front)' : ''}; ${f ? `foursquare "${f.name}" ${f.labels.map(l => l.split(' > ').pop()).join(', ')} ${f.seen}` : 'not on foursquare'}; ${o ? `osm ${KINDS.filter(k => o.tags[k]).map(k => `${k}=${o.tags[k]}`).join(' ')}${o.tags.cuisine ? ` cuisine=${o.tags.cuisine}` : ''}` : 'not on osm'}`;
  if ('template' in v) { fronts.push(() => set(v.template)); return; }
  for (const w of new Set(words.map(slug))) { const t = (rooms[template] ??= {}); const k = `${template}/${w}`; if (t[w] && t[w] !== v.kind) clash.add(k); t[w] = v.kind; moves.set(k, (moves.get(k) ?? 0) + 1); }
};
for (const [p, r] of Object.entries(ext.buildings)) { if (ext.stale?.[p]) continue; settle(p, ext.refine?.[p] ?? ext.trade?.[p] ?? ext.templates[r[0]], r[1], r[2], [ext.names?.[p], r[3]].filter((w): w is string => !!w), t => { (ext.refine ??= {})[p] = t; }); }
for (const [p, us] of Object.entries(ext.units ?? {})) for (const u of us) settle(p, ext.templates[u[0]], (u[1] + u[3]) / 2, (u[2] + u[4]) / 2, u[5] ? [u[5]] : [], t => { u[0] = index(t); });
// A word on several boards ("Chinese", "Hoek") moves only where most of its shops do.
for (const [k, n] of stays) if ((moves.get(k) ?? Infinity) <= n) clash.add(k);
for (const c of clash) { const [t, w] = c.split('/'); delete rooms[t][w]; }
fronts.forEach(f => f());
for (const k of fixes.keys()) if (!fixed.has(k)) console.log('no such shop any more:', k);
console.log(`${apart.length} fronts share nothing with their OSM tag`);

// ---- 2. the fronts without a name
const inflate = (f: string): Uint8Array => { const b = fs.readFileSync(f); return new Uint8Array(b[0] === 0x1f ? zlib.gunzipSync(b) : b); };
const strings = decodeGlobalStrings(inflate(`${WORLD}/strings.bin`)), letters = new Near<{ name: string; x: number; y: number }>();
for (const [p, r] of Object.entries(ext.buildings)) { const n = ext.names?.[p] ?? r[3]; if (n) letters.add({ name: n, x: r[1], y: r[2] }); }
for (const us of Object.values(ext.units ?? {})) for (const u of us) if (u[5]) letters.add({ name: u[5], x: (u[1] + u[3]) / 2, y: (u[2] + u[4]) / 2 });
const bag = read<{ streets: string[]; uses: string[]; units: Array<[number, number, string, string, number, number, number, number, string]> }>('data/retail-ground/bag-units.json');
const at = new Map<string, string[]>(), use = new Map<string, boolean>();
for (const u of bag.units) { (at.get(u[8]) ?? at.set(u[8], []).get(u[8])!).push(`${plain(bag.streets[u[0]])} ${u[1]}`); if (/winkel|bijeenkomst/.test(bag.uses[u[4]])) use.set(u[8], true); }
const byAddress = new Map<string, Place[]>();
for (const p of places) { const m = /^(.*?)\s+(\d+)(?![-/ ]*[1-9]e?\b)/.exec(p.address ?? ''); if (m && p.seen >= FSQ_FILL_FROM) { const k = `${plain(m[1])} ${m[2]}`; (byAddress.get(k) ?? byAddress.set(k, []).get(k)!).push(p); } }
/** Houses of the recipe line whose installed model has its shopfront baked in: no row reaches it until the house is reinstalled. */
const baked = new Set(fs.readdirSync('scripts/building-recipes/houses').flatMap(d => { const f = `scripts/building-recipes/houses/${d}/intent.json`; if (!fs.existsSync(f)) return []; const i = read<{ pandId?: string; fronts?: Array<{ shopfront?: unknown }> }>(f); return i.pandId && i.fronts?.some(r => r.shopfront) ? [`NL.IMBAG.Pand.${i.pandId}`] : []; }));
const signs: Record<string, number> = {}, tally = (k: string): void => { signs[k] = (signs[k] ?? 0) + 1; };
for (const file of fs.readdirSync(`${WORLD}/cells`)) for (const b of decodeCell(inflate(`${WORLD}/cells/${file}`), file, strings).buildings) {
  const bagProps = (b.styled ?? b.attr) as Record<string, unknown>, id = b.id; if (!bagProps.shopPainted || ext.buildings[id] || ext.quiet?.includes(id) || baked.has(id)) continue;
  const g = b.geometry as { type: string; coordinates: unknown }, ring = (g.type === 'Polygon' ? (g.coordinates as [number, number][][])[0] : (g.coordinates as [number, number][][][])[0][0]), [, x, y] = bagProps.shopTemplate as [string, number, number];
  const lettered = (n: string): boolean => letters.within(x, y, LETTERED_M).some(l => alike(l.name, n) || looseSameName(l.name, n)), pand = id.split('.').pop()!;
  const hit = (at.get(pand) ?? []).flatMap(k => byAddress.get(k) ?? []).sort((a, c) => c.seen.localeCompare(a.seen)).map(p => { const tags = fsqTags(p.name, p.labels), t = tags ? templateForTags(tags) : null, w = signWord(p.name); return t && w && Math.hypot((p.x - x) * KX, (p.y - y) * KY) < 80 && !lettered(p.name) ? { template: t, word: p.name } : null; }).find(h => h) ?? null;
  // A reported shop keeps the tenant its note settled (shopExtractPins.ts), whoever the map still has there.
  const pin = NOTE_PINS.find(q => q.pand === id)?.expect, pinned = pin?.word && !pin.word.startsWith('@') ? pin.word : null;
  const v = pinned ? { do: 'name' as const, template: templateForTags(fsqTags(pinned, find(fsq, x, y, pinned)?.labels ?? []) ?? {}) ?? PAINTED_TEMPLATE[bagProps.shopPainted as keyof typeof PAINTED_TEMPLATE], name: pinned, from: 'note' } : paintedFront({ template: PAINTED_TEMPLATE[bagProps.shopPainted as keyof typeof PAINTED_TEMPLATE], inside: osm.within(x, y, 120).filter(o => insideRing(ring, o.x, o.y)), listed: hit, registered: use.get(pand) ?? false, lettered });
  tally(v.do === 'name' ? `named from the ${v.from}` : `${v.do === 'remove' ? 'made a house' : 'left blank'}: ${v.why}`);
  receipts[`${id} (no name)`] = JSON.stringify(v);
  if (v.do === 'name') { const word = fitting(v.name); ext.buildings[id] = [index(v.template), +x.toFixed(6), +y.toFixed(6), word]; (ext.names ??= {})[id] = word; letters.add({ name: word, x, y }); }
  if (v.do === 'remove') ext.quiet = [...(ext.quiet ?? []), id];
}
console.log(`${seen} named shops, ${listed} on a list; ${Object.values(counts).reduce((a, b) => a + b, 0)} change`); console.log(counts, signs, clash.size ? `one word, two trades: ${[...clash].join(' ')}` : '');
if (write) {
  const sorted = (o: Record<string, string>): Record<string, string> => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
  // Folded by kind, so a line of the diff is a decision.
  const lines = Object.entries(rooms).sort(([a], [b]) => (a < b ? -1 : 1)).map(([t, r]) => { const by: Record<string, string[]> = {}; for (const [w, k] of Object.entries(sorted(r))) (by[k] ??= []).push(w); return `  ${t}: {\n${Object.entries(by).map(([k, ws]) => `    ${k}: '${ws.join(' ')}',\n`).join('')}  },\n`; }).join('');
  fs.writeFileSync(GEN, `/** Written by scripts/retail-ground/settle-trades.ts: the room each listed shop takes, by front template, then kind. */\nimport type { Kind } from './plans.js';\n\nexport const LISTED_ROOMS: Readonly<Record<string, Partial<Record<Kind, string>>>> = {\n${lines}};\n`);
  // What an earlier run settled is in the extract now and no longer asks: its receipts stay.
  const before = fs.existsSync(RECEIPTS) ? read<{ receipts: Record<string, string> }>(RECEIPTS).receipts : {};
  fs.writeFileSync(EXTRACT, JSON.stringify(ext)); fs.writeFileSync(RECEIPTS, `${JSON.stringify({ foursquare: fsqFile, counts, signs, apart: apart.sort(), receipts: sorted({ ...before, ...receipts }) }, null, 1)}\n`);
}
