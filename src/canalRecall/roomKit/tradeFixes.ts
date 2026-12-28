/**
 * Shops that stood behind another trade's front, read one by one against OpenStreetMap and Foursquare (David 2026-12-26,
 * of a daycare and a synth shop: "does this store really exist? I think it might be a daycarE?"). Most were filed by a word in the
 * name: Tommy'z Toko is a hairdresser, Eetcafé Lotgenoten no nut shop, It's a Present no florist. settle-trades.ts writes
 * them into the extract; TRADE_WORLDS below lets it count what still disagrees.
 */
export type TradeFix = { pand: string; name: string; template: string; why: string };
const fix = (template: string, rows: ReadonlyArray<readonly [pand: string, name: string, why: string]>): TradeFix[] => rows.map(([pand, name, why]) => ({ pand: /^([wr]|0437)/.test(pand) ? pand : `0363${pand}`, name, template, why }));

export const TRADE_FIXES: readonly TradeFix[] = [
  ...fix('gallery', [['100012165110', 'ZEEKR', 'a car showroom on the Muntplein (street photos 2025), shown as a bright gallery because the game draws no cars; osm shop=car']]),
  ...fix('boutique', [['100012177348', 'THINGS I LIKE', 'osm shop=boutique, Foursquare Boutique (October 2026); the word "things" is no stationery']]),
  ...fix('hairdresser', [['100012157646', "TOMMY'Z TOKO", 'osm shop=hairdresser, Foursquare Hair Salon']]),
  ...fix('eatery', [['0437100000004078', 'EETCAFÉ LOTGENOTEN', 'osm amenity=restaurant; "genoten" is no nut'], ['100012176505', 'PASTIFICIO', 'Foursquare Italian Restaurant']]),
  ...fix('asian', [['100012178002', 'WING TSOEN TONG', 'osm amenity=restaurant, Foursquare Chinese Restaurant']]),
  ...fix('takeaway', [['100012178534', 'CHICKEN ROTISSERIE RESTAURANT', 'Foursquare Fried Chicken Joint']]),
  ...fix('coffeeBar', [['100012176930', 'COFFEE AND CAKES SINGEL', 'Foursquare Cafe, Coffee, and Tea House']]),
  ...fix('bakery', [['100012149681', 'AMSTERDAM CUPCAKE COMPANY', 'osm craft=confectionery, Foursquare Bakery'], ['100012172490', 'SAINT JEAN', 'Foursquare Bakery, Coffee Shop']]),
  ...fix('minimarket', [['100012101987', 'KELLYS EXPAT SHOPPING', 'osm shop=convenience, Foursquare Deli']]),
  ...fix('tobacco', [['100012167305', 'KINKER', 'osm shop=tobacco, Foursquare Convenience Store'], ['100012175508', 'VAPE TOBACCO', 'Foursquare Vape Store, Smoke Shop']]),
  ...fix('beautySalon', [['100012175489', 'RITUALS', 'osm shop=beauty, Foursquare Spa'], ['100012175568', 'JESSE', 'osm shop=beauty']]),
  ...fix('drugstore', [['100012240381', 'VITAMINSTORE', 'osm shop=nutrition_supplements, Foursquare Health Food Store']]),
  ...fix('practice', [['100012091253', 'FYSIOTHERAPIE OOSTELIJK', 'Foursquare Physical Therapy Clinic']]),
  ...fix('opticien', [['100012086988', 'HANS ANDERS', 'osm shop=optician, Foursquare Eyecare Store']]),
  ...fix('fitness', [['100012175054', 'SQUASH CITY', 'osm leisure=sports_centre, Foursquare Squash Court']]),
  ...fix('casino', [['100012171872', 'TON TON CLUB', 'osm leisure=adult_gaming_centre: an arcade']]),
  ...fix('boutique', [
    ['100012137873', 'STIJLDEPARTMENT', 'osm shop=clothes'], ['100012169292', 'YOUR BRANDS 2', "osm shop=clothes, Foursquare Women's Store"], ['100012074661', 'LOVELY DAY', 'osm shop=clothes, Foursquare Clothing Store'],
    ['100012167570', 'STRADIVARIUS', 'osm shop=clothes'], ['100012153405', 'GEKAAPT', 'osm shop=clothes'], ['100012156473', 'EVERYDAY HERO', 'osm shop=clothes'], ['100012171902', 'MAISON RIKA', 'osm shop=clothes'],
    ['100012172056', 'MARGARETH M', 'osm shop=clothes'], ['100012175042', "ANTONIA'Z", 'osm shop=clothes'], ['100012178449', 'DSIGN', 'osm shop=fashion_accessories'],
  ]),
  ...fix('jeweller', [['100012176104', 'WILD GEMS', 'osm shop=jewelry']]),
  ...fix('homeShop', [['100012162894', 'ZARA HOME', 'osm shop=interior_decoration, Foursquare Furniture and Home Store'], ['100012175845', 'TIBETWINKEL', 'Foursquare Gift Store'], ['100012175848', 'BY POPULAR DEMAND', 'Foursquare Gift Store'], ['100012178305', "IT'S A PRESENT", 'Foursquare Gift Store']]),
  ...fix('furnishing', [['100012136816', 'RANA WOONDECOR', 'osm shop=furniture'], ['w280657737', 'BANNE GORDIJNEN', 'curtains; osm shop=tailor']]),
  ...fix('hardware', [['100012098858', 'WARMTESERVICE', 'Foursquare Hardware Store']]),
  ...fix('florist', [['100012177583', 'WD BUHRS', 'osm shop=florist']]),
  ...fix('toyShop', [['100012171626', 'KNUFFELS', 'osm shop=toys, Foursquare Toy Store']]),
  ...fix('stationery', [['100012175959', 'POSTHUMUS', 'stamps, seals and paper: osm shop=collector, Foursquare Arts and Crafts Store']]),
  ...fix('electronics', [['100012185594', 'GAME OVER', 'Foursquare Video Games Store']]),
  ...fix('musicStore', [['100012161661', 'SIMONE WATERMAN STRIJKSTOKKEN', 'osm craft=musical_instrument: violin bows']]),
  ...fix('famServices', [['100012156821', 'DE NOTENPRET', 'osm amenity=studio: the notes are music']]),
  ...fix('garage', [
    ['100012109726', 'DE MOTORZAAK', 'osm shop=motorcycle'], ['100012061883', 'PARTSPOINT', 'osm shop=car_parts'], ['100012099128', 'EURO GARAGE', 'osm shop=car_repair'], ['100012100311', 'SCOOTER PLAZA WEST', 'osm shop=motorcycle'],
    ['100012118654', 'AKERPOORT BANDENSERVICE', 'osm shop=tyres'], ['100012133642', 'KANAAL GARAGE', 'osm shop=car_repair'], ['100012143576', 'AC TECHNOPARTS', 'osm shop=car_parts'],
  ]),
];

const WORLDS: Readonly<Record<string, string>> = {
  food: 'eatery takeaway snackbar doner toko restaurant cafe coffeeBar brownBar cocktailBar queerBar pancake frites pizza pizzeria fastFood asian japanese indian mexican steakhouse famHoreca famFood bakery turkishBakery waffle nuts chocolatier gelato deli cheese minimarket supermarket greengrocer butcher fishmonger wineShop liquor tobacco vape coffeeshop smartshop',
  wear: 'boutique clothes shoes shoeShop kidsClothes lingerie bags jeweller secondHand sportsShop tailor laundry locksmith',
  care: 'hairdresser beautySalon cosmetics chemist drugstore apotheek famHealth practice dentalClinic optician opticien tattoo',
  home: 'furnishing homeShop lighting appliance hardware electronics phone telecom gallery souvenir florist stationery books toyShop variety', motor: 'garage bike', music: 'recordShop musicStore', move: 'fitness yoga', pet: 'petShop veterinary', child: 'daycare',
};
const WORLD_OF = new Map(Object.entries(WORLDS).flatMap(([w, ts]) => ts.split(' ').map(t => [t, w] as const)));
/** True when a front and the listed trade share nothing: a toko for a hairdresser, never a café for a coffee bar. */
export function worldsApart(front: string, listed: string | null): boolean {
  const a = WORLD_OF.get(front) ?? (/^fam(Goods|Services)$/.test(front) ? 'none' : undefined), b = listed ? WORLD_OF.get(listed) : undefined;
  return a === 'none' ? b === 'child' || b === 'motor' : !!a && !!b && a !== b;
}
