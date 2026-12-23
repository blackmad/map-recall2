// What Cmd-K lists beyond the landmark pool: every building the game models, parks and squares
// (search-places.json, scripts/search/build-search-places.ts) and every business lettered on a front
// (shops/index.json, scripts/shops/build-directory.ts, built from the table the fronts are drawn from).
// Pure: placeJump.ts fetches, the build script and the coverage test (searchCoverage.test.ts) share it.
import { retiredLabel, sureTierOf } from '../retailStaleness';
import type { ShopIndexFile } from '../shopDirectory/format';
import { tradeTerms } from './tradeTerms';
import { metersApart, normalizeName, type ClickPoiRowLike, type SearchPlace } from './placeSearch';

/** l a landmark, b another modelled building (a row, a block, a house), p a park, s a square. */
export type CatalogueKind = 'l' | 'b' | 'p' | 's';
/** [id, name, lat, lng, kind, ids of the landmark-pool entries that are this place]. */
export type CatalogueRow = readonly [string, string, number, number, CatalogueKind, (readonly string[])?];
export interface SearchPlacesFile { version: 1; places: readonly CatalogueRow[] }

/** "Condomerie, Warmoesstraat 141" → its name and its address; a name that opens with its address keeps it as its name. */
export function splitName(full: string): { name: string; address?: string } {
  const comma = full.indexOf(', ');
  if (comma < 0) return { name: full };
  return { name: full.slice(0, comma), address: full.slice(comma + 2) };
}

/** A name that says a street ("Winkelgalerij Raadhuisstraat", "Kinkerstraat 182–184"): not listed on a quiz ride. */
const SAYS_STREET = /\d|(straat|gracht|kade|weg|laan|plein|dijk|steeg|burgwal|markt|plantsoen|pad)\b/i;

const CATALOGUE_KIND: Record<CatalogueKind, Pick<SearchPlace, 'kind' | 'detail'>> = {
  l: { kind: 'landmark', detail: '' }, b: { kind: 'building', detail: '' },
  p: { kind: 'area', detail: 'park' }, s: { kind: 'area', detail: 'square' },
};

/**
 * The catalogue's places, less those the landmark pool already lists (`listed`: its landmark ids). On a quiz ride
 * (`names` false) squares and buildings named by their street are left out, since the street may be the answer.
 */
export function cataloguePlaces(file: SearchPlacesFile, listed: ReadonlySet<string>, names = true): SearchPlace[] {
  const out: SearchPlace[] = [];
  for (const [id, full, lat, lng, k, landmarkIds] of file.places) {
    if (landmarkIds?.some(landmarkId => listed.has(landmarkId))) continue;
    if (!names && (k === 's' || k === 'b')) continue;
    const { name, address } = splitName(full);
    if (!names && SAYS_STREET.test(name)) continue;
    out.push({ id: `place:${id}`, name, lat, lng, ...CATALOGUE_KIND[k], ...(address ? { address } : {}) });
  }
  return out;
}

/** Every business the game letters on a front, standing on its own piece of street wall. */
export function shopPlaces(file: Pick<ShopIndexFile, 'rows'>): SearchPlace[] {
  return file.rows.map(([key, name, detail, address, lng, lat, facing, aliases, trade]) => ({
    id: `shop:${key}`, name, lat, lng, kind: 'business', detail, trade: tradeTerms(detail, trade, name),
    ...(address ? { address } : {}), ...(facing >= 0 ? { facing } : {}), ...(aliases?.length ? { aliases } : {}),
  }));
}

/** The part of shop-templates.json (shopfronts.ts ShopTemplateExtract) that says whose front a successor took. */
export interface TenantTable {
  buildings: Readonly<Record<string, readonly unknown[]>>;
  stale?: Readonly<Record<string, readonly unknown[]>>;
  staleSure?: readonly string[];
  gapSure?: readonly string[];
}

/** The click-POI businesses less those whose front now carries a successor (shopfronts.ts withoutStaleLabels). */
export function currentBusinesses<T extends ClickPoiRowLike>(rows: readonly T[], extract: TenantTable | null): T[] {
  if (!extract?.stale) return [...rows];
  const gone: Array<[number, number, string]> = [];
  for (const pand of sureTierOf(extract)) {
    const row = extract.buildings[pand];
    if (extract.stale[pand] && typeof row?.[1] === 'number' && typeof row[2] === 'number' && typeof row[3] === 'string' && row[3]) gone.push([row[1], row[2], row[3]]);
  }
  return gone.length ? rows.filter(row => !retiredLabel(row[1], [row[2], row[3]], gone)) : [...rows];
}

/** A shop and a named business further apart than this are two businesses, whatever their names share. */
const SAME_FRONT_M = 40;

/** The click-POI businesses the shop list does not hold: hotels, schools, bars without a lettered front. One is held when
 *  every word of its name begins a word of a shop's at the same front, so the shop is found by all it is found by. */
export function businessesNotIn<T extends ClickPoiRowLike>(rows: readonly T[], shops: readonly SearchPlace[]): T[] {
  const cell = (lat: number, lng: number) => `${Math.floor(lat / 0.0005)}:${Math.floor(lng / 0.0008)}`;
  const grid = new Map<string, { lat: number; lng: number; words: string[] }[]>();
  for (const { name, aliases, lat, lng } of shops) {
    const key = cell(lat, lng);
    (grid.get(key) ?? grid.set(key, []).get(key)!).push({ lat, lng, words: normalizeName([name, ...(aliases ?? [])].join(' ')).split(' ') });
  }
  return rows.filter(([, name, lng, lat]) => {
    const words = normalizeName(name).split(' ');
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      for (const shop of grid.get(cell(lat + i * 0.0005, lng + j * 0.0008)) ?? []) {
        if (words.every(word => shop.words.some(own => own.startsWith(word))) && metersApart({ lat, lng }, shop) < SAME_FRONT_M) return false;
      }
    }
    return true;
  });
}
