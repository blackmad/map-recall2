/**
 * How full a shop is, one number per trade (David 2026-12-23: "store interiors look really good, but in general are a bit
 * too crodwded"; of a dentist, d5772669: "a bit crowded for dentist"). It is the share of the places along the walls and on
 * the floor that hold goods; the rest is bare wall, a picture, a plant or one short shelf, and open floor (layout.ts). A
 * toko or an ironmonger is packed, a grocer full, a boutique airy, a waiting room nearly empty.
 */
import type { Trade } from './common.js';
import type { Kind } from './plans.js';
import type { PosterName } from './shopArt.js';

export const FILL: Readonly<Record<Kind, number>> = {
  dental: 0.3, practice: 0.35, tanning: 0.45, massage: 0.45, vacant: 1, redLight: 1, laundry: 0.7, office: 0.5, telecom: 0.5, hotel: 0.55,
  jeweller: 0.7, gallery: 0.8, boutique: 0.55, lingerie: 0.75, bags: 0.55, tailor: 0.6, optician: 0.6, hairdresser: 0.65, beautySalon: 0.4, tattoo: 0.6,
  shoes: 0.6, sports: 0.65, kids: 0.65, secondHand: 0.8, pianos: 0.4, guitars: 0.7, instruments: 0.6, synths: 0.75, drums: 0.7, violins: 0.6, brass: 0.6, artSupplies: 0.7, yarnShop: 0.65, furniture: 0.6, bedroom: 0.5, lighting: 0.6,
  cafe: 0.7, coffeeBar: 0.65, coffeeshop: 0.6, restaurant: 0.75, tapas: 0.75, pizzeria: 0.75, japanese: 0.7, asian: 0.75, indian: 0.75, grill: 0.7, brownBar: 0.8, cocktailBar: 0.7, queerBar: 0.8,
  takeaway: 0.7, doner: 0.55, snackWall: 0.8, iceCream: 0.65, warung: 0.7, bakery: 0.65, pastryShop: 0.5, cheeseShop: 0.7, butcher: 0.6, fishmonger: 0.6, deli: 0.65, nutShop: 0.65, teaShop: 0.65, roastery: 0.65, wineShop: 0.7,
  albertHeijn: 1, supermarket: 1, discounter: 1, organicShop: 1, grocery: 0.85, toko: 0.95, greengrocer: 0.8, tobacco: 0.75, smartshop: 0.65, souvenir: 0.75, toys: 0.75, books: 0.8, cards: 0.7, records: 0.7, candy: 0.7,
  department: 0.75, discount: 0.65, housewares: 0.75, variety: 0.75, hardware: 0.85, phone: 0.6, electronics: 0.6, bikes: 0.7, garage: 0.8, gym: 0.7, florist: 0.75, petShop: 0.7, pharmacy: 0.55, drugstore: 0.5, arcade: 0.8, daycare: 0.75,
  appliances: 0.75, carpets: 0.75, yoga: 0.9, ducks: 0.9, burgerBar: 0.7, turkishBakery: 0.7, diy: 0.85, bistro: 0.75, mezze: 0.75, wineBar: 0.75, menswear: 0.55, womenswear: 0.55,
};
/** Of `n` places in a row, whether place `i` holds goods: spread evenly, always one, the first by the shop's own offset. */
export function filled(i: number, n: number, fill: number, from: number): boolean {
  const k = Math.max(1, Math.min(n, Math.round(n * fill))), j = (i + from) % n;
  return Math.floor((j + 1) * k / n) > Math.floor(j * k / n);
}
/** What stands in the places left open, by what the shop is: a room to sit or wait in, a room of single things, or shelves. */
const WAIT = ['any-rest-picture', 'any-rest-bare', 'any-rest-hills', 'any-rest-plant', 'any-rest-print'], SHOP = ['any-rest-shelf', 'any-rest-print', 'any-rest-bare', 'any-rest-hills'], STORE = ['any-rest-shelf', 'any-rest-bare'];
const WAITING = new Set<Kind>(['dental', 'practice', 'tanning', 'massage', 'office', 'telecom', 'hotel', 'gallery', 'cafe', 'coffeeBar', 'coffeeshop', 'takeaway', 'doner', 'snackWall', 'iceCream', 'warung', 'hairdresser', 'beautySalon', 'tattoo', 'gym', 'pianos', 'daycare', 'laundry', 'jeweller', 'furniture', 'bedroom', 'yoga', 'burgerBar', 'carpets']);
const PLAIN = new Set<Kind>(['albertHeijn', 'supermarket', 'discounter', 'organicShop', 'grocery', 'toko', 'greengrocer', 'hardware', 'diy', 'appliances', 'discount', 'department', 'drugstore', 'butcher', 'fishmonger', 'bikes', 'garage']);
/** Trades with something to put on the wall: a poster of their own takes every other open place (shopArt.ts; all invented). */
const POSTERED: Partial<Record<Kind, readonly [PosterName, PosterName]>> = {
  hairdresser: ['barber', 'jazz'], bikes: ['cyclist', 'alps'], gym: ['swimmer', 'cyclist'], cheeseShop: ['kaas', 'wijn'], wineShop: ['wijn', 'jazz'], florist: ['bloemen', 'sea'], iceCream: ['ijs', 'sea'],
  coffeeBar: ['koffie', 'city'], roastery: ['koffie', 'alps'], hotel: ['alps', 'city'], records: ['vinyl', 'jazz'], guitars: ['guitar', 'jazz'], instruments: ['jazz', 'theater'], drums: ['jazz', 'vinyl'], violins: ['theater', 'city'], brass: ['jazz', 'theater'], books: ['theater', 'cinema'], cards: ['bloemen', 'city'], tattoo: ['guitar', 'vinyl'], coffeeshop: ['vinyl', 'jazz'],
};
/** The poster file a trade also loads. */
export const posterPacks = (kind: Kind): readonly Trade[] => (POSTERED[kind] ? ['posters'] : []);
const baseRests = (kind: Kind): readonly string[] => (WAITING.has(kind) ? WAIT : PLAIN.has(kind) ? STORE : SHOP);
export const restsOf = (kind: Kind): readonly string[] => { const base = baseRests(kind), own = POSTERED[kind]; return own ? [`posters-${own[0]}`, base[0], `posters-${own[1]}`, 'any-rest-bare'] : base; };
