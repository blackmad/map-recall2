// Names for fronts that show none (David 2026-12-22, Kalverstraat: "why no name?"). 852 fronts were filled from the
// building register's use alone ("winkelfunctie", "bijeenkomstfunctie") with no business behind them. The Foursquare join
// had met many of them and dropped the business because its category has no shopfront template (boutique, antique store,
// shoe repair, wine bar): the name was lost with the template. Here the name comes back by exact address, on the generic
// front where the kind has no template of its own. Applied by scripts/retail-ground/fill-by-address.ts.
import { fsqTags, upperFloorAddress } from './retailFsq.ts';
import { signWord, templateForTags, type RetailTemplate } from './retailTemplates.ts';

export interface AddressPlace { name: string; lat: number; lng: number; address: string | null; labels: readonly string[]; refreshed: string | null }
export interface AddressUnit { street: string; nr: number }
export interface AddressFill { template: RetailTemplate; word: string; place: AddressPlace }

/** Seen by the listing service this recently (the panoramas are of June 2025: older sightings may be the last tenant's). */
export const ADDRESS_FILL_FROM = '2025-06-01';
/** A listing's point this far from the pand is another street of that name, or a wrong point (m). */
export const ADDRESS_FILL_M = 80;

/** Kinds the Foursquare rules give no template, and the nearest one that draws them. */
const BY_LABEL: ReadonlyArray<readonly [RegExp, RetailTemplate]> = [
  [/Eyecare Store/, 'optician'], [/Wine Bar|Cocktail Bar|Beer Bar|Gay Bar/, 'cocktailBar'], [/Liquor Store|Wine Store/, 'wineShop'],
  [/Bubble Tea|Tea Room/, 'coffeeBar'], [/Pastry Shop/, 'bakery'], [/Antique Store|Vintage and Thrift/, 'secondHand'],
  [/Art Gallery/, 'gallery'], [/Men's Store|Women's Store|Clothing Store/, 'clothes'], [/Pet Supplies/, 'petShop'],
  [/Office Supply/, 'stationery'], [/Farmers Market/, 'greengrocer'], [/Cosmetics Store/, 'cosmetics'],
];
/** What a street-level shop can be; anything else at the address (a firm, a studio, a museum) is not the shop. */
const STREET_TRADE = /^(Retail|Dining and Drinking)( >|$)|Tailor|Laundr|Shoe Repair|Health and Beauty Service/;

/** Lower case without accents, spaces or marks, "1e" written out: how BAG and Foursquare spell one street alike. */
export function streetKey(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '').replace(/^(1e|1ste)/, 'eerste').replace(/^(2e|2de)/, 'tweede').replace(/^(3e|3de)/, 'derde');
}
export function addressKey(address: string | null): string | null {
  const m = /^(.*?)\s+(\d+)/.exec((address ?? '').trim());
  return m ? `${streetKey(m[1])} ${m[2]}` : null;
}
/** A listing's name as its board letters it: no legal form in front, and never cut inside a word (signWord stops at 14). */
export function boardName(name: string): string | undefined {
  const bare = name.replace(/^\s*(v\.?\s*o\.?\s*f\.?|b\.?\s*v\.?|firma)\s+/i, '').replace(/\s+(v\.?o\.?f\.?|b\.?v\.?)\s*$/i, '');
  const word = signWord(bare); if (!word) return undefined;
  const first = bare.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().match(/[A-Z0-9]+/)?.[0] ?? '';
  return !word.includes(' ') && first.startsWith(word) ? first.slice(0, 20) : word;
}
const wordKey = (w: string): string => w.toUpperCase().replace(/[^A-Z0-9]/g, '');

/** The template and lettered name of a listed place, or null when it is no street-level shop. */
export function placeFront(p: AddressPlace, fallback: RetailTemplate): { template: RetailTemplate; word: string } | null {
  const word = boardName(p.name);
  if (!word || !p.labels.some(l => STREET_TRADE.test(l))) return null;
  const tags = fsqTags(p.name, p.labels), known = tags ? templateForTags(tags) : null;
  const near = BY_LABEL.find(([re]) => p.labels.some(l => re.test(l)))?.[1];
  return { template: known ?? near ?? fallback, word };
}

/**
 * The business at a nameless front: the freshest listing at one of the pand's own ground-floor addresses. None when that
 * business is already lettered within reach (`lettered`: its words nearby, so one shop is not drawn twice).
 */
export function addressFill(at: readonly [number, number], units: readonly AddressUnit[], byAddress: ReadonlyMap<string, readonly AddressPlace[]>, fallback: RetailTemplate, lettered: (word: string) => boolean): AddressFill | null {
  const hits = units.flatMap(u => byAddress.get(`${streetKey(u.street)} ${u.nr}`) ?? []).filter(p => {
    const nr = /\s(\d+.*)$/.exec(p.address ?? '')?.[1];
    return (p.refreshed ?? '') >= ADDRESS_FILL_FROM && !upperFloorAddress(nr)
      && Math.hypot((p.lng - at[0]) * 67_955, (p.lat - at[1]) * 111_260) <= ADDRESS_FILL_M;
  }).sort((a, b) => (b.refreshed ?? '').localeCompare(a.refreshed ?? '') || a.name.localeCompare(b.name));
  for (const place of hits) {
    const f = placeFront(place, fallback);
    if (f && !lettered(wordKey(f.word))) return { ...f, place };
  }
  return null;
}
export { wordKey };

/** A receipt of data/retail-ground/generic-refine.json: which listing gave a nameless front its trade, and how it was met. */
export interface TradeReceipt { name: string; address: string | null; distanceM: number | null }
export function tradeReceipt(from: string): TradeReceipt | null {
  // `famGoods -> bike (-; overture bicycle_shop "Name" at Street 1 (address))` or `... "Name" 4.1 m)`; a named row has no `-`.
  const m = /\(-; \w+ .*?"(.+)" (?:at (.+) \(address\)|([\d.]+) m)\)$/.exec(from);
  return m ? { name: m[1], address: m[2] ?? null, distanceM: m[3] ? Number(m[3]) : null } : null;
}
/**
 * May the listing that gave the trade also give the name? By its own street-level address, yes; by distance alone only
 * when a second source knows the business there. Never once it is reported closed.
 */
export function receiptNames(r: TradeReceipt, second: boolean, closed: boolean): boolean {
  if (closed) return false;
  if (r.address) return !upperFloorAddress(/\s(\d+.*)$/.exec(r.address)?.[1]);
  return second;
}
