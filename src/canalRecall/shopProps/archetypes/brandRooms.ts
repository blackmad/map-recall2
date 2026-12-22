// What a known brand's window sells (David 2026-12-22 on Kalverstraat: Timberland, a boot shop, and Gymshark, gym wear,
// showed dresses; Captain Candy, a sweet shop, showed spice sacks and brown jars). A room was picked from the row's
// template alone, and every clothing-family template (clothes, boutique) draws the dress room, so a brand that OSM
// files as `shop=shoes`, `sports`, `confectionery`, ... still showed dresses. This table names the room by brand: the
// key is the room id retailFront.ts shopRoom3d passes (the chain's word, else the row's word, slugged).
// Source: the brands Overpass returned with `shop` + `brand` in the centre (2026-12-22, ODbL) and the counted chains'
// main OSM kind (data/retail-ground/chains-counted.json), plus the three David named. Brands with a room of their own
// (vanharen, jamin, decathlon, ...) keep it: archetypeFor asks this table after its brand rules.

export const BRAND_ROOMS: Readonly<Record<string, readonly string[]>> = {
  shoes: ['asics', 'bally', 'baskets', 'birkenstock', 'camper', 'daniele-dentici', 'dr-martens', 'ecco', 'foot-locker', 'jimmy-choo',
    'manfield', 'nelson-schoenen', 'new-balance', 'omoda', 'patta', 'red-wing', 'sacha', 'skechers', 'snipes', 'timberland', 'vans', 'zwartjes',
    'zwartjes-van-1883', 'converse', 'clarks', 'crocs', 'ugg', 'kicks'],
  sports: ['adidas', 'rapha', 'gymshark', 'nike', 'under-armour', 'lululemon', 'the-north-face', 'north-face', 'blue-tomato', 'puma', 'on', 'salomon', 'patagonia', 'arc-teryx'],
  jeweller: ['cartier', 'e-e', 'gassan', 'iwc', 'lovisa', 'my-jewellery', 'schaap-en-citroen', 'seiko', 'swatch', 'tiffany-company', 'rolex', 'omega', 'montblanc'],
  candy: ['captain-candy', 'coco-and-sebas', 'coco-sebas', 'leonidas', 'candy-world', 'the-candy-store', 'tjoklat', 'chocolate-company'],
  luggage: ['freitag', 'freitag-store', 'kapten-son', 'rimowa', 'longchamp'],
};

const BY_KEY = new Map<string, string>(Object.entries(BRAND_ROOMS).flatMap(([room, keys]) => keys.map(k => [k, room] as const)));

/** `?brandRooms=0` (BRAND_ROOMS=0) draws every brand's room from its template again. */
export function brandRoomsOn(): boolean {
  const g = globalThis as { __canalRecallBrandRooms?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallBrandRooms === 'boolean') return g.__canalRecallBrandRooms;
  return !/[?&]brandRooms=0\b/.test(g.location?.search ?? '') && g.process?.env?.BRAND_ROOMS !== '0';
}

/** The room a known brand's window shows (the slugged room id), or null when the template decides. */
export function brandRoom(key: string, on = brandRoomsOn()): string | null {
  return on ? BY_KEY.get(key) ?? null : null;
}
