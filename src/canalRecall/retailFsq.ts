// Lane r25-a-fsq-20261129: Foursquare OS Places (FSQ, Apache 2.0) as the third source for high-street shopfronts that
// OSM leaves blank. Precedence is OSM > Amsterdam horeca licence > FSQ: an FSQ place only ever fills a pand no OSM node
// and no other second source holds (second-sources.ts --source=fsq, build-templates.ts), and it takes the template an
// OSM node of the same kind would (templateForTags over the tags fsqTags maps it to).
//
// `?retailFsq=0` (RETAIL_FSQ=0 in Node) turns it off: shopfronts.ts ignores the extract's `fsq` rows, so those pands
// draw exactly as they did before FSQ was staged. Pure: Node scripts, tests and the browser.

export const RETAIL_FSQ_DEFAULT = true;
export function retailFsqEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]retailFsq=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? RETAIL_FSQ_DEFAULT : v === '1';
}
let cached: boolean | undefined;
/** The flag for this page, worker (engine/workerPool.ts forwards it) or process; a test sets `__canalRecallRetailFsq`. */
export function retailFsqOn(): boolean {
  const g = globalThis as { __canalRecallRetailFsq?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallRetailFsq === 'boolean') return g.__canalRecallRetailFsq;
  return (cached ??= retailFsqEnabled(g.location?.search ?? null, g.process?.env?.RETAIL_FSQ ?? null));
}

/**
 * FSQ category path -> the OSM tags a mapper would give the same business. The most specific matching path wins
 * (a rule matches its path and everything under it); `null` says "no shopfront template", which also stops a
 * broader rule (a cocktail bar is not a brown café). Only kinds some template draws, or that must be kept from a
 * broader rule's template, are listed; the rest of FSQ's 1,000-odd categories give no tags.
 */
export const FSQ_TAGS: Readonly<Record<string, Record<string, string> | null>> = {
  'Dining and Drinking > Bar': { amenity: 'bar' },
  'Dining and Drinking > Bar > Pub': { amenity: 'pub' },
  'Dining and Drinking > Bar > Cocktail Bar': null,
  'Dining and Drinking > Bar > Wine Bar': null,
  'Dining and Drinking > Bar > Lounge': null,
  'Dining and Drinking > Bar > Hotel Bar': null,
  'Dining and Drinking > Bar > Beer Garden': null,
  'Dining and Drinking > Bar > Rooftop Bar': null,
  'Dining and Drinking > Bar > Sports Bar': null,
  'Dining and Drinking > Bar > Gay Bar': null,
  'Dining and Drinking > Bar > Karaoke Bar': null,
  'Dining and Drinking > Bar > Hookah Bar': null,
  'Dining and Drinking > Cafe, Coffee, and Tea House': { amenity: 'cafe' },
  'Dining and Drinking > Cafe, Coffee, and Tea House > Coffee Shop': { amenity: 'cafe', cuisine: 'coffee_shop' },
  'Dining and Drinking > Juice Bar': { amenity: 'cafe' },
  'Dining and Drinking > Breakfast Spot': { amenity: 'cafe' },
  'Dining and Drinking > Bakery': { shop: 'bakery' },
  'Dining and Drinking > Dessert Shop > Ice Cream Parlor': { amenity: 'ice_cream' },
  'Dining and Drinking > Dessert Shop > Frozen Yogurt Shop': { amenity: 'ice_cream' },
  'Dining and Drinking > Snack Place': { amenity: 'fast_food' },
  'Dining and Drinking > Restaurant': { amenity: 'restaurant' },
  'Dining and Drinking > Restaurant > Fast Food Restaurant': { amenity: 'fast_food' },
  'Dining and Drinking > Restaurant > Burger Joint': { amenity: 'fast_food' },
  'Dining and Drinking > Restaurant > Fried Chicken Joint': { amenity: 'fast_food' },
  'Dining and Drinking > Restaurant > Hot Dog Joint': { amenity: 'fast_food' },
  'Dining and Drinking > Restaurant > Falafel Restaurant': { amenity: 'fast_food' },
  'Dining and Drinking > Restaurant > Turkish Restaurant > Doner Restaurant': { amenity: 'fast_food', cuisine: 'kebab' },
  'Dining and Drinking > Restaurant > Kebab Restaurant': { amenity: 'fast_food', cuisine: 'kebab' },
  'Dining and Drinking > Restaurant > Fish and Chips Shop': { amenity: 'fast_food' },
  'Dining and Drinking > Restaurant > Turkish Restaurant': { amenity: 'restaurant', cuisine: 'turkish' },
  'Dining and Drinking > Restaurant > Pizzeria': { amenity: 'restaurant', cuisine: 'pizza' },
  'Dining and Drinking > Restaurant > Asian Restaurant > Indonesian Restaurant': { amenity: 'restaurant', cuisine: 'indonesian' },
  'Dining and Drinking > Restaurant > Belgian Restaurant': { amenity: 'restaurant' },
  'Dining and Drinking > Food Truck': null,
  'Dining and Drinking > Food Court': null,
  'Retail > Fashion Retail': { shop: 'clothes' },
  'Retail > Fashion Retail > Shoe Store': { shop: 'shoes' },
  'Retail > Fashion Retail > Jewelry Store': { shop: 'jewelry' },
  'Retail > Fashion Retail > Fashion Accessories Store': { shop: 'fashion_accessories' },
  // FSQ files any small independent shop as a boutique (Paper And Tea, a tea shop, on Leidsestraat): no template.
  'Retail > Boutique': null,
  'Retail > Furniture and Home Store': { shop: 'furniture' },
  'Retail > Furniture and Home Store > Lighting Store': { shop: 'lighting' },
  'Retail > Gift Store': { shop: 'gift' },
  'Retail > Souvenir Store': { shop: 'souvenir' },
  'Retail > Bookstore': { shop: 'books' },
  'Retail > Flower Store': { shop: 'florist' },
  'Retail > Pharmacy': { amenity: 'pharmacy' },
  'Retail > Smoke Shop': { shop: 'tobacco' },
  'Retail > Marijuana Dispensary': { shop: 'cannabis' },
  'Retail > Sporting Goods Retail > Bicycle Store': { shop: 'bicycle' },
  'Retail > Computers and Electronics Retail > Mobile Phone Store': { shop: 'mobile_phone' },
  'Retail > Convenience Store': { shop: 'convenience' },
  'Retail > Food and Beverage Retail > Grocery Store': { shop: 'convenience' },
  'Retail > Food and Beverage Retail > Supermarket': { shop: 'supermarket' },
  'Retail > Food and Beverage Retail > Butcher': { shop: 'butcher' },
  'Retail > Food and Beverage Retail > Fruit and Vegetable Store': { shop: 'greengrocer' },
  'Retail > Food and Beverage Retail > Cheese Store': { shop: 'cheese' },
  'Retail > Food and Beverage Retail > Fish Market': { shop: 'seafood' },
  'Retail > Food and Beverage Retail > Candy Store': { shop: 'confectionery' },
  'Retail > Food and Beverage Retail > Chocolate Store': { shop: 'chocolate' },
  'Retail > Food and Beverage Retail > Gourmet Store': { shop: 'deli' },
  'Retail > Music Store': { shop: 'music' },
  'Retail > Record Store': { shop: 'music' },
  'Retail > Toy Store': { shop: 'toys' },
  'Retail > Pet Store': { shop: 'pet' },
  'Retail > Hardware Store': { shop: 'hardware' },
  'Retail > Stationery Store': { shop: 'stationery' },
  'Business and Professional Services > Tailor': { shop: 'tailor' },
  'Business and Professional Services > Veterinary Clinic': { amenity: 'veterinary' },
  'Sports and Recreation > Gym and Fitness': { leisure: 'fitness_centre' },
  'Travel and Transportation > Lodging > Hotel': { tourism: 'hotel' },
  'Dining and Drinking > Bagel Shop': { shop: 'bakery' },
  'Business and Professional Services > Health and Beauty Service': { shop: 'beauty' },
  'Business and Professional Services > Health and Beauty Service > Hair Salon': { shop: 'hairdresser' },
  'Business and Professional Services > Health and Beauty Service > Barbershop': { shop: 'hairdresser' },
  'Business and Professional Services > Health and Beauty Service > Nail Salon': { shop: 'beauty', beauty: 'nails' },
  'Business and Professional Services > Health and Beauty Service > Massage Clinic': { shop: 'massage' },
  'Business and Professional Services > Health and Beauty Service > Tattoo Parlor': { shop: 'tattoo' },
  'Business and Professional Services > Health and Beauty Service > Tanning Salon': null,
  'Business and Professional Services > Laundry Service': { shop: 'laundry' },
  'Business and Professional Services > Health and Beauty Service > Dry Cleaner': { shop: 'dry_cleaning' },
  'Business and Professional Services > Laundromat': { shop: 'laundry' },
  'Business and Professional Services > Financial Service > Currency Exchange': { amenity: 'bureau_de_change' },
  // Lane shop-sources-20261212 (feedback 3a9bf439, TTH Oldenbarneveldt): no "Health and Medicine" rule existed, so all
  // 694 fresh FSQ health places were dropped. A practice is tagged as a mapper would (templateForTags: a dentist or
  // doctor takes dentalClinic, a physio famHealth / the trades' practice plate); hospitals and medical centres are big
  // buildings, not a front, and stay unlisted. FSQ files pharmacies under Retail > Pharmacy (above).
  'Health and Medicine > Dentist': { amenity: 'dentist', healthcare: 'dentist' },
  'Health and Medicine > Physician': { amenity: 'doctors', healthcare: 'doctor' },
  'Health and Medicine > Physical Therapy Clinic': { healthcare: 'physiotherapist' },
};

/** The rule for one FSQ category path: the longest listed prefix (by whole segments), or undefined when none is listed. */
export function fsqRule(label: string): Record<string, string> | null | undefined {
  const parts = label.split(' > ');
  for (let n = parts.length; n > 0; n--) {
    const k = parts.slice(0, n).join(' > ');
    if (k in FSQ_TAGS) return FSQ_TAGS[k];
  }
  return undefined;
}

/** OSM-style tags for an FSQ place: its first category (FSQ lists the primary first) that any rule covers, with its name. */
export function fsqTags(name: string | null | undefined, labels: readonly string[] | null | undefined): Record<string, string> | null {
  for (const l of labels ?? []) {
    const r = fsqRule(l);
    if (r === undefined) continue;
    if (r === null) return null;
    // A Dutch coffeeshop filed as a coffee house: the name says which (templateForTags reads amenity=bar + the name).
    if (r.cuisine === 'coffee_shop' && /coffee ?shop/i.test(name ?? '') && !/coffee ?shop ?(&|and|en) ?/i.test(name ?? '')) return { amenity: 'bar', name: name ?? '' };
    // A dierenkliniek FSQ files as a doctor's office is a vet (Dierenkliniek De Wingerd, Wingerdweg 1).
    if (r.healthcare === 'doctor' && /dieren|veterin|\bvet\b/i.test(name ?? '')) return { amenity: 'veterinary', ...(name ? { name } : {}) };
    // A drogist FSQ files as a pharmacy is not an apotheek (blind A/B 2026-11-29: Natuurdrogist Van Gelder lost as one).
    if (r.amenity === 'pharmacy' && /drogist|drugstore|drogisterij/i.test(name ?? '')) return { shop: 'chemist', ...(name ? { name } : {}) };
    return { ...r, ...(name ? { name } : {}) };
  }
  return null;
}

/**
 * The staleness rule: a place FSQ has not refreshed since FSQ_FRESH_FROM is dropped (FSQ keeps unverified places open
 * for years). Measured on the high-street (b) fronts against panoramas (docs/reports/retail-fsq-20261129.md).
 */
export const FSQ_FRESH_FROM = '2024-01-01';
export function fsqFresh(dateRefreshed: string | null | undefined, dateClosed?: string | null): boolean {
  return !dateClosed && !!dateRefreshed && dateRefreshed >= FSQ_FRESH_FROM;
}

/** A Foursquare health practice (Health and Medicine > ...): it ranks below every other FSQ place on a pand and needs
 *  its own ground-floor address (fsqHealthGate). */
export const isFsqHealth = (label: string | null | undefined): boolean => /^Health and Medicine( >|$)/.test(label ?? '');
/**
 * An address with an upper-floor toevoeging: "94-1", "12 II", "3 hoog", "8-bov". A number range ("82-84") is not a
 * floor, nor a letter or the ground-floor H ("44-H", "105a").
 */
export function upperFloorAddress(housenumber: string | null | undefined): boolean {
  const m = /^\s*(\d+)\s*[a-zA-Z]?\s*[-\s/]+\s*(\S.*)$/.exec(housenumber ?? ''); if (!m) return false;
  const rest = m[2].trim(), d = /^(\d+)\b/.exec(rest);
  if (d) { const nr = Number(m[1]), e = Number(d[1]); return !(e > nr && e - nr <= 12); }
  return /^([1-9]\s*(e|ste|de)?\s*)?(hg|hoog)|^(i{1,3}|bov|boven)$/i.test(rest);
}
/**
 * Lane shop-sources-20261212: a health practice draws a front only at its own street-level address (a dentist on the
 * first floor is not the shop below it): it needs an address, and not an upper-floor one. The first health pass let
 * a dentist and a GP displace Shalom Shoarma, The Wax Bar and Nature Skins (FSQ places on the same pand) and put a
 * Geldersekade 94-1 practice on the ground floor.
 */
export function fsqHealthGate(label: string | null | undefined, housenumber: string | null | undefined): boolean {
  return !isFsqHealth(label) || (!!housenumber && !upperFloorAddress(housenumber));
}
