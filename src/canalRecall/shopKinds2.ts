// Lane shop-interiors-20261211 (default on since 2026-12-11; `?shopKinds2=0`, SHOP_KINDS2=0 turns it off): finer shop kinds than the published
// template, carried in the shop-templates extract's `refine` map (pand id -> template name) so every row's template
// index is unchanged and the flag off draws byte-identically.
//
// David's 12-11 ride notes: "coolblue is an appliance store, not a cellphone store" (8318be3f), "we should have an
// interior for lamp shops" (34fc9d56, Electro Walst), "pamela is not a sad brown bar" and "rainbow flags hanging
// outside explicit queer bars" (2011111c, 14c72c27). The `electronics` template meant phones for every shop=electronics.
//
//   lighting   shop=lighting | shop=electrical, and TYPE_FIXES below
//   appliance  shop=appliance, a Coolblue / MediaMarkt / Expert / BCC (appliance chains), shop=electronics + appliance=*
//   queerBar   amenity=bar|pub|nightclub|cafe with lgbtq=primary|only (OSM's explicit tag; `welcome` is not enough)
//
// Pure: the build script (scripts/retail-ground/build-shop-refine.ts) and the browser both import it.

export const CUISINE_TEMPLATES = ['pizzeria', 'japanese', 'asian', 'indian', 'steakhouse', 'mexican'] as const;
export type CuisineTemplate = (typeof CUISINE_TEMPLATES)[number];
export type RefinedTemplate = 'lighting' | 'appliance' | 'queerBar' | 'vape' | 'musicStore' | 'locksmith' | 'toko' | 'coffeeBar' | 'daycare' | CuisineTemplate
  | StudioTradeTemplate | 'turkishBakery';
/** Lane shopdata-20261217 (ride notes 62dfcbce Balanz, 78ec4674 Nortvi, 6bc0a2d5 Freitag, 0cfdfeb7 a carpet store,
 *  fd4b1574 a kids' clothing store): trades the published templates had no front or room for. */
export const STUDIO_TRADE_TEMPLATES = ['yoga', 'bags', 'carpet', 'kidsClothes', 'lingerie', 'shoeShop'] as const;
export type StudioTradeTemplate = (typeof STUDIO_TRADE_TEMPLATES)[number];

let cached: boolean | undefined;
/** The flag for this page, worker (engine/workerPool.ts forwards it) or process; a test sets `__canalRecallShopKinds2`. */
export function shopKinds2On(): boolean {
  const g = globalThis as { __canalRecallShopKinds2?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallShopKinds2 === 'boolean') return g.__canalRecallShopKinds2;
  return (cached ??= !/[?&]shopKinds2=0\b/.test(g.location?.search ?? '') && g.process?.env?.SHOP_KINDS2 !== '0');
}

/** Appliance chains by brand:wikidata (OSM tags them shop=electronics; ids read off the 2026-11 Overpass answer). */
const APPLIANCE_BRANDS: Readonly<Record<string, string>> = { Q4992516: 'Coolblue' };
const APPLIANCE_NAMES = /^(coolblue|media ?markt|expert|bcc|ep:|electro world|witgoed)/i;

/**
 * Sourced corrections where OSM's shop tag is wrong for the shop's trade (street-name policy: correct a clear error
 * only from a sourced fact, with its URL). Matched on name and street.
 */
export const TYPE_FIXES: ReadonlyArray<{ name: RegExp; street: string; refine: RefinedTemplate; source: string }> = [
  // OSM: shop=electronics. A lighting shop: its own site sells lamps and fittings; David's ride note 34fc9d56.
  { name: /^electro[- ]?walst$/i, street: 'Jan Pieter Heijestraat', refine: 'lighting', source: 'https://www.electrowalst.nl/ ; feedback 34fc9d56 (2026-12-11)' },
];

const hasCuisine = (list: string | undefined, re: RegExp) =>
  !!list && list.toLowerCase().split(/[;,]/).some(v => re.test(v.trim()));

/**
 * Cuisine-specific storefront refinement for independent restaurants (and select fast-food cuisines):
 * leaves doner, toko, frites, and pancake to their own dedicated templates in retailTemplates.ts.
 */
export function cuisineTemplateForTags(tags: Readonly<Record<string, string>>): CuisineTemplate | null {
  const { amenity, cuisine } = tags;
  if (amenity !== 'restaurant' && amenity !== 'fast_food') return null;
  const name = (tags.name ?? '').toLowerCase();
  // Dedicated templates already cover kebab/doner, toko/Indonesian/Surinamese, frites, and pancakes.
  if (hasCuisine(cuisine, /^(kebab|doner|döner|shawarma|indonesian|surinamese|chinese_indonesian|friture|fries|chips|pancakes?)$/)) return null;
  if (/\b(d[oö]ner|kebab|shoarma|shawarma|toko|roti)\b/.test(name)) return null;
  if (hasCuisine(cuisine, /^(pizza|italian|pasta|italian_pizza)$/) || (amenity === 'restaurant' && /\b(pizzeria|trattoria|osteria|ristorante)\b/.test(name))) return 'pizzeria';
  if (hasCuisine(cuisine, /^(japanese|sushi|ramen|izakaya|yakitori|udon|soba|teppanyaki|okonomiyaki|donburi|katsu|bento|matcha)$/)
    || /\b(sushi|ramen|izakaya|yakitori|matcha|manoto|akitsu|tokyo|kyoto|osaka|udon|soba|bento|teppanyaki|teriyaki|omakase|okonomiyaki|katsu|donburi)\b/.test(name)) return 'japanese';
  if (hasCuisine(cuisine, /^(chinese|thai|korean|vietnamese|asian|noodle|dim_sum|cantonese|sichuan|malaysian|nepalese_tibetan|oriental)$/)
    || (amenity === 'restaurant' && /\b(dim ?sum|pho\b|bibimbap|hot ?pot|noodle)\b/.test(name))) return 'asian';
  if (hasCuisine(cuisine, /^(indian|nepalese|pakistani|sri_lankan|bangladeshi|curry)$/) || (amenity === 'restaurant' && /\b(tandoori|masala|maharaja|taj mahal|namaste|bollywood)\b/.test(name))) return 'indian';
  if (hasCuisine(cuisine, /^burger$/) || (amenity === 'restaurant' && (hasCuisine(cuisine, /^(steak_house|argentinian|grill|barbecue|steak)$/) || /\b(steak ?house|grill ?room|argentijns|gaucho|el rancho)\b/.test(name)))) return 'steakhouse';
  if (hasCuisine(cuisine, /^(mexican|tacos|burrito|tex-mex|colombian|peruvian|latin_american|spanish|tapas)$/) || /\b(taqueria|cantina|tapas)\b/.test(name)) return 'mexican';
  return null;
}

/**
 * Known explicit Amsterdam queer bars (feedback 14c72c27 / 2011111c): matched alongside OSM `lgbtq=primary|only`
 * so iconic venues (Pamela, Café 't Mandje, Prik, Saarein, Taboo, Bar Buka, SoHo, etc.) reliably fly a 3D rainbow flag
 * and show a bright modern bar interior even when OSM omits the `lgbtq` tag.
 */
export const KNOWN_QUEER_BARS = /^(pamela\b|(caf[eé]\s+)?'?t\s+mandje\b|prik\b|saarein\b|taboo\b|bar\s+buka\b|soho\b|spijker(\s+bar)?\b|(the\s+)?queen'?s\s+head\b|lellebel\b|bar\s+blend\b|caf[eé]\s+montmartre\b|amstel\s+(fifty\s*four|54)\b|club\s+nyx\b|exit(\s+club)?\b|de\s+trut\b)/i;

/** Asian supermarkets / toko groceries by name (feedback 171d2e91). */
const ASIAN_GROCER_NAMES = /\b(amazing oriental|oriental|hong ?kong|wah nam hong|dun yong|tjin|kam yin|sun ming|shilla|seoul|asian ?(food|market|super|grocery)|eko ?asia|lucky ?mart|toko)\b/i;

/** Specialty coffee roasters & artisanal coffee bars (feedback c544841b). */
const SPECIALTY_COFFEE_NAMES = /\b(roast(er|ers|ery|ing)?|specialty|espresso ?bar|koffie ?bar|koffiebranderij|trakteren|uncommon|lot ?61|bocca|friedhats|dak\b|back to black|scandinavian embassy|rum baba|white label|monks|toki|wakuli|fuku|coffee ?company)\b/i;

/** Turkish bakery-café names (simit, börek, poğaça; fırın is a bakery; a pide salon is a restaurant). */
export const SIMIT_NAMES = /\b(simit|b[oö]rek|po[gğ]a[cç]a|f[ıi]r[ıi]n[ıi]?)\b/i;
/** Bag and luggage brands with their own stores in Amsterdam (each sells bags, not clothes). */
const BAG_BRANDS = /^(freitag|nortvi|samsonite|rimowa|kipling|eastpak|tumi|bagage ?center|the little green bag|o my bag|mandarina duck|longchamp|tosca blu|cowboysbag|cowboysbelt|bric'?s|delsey)\b/i;
const YOGA_NAMES = /\b(yoga|pilates|ashtanga|vinyasa|bikram|kundalini)\b/i;
const KIDS_NAMES = /\b(kids?|kinder(kleding|mode|winkel)?|baby|babies|bambini|enfants?|petit bateau)\b/i;
/** Lingerie shops (David 2026-12-19: lingerie is a generic kind; Evenstars, Mary-Ann, Salon de Lingerie). */
const LINGERIE_NAMES = /\b(lingerie|bad- ?& ?beenmode|corsetry|corsets?|underwear|ondergoed)\b/i;
const CARPET_NAMES = /\b(tapijt(en)?|vloerkleed|vloerkleden|karpet(ten)?|carpets?|rugs?|kelim|perzisch)\b/i;

/** The studio trades from OSM-style tags (also the tags fsqTags gives a Foursquare place), or null. */
export function studioTradeForTags(tags: Readonly<Record<string, string>>): StudioTradeTemplate | null {
  const name = (tags.name ?? '').trim(), { shop, leisure, amenity } = tags;
  const sport = tags.sport ?? '';
  if (shop === 'bag' || shop === 'luggage' || (!!shop && BAG_BRANDS.test(name)) || (!shop && !amenity && BAG_BRANDS.test(name))) return 'bags';
  const food = /^(cafe|restaurant|bar|pub|fast_food)$/.test(amenity ?? '');
  if (/\b(yoga|pilates)\b/.test(sport) && !food) return 'yoga';
  if (YOGA_NAMES.test(name) && !food && (!shop || shop === 'yes') && (!!leisure || amenity === 'studio' || !amenity)) return 'yoga';
  if (shop === 'carpet' || ((shop === 'flooring' || shop === 'interior_decoration' || shop === 'furniture') && CARPET_NAMES.test(name))) return 'carpet';
  if ((shop === 'clothes' || shop === 'baby_goods' || shop === 'shoes') && (/^(children|babies|baby|kids)\b/.test(tags.clothes ?? '') || shop === 'baby_goods' || KIDS_NAMES.test(name))) return 'kidsClothes';
  if (shop === 'shoes') return 'shoeShop';
  if ((shop === 'clothes' || shop === 'boutique' || shop === 'fashion') && (/\b(underwear|lingerie)\b/.test(tags.clothes ?? '') || LINGERIE_NAMES.test(name))) return 'lingerie';
  return null;
}

/**
 * The refined template a Foursquare place asks for from its category path (the tags fsqTags gives lose the trade:
 * "Luggage Store" and "Children's Clothing Store" are both shop=clothes there), or null. Lane shopdata-20261217.
 */
export function refinedTemplateForFsq(name: string, labels: readonly string[]): RefinedTemplate | null {
  for (const l of labels) {
    if (/> Luggage Store$/.test(l)) return 'bags';
    if (/> (Yoga|Pilates) Studio$/.test(l)) return 'yoga';
    if (/> Carpet Store$|> Carpet and Flooring Contractor$/.test(l)) return 'carpet';
    if (/> Children's Clothing Store$|> Baby Store$/.test(l)) return 'kidsClothes';
    if (/> Lingerie Store$/.test(l)) return 'lingerie';
    if (/> Shoe Store$/.test(l)) return 'shoeShop';
    if (/^Dining and Drinking > (Bakery|Cafe|Restaurant > Turkish Restaurant)/.test(l) && SIMIT_NAMES.test(name)) return 'turkishBakery';
  }
  if (BAG_BRANDS.test(name.trim())) return 'bags';
  return null;
}

/** The refined template an OSM POI's tags ask for, or null (the row keeps its published template). */
export function refinedTemplateForTags(tags: Readonly<Record<string, string>>): RefinedTemplate | null {
  const name = (tags.name ?? '').trim();
  const fix = TYPE_FIXES.find(f => f.name.test(name) && (!tags['addr:street'] || tags['addr:street'] === f.street));
  if (fix) return fix.refine;
  const { amenity, shop, craft, office, tourism } = tags;
  if (amenity && /^(bar|pub|nightclub|cafe)$/.test(amenity) && (/^(primary|only)$/.test(tags.lgbtq ?? '') || KNOWN_QUEER_BARS.test(name))) return 'queerBar';
  // Pass 3 Lane K (feedback 49443449): Dutch kinderopvang / daycare chains (Partou, CompaNanny, Kindergarden, etc.).
  const isDaycareExplicit = /\b(kinderdagverblijf|kinderopvang|kindercentrum|peuterspeelzaal|buitenschoolse opvang|bso|cr[eè]che|daycare|partou|compananny|kindergarden|smallsteps|korein|woest zuid|blos kinderopvang|hero kindercentra|hestia kinderopvang|impuls kinderopvang)\b/i.test(name);
  const isDaycareShortChain = /^(partou|compananny|kindergarden|smallsteps|blos|korein|hero|hestia|woest zuid|impuls)\b/i.test(name);
  if (amenity === 'kindergarten' || amenity === 'childcare' || isDaycareExplicit
    || (isDaycareShortChain && (amenity === 'school' || !!office || !shop || shop === 'yes'))) return 'daycare';
  // Pass 3 Lane K (feedback c264913e): art cafes classify as coffeeBar, never office.
  const isArtContext = shop === 'art' || tourism === 'gallery' || amenity === 'arts_centre' || amenity === 'studio' || /\b(art|artsy|atelier|gallery|galerie)\b/i.test(name);
  if (/\b(artsy avenue|art ?caf[eé]|atelier ?caf[eé]|kunst ?caf[eé]|gallery ?caf[eé])(?![a-z])/i.test(name)
    || (amenity === 'cafe' && (isArtContext || !!office))
    || (amenity !== 'pub' && isArtContext && /\b(caf[eé]|koffie|coffee|bar)(?![a-z])/i.test(name))
    || (!!office && /\b(caf[eé]|koffie|coffee|espresso)(?![a-z])/i.test(name))) return 'coffeeBar';
  if (shop === 'lighting' || shop === 'electrical') return 'lighting';
  if (shop === 'appliance') return 'appliance';
  // Lane fb-shop-extent-20261213 (note 8318be3f, Coolblue classified as cellphone instead of appliance):
  // match appliance chains across electronics, mobile_phone, computer, consumer_electronics, electrical, and generic shop=yes.
  const isApplianceBrand = !!(APPLIANCE_BRANDS[tags['brand:wikidata'] ?? ''] || APPLIANCE_NAMES.test(tags.brand ?? name) || APPLIANCE_NAMES.test(name));
  if (isApplianceBrand && (shop === 'electronics' || shop === 'mobile_phone' || shop === 'computer' || shop === 'consumer_electronics' || shop === 'electrical' || shop === 'yes')) return 'appliance';
  if (shop === 'electronics' && tags.appliance) return 'appliance';
  // Lane shopdata-20261217: yoga and pilates studios (OSM leisure=fitness_centre with sport=yoga, or the name), bag and
  // luggage shops (shop=bag / luggage; Freitag and Nortvi), carpet and rug shops, and children's clothing.
  const studio = studioTradeForTags(tags);
  if (studio) return studio;
  // A simit / börek / pide bakery-café is a Turkish bakery, whatever amenity OSM gives it (Simit Paleis, ab430234).
  if ((amenity === 'cafe' || amenity === 'restaurant' || amenity === 'fast_food' || shop === 'bakery' || shop === 'pastry') && SIMIT_NAMES.test(name)) return 'turkishBakery';
  // Pass 2 Lane F + Pass 3 Lane K: vape shop (92265097), piano/music instrument store (a1a86844, d3235533),
  // Asian supermarket/toko (171d2e91), specialty coffee roaster/bar (c544841b).
  if (shop === 'e-cigarette' || shop === 'vape' || (shop === 'tobacco' && /\b(vape|vapor|e-?sigaret|e-?cig|shisha)\b/i.test(name))) return 'vape';
  if (shop === 'musical_instrument' || craft === 'musical_instrument' || craft === 'piano_tuner'
    || (shop === 'music' && /\b(piano|piano'?s|vleugel|clavis|cristofori|keymusic|bax ?music|muziek(handel|winkel|huis)?|gitaar|guitar|viool|violin|instrument|muziekinstrument|brass|drum|synth|orgel|klavier|harp|cello)\b/i.test(name))
    || (!!shop && shop !== 'vacant' && /\b(piano|piano'?s|vleugel|clavis|cristofori|keymusic|muziekinstrument)\b/i.test(name))) return 'musicStore';
  if ((shop === 'supermarket' || shop === 'convenience' || shop === 'greengrocer' || shop === 'deli' || shop === 'asian' || shop === 'food') && ASIAN_GROCER_NAMES.test(name)) return 'toko';
  if ((amenity === 'cafe' || shop === 'coffee') && SPECIALTY_COFFEE_NAMES.test(name)) return 'coffeeBar';
  return cuisineTemplateForTags(tags);
}

/** The template a row draws: its refinement with the flag on, else the published one. */
export function refinedTemplate(published: string, refine: string | undefined, on = shopKinds2On()): string {
  return on && refine ? refine : published;
}
