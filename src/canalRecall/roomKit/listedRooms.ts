/**
 * What a shop sells, from the listings that name it: Foursquare's categories (David 2026-12-23: "maybe use 4sq to
 * disambiguate cafes vs coffee") beside its OSM tags. OSM has one word for a café, a lunchroom and a coffee bar, and in
 * Amsterdam a "coffeeshop" sells cannabis, which Foursquare files under "Coffee Shop" as often as not; so neither source
 * settles a trade alone where they can be confused. Pure; scripts/retail-ground/settle-trades.ts applies it to the city.
 */
import type { Kind } from './plans.js';

export type Listing = { name: string; /** The last word of each Foursquare category path. */ fsq: readonly string[]; osm: Readonly<Record<string, string>> };
/** `kind`: the room only. `template`: the whole front changes, its room with it. */
export type Verdict = { kind: Kind } | { template: 'coffeeshop' | 'brownBar' | 'daycare' } | null;

const has = (l: Listing, re: RegExp): boolean => l.fsq.some(c => re.test(c));
const only = (l: Listing, re: RegExp): boolean => l.fsq.length > 0 && l.fsq.every(c => re.test(c));
const COFFEE = /^(Coffee Shop|Coffee Roaster)$/, CANNABIS = /^(Marijuana Dispensary|Cannabis Store)$/, BAR = /^(Bar|Pub|Beer Bar|Dive Bar)$/;
const coffeeName = /\b(coffee|koffie|espresso|koffiebar)/i, roasterName = /roast(er|ery|ing)|koffiebrander|espressofabriek|\broasters?\b/i;

/** Either source says cannabis, or the board does: no Dutch coffee bar calls itself a coffeeshop. */
const cannabis = (l: Listing): boolean => /cannabis|marihuana/.test(l.osm.shop ?? '') || l.osm.amenity === 'cannabis' || /cannabis|soft_drugs/.test(l.osm.cuisine ?? '') || has(l, CANNABIS) || /cof+e+ ?shop|\breefer\b|skunk|dutch flowers/i.test(l.name);
/** Coffee is the point of the place: both a listing's category and nothing that says bar or kitchen first. */
function coffee(l: Listing): Kind | null {
  if (cannabis(l)) return null;
  const listed = has(l, COFFEE) && !/boerderij|speeltuin/i.test(l.name) && !has(l, /Restaurant|Bistro|Gastropub|Hotel|^Bar$|^Pub$/), tagged = /coffee_shop/.test(l.osm.cuisine ?? '') && (!l.fsq.length || has(l, /Coffee|Café/)), named = coffeeName.test(l.name) && !has(l, /Restaurant|^Bar$/);
  if (has(l, /^Coffee Roaster$/) || roasterName.test(l.name) && (listed || named)) return 'roastery';
  return listed || tagged || named || l.osm.shop === 'coffee' ? 'coffeeBar' : null;
}

/** Foursquare's word for a food shop, and the room that sells it. In order: the first that fits wins. */
const FOOD: ReadonlyArray<readonly [RegExp, Kind]> = [
  [/^Butcher$/, 'butcher'], [/^Fish Market$/, 'fishmonger'], [/^Cheese Store$/, 'cheeseShop'], [/^(Tea Room|Herbs and Spices Store)$/, 'teaShop'], [/^Candy Store$/, 'candy'], [/^Chocolate Store$/, 'pastryShop'],
  [/^(Cupcake Shop|Pastry Shop|Dessert Shop|Donut Shop)$/, 'pastryShop'], [/^Bakery$/, 'bakery'], [/^(Ice Cream Parlor|Gelato Shop)$/, 'iceCream'], [/^(Fruit and Vegetable Store|Farmers Market)$/, 'greengrocer'], [/^(Smoke Shop|Tobacco Store)$/, 'tobacco'],
  [/^(Health Food Store|Supplement Store)$/, 'drugstore'], [/^(Organic Grocery|Grocery Store|Supermarket|Convenience Store)$/, 'grocery'], [/^Indonesian Restaurant$/, 'toko'],
];
/** Which of those may overrule each of our templates: a neighbouring trade, never a leap. */
const MAY: Readonly<Record<string, readonly Kind[]>> = {
  deli: ['butcher', 'fishmonger', 'cheeseShop', 'teaShop', 'candy', 'pastryShop', 'bakery', 'iceCream', 'greengrocer', 'drugstore', 'grocery', 'toko'],
  nuts: ['candy', 'pastryShop', 'bakery', 'iceCream'], minimarket: ['butcher', 'cheeseShop', 'greengrocer', 'tobacco', 'bakery'],
  souvenir: ['candy', 'cheeseShop'], greengrocer: [],
};
/** OSM's own word, where Foursquare has none or a vague one. */
const OSM_SHOP: Readonly<Record<string, Kind>> = { cheese: 'cheeseShop', tea: 'teaShop', spices: 'teaShop', herbalist: 'teaShop', confectionery: 'candy', chocolate: 'pastryShop', pastry: 'pastryShop', bakery: 'bakery', health_food: 'drugstore', nuts: 'nutShop', seafood: 'fishmonger', butcher: 'butcher', greengrocer: 'greengrocer', ice_cream: 'iceCream' };

/** Surinamese and Indonesian food, cooked: a glass case and a few tables, whatever front it stands behind. */
const WARUNG = /surinam|suriname|indones|javan/i;
const servesFood = (l: Listing): boolean => /restaurant|fast_food|cafe/.test(l.osm.amenity ?? '') || /caterer/.test(l.osm.craft ?? '') || has(l, /Restaurant|Joint|Breakfast/);
/** Shops filed under paper goods that sell something else, by OSM's word for them. */
const PAPER: Readonly<Record<string, Kind>> = { clothes: 'boutique', fashion_accessories: 'jeweller', department_store: 'variety', variety_store: 'discount', party: 'toys', candles: 'housewares', christmas: 'souvenir', stones: 'jeweller' };

const INSTRUMENT: ReadonlyArray<readonly [RegExp, Kind]> = [
  [/\bmidi\b|synth|modular/i, 'synths'], [/\bdrum/i, 'drums'], [/piano|vleugel|clavis|van kerkwijk|bol & sanders/i, 'pianos'], [/viool|strijk|r[eé]sonance/i, 'violins'], [/saxo/i, 'brass'], [/broekmans/i, 'books'], [/hampe/i, 'instruments'],
];
/** Instruments, filed with the record shops (David 2026-12-23: "do we have a guitar shop interior, btw?"). */
function instruments(l: Listing): Kind | null {
  const named = /guitar|gitaar|\bstring\b|\baxe\b|\bpiano|vleugel|viool|strijk|saxo|\bdrum|synth/i.test(l.name), records = /record|platen|vinyl/i.test(l.name) || has(l, /^Record Store$/) || l.osm.shop === 'music' && !/broekmans/i.test(l.name);
  if (records || !(named || l.osm.shop === 'musical_instrument' || l.osm.shop === 'piano_services' || only(l, /^Music Store$/) || /broekmans/i.test(l.name))) return null;
  // By what each sells (David 2026-12-26: "it's not a guitar shop it's a synth store"); Broekmans & van Poppel is sheet music.
  return INSTRUMENT.find(([re]) => re.test(l.name))?.[1] ?? 'guitars';
}
/** Fronts a daycare hides behind. A speech therapist filed as childcare keeps its practice. */
const childcare = (template: string, l: Listing): boolean => /^(famServices|famGoods|toyShop|kidsClothes|office)$/.test(template) && (/^(childcare|kindergarten)$/.test(l.osm.amenity ?? '') || has(l, /^(Daycare|Child Care Service|Preschool|Nursery School)$/) && !l.osm.shop);
export function listedRoom(template: string, l: Listing): Verdict {
  if (childcare(template, l)) return { template: 'daycare' };
  if (template === 'recordShop' || template === 'musicStore') { const k = instruments(l); return k ? { kind: k } : null; }
  // A network's own shop is no wall of phone cases, and a phone repairer no television shop.
  if (template === 'electronics') return /^(kpn|odido|vodafone|ziggo|t-mobile)/i.test(l.name) ? { kind: 'telecom' } : /^(apple|samsung)\b/i.test(l.name) ? null : has(l, /^Mobile Phone Store$/) || l.osm.shop === 'mobile_phone' || /\b(gsm|phone|mobile|telecom)/i.test(l.name) ? { kind: 'phone' } : null;
  if (template === 'toko') return !l.osm.shop && (servesFood(l) || !l.fsq.length) ? { kind: 'warung' } : null;
  if (/^(takeaway|eatery|coffeeBar|famServices|cafe)$/.test(template) && !cannabis(l) && (WARUNG.test(l.osm.cuisine ?? '') || has(l, /^Indonesian Restaurant$/) || /\b(warung|roti|saoto)/i.test(l.name)) && servesFood(l) && !has(l, /^(Gastropub|Sandwich Spot)$/)) return { kind: 'warung' };
  if (template === 'beautySalon') {
    if (has(l, /^Tanning Salon$/) || l.osm.leisure === 'tanning_salon' || /zonnestudio|zonnebank|\btan\b|clubtan|\bsunday'?s\b|\bsunfit\b|\bsun ?(city|point|studio)\b/i.test(l.name)) return { kind: 'tanning' };
    return l.osm.shop === 'massage' || only(l, /^(Massage Clinic|Spa)$/) || /massage/i.test(l.name) ? { kind: 'massage' } : null;
  }
  if (template === 'stationery' || template === 'famGoods' || template === 'boutique') {
    if (l.osm.shop === 'wool' || /\b(yarn|wol|breihoek|breiwol)|penelope/i.test(l.name) && (l.osm.shop === 'craft' || has(l, /^Arts and Crafts Store$/))) return { kind: 'yarnShop' };
    if (template !== 'stationery') return null;
    if (has(l, /^Arts and Crafts Store$/) || l.osm.shop === 'craft' && !l.osm.craft || /art supplies|kunstschilder/i.test(l.name)) return { kind: 'artSupplies' };
    const k = PAPER[l.osm.shop ?? '']; return k ? { kind: k } : null;
  }
  // The name on the board outranks both lists.
  if (/\b(noten|notenbar|nootjes|nuts)\b|notenhoek|notenshop/i.test(l.name) && MAY[template]) return template === 'nuts' ? null : { kind: 'nutShop' };
  if (template === 'coffeeBar' || template === 'cafe' || template === 'brownBar' || template === 'eatery') {
    if (cannabis(l)) return { template: 'coffeeshop' };
    if (template === 'eatery') return null;
    const k = coffee(l);
    if (template === 'brownBar') return k && !has(l, /Bar|Pub|Beer|Wine|Night/) && (l.osm.amenity === 'cafe' || coffeeName.test(l.name)) ? { kind: k } : null;
    return k ? { kind: k } : only(l, BAR) && !/thee|tea/i.test(l.name) ? { template: 'brownBar' } : null;
  }
  const may = MAY[template]; if (!may) return null;
  if (template !== 'minimarket' && template !== 'souvenir') { const k = coffee(l); if (k) return { kind: k }; }
  if (template === 'nuts') { if (/choco/i.test(l.name)) return { kind: 'pastryShop' }; if (/bakker|bakery/i.test(l.name)) return { kind: 'bakery' }; if (/\bice\b|\bijs/i.test(l.name)) return { kind: 'iceCream' }; }
  const f = FOOD.find(([re, k]) => may.includes(k) && has(l, re))?.[1];
  // "Tabac" on a list beside "Post Office" or a counter that also sells fruit is still the corner shop.
  if (f) return { kind: f };
  const o = OSM_SHOP[l.osm.shop ?? ''];
  return o && o !== 'nutShop' && may.includes(o) ? { kind: o } : null;
}
