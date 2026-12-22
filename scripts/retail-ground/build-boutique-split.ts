/**
 * The generic "Boutique" shops as what they sell: shoes, bags, lingerie, children's clothes, second hand, sports, suits and
 * bridal wear (shopGenericRefine.ts boutiqueRefineTemplate).
 *
 *   node --import tsx scripts/retail-ground/build-boutique-split.ts [--stage]
 *
 * The first split (build-boutique-refine.ts, 2026-12-19) wrote 305 answers to data/retail-ground/boutique-refine.json that
 * never reached the extract. Here they are taken up where the shop is still the one they were read for; the other boutiques, and
 * those that share a building (`units`, which the first split left out), are read from their OSM tags and their name. Writes
 * data/retail-ground/boutique-split.json (counts, one receipt a shop) and, with --stage, the extract. Safe to run again.
 */
import fs from 'node:fs';
import { boutiqueRefineTemplate } from '../../src/canalRecall/shopGenericRefine.ts';
import { NOTE_FIXES } from '../../src/canalRecall/shopNoteFixes.ts';

/** A name down to its letters and figures. */
const bareName = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');

const PUBLISHED = 'public/data/extracts/amsterdam/shop-templates.json', FIRST = 'data/retail-ground/boutique-refine.json', OUT = 'data/retail-ground/boutique-split.json', OSM = '.cache/retail-ground/osm-names.json';
/** A shop's OSM node stands within this of the shop's own point (m). */
const MATCH_M = 40;
type Row = [number, number, number, string?, ...unknown[]];
type Unit = [number, number, number, number, number, string?, ...unknown[]];
const ext = JSON.parse(fs.readFileSync(PUBLISHED, 'utf8')) as { templates: string[]; buildings: Record<string, Row>; units?: Record<string, Unit[]>; names?: Record<string, string>; trade?: Record<string, string>; refine?: Record<string, string> };
const first = JSON.parse(fs.readFileSync(FIRST, 'utf8')) as { refine: Record<string, string>; from: Record<string, string> };
if (!fs.existsSync(OSM)) throw new Error(`${OSM} is missing: run build-board-names.ts first, it fetches it`);
type Element = { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags: Record<string, string> };
const byName = new Map<string, Array<{ lng: number; lat: number; id: string; tags: Record<string, string> }>>();
for (const e of (JSON.parse(fs.readFileSync(OSM, 'utf8')) as { elements: Element[] }).elements) {
  const lat = e.lat ?? e.center?.lat, lng = e.lon ?? e.center?.lon, k = bareName(e.tags.name);
  if (!lat || !lng || !k || !e.tags.shop) continue;
  (byName.get(k) ?? byName.set(k, []).get(k)!).push({ lng, lat, id: `${e.type}/${e.id}`, tags: e.tags });
}
/** Read by hand: shops whose map entries or names say something else than what they sell (null: they do sell clothes). */
const KNOWN: Readonly<Record<string, string | null>> = {
  BERSHKA: null, STRADIVARIUS: null, MARINARINALDI: null, ARMANIEXCHANGE: null, KRAKATAUPOPUP: null, AMERICANVINTAGE: null, SAMSESAMSE: null, CARHARTT: null, CARHARTTWIPSTORE: null, CANADAGOOSE: null,
  OTHERSTORIES: null, KINGLOUIE: null, COMMEDESGARCONSPOCKET: null, MADCHIQUE: null, LUXURYBRAND: null, LULULEMON: 'sportsShop', LULULEMONATHLETICA: 'sportsShop', BLUETOMATO: 'sportsShop', MICHAELKORS: 'bags',
  ADERANSHAIR: 'hairdresser', HAIRWIGS: 'hairdresser',
  SOUVENIRS: 'souvenir', TOGAMAKERIJRHEBERGEN: 'tailor', WORKSHOES4LESS: 'shoeShop', SCHOENMAKERIJPLATJE: 'locksmith', SCHOENMAKERIJVANDIJK: 'locksmith', DEAMSTERDAMSCHESCHOENMAKER: 'locksmith',
};
/** What a boutique called `word` at a point sells, and what says so. */
function sells(word: string | undefined, lng: number, lat: number): { trade: string; why: string } | null {
  if (!word || word.startsWith('@')) return null;
  const known = KNOWN[bareName(word)];
  if (known !== undefined) return known ? { trade: known, why: 'read by hand' } : null;
  const at = (byName.get(bareName(word)) ?? []).map(p => ({ p, d: Math.hypot((p.lng - lng) * 67_900, (p.lat - lat) * 111_250) })).filter(h => h.d < MATCH_M).sort((a, b) => a.d - b.d)[0]?.p;
  const trade = boutiqueRefineTemplate(at?.tags ?? { name: word });
  return trade && trade !== 'boutique' ? { trade, why: at ? `${at.id} shop=${at.tags.shop}${at.tags.clothes ? ` clothes=${at.tags.clothes}` : ''}${at.tags.second_hand ? ` second_hand=${at.tags.second_hand}` : ''}` : 'name' } : null;
}

const settled = new Set(NOTE_FIXES.map(f => f.pand)), receipts: Array<{ pand: string; unit?: number; name: string; trade: string; why: string }> = [];
let boutiques = 0;
ext.refine ??= {};
for (const [pand, row] of Object.entries(ext.buildings)) {
  const now = ext.refine[pand] ?? ext.trade?.[pand] ?? ext.templates[row[0]], byHand = KNOWN[bareName(row[3] ?? '')];
  // A second-hand shop whose name was read by hand as something else (a wig shop).
  if (now === 'secondHand' && byHand && ext.refine[pand] !== byHand) { ext.refine[pand] = byHand; receipts.push({ pand, name: row[3] ?? '', trade: byHand, why: 'read by hand' }); }
  if (now !== 'boutique') continue;
  boutiques++;
  if (settled.has(pand) || ext.trade?.[pand] === 'boutique') continue;
  const word = ext.names?.[pand] ?? row[3], was = /\(([^;]*);/.exec(first.from[pand] ?? '')?.[1];
  // The first split's answer stands while its shop does (its word was the staged one, cut at 14 letters).
  const same = was !== undefined && (was === '-' ? !word : !!word && (bareName(word).startsWith(bareName(was)) || bareName(word).includes(bareName(was))));
  // An unnamed one read off a dress brand or a neighbour's coffee shop is left.
  const got = same && !(word && bareName(word) in KNOWN) && !/American Vintage|coffee shop/i.test(first.from[pand].split('; ')[1] ?? '') ? { trade: first.refine[pand], why: `first split: ${first.from[pand].split('; ').slice(1).join('; ').replace(/\)$/, '')}` } : sells(word, row[1], row[2]);
  if (!got) continue;
  ext.refine[pand] = got.trade; receipts.push({ pand, name: word ?? '', ...got });
}
const template = (name: string): number => { const i = ext.templates.indexOf(name); return i >= 0 ? i : ext.templates.push(name) - 1; };
for (const [pand, units] of Object.entries(ext.units ?? {})) units.forEach((u, unit) => {
  if (ext.templates[u[0]] !== 'boutique') return;
  boutiques++;
  if (settled.has(pand)) return;
  const own = ext.names?.[pand] === u[5] || ext.buildings[pand]?.[3] === u[5];
  const got = own && ext.refine![pand] && ext.refine![pand] !== 'boutique' ? { trade: ext.refine![pand], why: 'its building\'s own shop' } : sells(u[5], (u[1] + u[3]) / 2, (u[2] + u[4]) / 2);
  if (!got) return;
  u[0] = template(got.trade); receipts.push({ pand, unit, name: u[5] ?? '', ...got });
});
const trades: Record<string, number> = {};
for (const r of receipts) trades[r.trade] = (trades[r.trade] ?? 0) + 1;
console.log(`${boutiques} boutiques, ${receipts.length} are something else:`, Object.fromEntries(Object.entries(trades).sort((a, b) => b[1] - a[1])));
if (process.argv.includes('--stage') && receipts.length) {
  // A second run finds only what is new: keep the receipts of the first.
  const key = (r: { pand: string; unit?: number }): string => `${r.pand}/${r.unit ?? ''}`, seen = new Set(receipts.map(key));
  if (fs.existsSync(OUT)) receipts.push(...(JSON.parse(fs.readFileSync(OUT, 'utf8')) as { receipts: typeof receipts }).receipts.filter(r => !seen.has(key(r))));
  fs.writeFileSync(OUT, JSON.stringify({ source: '© OpenStreetMap contributors (ODbL); data/retail-ground/boutique-refine.json', boutiques, trades, receipts }, null, 1) + '\n');
  fs.writeFileSync(PUBLISHED, JSON.stringify(ext));
}
if (process.argv.includes('--list')) for (const r of receipts) console.log(r.trade.padEnd(12), r.name.padEnd(30), r.why.slice(0, 90));
