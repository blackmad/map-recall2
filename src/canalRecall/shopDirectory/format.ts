/**
 * The published shop directory (scripts/shops/build-directory.ts): every business the game letters on a front.
 *
 *   shops/index.json        one row per business, for search
 *   shops/15/<x>/<y>.json   the details a card shows, by web-map tile, fetched on a click
 */
export const SHOP_TILE_Z = 15;
export const SHOP_INDEX_PATH = 'shops/index.json';
export const shopTilePath = (x: number, y: number): string => `shops/${SHOP_TILE_Z}/${x}/${y}.json`;

/** Key (pand digits, `-<unit>` when the building holds several), name, kind phrase ("a café"), address, lng, lat (on the
 *  front's wall), compass bearing out of the front to the street (-1 when unknown), other names worth searching, its kitchen or finer trade ('sushi japanese'). */
export type ShopIndexRow = [string, string, string, string, number, number, number, string[]?, string?];
export interface ShopIndexFile { version: 1; source: string; /** Fingerprint of the drawn fronts this was built from. */ fronts: string; rows: ShopIndexRow[] }

export interface ShopEntry {
  key: string; name: string;
  /** "a café"; '' when no source says. */
  kind: string;
  address: string;
  /** The front on the street wall [lng0, lat0, lng1, lat1]; absent when only its point is known. */
  wall?: [number, number, number, number];
  at: [number, number];
  /** Whether the building holds other businesses: a click then needs `wall`. */
  shared?: 1;
  line?: string;
  /** OSM `opening_hours`, as mapped. */
  hours?: string;
  website?: string;
  /** The website is the chain's, not this branch's. */
  chainSite?: 1;
  wikipedia?: string;
  /** The article is about the chain. */
  chainArticle?: 1;
  osm?: string;
}
/** pand digits -> its businesses. */
export interface ShopTileFile { version: 1; shops: Record<string, ShopEntry[]> }

export const pandDigits = (id: string | number | null | undefined): string => /(\d{16})/.exec(String(id ?? ''))?.[1] ?? '';

export function shopTileOf(lng: number, lat: number): [number, number] {
  const n = 2 ** SHOP_TILE_Z;
  return [Math.floor((lng + 180) / 360 * n), Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n)];
}
