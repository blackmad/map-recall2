// Independent-business shopfront templates (lane retail-categories-20261128; David 2026-11-28: "I notice a lot of empty
// retail fronts - what other sorts of retail categories would we need to add to get better coverage on high streets?").
//
// The census of the fifteen ridden high streets (scripts/retail-ground/high-street-census.ts,
// docs/reports/retail-categories-20261128.md) found 947 shop ground floors drawn as the plain measured pui with no
// template; 669 of them have an OSM business whose category no template covers. The type templates for those
// categories existed only for chains (retailTemplates.ts CHAIN_TYPE_TEMPLATES, drawn under the chain's own board), so an
// independent restaurant, boutique, takeaway, salon or minimarket drew an empty window. These templates give the
// independents a front of their kind, lettered with the business's name, its window the existing goods cell of the
// kind (retailGoods.ts), so no texture layer is added.
//
// Looks read from 13-14 panorama cuts per category on those streets (data.amsterdam.nl panoramas, CC BY 4.0;
// scripts/retail-ground/front-photos.ts, contact sheets scripts/retail-ground/category-contact.ts):
//   eatery       restaurants: a dark charcoal board or none, cream letters, warm dim room with tables.
//   takeaway     fast food: a charcoal board, white letters, lit counter and menu.
//   boutique     clothes, shoes, bags: a pale board or plain surround, dark small letters, a lit room of racks.
//   beautySalon  beauty, nails, massage: white surrounds and board, small dark letters, the treatment chair.
//   minimarket   independent supermarkets and night shops: white board, red letters, packed lit shelves.
//   coffeeBar    cafés that are not brown cafés: a pale front, small letters, a warm room with tables.
//
// `?retailIndie=0` (RETAIL_INDIE=0 in Node) turns them off: templateForTags returns what it did before and a staged row
// of one of these templates is not drawn (the front is the plain pui, as before). Absent rows: nothing changes.
// Only templates in INDIE_ACCEPTED draw; a category that lost its blind A/B stays off.
import type { GoodsKind } from './retailGoods.js';
import { retailIndie2On } from './retailIndie2.js';
import { SALON3 } from './retailR3.js';
import { retailIndie3On } from './retailIndie3.js';

// Lane retail-r2-20261129 appends jewellers, furniture and interior shops, launderettes and vishandels (INDIE_R2); with
// `?retailIndie2=0` (retailIndie2.ts) they are not classified or drawn, so indices and round 1 are unchanged.
export const INDIE_TEMPLATES = ['eatery', 'takeaway', 'boutique', 'beautySalon', 'minimarket', 'coffeeBar', 'jeweller', 'furnishing', 'laundry', 'fishmonger',
  // Lane r25-c-shop-looks-20261129 (INDIE_R4, `?retailIndie3=0` off): the census's next trades, then five trade families.
  'sportsShop', 'drugstore', 'opticien', 'electronics', 'wineShop', 'gallery', 'famFood', 'famGoods', 'famServices', 'famHealth', 'famHoreca', 'homeShop', 'secondHand'] as const;
/** Lane storefronts-3d-20261208: high-signal subcategories broken out of famFood/famGoods/famServices/famHoreca/famHealth, appended after 'vacant' in RETAIL_TEMPLATES so existing indices stay unchanged. */
export const INDIE_BREAKOUT_TEMPLATES = [
  'chocolatier', 'deli', 'recordShop', 'toyShop', 'petShop', 'hardware', 'stationery',
  'tailor', 'fitness', 'hotel', 'cocktailBar', 'dentalClinic', 'veterinary',
  // Lane shop-interiors-20261211 (shopKinds2.ts, `?shopKinds2=1`): refinements a row takes only through the extract's
  // `refine` map with the flag on; appended last so every index above is unchanged.
  'lighting', 'appliance', 'queerBar',
  // Lane shop-tenant-data-20261211 (shopTrades.ts, `?shopTrades=0` off): trades a row takes only through the extract's
  // `trade` map; appended last so every index above is unchanged.
  'locksmith', 'estateAgent', 'travelAgency', 'garage', 'copyShop', 'erotic', 'office', 'practice',
  // Cuisine-specific restaurant storefronts (shopKinds2.ts, `?shopKinds2=0` off): refined from `eatery` / `takeaway`
  // via OSM `cuisine=*`; appended last so every existing template index stays unchanged.
  'pizzeria', 'japanese', 'asian', 'indian', 'steakhouse', 'mexican',
  // Pass 2 Lane F (feedback 92265097 vape shop, a1a86844 piano/music instrument store): appended last so indices stay unchanged.
  'vape', 'musicStore',
  // Pass 3 Lane K (feedback 49443449 Partou / Dutch kinderopvang chains): appended last so indices stay unchanged.
  'daycare',
  // Lane shopdata-20261217 (shopKinds2.ts STUDIO_TRADE_TEMPLATES; notes 62dfcbce, 78ec4674, 6bc0a2d5, 0cfdfeb7, fd4b1574):
  // yoga/pilates studios, bag and luggage shops, carpet shops, children's clothing; appended last.
  'yoga', 'bags', 'carpet', 'kidsClothes',
  // David 2026-12-19 (note b72d59e7 Evenstars): lingerie is its own generic kind, not a boutique. Appended last.
  'lingerie',
  // P1 #7 (lane storefronts-boutique-20261219): independent shoe shops refined out of generic boutique. Appended last.
  'shoeShop',
  // Store backlog 2026-12-21 (family census: 13 casinos and arcades drew a generic horeca or services front). Appended last.
  'casino',
] as const;
export type IndieTemplate = (typeof INDIE_TEMPLATES)[number] | (typeof INDIE_BREAKOUT_TEMPLATES)[number];

export const RETAIL_INDIE_DEFAULT = true;
export function retailIndieEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]retailIndie=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? RETAIL_INDIE_DEFAULT : v === '1';
}
let cached: boolean | undefined;
/** The flag for this page, worker (engine/workerPool.ts forwards it) or process; a test sets `__canalRecallRetailIndie`. */
export function retailIndieOn(): boolean {
  const g = globalThis as { __canalRecallRetailIndie?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallRetailIndie === 'boolean') return g.__canalRecallRetailIndie;
  return (cached ??= retailIndieEnabled(g.location?.search ?? null, g.process?.env?.RETAIL_INDIE ?? null));
}

/** The templates that won their blind photo A/B (photo | today | with, fresh opus judge, 4 fronts each on Javastraat, Van
 *  Woustraat, Utrechtsestraat, Albert Cuypstraat, Ferdinand Bolstraat, Jan Pieter Heijestraat; 2026-11-29, sheets from
 *  scripts/retail-ground/category-ab.ts). with : today : same-or-unjudgeable
 *    coffeeBar 3:0:1, takeaway 2:0:2, boutique 2:1:1, minimarket 2:1:1   accepted
 *    eatery 1:2:1, beautySalon 1:2:1                                      lost: many real restaurant and salon fronts are
 *      dark glass with no board, and a board and a room the photo lacks read worse than the plain pui. Their rows stay
 *      staged and undrawn; a later look (no board unless the photo has one) can re-run the A/B. */
export const INDIE_ACCEPTED: ReadonlySet<IndieTemplate> = new Set<IndieTemplate>(['takeaway', 'boutique', 'minimarket', 'coffeeBar']);
/** Lane retail-r2-20261129: the templates round 2 adds or re-looks (`?retailIndie2=0` off). */
export const INDIE_R2: ReadonlySet<IndieTemplate> = new Set<IndieTemplate>(['eatery', 'jeweller', 'furnishing', 'laundry', 'fishmonger']);
/** Round 2's that won their blind A/B (INDIE_R2_VERDICTS); drawn only with `retailIndie2` on. */
export const INDIE_R2_ACCEPTED: ReadonlySet<IndieTemplate> = new Set<IndieTemplate>(['eatery', 'jeweller', 'furnishing', 'laundry', 'fishmonger']);
export const isIndieTemplate = (t: string): t is IndieTemplate =>
  (INDIE_TEMPLATES as readonly string[]).includes(t) || (INDIE_BREAKOUT_TEMPLATES as readonly string[]).includes(t);
/** An indie template draws: the flag is on and it won its A/B (round 2's: with `retailIndie2` on, round 1's: not re-looked). */
export const indieDrawn = (t: string): boolean => isIndieTemplate(t) && retailIndieOn()
  && (INDIE_R4.has(t) ? retailIndie2On() && retailIndie3On() && INDIE_R4_ACCEPTED.has(t)
    : t === 'beautySalon' && retailIndie2On() && retailIndie3On() && SALON4_ACCEPTED ? true
    : t === 'beautySalon' && retailIndie2On() && SALON3.on() ? SALON3_ACCEPTED
    : retailIndie2On() && INDIE_R2.has(t) ? INDIE_R2_ACCEPTED.has(t) : INDIE_ACCEPTED.has(t));
/** Lane r25-c-shop-looks-20261129: round 4's templates (`?retailIndie3=0` off: not classified, not drawn). */
export const INDIE_R4: ReadonlySet<IndieTemplate> = new Set<IndieTemplate>([
  'sportsShop', 'drugstore', 'opticien', 'electronics', 'wineShop', 'gallery', 'famFood', 'famGoods', 'famServices', 'famHealth', 'famHoreca', 'homeShop', 'secondHand',
  ...INDIE_BREAKOUT_TEMPLATES,
]);
/** Round 4's that won or tied their blind A/B (fresh opus judge, 32 sheets photo | A | B, sides shuffled, seed 29;
 *  docs/reports/retail-r4-20261129.md). with : today : same
 *    sportsShop 2:0:0, secondHand 2:0:0, famGoods 2:0:1, homeShop 1:0:1, opticien 1:0:1, famHoreca 1:0:0   won
 *    electronics 1:1:0, famFood 1:1:0, famServices 1:1:0                                              tied
 *  Round 4b (second blind, fresh opus judge, 23 sheets, seed 31), after round 4's holds:
 *    drugstore 3:2:2 (dark board; the green one lost 1:2:0; Body & Beauty and Pink Gellac now win)
 *    wineShop 4:0:3 (no board, the name on a dark head band; the board lost 0:1:2)
 *    gallery 3:1:2 (round 4's only sheet was blocked), famHealth 2:0:1 (healthcare=* nodes from the broad cache)  won */
export const INDIE_R4_ACCEPTED: ReadonlySet<IndieTemplate> = new Set<IndieTemplate>([
  'sportsShop', 'opticien', 'electronics', 'famFood', 'famGoods', 'famServices', 'famHoreca', 'homeShop', 'secondHand', 'drugstore', 'wineShop', 'gallery', 'famHealth',
  ...INDIE_BREAKOUT_TEMPLATES,
]);
/** Lane r25-c: the salon's fourth look (INDIE_R4_LOOKS) won its blind A/B, 3:2:2 (wins Change laserclinic, Vief, Juni
 *  nails; losses JDz and &Brows, white-framed fronts with no board); drawn only with `retailIndie3` on. */
export const SALON4_ACCEPTED: boolean = true;

/** Lane retail-r3-20261129: the dark-glass salon (INDIE_R3_LOOKS) LOST its blind A/B (fresh opus judge, 6 fronts on
 *  Javastraat, Van Woustraat, Albert Cuypstraat, Ferdinand Bolstraat, Overtoom, Haarlemmerdijk: with 0, today 4, same 2,
 *  two photos blocked). The judged salons are cream or white painted fronts with a light or no board; a black board and
 *  frame read worse than the plain pui. Held: the rows stay staged and undrawn, `salon3` changes nothing while false. */
export const SALON3_ACCEPTED: boolean = false;

const has = (list: string | undefined, re: RegExp) => !!list && list.toLowerCase().split(/[;,]/).some(v => re.test(v.trim()));
/**
 * The independent template for an OSM business no other rule claims (retailTemplates.ts templateForTags calls this
 * last, so every chain and type rule keeps its pands), or null. Upper-floor businesses are the caller's to drop.
 */
export function indieTemplateForTags(tags: Record<string, string>): IndieTemplate | null {
  if (!retailIndieOn()) return null;
  const { amenity, shop } = tags;
  if (amenity === 'restaurant') return 'eatery';
  if (amenity === 'fast_food') return 'takeaway';
  if (amenity === 'cafe') return 'coffeeBar';
  if (shop === 'clothes' || shop === 'shoes' || shop === 'bag' || shop === 'boutique' || shop === 'fashion_accessories' || shop === 'fashion') return 'boutique';
  if (shop === 'beauty' || shop === 'massage' || shop === 'nails' || has(tags.beauty, /^nails$/)) return 'beautySalon';
  if (shop === 'convenience' || shop === 'supermarket') return 'minimarket';
  if (!retailIndie2On()) return null;
  // Lane retail-r2-20261129: the census's next categories (jewelry 20, furniture and interior 21, laundry and dry
  // cleaning 11, seafood 10 generic fronts on the 22 streets).
  if (shop === 'jewelry' || shop === 'watches') return 'jeweller';
  if (shop === 'furniture' || shop === 'interior_decoration' || shop === 'lighting' || shop === 'bed') return 'furnishing';
  if (shop === 'laundry' || shop === 'dry_cleaning') return 'laundry';
  if (shop === 'seafood') return 'fishmonger';
  if (!retailIndie3On()) return null;
  return indieR4ForTags(tags);
}

// Lane r25-c-shop-looks-20261129: round 4. The census's next trades (sports 23, chemist/cosmetics/perfumery 34,
// optician 31, electronics and phone repair 40, wine and drink 56, art and galleries 53 generic fronts in the inner
// city), then the trade families: any business whose trade is known but no template claims draws its family's front
// (food, goods, services, health, horeca) instead of the plain pui. Vacant and disused units are not a trade.
const R4_FOOD = /^(deli|tea|coffee|chocolate|pasta|spices|farm|health_food|dairy|frozen_food|food|organic|wholesale|beverages_food|cannery|caterer|herbalist|patisserie)$/;
const R4_SERVICES = /^(tailor|shoe_repair|copyshop|travel_agency|ticket|locksmith|key_cutter|photo|photo_studio|funeral_directors|pawnbroker|money_lender|rental|storage_rental|printing|repair|tailor;dry_cleaning|estate_agent|insurance|lottery|bookmaker|internet_cafe|car_rental|bicycle_rental|post_office|travel)$/;
const R4_HEALTH = /^(dentist|doctors|clinic|veterinary|hospital|medical_supply|physiotherapist|alternative|psychotherapist|optometrist|podiatrist|speech_therapist|audiologist|counselling|nursing|rehabilitation|laboratory|blood_donation|occupational_therapist|dietitian)$/;
const R4_HORECA = /^(bar|nightclub|hookah_lounge|casino|biergarten|stripclub|music_venue|karaoke_box|gambling|adult_gaming_centre|amusement_arcade|escape_game|hotel|hostel|guest_house|apartment)$/;
export function indieR4ForTags(tags: Record<string, string>): IndieTemplate | null {
  const { amenity, shop, craft, office, healthcare, tourism, leisure } = tags;
  const name = (tags.name ?? '').trim();
  if (shop === 'vacant' || tags['disused:shop'] || tags['disused:amenity']) return null;
  // Pass 3 Lane K (feedback 49443449 Partou / kinderopvang chains): dedicated daycare/kinderopvang archetype before famServices.
  const isDaycareExplicit = /\b(kinderdagverblijf|kinderopvang|kindercentrum|peuterspeelzaal|buitenschoolse opvang|bso|cr[eè]che|daycare|partou|compananny|kindergarden|smallsteps|korein|woest zuid|blos kinderopvang|hero kindercentra|hestia kinderopvang|impuls kinderopvang)\b/i.test(name);
  const isDaycareShortChain = /^(partou|compananny|kindergarden|smallsteps|blos|korein|hero|hestia|woest zuid|impuls)\b/i.test(name);
  if (amenity === 'kindergarten' || amenity === 'childcare' || isDaycareExplicit
    || (isDaycareShortChain && (amenity === 'school' || !!office || !shop || shop === 'yes'))) return 'daycare';
  // Pass 3 Lane K (feedback c264913e Artsy Avenue): art cafes / atelier cafes classify as coffeeBar, never office or famServices.
  if (/\b(artsy avenue|art ?caf[eé]|atelier ?caf[eé]|kunst ?caf[eé]|gallery ?caf[eé])(?![a-z])/i.test(name)
    || ((shop === 'art' || tourism === 'gallery' || amenity === 'arts_centre' || amenity === 'studio' || !!office) && /\b(caf[eé]|koffie|coffee|espresso)(?![a-z])/i.test(name))) return 'coffeeBar';
  if (shop === 'sports' || shop === 'outdoor' || shop === 'fishing' || shop === 'scuba_diving' || shop === 'ski') return 'sportsShop';
  if (shop === 'chemist' || shop === 'cosmetics' || shop === 'perfumery') return 'drugstore';
  if (shop === 'optician' || shop === 'hearing_aids' || shop === 'sunglasses') return 'opticien';
  if (shop === 'computer' || shop === 'electronics' || shop === 'hifi' || shop === 'camera' || shop === 'telecommunication' || shop === 'appliance' || shop === 'video_games'
    || craft === 'electronics_repair' || shop === 'repair' && /phone|gsm|telefoon|mobile|iphone|computer|pc\b|laptop/i.test(name)) return 'electronics';
  if (shop === 'wine' || shop === 'alcohol' || shop === 'beverages') return 'wineShop';
  if (shop === 'art' || tourism === 'gallery' || shop === 'frame' || amenity === 'arts_centre') return 'gallery';
  // Home goods read as the round-2 showroom (sofa, lamps, a sideboard) on the home contact sheet; second-hand and charity
  // shops as a boutique (racks of clothes). Their own names, so `?retailIndie3=0` leaves those rows undrawn.
  if (shop === 'houseware' || shop === 'kitchen' || shop === 'curtain' || shop === 'flooring' || shop === 'carpet' || shop === 'interior' || shop === 'bathroom_furnishing' || shop === 'antiques') return 'homeShop';
  if (shop === 'second_hand' || shop === 'charity' || shop === 'wigs') return 'secondHand';
  // Breakout subcategories from famFood / famGoods / famServices / famHoreca / famHealth (storefronts-3d-20261208):
  if (shop === 'chocolate' || (shop === 'confectionery' && /chocolat|bonbon|praline|cacao/i.test(name))) return 'chocolatier';
  if (shop && /^(deli|pasta|spices|farm|health_food|dairy|organic|patisserie|tea|coffee)$/.test(shop)) return 'deli';
  if (shop === 'musical_instrument' || craft === 'musical_instrument' || craft === 'piano_tuner'
    || (shop === 'music' && /\b(piano|piano'?s|vleugel|clavis|cristofori|keymusic|bax ?music|muziek(handel|winkel|huis)?|gitaar|guitar|viool|violin|instrument|muziekinstrument|brass|drum|synth|orgel|klavier|harp|cello)\b/i.test(name))
    || (!!shop && /\b(piano|piano'?s|vleugel|clavis|cristofori|keymusic|muziekinstrument)\b/i.test(name))) return 'musicStore';
  if (shop === 'music') return 'recordShop';
  if (shop === 'e-cigarette' || shop === 'vape' || (shop === 'tobacco' && /\b(vape|vapor|e-?sigaret|e-?cig|shisha)\b/i.test(name))) return 'vape';
  // Pass 3 Lane K (feedback 73f8f0bc car dealership): classify shop=car and auto/moto dealers as garage, not generic famGoods.
  if (shop === 'car' || shop === 'car_repair' || shop === 'car_parts' || shop === 'tyres' || shop === 'motorcycle' || craft === 'car_repair') return 'garage';
  if (shop === 'toys' || shop === 'games') return 'toyShop';
  if (shop === 'pet' || shop === 'pet_grooming') return 'petShop';
  if (shop === 'hardware' || shop === 'doityourself' || shop === 'paint' || shop === 'tool_hire') return 'hardware';
  if (shop === 'stationery' || shop === 'gift' || shop === 'craft') return 'stationery';
  if (shop === 'tailor' || shop === 'shoe_repair' || shop === 'dry_cleaning' || craft === 'tailor') return 'tailor';
  if (leisure === 'fitness_centre' || leisure === 'sports_centre' || leisure === 'dance') return 'fitness';
  if (tourism === 'hotel' || tourism === 'hostel' || tourism === 'guest_house' || tourism === 'apartment') return 'hotel';
  if (amenity === 'bar' || amenity === 'nightclub' || amenity === 'music_venue' || amenity === 'karaoke_box') return 'cocktailBar';
  if (amenity === 'veterinary' || healthcare === 'veterinary') return 'veterinary';
  if (amenity === 'dentist' || amenity === 'doctors' || amenity === 'clinic' || amenity === 'hospital' || healthcare === 'dentist' || healthcare === 'doctor') return 'dentalClinic';
  if (shop && R4_FOOD.test(shop)) return 'famFood';
  if (amenity && R4_HEALTH.test(amenity) || healthcare || shop === 'medical_supply' || shop === 'massage_chair') return 'famHealth';
  if (amenity && R4_HORECA.test(amenity) || leisure && R4_HORECA.test(leisure) || tourism && R4_HORECA.test(tourism)) return 'famHoreca';
  if (shop && R4_SERVICES.test(shop) || amenity && R4_SERVICES.test(amenity) || office || craft || leisure === 'fitness_centre' || leisure === 'sports_centre' || leisure === 'dance' || amenity === 'childcare' || amenity === 'bank' || amenity === 'studio') return 'famServices';
  if (shop) return 'famGoods';
  return null;
}

/** The looks (retailTemplates.ts TemplateLook fields; typed there to keep the import one way). */
type IndieLook = { window?: 'plate'; letterM?: number; fascia: string; letters: string; word: 'name'; content: 'counter' | 'shelves' | 'salon' | 'frosted' | 'placards'; lit: boolean; goods?: GoodsKind; face: 'serif' | 'condensed' | 'script'; frame?: string; board?: 'frame'; glassWord?: { ink: string; ground: string; at: number } };
export const INDIE_LOOKS: Record<IndieTemplate, IndieLook> = {
  eatery: { fascia: '#2b2724', letters: '#efe6d2', word: 'name', content: 'counter', lit: false, goods: 'cafe', face: 'serif' },
  takeaway: { fascia: '#232323', letters: '#ffffff', word: 'name', content: 'counter', lit: true, goods: 'fastfood', face: 'condensed' },
  boutique: { fascia: '#e9e6e0', letters: '#262626', word: 'name', content: 'shelves', lit: true, goods: 'clothing', face: 'serif' },
  beautySalon: { fascia: '#f1eeea', letters: '#4a3a40', word: 'name', content: 'salon', lit: true, goods: 'hair', face: 'script' },
  minimarket: { fascia: '#f4f2ee', letters: '#c4161c', word: 'name', content: 'shelves', lit: true, goods: 'aisles', face: 'condensed' },
  coffeeBar: { fascia: '#ece8df', letters: '#3a2e26', word: 'name', content: 'counter', lit: false, goods: 'cafe', face: 'script' },
  // Lane retail-r2-20261129, read off 10-16 panorama cuts per category (artifacts/retail-r2/contact, CC BY 4.0):
  //   jeweller    a dark board, gold serif letters (Wirin, Topkapi, Gotu Lobi), small lit vitrines on a dark wall.
  //   furnishing  a near-black board or front (Moooi, Le Feu, Fabricati), cream letters, a warm lit showroom.
  //   laundry     a blue board with white letters (Kinker Stomerij, Supervorm, Wassalon), machines and bagged garments.
  //   fishmonger  a white board, navy letters (Molenaar, Vishandel 't Centrum), white tiles and an iced counter.
  jeweller: { fascia: '#262022', letters: '#d9b56a', word: 'name', content: 'shelves', lit: true, goods: 'jewels', face: 'serif' },
  furnishing: { fascia: '#2a2724', letters: '#efe6d2', word: 'name', content: 'shelves', lit: true, goods: 'furnishing', face: 'serif' },
  laundry: { fascia: '#2756a0', letters: '#ffffff', word: 'name', content: 'shelves', lit: true, goods: 'laundry', face: 'condensed' },
  fishmonger: { fascia: '#f2f0ea', letters: '#1f3f73', word: 'name', content: 'counter', lit: true, goods: 'fish', face: 'condensed' },
  // Lane r25-c-shop-looks-20261129, read off 9-14 panorama cuts per trade (artifacts/retail-r4/contact, CC BY 4.0):
  //   sportsShop   a black board with white condensed letters (Run2Day, Smit-Cruyff, Peter Jan), a lit room of kit.
  //   drugstore    a dark green board, cream serif letters (Grimme, Hermanusje's DROGIST), lit shelves of bottles.
  //   opticien     a white board, dark letters, a lit wall of frames.
  //   electronics  a white board, blue condensed letters (Electronics City, PC Rider, Radio Holi), lit phones and posters.
  //   wineShop     a near-black board, cream serif letters, dim shelves of bottles (as Gall & Gall's measured board).
  //   gallery      a pale board, dark small serif letters, a white room with framed work.
  //   famFood      a cream board, brown serif letters, a deli counter; famGoods a charcoal board, cream letters, a lit
  //   room of mixed goods; famServices a navy board, white letters, no goods: the pand's own shop glass (De Beste, Tours &
  //   Tickets, King's Tailor: posters and blinds, not a display); famHealth a pale board, blue-grey letters, its own glass;
  //   famHoreca a dark board, cream serif letters, a dim room.
  sportsShop: { fascia: '#1e1f22', letters: '#ffffff', word: 'name', content: 'shelves', lit: true, goods: 'sports', face: 'condensed' },
  // Round 4b (the first green board lost 1-2: Pink Gellac and Parfumerie Omnia are dark fronts, Froccella red letters on
  // black, Skins and Zamalia dark wood): a near-black board, warm light serif letters, lit shelves of cosmetics.
  drugstore: { fascia: '#231f22', letters: '#f2e6e0', word: 'name', content: 'shelves', lit: true, goods: 'cosmetics', face: 'serif' },
  opticien: { fascia: '#f3f2ee', letters: '#262626', word: 'name', content: 'shelves', lit: true, goods: 'optician', face: 'serif' },
  electronics: { fascia: '#f2f2ef', letters: '#1f4fa0', word: 'name', content: 'shelves', lit: true, goods: 'phones', face: 'condensed' },
  // Authentic Dutch wijnhandel: grachtengroen painted head band & frame (no saloon brown), warm lit bottle wall inside.
  wineShop: { fascia: '#1f302a', letters: '#f0e7d6', word: 'name', content: 'shelves', lit: true, goods: 'liquor', face: 'serif', frame: '#1f302a', board: 'frame', letterM: 0.4 },
  gallery: { fascia: '#ebe8e2', letters: '#2a2a2a', word: 'name', content: 'shelves', lit: true, goods: 'gallery', face: 'serif' },
  famFood: { fascia: '#efe7d6', letters: '#5a2e1e', word: 'name', content: 'counter', lit: true, goods: 'deli', face: 'serif' },
  famGoods: { fascia: '#2c2b2d', letters: '#efe6d2', word: 'name', content: 'shelves', lit: true, goods: 'goodsMixed', face: 'serif' },
  famServices: { fascia: '#2c3a4e', letters: '#ffffff', word: 'name', content: 'shelves', lit: false, face: 'condensed' },
  famHealth: { fascia: '#eef1f1', letters: '#3a5a6e', word: 'name', content: 'shelves', lit: false, face: 'condensed' },
  famHoreca: { fascia: '#2b2724', letters: '#e9d9b0', word: 'name', content: 'counter', lit: false, goods: 'dining', face: 'serif' },
  homeShop: { fascia: '#2a2724', letters: '#efe6d2', word: 'name', content: 'shelves', lit: true, goods: 'furnishing', face: 'serif' },
  secondHand: { fascia: '#e9e6e0', letters: '#262626', word: 'name', content: 'shelves', lit: true, goods: 'clothing', face: 'serif' },
  chocolatier: { fascia: '#2a1812', letters: '#e8c268', word: 'name', content: 'counter', lit: true, goods: 'deli', face: 'serif' },
  deli: { fascia: '#293d31', letters: '#f4ebd8', word: 'name', content: 'counter', lit: true, goods: 'deli', face: 'serif', frame: '#25352b' },
  recordShop: { fascia: '#241c20', letters: '#f4ede0', word: 'name', content: 'shelves', lit: true, goods: 'books', face: 'condensed' },
  toyShop: { fascia: '#c8382c', letters: '#fff8ec', word: 'name', content: 'shelves', lit: true, goods: 'ducks', face: 'script' },
  petShop: { fascia: '#264844', letters: '#f4f0e8', word: 'name', content: 'shelves', lit: true, goods: 'goodsMixed', face: 'condensed' },
  hardware: { fascia: '#262b30', letters: '#f4c828', word: 'name', content: 'shelves', lit: true, goods: 'goodsMixed', face: 'condensed' },
  stationery: { fascia: '#223048', letters: '#e8c468', word: 'name', content: 'shelves', lit: true, goods: 'books', face: 'serif' },
  tailor: { fascia: '#202834', letters: '#f2ece0', word: 'name', content: 'shelves', lit: false, face: 'serif' },
  fitness: { fascia: '#1c1e22', letters: '#ffffff', word: 'name', content: 'shelves', lit: true, face: 'condensed' },
  hotel: { fascia: '#22201e', letters: '#e6c268', word: 'name', content: 'counter', lit: true, goods: 'dining', face: 'serif' },
  cocktailBar: { fascia: '#181822', letters: '#ff9838', word: 'name', content: 'counter', lit: false, goods: 'dining', face: 'serif' },
  dentalClinic: { fascia: '#eef3f2', letters: '#2a585c', word: 'name', content: 'shelves', lit: true, face: 'condensed' },
  veterinary: { fascia: '#2c4e42', letters: '#f4f2ec', word: 'name', content: 'shelves', lit: true, face: 'condensed' },
  // Lane shop-interiors-20261211: no goods tiles; the glass shows the trade's room (look/shopRoomAtlas.ts, `?shopRooms2=1`).
  lighting: { fascia: '#26231f', letters: '#f4e2b8', word: 'name', content: 'shelves', lit: true, face: 'serif' },
  // Lane shop-interiors: refined kinds keep the goods of the template they replace (electronics, brownBar) so a front
  // with no room cut (Coolblue, Bilderdijkstraat) is never emptier than before; a cut room still draws instead.
  appliance: { fascia: '#f4f5f6', letters: '#1d5fb4', word: 'name', content: 'shelves', lit: true, goods: 'phones', face: 'condensed' },
  queerBar: { fascia: '#1e1824', letters: '#ffd2ec', word: 'name', content: 'counter', lit: true, goods: 'brownBar', face: 'serif' },
  // Lane shop-tenant-data-20261211 (shopTrades.ts): the trades David's notes and the family census name.
  //   locksmith     Sleutelkluis and Sleutelkoning: a yellow board, black condensed letters, a lit counter (10bafcd5).
  //   estateAgent   a makelaar: a white board, navy serif letters, house placards in the window.
  //   travelAgency  a travel or ticket agent: a blue board, white letters, placards.
  //   garage        a car repair or dealer: a dark grey board, white letters, an unlit workshop.
  //   copyShop      a copy or photo shop: a white board, red condensed letters, placards.
  //   erotic        a black board, pink letters, frosted (blacked-out) glass.
  locksmith: { fascia: '#f2c419', letters: '#1a1a1a', word: 'name', content: 'counter', lit: true, goods: 'goodsMixed', face: 'condensed' },
  estateAgent: { fascia: '#f4f3ef', letters: '#1f2f52', word: 'name', content: 'placards', lit: true, face: 'serif' },
  travelAgency: { fascia: '#1f5fa8', letters: '#ffffff', word: 'name', content: 'placards', lit: true, face: 'condensed' },
  garage: { fascia: '#3a3d40', letters: '#ffffff', word: 'name', content: 'shelves', lit: false, face: 'condensed' },
  copyShop: { fascia: '#f4f4f2', letters: '#c8202a', word: 'name', content: 'placards', lit: true, face: 'condensed' },
  erotic: { fascia: '#141214', letters: '#ff6fae', word: 'name', content: 'frosted', lit: false, face: 'script' },
  //   office        a street-level office: a pale grey board, dark small letters, frosted lower glass, no goods.
  //   practice      a physio or therapy practice: a white board, teal letters, frosted lower glass.
  office: { fascia: '#e6e6e2', letters: '#2a2c30', word: 'name', content: 'frosted', lit: true, face: 'condensed', letterM: 0.32 },
  practice: { fascia: '#f4f6f5', letters: '#1f6e6a', word: 'name', content: 'frosted', lit: true, face: 'condensed' },
  // Cuisine-specific restaurant storefronts: all keep `goods: 'dining'` so a front without a room cut is never emptier
  // than `eatery`, while differentiating fascia palette, lettering face, and frame tone by cuisine.
  pizzeria: { fascia: '#7d2f22', letters: '#f6efe2', word: 'name', content: 'counter', lit: false, goods: 'dining', face: 'serif', frame: '#2c231f' },
  japanese: { fascia: '#232426', letters: '#f2eadc', word: 'name', content: 'counter', lit: false, goods: 'dining', face: 'condensed', frame: '#2a2622' },
  asian: { fascia: '#5c1c1a', letters: '#f0cc78', word: 'name', content: 'counter', lit: false, goods: 'dining', face: 'serif', frame: '#261e1c' },
  indian: { fascia: '#4e1d26', letters: '#ecc874', word: 'name', content: 'counter', lit: false, goods: 'dining', face: 'serif', frame: '#2a1f22' },
  steakhouse: { fascia: '#1f1d1c', letters: '#e8c488', word: 'name', content: 'counter', lit: false, goods: 'dining', face: 'condensed', frame: '#1e1b19' },
  mexican: { fascia: '#9e3e24', letters: '#f7f0e2', word: 'name', content: 'counter', lit: false, goods: 'dining', face: 'condensed', frame: '#264246' },
  vape: { fascia: '#1a1c26', letters: '#4ce0f5', word: 'name', content: 'shelves', lit: true, goods: 'tobacco', face: 'condensed', frame: '#181a22' },
  musicStore: { fascia: '#261c16', letters: '#e8c468', word: 'name', content: 'shelves', lit: true, goods: 'books', face: 'serif', frame: '#2a1e16' },
  daycare: { fascia: '#f5f2ea', letters: '#1f6e5c', word: 'name', content: 'shelves', lit: true, face: 'condensed', frame: '#e8e4da' },
  // Lane shopdata-20261217. yoga: a calm pale board, a warm wood studio behind half-frosted glass (no machines, the gym's
  // dumbbells were note 62dfcbce's complaint); bags: a dark board and a lit room of bags and cases (luggage goods);
  // carpet: a deep red board, rugs hung and rolled; kidsClothes: a pale board, coloured letters, small racks.
  yoga: { fascia: '#efe9de', letters: '#3c5a4a', word: 'name', content: 'frosted', lit: true, goods: 'beauty', face: 'condensed', frame: '#d8cfc0' },
  bags: { fascia: '#202226', letters: '#f2efe8', word: 'name', content: 'shelves', lit: true, goods: 'luggage', face: 'condensed', frame: '#1c1e22' },
  carpet: { fascia: '#6e1f22', letters: '#f2e2c4', word: 'name', content: 'shelves', lit: true, goods: 'furnishing', face: 'serif', frame: '#2a1e1a' },
  kidsClothes: { fascia: '#f6f1e6', letters: '#d0533e', word: 'name', content: 'shelves', lit: true, goods: 'clothing', face: 'condensed', frame: '#e6dccb' },
  // Lingerie (Evenstars, Mary-Ann, Salon de Lingerie, Zardonni): a black board, blush script letters, a soft-lit room of
  // dressed forms (shopProps 'lingerie' archetype).
  lingerie: { fascia: '#1c181a', letters: '#f2cfd6', word: 'name', content: 'shelves', lit: true, goods: 'lingerie', face: 'script', frame: '#1c181a' },
  // Independent shoe shops (P1 #7): dark espresso board, warm cream serif letters, shoe display shelves (shopProps 'shoes' archetype).
  shoeShop: { fascia: '#26211e', letters: '#f2eadc', word: 'name', content: 'shelves', lit: true, goods: 'shoes', face: 'serif', frame: '#26211e' },
  // Casinos and amusement arcades (Flash Casino, Lucky Jack, Casino City on the Damrak and Rembrandtplein): a black board,
  // gold lit letters and blacked-out lower glass; the room behind is slot machines in a dim red hall (shopProps 'casino').
  casino: { fascia: '#121014', letters: '#ffd23c', word: 'name', content: 'frosted', lit: true, face: 'condensed', frame: '#121014' },
};

/**
 * Lane retail-r2-20261129: round 1's losers re-looked (David: "a no-board / dark-glass variant that matches what the
 * panoramas show"). Round 1's judge: many real restaurants and salons are dark glass with no fascia board, and a board
 * plus a bright room read worse than the plain pui. From the eatery and beauty contact sheets (Pastai, Zondag, Lucca Due,
 * Pasta Pasta; Sabrinails, &Brows, Sara Beauty Spa, Himalaya): no lettered board, the pui's head in its frame colour;
 * the name small on the glass; an eatery's room dim and warm (tables, pendant lamps: goods `dining`), a salon's white
 * (a treatment chair and a nail table: goods `beauty`) behind white frames.
 */
export const INDIE_R2_LOOKS: Partial<Record<IndieTemplate, Partial<IndieLook>>> = {
  // Round 2's blind (artifacts/retail-r2, sheets 01-04): the dark front won 4/4, but the name on the glass "reads as
  // wrong" (the panoramas letter the head board); the name goes on the dark board.
  eatery: { fascia: '#2b2724', letters: '#d9b56a', goods: 'dining', face: 'serif', lit: false, board: 'frame' },
  beautySalon: { fascia: '#ece8e2', letters: '#5a4650', goods: 'beauty', face: 'script', lit: true, frame: '#ece8e2', board: 'frame', glassWord: { ink: '#6a4a58', ground: '#dedad7', at: 0.5 } },
};

/**
 * Lane retail-r3-20261129: the salon's third look (`?salon3=0` off; round 2's light front lost 1-3, round 1's white board
 * 1-2). On the beauty contact sheets and round 2's salon fronts (&Brows, Veranda, De Japanse Headspa, Massage Ying Ying;
 * Sabrinails, Sara Beauty Spa, Himalaya, O An Chi) most salons are a dark painted front: a near-black frame and head
 * band, the name small in light letters on it, and dark glass with a dim treatment room behind (a chair, a nail table,
 * a lamp), not a lit white room. The name stays on the head band (round 2's eatery judge: glass lettering "reads as
 * wrong"), held to SALON3_LETTER_M (the serif face's smallest quad is 0.47 m, caps about 0.25 m) so it reads as a small sign, not a board-filling name.
 */
export const SALON3_LETTER_M = 0.48;
export const INDIE_R3_LOOKS: Partial<Record<IndieTemplate, Partial<IndieLook>>> = {
  beautySalon: { fascia: '#262325', letters: '#ece4da', goods: 'beautyDim', face: 'serif', lit: false, frame: '#262325', board: 'frame', glassWord: undefined, letterM: SALON3_LETTER_M },
};

/**
 * Lane r25-c-shop-looks-20261129: the salon's fourth look (`?retailIndie3=0` off). Three looks lost on the frame: round 1's
 * white board 1-2, round 2's light frame and frosted glass 1-3, round 3's black frame and board 0-4. The r4 salon contact
 * sheet (Star Hollywood Nails, Westerstraat massage, The Sunflower, China Massage, Anh Nail Studio, Kenza's, Orchidee) shows
 * no one frame colour: each front keeps its own painted pui. So this look leaves the frame and pui to the pand (no
 * `frame`, no head band), letters the name small on a warm mid-dark board (the pand's measured board where one was read,
 * retailShopBoard.ts), and shows round 3's dim treatment room (`beautyDim`) through ordinary glass: a first frame with the
 * round-2 white room read far brighter than every salon photo's glass (self-check, artifacts/retail-r4/ab front-30).
 */
export const SALON4_LETTER_M = 0.48;
export const INDIE_R4_LOOKS: Partial<Record<IndieTemplate, Partial<IndieLook>>> = {
  beautySalon: { fascia: '#3a3234', letters: '#f1e6dc', goods: 'beautyDim', face: 'serif', lit: false, frame: undefined, board: undefined, glassWord: undefined, letterM: SALON4_LETTER_M },
};
