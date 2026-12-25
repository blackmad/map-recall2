/** A shop's kind and line in Dutch, for the Dutch game. A phrase without a translation is left out, not shown in English. */
import type { ShopEntry } from './format.ts';

const KINDS: Readonly<Record<string, string>> = {
  restaurant: 'restaurant', 'clothing shop': 'kledingwinkel', 'fast-food restaurant': 'snelle hap', café: 'café', hairdresser: 'kapper', 'place to eat': 'eetgelegenheid',
  pub: 'kroeg', 'beauty salon': 'schoonheidssalon', supermarket: 'supermarkt', hotel: 'hotel', 'bicycle shop': 'fietsenwinkel', bakery: 'bakkerij', 'convenience store': 'buurtwinkel',
  bar: 'bar', coffeeshop: 'coffeeshop', 'brown café': 'bruin café', 'coffee bar': 'koffiebar', 'coffee shop': 'koffiezaak', jeweller: 'juwelier', 'gift shop': 'cadeauwinkel', chemist: 'drogist', gym: 'sportschool',
  boutique: 'boetiek', bookshop: 'boekwinkel', florist: 'bloemist', optician: 'opticien', 'homeware shop': 'woonwinkel', dentist: 'tandarts', 'shoe shop': 'schoenenwinkel',
  'furniture shop': 'meubelzaak', gallery: 'galerie', 'art gallery': 'galerie', garage: 'garage', laundry: 'wasserette', 'off-licence': 'slijterij', 'wine shop': 'wijnwinkel', 'doctors’ practice': 'huisartsenpraktijk',
  deli: 'delicatessenzaak', 'massage salon': 'massagesalon', butcher: 'slagerij', 'tattoo studio': 'tattooshop', patisserie: 'patisserie', 'second-hand shop': 'tweedehandswinkel', pharmacy: 'apotheek',
  tailor: 'kleermaker', 'DIY store': 'bouwmarkt', fishmonger: 'viswinkel', physiotherapist: 'fysiotherapeut', 'sports shop': 'sportwinkel', takeaway: 'afhaalzaak', 'ice-cream shop': 'ijssalon',
  'estate agent': 'makelaar', newsagent: 'tijdschriftenwinkel', 'cosmetics shop': 'cosmeticawinkel', 'sweet shop': 'snoepwinkel', 'childcare centre': 'kinderopvang', 'phone shop': 'telefoonwinkel',
  'dry cleaner': 'stomerij', 'antiques shop': 'antiekwinkel', 'pet shop': 'dierenwinkel', 'toy shop': 'speelgoedwinkel', 'cheese shop': 'kaaswinkel', greengrocer: 'groentewinkel', 'hardware shop': 'ijzerwarenwinkel',
  'bicycle rental': 'fietsverhuur', 'travel agency': 'reisbureau', 'bag shop': 'tassenwinkel', tobacconist: 'tabakswinkel', 'erotic shop': 'erotiekwinkel', 'electronics shop': 'elektronicawinkel',
  'kitchen shop': 'keukenwinkel', 'record shop': 'platenwinkel', 'music shop': 'muziekwinkel', 'department store': 'warenhuis', nightclub: 'nachtclub', 'kebab shop': 'kebabzaak', 'snack bar': 'snackbar',
  toko: 'toko', 'chocolate shop': 'chocolaterie', smartshop: 'smartshop', bank: 'bank', cinema: 'bioscoop', theatre: 'theater', museum: 'museum', hostel: 'hostel', casino: 'casino', 'cocktail bar': 'cocktailbar',
};
const BITS: Readonly<Record<string, string>> = {
  'seats outside': 'terras', takeaway: 'afhalen', 'takeaway only': 'alleen afhalen', 'vegetarian options': 'vegetarische keuze', 'vegan options': 'veganistische keuze', 'fully vegan': 'helemaal veganistisch',
  'fully vegetarian': 'helemaal vegetarisch', 'second-hand only': 'alleen tweedehands', 'organic only': 'alleen biologisch', coffee: 'koffie', pizza: 'pizza', burger: 'burgers', italian: 'Italiaans', indian: 'Indiaas',
  chinese: 'Chinees', turkish: 'Turks', dutch: 'Nederlands', french: 'Frans', asian: 'Aziatisch', indonesian: 'Indonesisch', japanese: 'Japans', thai: 'Thais', mexican: 'Mexicaans', greek: 'Grieks', spanish: 'Spaans',
  surinamese: 'Surinaams', korean: 'Koreaans', vietnamese: 'Vietnamees', moroccan: 'Marokkaans', lebanese: 'Libanees', sandwich: 'broodjes', chips: 'friet', kebab: 'kebab', sushi: 'sushi', ramen: 'ramen',
  steak: 'steak', fish: 'vis', seafood: 'vis en schelpdieren', breakfast: 'ontbijt', pancake: 'pannenkoeken', 'ice cream': 'ijs', tapas: 'tapas',
};

export function inDutch(shop: ShopEntry): ShopEntry {
  const line = (shop.line ?? '').split(/ · |, /).map(b => BITS[b.toLowerCase()]).filter(Boolean).join(' · ');
  return { ...shop, kind: KINDS[shop.kind.replace(/^an? /, '')] ?? '', line: line && line[0].toUpperCase() + line.slice(1) };
}
