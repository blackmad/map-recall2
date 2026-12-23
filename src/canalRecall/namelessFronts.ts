// A shop whose name we do not know (David 2026-12-22, Kalverstraat: "why no name?"). Until now it kept its shopfront and
// lost its board: a bare band in the wall's colour, which reads as a fault. Many real Amsterdam shops letter their trade
// ("KAPPER", "BLOEMEN"), and the trade is what the data does know, so that is what the board says. Where not even the
// trade is known the front hangs out a striped or plain canvas awning in one of the street's colours, and letters nothing:
// the front looks open for business and claims no name. `?namelessFronts=0` (NAMELESS_FRONTS=0) restores the bare band.
import { flagDefaultOn } from './shopFixFlags.ts';

export const namelessFrontsOn = flagDefaultOn('__canalRecallNamelessFronts', 'namelessFronts', 'NAMELESS_FRONTS');

/** What a shop of each type letters when it uses no name of its own: Dutch, short, true of every shop of the type. */
export const TRADE_WORDS: Readonly<Record<string, string>> = {
  hairdresser: 'KAPPER', florist: 'BLOEMEN', turkishBakery: 'BAKKERIJ', bakery: 'BAKKERIJ', nuts: 'NOTEN', waffle: 'WAFELS', pancake: 'PANNENKOEKEN',
  books: 'BOEKEN', bike: 'FIETSEN', greengrocer: 'GROENTE FRUIT', toko: 'TOKO', doner: 'DONER', coffeeshop: 'COFFEESHOP', smartshop: 'SMARTSHOP',
  brownBar: 'CAFE', tattoo: 'TATTOO', snackbar: 'SNACKBAR', supermarket: 'SUPERMARKT', chemist: 'DROGIST', drugstore: 'DROGIST', pizza: 'PIZZA', pizzeria: 'PIZZERIA',
  restaurant: 'RESTAURANT', eatery: 'EETHUIS', steakhouse: 'STEAKHOUSE', japanese: 'SUSHI', takeaway: 'AFHAAL', cafe: 'CAFE', coffeeBar: 'KOFFIE', cocktailBar: 'BAR',
  clothes: 'KLEDING', boutique: 'KLEDING', kidsClothes: 'KINDERKLEDING', shoes: 'SCHOENEN', bags: 'TASSEN', jeweller: 'JUWELIER', optician: 'OPTIEK', opticien: 'OPTIEK',
  cosmetics: 'COSMETICA', beautySalon: 'SCHOONHEIDSSALON', minimarket: 'MINIMARKT', liquor: 'SLIJTERIJ', wineShop: 'WIJNEN', deli: 'DELICATESSEN', chocolatier: 'CHOCOLADE',
  fishmonger: 'VISHANDEL', furnishing: 'WONEN', homeShop: 'WONEN', carpet: 'TAPIJTEN', lighting: 'VERLICHTING', hardware: 'IJZERWAREN', electronics: 'ELEKTRO', appliance: 'WITGOED',
  laundry: 'WASSERETTE', tailor: 'KLEERMAKER', locksmith: 'SLEUTELS', copyShop: 'COPYSHOP', stationery: 'KANTOORARTIKELEN', toyShop: 'SPEELGOED', petShop: 'DIERENWINKEL',
  recordShop: 'PLATEN', musicStore: 'MUZIEK', sportsShop: 'SPORT', secondHand: 'TWEEDEHANDS', gallery: 'GALERIE', travelAgency: 'REISBUREAU', estateAgent: 'MAKELAAR',
  dentalClinic: 'TANDARTS', veterinary: 'DIERENARTS', fitness: 'SPORTSCHOOL', yoga: 'YOGA', asian: 'WOK', indian: 'INDIAAS', mexican: 'MEXICAANS', vape: 'VAPE', lingerie: 'LINGERIE', shoeShop: 'SCHOENEN', casino: 'CASINO', hotel: 'HOTEL', garage: 'GARAGE',
};
/** The types that say only what the building register says: a shop, a place to meet. */
const UNKNOWN_TRADE: ReadonlySet<string> = new Set(['famGoods', 'famHoreca', 'famFood', 'famServices', 'variety']);
/** Canvas colours of Amsterdam shop awnings: bottle green, claret, navy, ochre, terracotta, cream. */
export const AWNING_CANVAS = ['#2f5d3f', '#7a2530', '#27406b', '#c08a2c', '#b4552f', '#e6dcc2'] as const;

const hash = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

/** What a front with nothing to letter shows instead of a bare band; null: leave it (an office, a practice, a sex shop). */
export function namelessDress(template: string, seed: string): { word: string } | { awning: string } | null {
  if (UNKNOWN_TRADE.has(template)) return { awning: AWNING_CANVAS[hash(seed) % AWNING_CANVAS.length] };
  const word = TRADE_WORDS[template];
  return word ? { word } : null;
}
