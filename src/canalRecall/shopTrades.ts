// Lane shop-tenant-data-20261211, round of David's 12-11 evening notes (default on; `?shopTrades=0`, SHOP_TRADES=0 off).
// Three systemic causes behind eight ride notes, each fixed in the shop-templates extract's two maps (pand id -> value)
// so every row's template index and word stay as published and the flag off draws byte-identically:
//
//   names   the business's full sign word. signWord (retailTemplates.ts) cuts a name at 14 characters, so "Lunchroom
//           Wilhelmina" lettered LUNCHROOM (f0863d66), and a fixed-word look letters its trade (GELATO for Miuz Gelato
//           Artigianale, 251aa6a2). fullSignWord keeps up to FULL_MAX characters, drops kind words (GELATO,
//           ARTIGIANALE) when the own name alone must fit, and the front letters it on any look.
//   trade   a finer template from the registers, where OSM's tag picks the wrong front:
//             brownBar -> coffeeBar  the horeca register files the business "Alcoholvrij" (a lunchroom or koffiehuis
//                                    cannot pour beer), or Foursquare files it only as a café (Uncommon, 932fe565)
//             takeaway -> snackbar   Foursquare files it as a Snack Place, or the register's spec is Snackbar or
//                                    Cafetaria (Snackbar Constantijn, b1f7563f)
//             family   -> a trade    tradeTemplateForTags below: a tattoo studio by name (Dasha Tattoo, 17eb7ad2), a
//                                    locksmith or key cutter (Sleutelkluis, 10bafcd5), and the trades of more than 20
//                                    shops city-wide that drew a family front (estate agents, travel and ticket agents,
//                                    garages, copy and photo shops, erotic shops)
//
// Pure: the build script (scripts/retail-ground/build-shop-trades.ts), the browser and its worker import it.

import { TRADE_WORDS } from './retailTemplates.js';

export const SHOP_TRADES_DEFAULT = true;
export function shopTradesEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]shopTrades=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? SHOP_TRADES_DEFAULT : v === '1';
}
let cached: boolean | undefined;
/** The flag for this page, worker (engine/workerPool.ts forwards it) or process; a test sets `__canalRecallShopTrades`. */
export function shopTradesOn(): boolean {
  const g = globalThis as { __canalRecallShopTrades?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallShopTrades === 'boolean') return g.__canalRecallShopTrades;
  return (cached ??= shopTradesEnabled(g.location?.search ?? null, g.process?.env?.SHOP_TRADES ?? null));
}

/** The new trade templates (retailIndependents.ts INDIE_BREAKOUT_TEMPLATES, appended after shopKinds2's). */
export const TRADE_TEMPLATES = ['locksmith', 'estateAgent', 'travelAgency', 'garage', 'copyShop', 'erotic', 'office', 'practice', 'casino'] as const;
export type TradeTemplate = (typeof TRADE_TEMPLATES)[number];

/**
 * The trade template an OSM POI's tags ask for where today's rules give a family front (famServices, famGoods) or
 * none: null otherwise. `tattoo` is the existing template (retailTemplates.ts), reached here by name for a studio
 * mapped shop=yes or shop=tattoo_supplies.
 */
/** Leather and fetish-gear boutiques OSM tags shop=erotic (lower-case OSM name). */
export const LEATHER_GEAR = /^(mister ?b|rob)( amsterdam)?$|^(gays (& |and )?gadgets|underground fetish)$/;

export function tradeTemplateForTags(tags: Readonly<Record<string, string>>): TradeTemplate | 'tattoo' | 'boutique' | null {
  const { shop, craft, office, amenity, healthcare } = tags, name = (tags.name ?? '').toLowerCase();
  if (shop === 'vacant' || tags['disused:shop']) return null;
  if (shop === 'tattoo' || /\btattoo|tatoeage|tattoeage/.test(name) && !!(shop || craft || amenity)) return 'tattoo';
  if (shop === 'locksmith' || shop === 'key_cutter' || craft === 'locksmith' || craft === 'key_cutter'
    || !!(shop || craft) && /sleutel|locksmith|slotenmaker|schoenmaker|hakkenbar|mister ?minit/.test(name)) return 'locksmith';
  if (office === 'estate_agent' || shop === 'estate_agent' || /makelaar/.test(name) && !!(office || shop)) return 'estateAgent';
  if (shop === 'travel_agency' || shop === 'ticket' || office === 'travel_agent' || shop === 'travel') return 'travelAgency';
  if (shop === 'car_repair' || shop === 'car' || shop === 'tyres' || shop === 'car_parts' || shop === 'motorcycle' || craft === 'car_repair') return 'garage';
  if (shop === 'copyshop' || shop === 'photo' || shop === 'printing' || craft === 'printer') return 'copyShop';
  // Owner note 34985fbc (2026-12-18): Mister B and ROB are leather and fetish-gear boutiques (a dark, lit clothes shop),
  // not the pink-lettered, blacked-out sex shop the erotic look draws: they take the boutique front.
  if ((shop === 'erotic' || shop === 'adult') && LEATHER_GEAR.test(name.trim())) return 'boutique';
  if (shop === 'erotic' || shop === 'adult') return 'erotic';
  if (amenity === 'casino' || amenity === 'gambling' || tags.leisure === 'adult_gaming_centre' || tags.leisure === 'amusement_arcade') return 'casino';
  // The census's next two (category-census.ts, hosted rows on a family front): a health practice (physiotherapy,
  // alternative medicine, psychology: Fysio Beter, c544841b's neighbour) and an office at street level (companies,
  // lawyers, foundations, agencies: 270-odd rows drew a goods or services shop).
  if (healthcare && /^(physiotherapist|alternative|psychotherapist|podiatrist|speech_therapist|occupational_therapist|dietitian|counselling|audiologist|optometrist|rehabilitation)$/.test(healthcare)) return 'practice';
  if (office) return 'office';
  return null;
}

/**
 * Store backlog 2026-12-21: the rows still on a family front (famServices, famHoreca, famHealth, famFood) after the
 * registers, read by their sign name. Run by scripts/retail-ground/build-family-trades.ts into the extract's `trade`
 * map; a name matching none stays on its family. Order matters: shoe repair before the office words ("DR SHOE").
 */
export const FAMILY_NAME_TRADES: ReadonlyArray<readonly [RegExp, string]> = [
  [/\b(CASINO|GOKHAL|SPEELHAL|GAMBLING|ARCADE|LUCKY JACK|NOVOPLAY|PLAY IN)\b/, 'casino'],
  [/\b(CASA ROSSO|BANANENBAR|PEEP ?SHOW|SEX PALACE)\b/, 'erotic'],
  [/\b(PARTOU|KINDER\w*|KIDS|KIDZ|BSO|KDV|PEUTER\w*|CRECHE|PLUIZENBOLLETJE|LIEVEHEERSBEESTJE|BOEFJES|KINDEROPVANG)\b/, 'daycare'],
  [/\b(SCHOENMAKER\w*|DR SHOE|HAKKENBAR)\b/, 'locksmith'],
  [/\b(RABOBANK|ING|ABN AMRO|SNS BANK|ASN BANK|TRIODOS|STADSBANK VAN LENING|HERTZ|SIXT|EUROPCAR|AVIS|\w*AUTOVERHUUR|UITVAART\w*|SHURGARD|SELF STORAGE|DHL SERVICEPOINT|PAKKETTENDIENST\w*)\b/, 'office'],
  [/\b(FYSIO\w*|VERLOSKUNDIG\w*|RUGKLINIEK|DIEETPLANET)\b/, 'practice'],
  [/\bBIERTUIN\b/, 'brownBar'],
  [/\bHOOKAH\b/, 'cocktailBar'],
];
const FAMILIES = new Set(['famServices', 'famHoreca', 'famHealth', 'famFood', 'famGoods']);
/** The trade a family row's sign name names, or null (not a family row, or no rule matches). */
export function familyTradeForName(template: string, name: string | undefined): string | null {
  if (!FAMILIES.has(template) || !name) return null;
  const n = fold(name);
  for (const [re, t] of FAMILY_NAME_TRADES) if (re.test(n)) return t;
  return null;
}

/** A horeca licence (Amsterdam register, data/retail-ground/horeca-licences-*.json): its category and spec. */
export type LicenceKind = { category: string; spec: string };
/** A Foursquare place's category labels (FSQ OS Places paths). */
export type FsqKinds = readonly string[];

// FSQ's plain "Café" is the Dutch drinking café as often as a coffee house, so it does not count; the coffee shop,
// tea room, breakfast spot, juice bar, bakery and dessert shop do.
const CAFE_LABEL = /^Dining and Drinking > (Cafe, Coffee, and Tea House > (Coffee Shop|Tea Room)|Breakfast Spot|Juice Bar|Dessert Shop|Bakery)/;
const BAR_LABEL = /^Dining and Drinking > Bar|Nightlife/;
/**
 * A brown bar row that is a café: an alcohol-free licence (Alcoholvrij: lunchroom, koffiehuis, ijssalon) at the
 * business; or, with no café licence (the register's Café is a drinking café, a brown bar), a Foursquare place of the
 * same name filed only under café kinds.
 */
export function cafeNotBar(licence: LicenceKind | undefined, fsq: FsqKinds | undefined): boolean {
  if (licence) return /^alcoholvrij$/i.test(licence.category) || /^(lunchroom|koffiehuis|theehuis|ijssalon)$/i.test(licence.spec) && !/^caf[eé]$/i.test(licence.category);
  return !!fsq?.length && fsq.every(l => CAFE_LABEL.test(l)) && !fsq.some(l => BAR_LABEL.test(l));
}
/** A takeaway row that is a Dutch snack bar: Foursquare's Snack Place, or the register's Snackbar / Cafetaria spec. */
export function snackNotTakeaway(licence: LicenceKind | undefined, fsq: FsqKinds | undefined): boolean {
  return !!licence && /^(snackbar|cafetaria)$/i.test(licence.spec) || !!fsq?.some(l => l === 'Dining and Drinking > Snack Place');
}

/** The template a row draws: the trade the registers found with the flag on, else the published one. */
export function tradedTemplate(published: string, trade: string | undefined, on = shopTradesOn()): string {
  return on && trade ? trade : published;
}

/** The longest sign word a fascia letters (a 6-8 m board takes 20 characters above MIN_LETTER_H). */
export const FULL_MAX = 22;
/** Kind words a name may carry after its own name ("Miuz Gelato Artigianale"); dropped when the whole will not fit. */
const KIND_WORDS = /^(GELATO|GELATERIA|ARTIGIANALE|IJSSALON|IJS|LUNCHROOM|SNACKBAR|CAFETARIA|EETHUIS|EETCAFE|BISTRO|BRASSERIE|TRATTORIA|PIZZERIA|RISTORANTE|BAR|KITCHEN|STORE|STUDIO|SALON|SUPPLIES|BIKES|FIETSEN|NEDERLAND|NL|BV|VOF)$/;
const fold = (name: string) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9 ]+/g, ' ');
const GENERIC = /^(COFFEESHOP|COFFEE|SHOP|CAFE|EETCAFE|AMSTERDAM|BV|THE|DE|HET)$/;
/**
 * The lettering for a business's full name: as signWord (block alphabet, accents folded, generic words dropped) but up
 * to FULL_MAX characters, so a two-word name keeps both; past that the kind words go (MIUZ for Miuz Gelato
 * Artigianale). A name that still will not fit is '' (the caller keeps its staged word): a name cut mid-phrase
 * (EIGENTIJDS WONEN JAN) reads worse than the shorter staged one.
 */
export function fullSignWord(name: string): string {
  const all = fold(name).split(/\s+/).filter(w => w && !GENERIC.test(w));
  const own = all.filter(w => !TRADE_WORDS.test(w));
  const words = own.length ? own : all;
  const fits = (ws: string[]) => ws.join(' ').length <= FULL_MAX;
  if (fits(words)) return words.join(' ');
  const named = words.filter(w => !KIND_WORDS.test(w));
  return named.length && fits(named) ? named.join(' ') : '';
}
