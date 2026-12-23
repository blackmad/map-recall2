/**
 * Which business stands behind a shopfront the game draws.
 *
 * The front is the authority: its board carries a word cut from a name ("KOFFIE CULTUUR" for Het Koffie Cultuur
 * Centrum), and the card may only speak about the business on the board. So a listing is matched to the drawn word, never
 * the other way round, and a front nobody lists keeps its word and gains nothing. Pure: scripts/shops/ and tests.
 */
import { parseGroundAddress, successorWord } from '../retailStaleness.js';
import { sameName } from '../retailSources.js';
import { signWord } from '../retailTemplates.js';

/** Committed input of the directory (scripts/shops/build-listings.ts). */
export const LISTINGS_FILE = 'data/shops/listings.json.gz';
/** OSM id, name, lng, lat, address, website, tags. */
export type OsmListing = [string, string, number, number, string, string, Record<string, string>];
/** Name, lng, lat, address, website, category, confidence %, source datasets. */
export type OvertureListing = [string, number, number, string, string, string, number, string];
export interface ListingsFile {
  version: 1;
  osm: { licence: string; at: string; rows: OsmListing[]; gone: OsmListing[] };
  overture: { licence: string; release: string; rows: OvertureListing[] };
}

export type ListingSource = 'osm' | 'gone' | 'fsq' | 'overture';
export interface Listing {
  source: ListingSource; name: string; lng: number; lat: number;
  /** "Street 12". */
  address?: string; website?: string; osmId?: string; tags?: Record<string, string>;
  /** FSQ category label. */
  category?: string;
}

/** Metres from a front within which a listing with the board's very word is its business. */
export const EXACT_REACH_M = 60;
/** The same for a listing that only resembles the word: near enough that a neighbour's look-alike loses. */
export const LOOSE_REACH_M = 30;

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/['’`´]/g, '').replace(/[^A-Z0-9]+/g, ' ').trim();
/** The board word a name gives, under any of the three rules that ever cut one. */
export function wordIsOf(word: string, name: string): boolean {
  const w = plain(word).replace(/ /g, '');
  return !!w && [signWord(name), successorWord(name), name].some(v => plain(v).replace(/ /g, '') === w);
}

/** Words on a board that name no business: company forms, articles, the city. */
const FILLER = /^(bv|vof|en|and|de|het|the|van|der|den|aan|in|op|bij|amsterdam|amstel|aemstel|horeca|stichting|[a-z]|\d+)$/;
/** Boards that only say the trade; any neighbour of that trade would match them. */
const TRADE_ONLY = /^(cafetaria|snack|snackbar|lunch|lunchroom|pizzeria|pizza|sportpark|restaurant|cafe|bar|eet|eethuis|kapper|kapsalon|bakkerij|slagerij|apotheek|tandarts|markt|winkel|shop|store|massage|tibetan|thai|thais|cuyp|centrum)$/;
const words = (s: string) => plain(s).toLowerCase().split(' ').filter(w => w && !FILLER.test(w));
/** One letter wrong, missing or extra (Dizingof / Dizinghof), or a word cut short (but not a shop named for its street: Warmoes / Warmoesstraat). */
function nearWord(a: string, b: string): boolean {
  if (a === b) return true;
  const [s, l] = a.length <= b.length ? [a, b] : [b, a];
  if (l.startsWith(s) && s.length >= 5 && !/(straat|gracht|plein|weg|kade|laan)/.test(l.slice(s.length))) return true;
  if (s.length < 6 || l.length - s.length > 1) return false;
  let i = 0; while (i < s.length && s[i] === l[i]) i++;
  return s.slice(s.length === l.length ? i + 1 : i) === l.slice(i + 1);
}
/** Every naming word on the board is in the listing's name, give or take a letter: "Happy Snacks" is not "Happy Döner". */
export function resembles(word: string, name: string): boolean {
  const board = words(word), listed = words(name);
  return board.join('').length >= 3 && !board.every(w => TRADE_ONLY.test(w)) && (board.every(w => listed.some(n => nearWord(w, n))) || nearWord(board.join(''), listed.join('')));
}

const RANK: Record<ListingSource, number> = { osm: 0, fsq: 1, overture: 2, gone: 3 };
/** Metres a source's word is worth: a record in today's map beats a nearer one from an older or thinner source. */
const RANK_M = 15;

/** The listing behind a board word: one whose name gives the word, else the nearest that clearly names the same business. */
export function listingForWord<L extends Listing>(word: string, near: ReadonlyArray<{ listing: L; m: number }>): { listing: L; exact: boolean } | null {
  const best = (list: ReadonlyArray<{ listing: L; m: number }>) =>
    [...list].sort((a, b) => a.m + RANK[a.listing.source] * RANK_M - b.m - RANK[b.listing.source] * RANK_M)[0]?.listing;
  const exact = best(near.filter(c => c.m <= EXACT_REACH_M && wordIsOf(word, c.listing.name)));
  if (exact) return { listing: exact, exact: true };
  const loose = best(near.filter(c => c.m <= LOOSE_REACH_M && resembles(word, c.listing.name)));
  return loose ? { listing: loose, exact: false } : null;
}

/** The website another source gives for the same business. */
export function websiteFrom(name: string, near: ReadonlyArray<{ listing: Listing; m: number }>): string | undefined {
  return near.filter(c => c.listing.website && c.m <= EXACT_REACH_M && sameName(name, c.listing.name))
    .sort((a, b) => RANK[a.listing.source] * 100 + a.m - RANK[b.listing.source] * 100 - b.m)[0]?.listing.website;
}

/** "KOH KITCHEN OF" -> "Koh Kitchen Of": how a front that nobody lists is written on a card. */
export const nameOfWord = (word: string): string =>
  word.replace(/(\s+(B\s?V|V\s?O\s?F|V\s?O))+$/i, '').toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, gap: string, c: string) => gap + c.toUpperCase());

/** The kind phrase of a drawn template, for a front whose listing says no kind. */
const TEMPLATE_KINDS: Readonly<Record<string, string>> = {
  bike: 'a bicycle shop', coffeeshop: 'a coffeeshop', smartshop: 'a smartshop', brownBar: 'a brown café', doner: 'a kebab shop', toko: 'a toko', butcher: 'a butcher',
  greengrocer: 'a greengrocer', florist: 'a florist', apotheek: 'a pharmacy', hairdresser: 'a hairdresser', turkishBakery: 'a Turkish bakery', bakery: 'a bakery',
  nuts: 'a nut and sweet shop', frites: 'a chip shop', cheese: 'a cheese shop', waffle: 'a waffle shop', pancake: 'a pancake restaurant', souvenir: 'a gift shop',
  books: 'a bookshop', tobacco: 'a tobacconist', phone: 'a phone shop', gelato: 'an ice-cream shop', exchange: 'a currency exchange', supermarket: 'a supermarket',
  chemist: 'a chemist', fastFood: 'a fast-food restaurant', pizza: 'a pizzeria', restaurant: 'a restaurant', cafe: 'a café', clothes: 'a clothing shop', shoes: 'a shoe shop',
  optician: 'an optician', opticien: 'an optician', telecom: 'a phone shop', cosmetics: 'a cosmetics shop', liquor: 'an off-licence', variety: 'a variety store', tattoo: 'a tattoo studio',
  snackbar: 'a snack bar', eatery: 'a place to eat', takeaway: 'a takeaway', boutique: 'a boutique', beautySalon: 'a beauty salon', minimarket: 'a convenience store',
  coffeeBar: 'a coffee bar', jeweller: 'a jeweller', furnishing: 'a furnishing shop', laundry: 'a laundry', fishmonger: 'a fishmonger', sportsShop: 'a sports shop',
  drugstore: 'a chemist', electronics: 'an electronics shop', wineShop: 'a wine shop', gallery: 'a gallery', homeShop: 'a homeware shop', secondHand: 'a second-hand shop',
  chocolatier: 'a chocolate shop', deli: 'a delicatessen', recordShop: 'a record shop', toyShop: 'a toy shop', petShop: 'a pet shop', hardware: 'a hardware shop',
  stationery: 'a stationery shop', tailor: 'a tailor', fitness: 'a gym', hotel: 'a hotel', cocktailBar: 'a cocktail bar', dentalClinic: 'a dentist', veterinary: 'a vet',
  lighting: 'a lighting shop', appliance: 'an appliance shop', queerBar: 'a queer bar', locksmith: 'a locksmith', estateAgent: 'an estate agent', travelAgency: 'a travel agency',
  garage: 'a garage', copyShop: 'a copy shop', erotic: 'an erotic shop', practice: 'a health practice', kidsClothes: 'a children’s clothing shop',
  ah: 'a supermarket', jumbo: 'a supermarket', dirk: 'a supermarket', etos: 'a chemist', kruidvat: 'a chemist', hema: 'a department store', action: 'a variety store', febo: 'a snack bar',
  stach: 'a delicatessen', sla: 'a salad bar', bruna: 'a bookshop', duck: 'a rubber duck shop', gallgall: 'an off-licence', mcdonalds: 'a fast-food restaurant',
  indian: 'an Indian restaurant', asian: 'an Asian restaurant', japanese: 'a Japanese restaurant', mexican: 'a Mexican restaurant', steakhouse: 'a steakhouse', yoga: 'a yoga studio',
};
/** `shop=*` values whose bare word makes a poor phrase ("a beauty", "a cannabis shop"). */
const OSM_KINDS: Readonly<Record<string, string>> = {
  beauty: 'a beauty salon', cannabis: 'a coffeeshop', jewelry: 'a jeweller', car: 'a car dealer', car_repair: 'a garage', alcohol: 'an off-licence', wine: 'a wine shop',
  mobile_phone: 'a phone shop', hairdresser_supply: 'a hairdressing supplier', interior_decoration: 'a homeware shop', houseware: 'a homeware shop', confectionery: 'a sweet shop',
  tobacco: 'a tobacconist', newsagent: 'a newsagent', gift: 'a gift shop', laundry: 'a laundry', dry_cleaning: 'a dry cleaner', tattoo: 'a tattoo studio', massage: 'a massage salon',
  travel_agency: 'a travel agency', pastry: 'a patisserie', chocolate: 'a chocolate shop', tailor: 'a tailor', copyshop: 'a copy shop', variety_store: 'a variety store',
  chemist: 'a chemist', cosmetics: 'a cosmetics shop', bag: 'a bag shop', second_hand: 'a second-hand shop', charity: 'a charity shop', estate_agent: 'an estate agent',
  smartshop: 'a smartshop', growshop: 'a growshop', headshop: 'a headshop', funeral_directors: 'a funeral director', pawnbroker: 'a pawnbroker', locksmith: 'a locksmith', watches: 'a watch shop',
  telecommunication: 'a phone shop', garden_centre: 'a garden centre', furnishing: 'a homeware shop', interior: 'a homeware shop', boutique: 'a boutique', stripclub: 'a strip club', childcare: 'a childcare centre',
  alternative: 'a complementary therapist', rehabilitation: 'a rehabilitation clinic', tyres: 'a tyre shop', spices: 'a spice shop', wigs: 'a wig shop', fuel: 'a filling station', artgallery: 'an art gallery',
  gold_buyer: 'a gold buyer', bathroom_furnishing: 'a bathroom shop', furniture: 'a furniture shop', outpost: 'a collection point', trade: 'a trade supplier',
  dentist: 'a dentist', doctors: 'a doctors’ practice', fashion_accessories: 'an accessories shop', hearing_aids: 'a hearing-aid shop', money_transfer: 'a money transfer office',
  bureau_de_change: 'a currency exchange', veterinary: 'a vet', e_cigarette: 'a vape shop', seafood: 'a fishmonger', erotic: 'an erotic shop', art: 'an art gallery',
};
export const osmKind = (value: string): string => OSM_KINDS[value.split(';')[0]] ?? '';
/** '' for a template that only says "some shop" (the families the register's use fills in). */
export const templateKind = (template: string): string => TEMPLATE_KINDS[template] ?? '';

/** Listing categories that name no trade. */
const VAGUE = /^(retail|dining and drinking|office|miscellaneous store|market|business and professional services|building|landmarks and outdoors|structure|event space|community and government|arts and entertainment|health and medicine|company|shopping (mall|plaza)|fashion retail|food and beverage retail)$/i;
/** "Retail > Fashion Retail > Bridal Store" -> "a bridal shop"; '' when it names no trade. */
export function categoryKind(category: string | undefined): string {
  const last = (category ?? '').split(' > ').pop()!.trim();
  if (!last || VAGUE.test(last)) return '';
  const words = last.toLowerCase().replace(/\bstore$/, 'shop').replace(/ and /g, ' and ');
  return `${/^[aeiou]/.test(words) ? 'an' : 'a'} ${words}`;
}

/** The chains drawn by a template of their own carry no word on their row. */
export const TEMPLATE_CHAIN_NAMES: Readonly<Record<string, string>> = {
  ah: 'Albert Heijn', jumbo: 'Jumbo', dirk: 'Dirk', etos: 'Etos', hema: 'HEMA', action: 'Action', febo: 'FEBO', stach: 'Stach', sla: 'SLA', bruna: 'Bruna', gallgall: 'Gall & Gall',
  mcdonalds: 'McDonald’s', kruidvat: 'Kruidvat',
};

const CUISINE_WORDS: Readonly<Record<string, string>> = { friture: 'chips', coffee_shop: 'coffee', ice_cream: 'ice cream', regional: 'Dutch', steak_house: 'steak' };
/** Cuisines that are nationalities or places are written with a capital. */
const PROPER = /^(dutch|italian|french|spanish|greek|turkish|indian|indonesian|surinamese|chinese|japanese|thai|vietnamese|korean|mexican|american|argentinian|brazilian|peruvian|moroccan|lebanese|israeli|ethiopian|eritrean|african|asian|mediterranean|european|portuguese|german|british|irish|syrian|persian|iranian|afghan|nepalese|caribbean|jewish|balkan|russian|polish|hungarian|swiss|belgian|australian|hawaiian|malaysian|georgian|egyptian|middle_eastern|latin_american|international)$/;
/**
 * One short line from what OpenStreetMap says, or '': an English description when a mapper wrote one, else the kitchen and
 * the practical tags. Nothing is inferred from the name or the kind.
 */
export function usefulLine(tags: Readonly<Record<string, string>> | undefined): string {
  if (!tags) return '';
  const written = (tags['description:en'] ?? '').trim();
  if (written) return written.length <= 160 ? written : `${written.slice(0, 157).replace(/\s+\S*$/, '')}…`;
  const cuisines = (tags.cuisine ?? '').split(/[;,]/).map(c => c.trim().toLowerCase()).filter(c => c && c !== 'yes' && c !== 'international').slice(0, 3)
    .map(c => { const words = CUISINE_WORDS[c] ?? c.replace(/_/g, ' '); return PROPER.test(c) ? words.replace(/\b\w/g, l => l.toUpperCase()) : words; });
  const bits: string[] = [];
  if (cuisines.length) bits.push(cuisines.join(', '));
  if (tags['diet:vegan'] === 'only') bits.push('fully vegan'); else if (tags['diet:vegetarian'] === 'only') bits.push('fully vegetarian');
  else if (tags['diet:vegan'] === 'yes') bits.push('vegan options'); else if (tags['diet:vegetarian'] === 'yes') bits.push('vegetarian options');
  if (tags.second_hand === 'only') bits.push('second-hand only');
  if (tags.organic === 'only') bits.push('organic only');
  if (tags.outdoor_seating === 'yes') bits.push('seats outside');
  if (tags.takeaway === 'yes') bits.push('takeaway'); else if (tags.takeaway === 'only') bits.push('takeaway only');
  const line = bits.join(' · ');
  return line ? line[0].toUpperCase() + line.slice(1) : '';
}

/** "nl:Artis" -> its page; '' for anything else. */
export function wikipediaUrl(tag: string | undefined): string {
  const m = /^([a-z]{2,3}):(.+)$/.exec((tag ?? '').trim());
  return m ? `https://${m[1]}.wikipedia.org/wiki/${encodeURIComponent(m[2].trim().replace(/ /g, '_')).replace(/%2C/g, ',').replace(/%3A/g, ':')}` : '';
}

/** A link as a card may show it: tracking parameters gone, pages that are no homepage (a map, a booking or delivery site) dropped. */
export function cleanWebsite(url: string | undefined): string {
  if (!url) return '';
  try {
    const u = new URL(/^[\w-]+(\.[\w-]+)+(\/|$)/.test(url) ? `https://${url}` : url);
    if (!/^https?:$/.test(u.protocol)) return '';
    if (/(^|\.)(google\.[a-z.]+|goo\.gl|g\.page|tripadvisor\.[a-z.]+|thuisbezorgd\.nl|ubereats\.com|deliveroo\.[a-z.]+|booking\.com|yelp\.[a-z.]+|foursquare\.com|wikipedia\.org|openstreetmap\.org|example\.(com|org)|detelefoongids\.nl)$/i.test(u.hostname)) return '';
    for (const k of [...u.searchParams.keys()]) if (/^(utm_|fbclid|gclid|y_source|ref$|source$)/i.test(k)) u.searchParams.delete(k);
    return u.href;
  } catch { return ''; }
}

const site = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };
/** A chain's homepage: the site most of its branches give, when at least two and half of them agree. */
export function commonHomepage(websites: readonly string[]): string {
  const n = new Map<string, string[]>();
  for (const w of websites) { const h = site(w); if (h) (n.get(h) ?? n.set(h, []).get(h)!).push(w); }
  const top = [...n].sort((a, b) => b[1].length - a[1].length)[0];
  return top && top[1].length >= 2 && top[1].length * 2 >= websites.length && !/facebook|instagram/.test(top[0]) ? `${new URL(top[1][0]).origin}/` : '';
}

/** Two written addresses name one ground-floor door. */
export const addressKey = (address: string | undefined): string | null => {
  const a = parseGroundAddress(address); return a && !a.upper ? `${a.street}|${a.nr}|${a.letter}` : null;
};
