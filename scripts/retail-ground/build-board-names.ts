/**
 * Shop signs with the shop's whole name (src/canalRecall/boardNames.ts): FLAVOURS OF INDIA for FLAVOURS OF, DE WAAL for WAAL.
 *
 *   node --import tsx scripts/retail-ground/build-board-names.ts [--stage] [--explain=<pand id tail>]
 *
 * Every lettered shop of the shop-templates extract, one that has its building to itself (`names`, else the row's word) or
 * shares it (`units`), is matched to the business it was made from: the nearest OSM or Foursquare name within 40 m whose
 * staged form is that word. Writes data/retail-ground/board-names.json (counts, one receipt a sign) and, with --stage, the
 * extract. It also takes out what has no shopfront at all (src/canalRecall/notShops.ts). Safe to run again, and after any rebuild of the extract. OSM's names come from .cache/retail-ground/osm-names.json,
 * fetched when it is not there.
 */
import fs from 'node:fs';
import { betterBoard, isStagedFrom } from '../../src/canalRecall/boardNames.ts';
import { NOTE_FIXES } from '../../src/canalRecall/shopNoteFixes.ts';
import { dropShops, isHomeStay, NOT_SHOPS } from '../../src/canalRecall/notShops.ts';
import { chainOfName } from '../../src/canalRecall/chainWords.ts';

const PUBLISHED = 'public/data/extracts/amsterdam/shop-templates.json', OUT = 'data/retail-ground/board-names.json', CACHE = '.cache/retail-ground/osm-names.json';
const HOSTS = ['overpass.private.coffee', 'overpass.kumi.systems', 'overpass-api.de'], BBOX = '52.27,4.72,52.44,5.08', MATCH_M = 40;
const KEYS = ['shop', 'amenity', 'office', 'craft', 'healthcare', 'tourism', 'leisure'];
const explain = process.argv.find(a => a.startsWith('--explain='))?.slice(10);

type Element = { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags: Record<string, string> };
async function osmNames(): Promise<Element[]> {
  if (!fs.existsSync(CACHE)) {
    const query = `[out:json][timeout:90];(${KEYS.map(k => `nwr[name][${k}](${BBOX});`).join('')});out tags center;`;
    for (const host of HOSTS) {
      const r = await fetch(`https://${host}/api/interpreter`, { method: 'POST', body: new URLSearchParams({ data: query }) }).catch(() => null);
      const body = r?.ok ? await r.text() : '';
      if (!body.startsWith('{')) { console.log(`${host}: no answer (${r?.status ?? 'unreachable'})`); continue; }
      fs.mkdirSync('.cache/retail-ground', { recursive: true }); fs.writeFileSync(CACHE, body); break;
    }
    if (!fs.existsSync(CACHE)) throw new Error('no Overpass server answered; try again later');
  }
  return (JSON.parse(fs.readFileSync(CACHE, 'utf8')) as { elements: Element[] }).elements;
}

type Place = { name: string; lng: number; lat: number; id: string; tags?: Record<string, string> };
type Row = [number, number, number, string?, ...unknown[]];
type Unit = [number, number, number, number, number, string?, ...unknown[]];
const ext = JSON.parse(fs.readFileSync(PUBLISHED, 'utf8')) as { templates: string[]; buildings: Record<string, Row>; units?: Record<string, Unit[]>; names?: Record<string, string>; stale?: Record<string, unknown> };
const fsqFile = fs.readdirSync('data/retail-ground').filter(f => /^fsq-places-amsterdam-.*\.json$/.test(f)).sort().pop()!;
const fsq = (JSON.parse(fs.readFileSync(`data/retail-ground/${fsqFile}`, 'utf8')) as { places: Array<[string, string, number, number]> }).places;
const osm: Place[] = (await osmNames()).flatMap(e => { const lat = e.lat ?? e.center?.lat, lng = e.lon ?? e.center?.lon; return lat && lng ? [{ name: e.tags.name, lng, lat, id: `${e.type}/${e.id}`, tags: e.tags }] : []; });

const cells = new Map<string, Place[]>(), cx = (lng: number) => Math.floor(lng / 0.001), cy = (lat: number) => Math.floor(lat / 0.0006);
for (const p of [...osm, ...fsq.map(([id, name, lat, lng]) => ({ name, lng, lat, id: `fsq/${id}` }))]) { const k = `${cx(p.lng)}:${cy(p.lat)}`; (cells.get(k) ?? cells.set(k, []).get(k)!).push(p); }
function source(word: string, lng: number, lat: number): Place | undefined {
  let best: Place | undefined, score = Infinity;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of cells.get(`${cx(lng) + i}:${cy(lat) + j}`) ?? []) {
    const d = Math.hypot((p.lng - lng) * 67_900, (p.lat - lat) * 111_250);
    // OSM first: its names are what mappers read off the front.
    const s = d + (p.id.startsWith('fsq/') ? MATCH_M : 0);
    if (d < MATCH_M && s < score && isStagedFrom(p.name, word)) { best = p; score = s; }
  }
  return best;
}

const receipts: Array<{ pand: string; unit?: number; was: string; now: string; name: string; source: string }> = [];
const count = { signs: 0, matched: 0, moreWords: 0, marksOnly: 0 };
const bare = (s: string) => s.normalize('NFD').replace(/[^A-Za-z0-9]/g, '');
function better(pand: string, word: string | undefined, template: string, lng: number, lat: number, unit?: number): string | null {
  if (!word || settled.has(pand) || word.startsWith('@') || chainOfName(word, template)) return null;
  count.signs++;
  const from = source(word, lng, lat), now = from ? betterBoard(from.name, word) : null;
  if (explain && pand.endsWith(explain)) console.log(pand, unit ?? '-', word, '<-', from?.name, '=>', now);
  if (from) count.matched++;
  if (!from || !now) return null;
  count[bare(now) === bare(word) ? 'marksOnly' : 'moreWords']++;
  receipts.push({ pand, ...(unit === undefined ? {} : { unit }), was: word, now, name: from.name, source: from.id });
  return now;
}
// Holiday flats, guest houses and the buildings read as having no shopfront go first (notShops.ts).
// A name David's notes or a street photo settled stays as it was written.
const settled = new Set(NOTE_FIXES.map(f => f.pand));
const homes = dropShops(ext as Parameters<typeof dropShops>[0], (pand, word, lng, lat, unit) => pand in NOT_SHOPS || unit && !!word && isHomeStay(source(word, lng, lat)?.tags));
for (const [pand, row] of Object.entries(ext.buildings)) {
  const now = better(pand, ext.names?.[pand] ?? row[3], ext.templates[row[0]], row[1], row[2]);
  if (now) (ext.names ??= {})[pand] = now;
}
for (const [pand, units] of Object.entries(ext.units ?? {})) units.forEach((u, i) => {
  const now = better(pand, u[5], ext.templates[u[0]], (u[1] + u[3]) / 2, (u[2] + u[4]) / 2, i);
  if (now) u[5] = now;
});
console.log(count, `no shopfront: ${homes.length}`);
if (process.argv.includes('--stage')) {
  fs.writeFileSync(OUT, `${JSON.stringify({ rule: 'src/canalRecall/boardNames.ts; scripts/retail-ground/build-board-names.ts', sources: { osm: 'OpenStreetMap contributors (ODbL), Overpass', fsq: fsqFile }, counts: count, noShopfront: homes, receipts }, null, 1)}\n`);
  fs.writeFileSync(PUBLISHED, JSON.stringify(ext)); console.log(`staged ${receipts.length} signs -> ${PUBLISHED}`);
}
