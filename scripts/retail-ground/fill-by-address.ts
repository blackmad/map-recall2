/**
 * Names the fronts that show none (src/canalRecall/addressFills.ts): from the Foursquare listing at their exact address, or
 * from the listing that already gave them their trade (generic-refine.json receipts, whose names were never lettered);
 * and prints how many are left and why. Idempotent; run after any rebuild of shop-templates.json and before
 * apply-note-fixes.ts (David's own corrections win). Afterwards the world cells need `npm run world:compile`.
 *
 *   node --import tsx scripts/retail-ground/fill-by-address.ts [--write]
 */
import fs from 'node:fs';
import { addressFill, addressKey, boardName, receiptNames, tradeReceipt, wordKey, type AddressPlace } from '../../src/canalRecall/addressFills.ts';
import type { ShopTemplateExtract } from '../../src/canalRecall/shopfronts.ts';
import type { RetailTemplate } from '../../src/canalRecall/retailTemplates.ts';

const EXTRACT = 'public/data/extracts/amsterdam/shop-templates.json';
const GENERIC = new Set(['famGoods', 'famHoreca', 'famFood', 'famServices', 'famHealth']);
type Ext = ShopTemplateExtract & { names?: Record<string, string>; fill?: string[]; units?: Record<string, Array<[number, number, number, number, number, string?]>> };
type FsqRow = [string, string, number, number, string | null, number[], string | null, string | null];
const read = <T>(p: string): T => JSON.parse(fs.readFileSync(p, 'utf8')) as T;

const ext = read<Ext>(EXTRACT);
const file = fs.readdirSync('data/retail-ground').filter(f => /^fsq-places-amsterdam-\d+\.json$/.test(f)).sort().pop()!;
const fsq = read<{ labels: string[]; places: FsqRow[] }>(`data/retail-ground/${file}`);
const bag = read<{ streets: string[]; units: Array<[number, number, string, string, number, number, number, number, string]> }>('data/retail-ground/bag-units.json');

const byAddress = new Map<string, AddressPlace[]>();
for (const [, name, lat, lng, address, labels, refreshed] of fsq.places) {
  const k = addressKey(address); if (!k) continue;
  (byAddress.get(k) ?? byAddress.set(k, []).get(k)!).push({ name, lat, lng, address, labels: labels.map(i => fsq.labels[i]), refreshed });
}
const unitsOf = new Map<string, Array<{ street: string; nr: number }>>();
for (const u of bag.units) (unitsOf.get(u[8]) ?? unitsOf.set(u[8], []).get(u[8])!).push({ street: bag.streets[u[0]], nr: u[1] });

// every lettered word with its place, so a shop drawn next door is not drawn twice
const words = new Map<string, Array<[number, number]>>();
const letter = (w: string | undefined, x: number, y: number) => { const k = w && wordKey(w); if (k) (words.get(k) ?? words.set(k, []).get(k)!).push([x, y]); };
for (const [p, r] of Object.entries(ext.buildings)) {
  letter(r[3] || ext.names?.[p], r[1], r[2]);
  for (const u of ext.units?.[p] ?? []) letter(u[5], (u[1] + u[3]) / 2, (u[2] + u[4]) / 2);
}

// the second source for a name met by distance only, and the businesses reported closed
const NEAR_SAME_M = 120, SAME_PLACE_M = 60;
const metres = (a: readonly [number, number], lng: number, lat: number) => Math.hypot((lng - a[0]) * 67_955, (lat - a[1]) * 111_260);
const byName = (rows: readonly FsqRow[]) => { const m = new Map<string, FsqRow[]>(); for (const r of rows) { const k = wordKey(r[1]); (m.get(k) ?? m.set(k, []).get(k)!).push(r); } return m; };
const closedFile = fs.readdirSync('data/retail-ground').filter(f => /^fsq-closed-amsterdam-\d+\.json$/.test(f)).sort().pop()!;
const openNames = byName(fsq.places), closedNames = byName(read<{ places: FsqRow[] }>(`data/retail-ground/${closedFile}`).places);
const known = (m: Map<string, FsqRow[]>, name: string, at: readonly [number, number], from = '') => (m.get(wordKey(name)) ?? []).some(p => metres(at, p[3], p[2]) <= SAME_PLACE_M && (p[6] ?? '') >= from);
const receipts = read<{ from: Record<string, string> }>('data/retail-ground/generic-refine.json').from;

const log: string[] = [];
const left = { onlyOldOrUnfitListings: 0, tradeKnownNameUnsure: 0, noListingAtTheAddress: 0 };
const how = { freshListingAtTheAddress: 0, listingThatGaveTheTrade: 0 };
let nameless = 0;
for (const [p, r] of Object.entries(ext.buildings)) {
  const template = ext.templates[r[0]] as RetailTemplate;
  if (!GENERIC.has(template) || r[3] || ext.names?.[p] || ext.units?.[p]?.length) continue;
  nameless++;
  const units = unitsOf.get(p.split('.').pop()!) ?? [], at: [number, number] = [r[1], r[2]];
  const lettered = (w: string) => (words.get(w) ?? []).some(q => metres(at, q[0], q[1]) < NEAR_SAME_M);
  const f = addressFill(at, units, byAddress, template, lettered);
  let word: string | undefined, line = '';
  if (f) {
    word = f.word; line = `${word} (${f.template}) ${f.place.address} ${f.place.refreshed}`; how.freshListingAtTheAddress++;
    let t = ext.templates.indexOf(f.template);
    if (t < 0) t = ext.templates.push(f.template) - 1;
    // a trade read earlier from another listing gives way to this one's own
    if (f.template !== template) { r[0] = t; delete ext.refine?.[p]; }
  } else {
    const got = tradeReceipt(receipts[p] ?? ''), w = got && boardName(got.name);
    if (got && w && !lettered(wordKey(w)) && receiptNames(got, known(openNames, got.name, at, '2024-01-01'), known(closedNames, got.name, at) && !known(openNames, got.name, at))) {
      word = w; line = `${word} [${ext.refine?.[p]}] ${got.address ?? `${got.distanceM} m, second source`}`; how.listingThatGaveTheTrade++;
    }
  }
  if (!word) {
    if (ext.refine?.[p]) left.tradeKnownNameUnsure++;
    else if (units.some(u => byAddress.has(addressKey(`${u.street} ${u.nr}`)!))) left.onlyOldOrUnfitListings++;
    else left.noListingAtTheAddress++;
    continue;
  }
  ext.buildings[p] = [r[0], r[1], r[2], word];
  (ext.names ??= {})[p] = word;
  letter(word, at[0], at[1]);
  log.push(line);
}
for (const l of log) console.log(l);
console.log(JSON.stringify({ nameless, named: log.length, ...how, left }));
if (process.argv.includes('--write')) { fs.writeFileSync(EXTRACT, JSON.stringify(ext)); console.log(`wrote ${EXTRACT}`); }
