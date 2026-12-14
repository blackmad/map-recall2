// Jump-to-place search (Cmd/Ctrl-K, 2026-12-12): the decision half. Builds one
// list of named places from what the game already holds (landmarks, the
// click-POI businesses, the neighbourhood boundaries) and ranks them against a
// typed query. No DOM; the palette is placeJump.ts.
//
// Only places are searchable, never streets or canals: the palette must not
// become a way to look up the name a quiz ride is asking for.

export type PlaceKind = 'area' | 'landmark' | 'business';

export interface SearchPlace {
  id: string;
  name: string;
  lat: number;
  lng: number;
  kind: PlaceKind;
  /** Second line in the list: "a furniture shop · Haarlemmerstraat 12", "neighbourhood". */
  detail: string;
}

interface NameVariant { norm: string; words: string[] }
interface Indexed extends SearchPlace { norm: string; words: string[]; variants: NameVariant[] }
export interface PlaceIndex { places: Indexed[] }

/** Common abbreviations/aliases not present as substrings in the canonical name. */
const BRAND_ALIASES: Readonly<Record<string, readonly string[]>> = {
  'saint laurent': ['ysl', 'yves saint laurent'],
  'yves saint laurent': ['ysl', 'saint laurent'],
  'albert heijn': ['ah'],
};

function variantsFor(norm: string): NameVariant[] {
  const out: NameVariant[] = [{ norm, words: norm.split(' ') }];
  const aliases = BRAND_ALIASES[norm];
  if (aliases) {
    for (const alias of aliases) {
      const aNorm = normalizeName(alias);
      if (aNorm && aNorm !== norm) out.push({ norm: aNorm, words: aNorm.split(' ') });
    }
  }
  return out;
}

/** Lower case, accents off, punctuation to spaces: "H’ART Museum" ~ "hart museum", "Café 't Smalle" ~ "cafe t smalle". */
export function normalizeName(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[’'`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

const KIND_ORDER: Record<PlaceKind, number> = { area: 0, landmark: 1, business: 2 };

const SAME_SPOT_M = 50;

function metersApart(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const dLat = (a.lat - b.lat) * 111_320;
  const dLng = (a.lng - b.lng) * 111_320 * Math.cos(a.lat * Math.PI / 180);
  return Math.hypot(dLat, dLng);
}

/** One entry per area/landmark name; businesses keep distinct locations (> 50 m apart). */
export function buildPlaceIndex(places: readonly SearchPlace[]): PlaceIndex {
  const seen = new Set<string>();
  const businessesByName = new Map<string, Indexed[]>();
  const out: Indexed[] = [];
  for (const place of places) {
    if (!place.name || !Number.isFinite(place.lat) || !Number.isFinite(place.lng)) continue;
    const norm = normalizeName(place.name);
    if (!norm) continue;
    const key = `${place.kind}:${norm}`;
    // A business that shares a landmark's name (the museum's shop row) is the landmark.
    if (place.kind === 'business') {
      if (seen.has(`landmark:${norm}`)) continue;
      const existing = businessesByName.get(norm);
      if (existing?.some(other => metersApart(other, place) < SAME_SPOT_M)) continue;
      const entry: Indexed = { ...place, norm, words: norm.split(' '), variants: variantsFor(norm) };
      if (existing) existing.push(entry);
      else businessesByName.set(norm, [entry]);
      out.push(entry);
      continue;
    }
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ ...place, norm, words: norm.split(' '), variants: variantsFor(norm) });
  }
  return { places: out };
}

/** How well one query token matches a name variant: 0 best, Infinity no match. */
function variantTokenScore(token: string, variant: NameVariant): number {
  if (variant.norm === token) return 0;
  if (variant.norm.startsWith(token)) return 1;
  if (variant.words.some(word => word.startsWith(token))) return 2;
  // Dutch compounds: "gracht" finds "Herengracht…", "kerk" finds "Westerkerk".
  if (token.length >= 3 && variant.norm.includes(token)) return 3;
  return Infinity;
}

function scoreVariant(tokens: readonly string[], normQuery: string, variant: NameVariant): number {
  let score = 0;
  for (const token of tokens) {
    const s = variantTokenScore(token, variant);
    if (s === Infinity) return Infinity;
    score += s;
  }
  return variant.norm === normQuery ? -1 : score;
}

/** The best `limit` places for a query; every token must match. Empty query → nothing. */
export function searchPlaces(index: PlaceIndex, query: string, limit = 8): SearchPlace[] {
  const norm = normalizeName(query);
  if (!norm) return [];
  const tokens = norm.split(' ');
  const scored: { place: Indexed; score: number }[] = [];
  for (const place of index.places) {
    let best = Infinity;
    for (const variant of place.variants) {
      const s = scoreVariant(tokens, norm, variant);
      if (s < best) best = s;
    }
    if (best !== Infinity) scored.push({ place, score: best });
  }
  scored.sort((a, b) => a.score - b.score
    || KIND_ORDER[a.place.kind] - KIND_ORDER[b.place.kind]
    || a.place.name.length - b.place.name.length
    || a.place.name.localeCompare(b.place.name));
  return scored.slice(0, limit).map(({ place: { norm: _n, words: _w, variants: _v, ...rest } }) => rest);
}

/** Centre of a polygon given as rings of [lat, lng] (outer ring first): area-weighted, mean of points if degenerate. */
export function ringCentroid(ring: ReadonlyArray<readonly [number, number] | readonly number[]>): { lat: number; lng: number } | null {
  if (!ring.length) return null;
  let a = 0, cx = 0, cy = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [y0, x0] = ring[j], [y1, x1] = ring[i];
    const f = x0 * y1 - x1 * y0;
    a += f; cx += (x0 + x1) * f; cy += (y0 + y1) * f;
  }
  if (Math.abs(a) < 1e-12) {
    const lat = ring.reduce((s, p) => s + p[0], 0) / ring.length;
    const lng = ring.reduce((s, p) => s + p[1], 0) / ring.length;
    return { lat, lng };
  }
  return { lat: cy / (3 * a), lng: cx / (3 * a) };
}

/** Kinds of boundary worth jumping to; the municipality and anything larger are not places. */
const AREA_KINDS = new Set(['neighbourhood', 'neighborhood', 'quarter', 'suburb', 'district', 'borough', 'island']);

export interface BoundaryRecord { id: number | string; name?: string; kind?: string; geometry?: number[][][][] }
export interface RoutePoiLike { id: string | number; name?: string; lat: number; lng: number }
/** click-poi-info.json row: [osmId, name, lng, lat, category, description, address, website, …]. */
export type ClickPoiRowLike = readonly [string, string, number, number, string, string, string, ...unknown[]];
/** shop-templates.json: storefront sign names keyed by BAG pand ID. */
export interface ShopTemplatesLike {
  templates?: readonly string[];
  buildings?: Readonly<Record<string, readonly [number, number, number, string?, ...unknown[]]>>;
}

const TEMPLATE_LABELS: Readonly<Record<string, string>> = {
  ah: 'a supermarket', jumbo: 'a supermarket', dirk: 'a supermarket',
  etos: 'a drugstore', hema: 'a department store', kruidvat: 'a drugstore',
  febo: 'fast food', mcdonalds: 'fast food',
  brownBar: 'a brown café', famFood: 'food', famGoods: 'a shop',
  famServices: 'services', famHealth: 'health', famHoreca: 'café / restaurant',
  clothes: 'a clothing shop', boutique: 'a boutique',
};

function templateDetail(tpl: string): string {
  if (!tpl) return 'a shop';
  if (TEMPLATE_LABELS[tpl]) return TEMPLATE_LABELS[tpl];
  return tpl.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
}

export function placesFromSources(input: {
  landmarks?: readonly RoutePoiLike[];
  businesses?: readonly ClickPoiRowLike[];
  boundaries?: readonly BoundaryRecord[];
  shopTemplates?: ShopTemplatesLike;
}): SearchPlace[] {
  const out: SearchPlace[] = [];
  for (const b of input.boundaries ?? []) {
    if (!b.name || !AREA_KINDS.has(String(b.kind)) || !b.geometry?.length) continue;
    // The largest polygon's outer ring.
    const outer = [...b.geometry].sort((p, q) => (q[0]?.length ?? 0) - (p[0]?.length ?? 0))[0]?.[0];
    const c = outer ? ringCentroid(outer as unknown as number[][]) : null;
    if (c) out.push({ id: `area:${b.id}`, name: b.name, lat: c.lat, lng: c.lng, kind: 'area', detail: String(b.kind) });
  }
  for (const poi of input.landmarks ?? []) {
    if (poi.name) out.push({ id: `lm:${poi.id}`, name: poi.name, lat: poi.lat, lng: poi.lng, kind: 'landmark', detail: 'landmark' });
  }
  for (const row of input.businesses ?? []) {
    const [osmId, name, lng, lat, , description, address] = row;
    if (!name) continue;
    out.push({ id: `poi:${osmId}`, name, lat, lng, kind: 'business', detail: [description, address].filter(Boolean).join(' · ') });
  }
  const tplNames = input.shopTemplates?.templates ?? [];
  for (const [pandId, row] of Object.entries(input.shopTemplates?.buildings ?? {})) {
    const [tplIdx, lng, lat, rawName] = row;
    const name = typeof rawName === 'string' ? rawName.trim() : '';
    if (!name) continue;
    const tpl = tplNames[tplIdx] ?? '';
    if (tpl === 'vacant') continue;
    out.push({ id: `shop:${pandId}`, name, lat, lng, kind: 'business', detail: templateDetail(tpl) });
  }
  return out;
}
