// The register's facts about each building (type, listing, monument entry, year for the look) and the store that loads
// them, with the building's article and address, for a clicked building's card. What the card says is buildingCard.ts;
// the renderer reads this file too, so no interface text belongs here.

import type { BuildingArticle, BuildingArticleIndex, BuildingArticleTile } from './buildingArticles';
import { ADDRESS_ZOOM, readAddressTile, type AddressRows, type BuildingAddressTile } from './buildingAddresses';

/** Building values worth naming; anything else (`yes`, `house`, `apartments`)
 *  says nothing a rider cannot see. */
export const BUILDING_TYPES = [
  'warehouse', 'church', 'chapel', 'cathedral', 'mosque', 'synagogue', 'temple', 'school', 'university',
  'hospital', 'train_station', 'industrial', 'office', 'retail', 'commercial', 'hotel', 'windmill',
  'houseboat', 'civic', 'government', 'public', 'kindergarten', 'college', 'museum', 'theatre',
] as const;
export type BuildingType = (typeof BUILDING_TYPES)[number];

/** Heritage level as OSM tags it: 1 world heritage, 2 national monument
 *  (rijksmonument), 3 municipal monument. 0 when untagged. */
export type HeritageLevel = 0 | 1 | 2 | 3;

/** A listed monument's register entry, shortened for a card. */
export interface MonumentFact {
  /** The monument's own name ("Apollohal"), when it has one. */
  n?: string;
  /** Architect(s), display order ("A.L. van Gendt"). */
  a?: string;
  /** Construction years as the register gives them ("1874" or "1874–1876"). */
  y?: string;
  /** Index into `MONUMENT_FUNCTIONS`: what it was built for. */
  f?: number;
}

/** One building's facts as a tile file stores them:
 *  [year, type index or -1, heritage, monument entry when listed]. */
export type BuildingFactRow = [number, number, HeritageLevel] | [number, number, HeritageLevel, MonumentFact];

/** The register's original-function categories, in English, in its order of
 *  frequency. `wonen` (housing) is 7,820 of 9,817. */
export const MONUMENT_FUNCTIONS: ReadonlyArray<[dutch: string, english: string]> = [
  ['wonen', 'housing'],
  ['onderwijs en wetenschap', 'education and science'],
  ['religie', 'worship'],
  ['verkeer en vervoer', 'transport'],
  ['zorg en welzijn', 'care and welfare'],
  ['bestuur en recht', 'government and justice'],
  ['horeca, sport en recreatie', 'hospitality, sport and recreation'],
  ['landbouw en bosbouw', 'farming'],
  ['nutsvoorziening', 'a public utility'],
  ['industrie en ambacht', 'industry and crafts'],
  ['kunst en cultuur', 'the arts'],
  ['waterstaat', 'water management'],
  ['oorlog en defensie', 'defence'],
  ['begraven', 'burial'],
  ['herdenken', 'remembrance'],
  ['landgoederen en buitenplaatsen', 'a country estate'],
];

/** The register writes architects surname first: "Gendt, A.L. van",
 *  "Zietsma, J. en Lammers, Th.J.", "Leliman, J.H.W. (Willem)". */
export function architectDisplay(raw: string | null | undefined): string {
  const names = (raw || '').split(/\s+(?:en|&)\s+|;\s*/).map(part => part.trim()).filter(Boolean);
  const shown = names.map(name => {
    const plain = name.replace(/\s*\([^)]*\)/g, '').trim();
    const [surname, rest] = plain.split(/,\s*/, 2);
    return rest ? `${rest} ${surname}` : plain;
  });
  if (shown.length <= 1) return shown[0] ?? '';
  return `${shown.slice(0, -1).join(', ')} and ${shown[shown.length - 1]}`;
}

export function monumentHeritage(status: string | null | undefined): HeritageLevel {
  if (/^rijksmonument/i.test(status || '')) return 2;
  if (/^gemeentelijk monument/i.test(status || '')) return 3;
  return 0;
}

export interface BuildingFactTile {
  version: 1;
  /** Keyed by building-tile id, with `NL.IMBAG.Pand.` shortened to `P`. */
  buildings: Record<string, BuildingFactRow>;
}

export const BUILDING_FACT_ZOOM = 14;
/** The building a drawn piece belongs to (`part:`, `passage:`, `tower:` tile features); any other id is its own. Facts
 *  (year, use, wall) and the look are the building's: pieces drew without a year, each in its own colour and windows. */
export const pieceOwnerId = (id: string) => /^(?:part|passage|tower):(NL\.IMBAG\.Pand\.\d{16}|[wr]\d+)/.exec(id)?.[1] ?? id;
export const shortBuildingId = (id: string) => id.replace(/^NL\.IMBAG\.Pand\./, 'P');

/** A year the register means, not a placeholder (BAG uses 1005 for unknown). */
export function plausibleYear(year: number, now = new Date().getFullYear()): boolean {
  return Number.isInteger(year) && year >= 1200 && year <= now + 2;
}

/** The first four-digit year in an OSM `start_date` ("1665", "1924-05", "C17" is not one). */
export function yearFromStartDate(value: string | undefined): number | null {
  const match = /^(?:~|before |after |c\.? ?)?(\d{4})/.exec((value || '').trim());
  const year = match ? Number(match[1]) : NaN;
  return plausibleYear(year) ? year : null;
}

export function heritageLevel(tags: Readonly<Record<string, string>>): HeritageLevel {
  const level = Number(tags.heritage);
  if (level === 1 || level === 2 || level === 3) return level;
  return tags['ref:rce'] ? 2 : 0;
}

/** Storeys a height suggests, at a canal house's ~3.2 m a floor. */
export function storeysFor(heightMetres: number | null | undefined): number | null {
  if (!heightMetres || !(heightMetres > 2.5)) return null;
  return Math.max(1, Math.round(heightMetres / 3.2));
}

/** Tile of a point; z14 unless told otherwise, as the building tiles are cut. */
export function factTileOf(lng: number, lat: number, zoom = BUILDING_FACT_ZOOM): { x: number; y: number } {
  const n = 2 ** zoom;
  return {
    x: Math.floor((lng + 180) / 360 * n),
    y: Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n),
  };
}

/**
 * Browser side: the fact tiles around the rider, loaded as they move so a
 * click can answer at once. Nine small gzipped tiles at a time; a tile that
 * is missing (outside the extract) is remembered, not refetched.
 *
 * Lazy until the first card asks (`ensureAt`): a ride on which nobody clicks
 * a building fetched 0.43–0.65 MB of facts it never showed, a fifth to a third
 * of its building bytes (world-v1-bytes spec, 2026-10-31). The first click's
 * card fills in on arrival through the same path a click outside the 3×3 has
 * always used; from then on the tiles follow the rider as before.
 */
export class BuildingFactStore {
  private readonly rows = new Map<string, BuildingFactRow>();
  private readonly articles = new Map<string, BuildingArticle>();
  private readonly requested = new Set<string>();
  private readonly addresses: AddressRows = new Map();
  private readonly addressLoads = new Map<string, Promise<void>>();
  private articleTiles: Promise<ReadonlySet<string>> | null = null;
  private lastCentre = '';
  /** Set by the first card need; until then `prefetchAround` only remembers where the rider is. */
  private engaged = false;
  private riderAt: [number, number] | null = null;
  constructor(private base: string, private readonly fetchImpl: typeof fetch = (...args) => fetch(...args)) {}

  setBase(base: string): void {
    if (base === this.base) return;
    this.base = base;
    this.rows.clear();
    this.articles.clear();
    this.requested.clear();
    this.loads.clear();
    this.addresses.clear();
    this.addressLoads.clear();
    this.articleTiles = null;
    this.lastCentre = '';
    this.engaged = false;
    this.riderAt = null;
  }

  /** Load the tile under a point and its eight neighbours once a card has
   *  asked for facts. Cheap when unchanged; free before the first card. */
  prefetchAround(lng: number, lat: number): void {
    this.riderAt = [lng, lat];
    if (!this.engaged) return;
    const { x, y } = factTileOf(lng, lat);
    const centre = `${x}/${y}`;
    if (centre === this.lastCentre) return;
    this.lastCentre = centre;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) void this.load(x + dx, y + dy);
  }

  lookup(id: string | number | null | undefined): BuildingFactRow | null {
    return id == null ? null : this.rows.get(shortBuildingId(String(id))) ?? null;
  }

  /** The Wikipedia article about this building, when its tile carries one. */
  article(id: string | number | null | undefined): BuildingArticle | null {
    return id == null ? null : this.articles.get(shortBuildingId(String(id))) ?? null;
  }

  /** The building's registered address, once its tile is in; a piece of a building has its building's. */
  address(id: string | number | null | undefined): { street: string; text: string } | null {
    return id == null ? null : this.addresses.get(pieceOwnerId(String(id)).replace(/^NL\.IMBAG\.Pand\./, '')) ?? null;
  }

  /** The tile under a point, for a click outside the prefetched 3×3 or before
   *  it has arrived. Resolves when that tile's rows are in (or known absent). */
  ensureAt(lng: number, lat: number): Promise<void> {
    const { x, y } = factTileOf(lng, lat);
    const pending = this.load(x, y);
    if (!this.engaged) {
      // The first card need: from now on keep the rider's 3×3 resident.
      this.engaged = true;
      if (this.riderAt) this.prefetchAround(this.riderAt[0], this.riderAt[1]);
    }
    return Promise.all([pending, this.loadAddresses(lng, lat)]).then(() => {});
  }

  /** Addresses follow no rider: one tile, when a card asks. */
  private loadAddresses(lng: number, lat: number): Promise<void> {
    const { x, y } = factTileOf(lng, lat, ADDRESS_ZOOM), key = `${x}/${y}`;
    let pending = this.addressLoads.get(key);
    if (!pending) {
      pending = this.fetchJson<BuildingAddressTile>(`building-addresses/${ADDRESS_ZOOM}/${key}.json.gz`).then(tile => readAddressTile(tile, this.addresses));
      this.addressLoads.set(key, pending);
    }
    return pending;
  }

  private readonly loads = new Map<string, Promise<void>>();

  private load(x: number, y: number): Promise<void> {
    const key = `${x}/${y}`;
    let pending = this.loads.get(key);
    if (!pending) this.loads.set(key, pending = this.fetchTile(key));
    return pending;
  }

  private async fetchTile(key: string): Promise<void> {
    if (this.requested.has(key)) return;
    this.requested.add(key);
    await Promise.all([this.fetchFacts(key), this.fetchArticles(key)]);
  }

  private async fetchFacts(key: string): Promise<void> {
    const tile = await this.fetchJson<BuildingFactTile>(`building-facts/${BUILDING_FACT_ZOOM}/${key}.json.gz`);
    for (const [id, row] of Object.entries(tile?.buildings || {})) this.rows.set(id, row);
  }

  /** Article tiles exist only where an article is; the index says where, so
   *  the other ~1,000 tiles cost no request. */
  private async fetchArticles(key: string): Promise<void> {
    this.articleTiles ??= this.fetchJson<BuildingArticleIndex>(`building-articles/${BUILDING_FACT_ZOOM}/index.json`)
      .then(index => new Set(index?.tiles || []));
    if (!(await this.articleTiles).has(key)) return;
    const tile = await this.fetchJson<BuildingArticleTile>(`building-articles/${BUILDING_FACT_ZOOM}/${key}.json.gz`);
    for (const [id, article] of Object.entries(tile?.buildings || {})) this.articles.set(id, article);
  }

  private async fetchJson<T>(file: string): Promise<T | null> {
    try {
      const response = await this.fetchImpl(`${this.base.replace(/\/$/, '')}/${file}`);
      if (!response.ok) return null;
      const bytes = new Uint8Array(await response.arrayBuffer());
      const gzipped = bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
      const text = gzipped && typeof DecompressionStream !== 'undefined'
        ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
        : new TextDecoder().decode(bytes);
      return JSON.parse(text) as T;
    } catch {
      // A history fallback answering index.html, or no network: nothing here.
      return null;
    }
  }
}
